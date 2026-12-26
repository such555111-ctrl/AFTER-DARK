# AFTER DARK — личная Telegram Mini App

Проект игры для одного владельца. Основа — Godot 4.4.1, Web export, Telegram Mini App, Node.js/Express и Neon PostgreSQL.

## Структура
Основные файлы Godot и сервера находятся прямо в корне репозитория:
- `project.godot`, `Main.tscn`, `main.gd` — игра;
- `package.json`, `server.js` — сервер и Telegram-интеграция;
- `render.yaml` — настройки Render;
- `export_presets.cfg` — Web export;
- `public/index.html` — стартовая страница;
- `.github/workflows/build-web.yml` — автоматическая сборка Godot Web.

Папки `.github/workflows` и `public` оставлены намеренно: GitHub требует специальный путь для Actions, а Render раздаёт страницу и собранную игру из `public`.

## Загрузка с iPhone
1. Распакуй ZIP в приложении «Файлы».
2. В репозитории GitHub открой ветку `main` → Add file → Upload files.
3. Выбери основные файлы из корня распакованной папки и загрузи их.
4. Файл `public/index.html` загрузи в путь `public/index.html`.
5. Workflow должен находиться строго по пути `.github/workflows/build-web.yml`. Если загрузчик iPhone не позволяет выбрать папки, создай этот файл через Add file → Create new file, указав путь целиком, и вставь его содержимое из архива.
6. Сделай Commit changes.
7. В GitHub открой Settings → Actions → General → Workflow permissions и выбери Read and write permissions.
8. В Actions запусти `Build AFTER DARK Web`. После успешной сборки GitHub Actions добавит экспорт в `public/game/`.

## Render
Создай Web Service из этого репозитория. Build command: `npm install`. Start command: `npm start`. Можно использовать `render.yaml`.

Добавь Environment Variables:
- `BOT_TOKEN` — токен бота из BotFather;
- `DATABASE_URL` — pooled connection string из Neon;
- `PUBLIC_URL` — HTTPS-адрес Render;
- `OWNER_TELEGRAM_ID` — твой Telegram ID;
- `WEB_APP_URL` — `https://ИМЯ-СЕРВИСА.onrender.com/game/`.

Сначала разверни сервис с `BOT_TOKEN`, `DATABASE_URL` и `PUBLIC_URL`, временно оставив `OWNER_TELEGRAM_ID` и `WEB_APP_URL` пустыми. Напиши боту `/id`, затем добавь полученный ID и `WEB_APP_URL` в Render и перезапусти сервис. После этого отправь `/start` боту и нажми «Играть».

## Секреты
Не загружай токен бота, пароль/строку Neon или Telegram initData в GitHub. Храни их только в Environment Variables Render.

## Примечание
В проекте зафиксирована одна версия движка — Godot 4.4.1. Сам движок и экспортные шаблоны не входят в ZIP: GitHub Actions устанавливает их автоматически и собирает Web-версию.
