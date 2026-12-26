import express from 'express';
import crypto from 'node:crypto';
import pg from 'pg';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const app = express();
app.use(express.json({ limit: '1mb' }));
const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const OWNER_ID = process.env.OWNER_TELEGRAM_ID || '';
const WEB_APP_URL = process.env.WEB_APP_URL || '';
const PUBLIC_URL = process.env.PUBLIC_URL || '';
const pool = process.env.DATABASE_URL ? new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 3 }) : null;

async function initDb() {
  if (!pool) return;
  await pool.query(`CREATE TABLE IF NOT EXISTS players (
    telegram_id BIGINT PRIMARY KEY, username TEXT, first_name TEXT, cash INTEGER NOT NULL DEFAULT 1250,
    affinities JSONB NOT NULL DEFAULT '[0,0,0,0,0]'::jsonb, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
}
function verifyInitData(initData) {
  if (!BOT_TOKEN || !initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Math.abs(Date.now() / 1000 - authDate) > 86400) return null;
  const dataCheckString = [...params.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => `${k}=${v}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calculated = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  const a = Buffer.from(calculated, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a,b)) return null;
  try { return JSON.parse(params.get('user') || 'null'); } catch { return null; }
}
function authorized(req, res, next) {
  const user = verifyInitData(req.body?.initData || req.get('x-telegram-init-data') || '');
  if (!user?.id) return res.status(401).json({ error: 'Telegram authorization failed' });
  if (OWNER_ID && String(user.id) !== String(OWNER_ID)) return res.status(403).json({ error: 'This is a private game' });
  req.tgUser = user;
  next();
}
async function telegram(method, body) {
  if (!BOT_TOKEN) return null;
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body) });
  return r.json();
}
app.get('/api/health', (_req,res) => res.json({ ok:true, database:!!pool, app:'AFTER DARK' }));
app.post('/api/auth', authorized, async (req,res) => {
  if (!pool) return res.status(503).json({ error:'Database is not configured' });
  const u = req.tgUser;
  await pool.query(`INSERT INTO players (telegram_id, username, first_name) VALUES ($1,$2,$3)
    ON CONFLICT (telegram_id) DO UPDATE SET username=EXCLUDED.username, first_name=EXCLUDED.first_name, updated_at=NOW()`,
    [String(u.id), u.username || null, u.first_name || null]);
  const { rows } = await pool.query('SELECT cash, affinities FROM players WHERE telegram_id=$1', [String(u.id)]);
  res.json({ ok:true, player:rows[0] });
});
app.post('/api/save', authorized, async (req,res) => {
  if (!pool) return res.status(503).json({ error:'Database is not configured' });
  const cash = Math.max(0, Math.min(10000000, Math.trunc(Number(req.body.cash) || 0)));
  const affinities = Array.isArray(req.body.affinities) ? req.body.affinities.slice(0,5).map(x=>Math.max(0,Math.min(100,Math.trunc(Number(x)||0)))) : [0,0,0,0,0];
  await pool.query('UPDATE players SET cash=$2, affinities=$3::jsonb, updated_at=NOW() WHERE telegram_id=$1', [String(req.tgUser.id), cash, JSON.stringify(affinities)]);
  res.json({ ok:true });
});
app.post('/telegram/webhook', async (req,res) => {
  try {
    const update = req.body;
    const msg = update?.message;
    if (msg?.text) {
      const id = String(msg.from.id);
      if (msg.text.startsWith('/id')) {
        await telegram('sendMessage', { chat_id:msg.chat.id, text:`Твой Telegram ID: ${id}\nДобавь его в Render как OWNER_TELEGRAM_ID.` });
      } else if (msg.text.startsWith('/start')) {
        if (OWNER_ID && id !== String(OWNER_ID)) {
          await telegram('sendMessage', { chat_id:msg.chat.id, text:'Этот игровой бот закрытый.' });
        } else if (WEB_APP_URL) {
          await telegram('sendMessage', { chat_id:msg.chat.id, text:'Добро пожаловать в AFTER DARK. Ночной город ждёт тебя.', reply_markup:{ inline_keyboard:[[{text:'🌃 Играть', web_app:{url:WEB_APP_URL}}]] } });
        } else {
          await telegram('sendMessage', { chat_id:msg.chat.id, text:'Бот подключён. Добавь WEB_APP_URL в настройки Render.' });
        }
      }
    }
    res.sendStatus(200);
  } catch (e) { console.error('Webhook error',e); res.sendStatus(200); }
});
app.use(express.static(path.join(root,'public'), { extensions:['html'] }));
app.get('/', (_req,res) => res.sendFile(path.join(root,'public','index.html')));
app.get('/game', (_req,res) => res.sendFile(path.join(root,'public','game','index.html')));
app.get('/api/*', (_req,res) => res.status(404).json({error:'Not found'}));
app.listen(PORT, async () => {
  console.log(`AFTER DARK listening on ${PORT}`);
  try {
    await initDb();
    if (BOT_TOKEN && PUBLIC_URL) {
      await telegram('setWebhook', { url:`${PUBLIC_URL.replace(/\/$/,'')}/telegram/webhook` });
      if (WEB_APP_URL) await telegram('setChatMenuButton', { menu_button:{ type:'web_app', text:'Играть', web_app:{url:WEB_APP_URL} } });
      console.log('Telegram webhook configured');
    }
  } catch (e) { console.error('Startup integration error',e); }
});
