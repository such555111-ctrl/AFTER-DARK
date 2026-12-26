extends Node3D

const NPCS = [
    {"name":"Мия","line":"Привет. Хорошая ночь, правда?","pos":Vector3(3.2,0,-3.8),"color":Color("#7d315d")},
    {"name":"Виктория","line":"Вечер только начинается. Ты здесь впервые?","pos":Vector3(-7.2,0,4.5),"color":Color("#263e68")},
    {"name":"Кира","line":"Здесь всегда столько огней. Люблю этот район.","pos":Vector3(8.5,0,12.5),"color":Color("#345348")},
    {"name":"Алиса","line":"Музыка из клуба слышна на всю улицу.","pos":Vector3(-14,0,-2),"color":Color("#76513b")},
    {"name":"Эмма","line":"Я часто гуляю здесь после работы.","pos":Vector3(17,0,-15),"color":Color("#5b426f")}
]
var player: CharacterBody3D
var camera_pivot: Node3D
var camera: Camera3D
var npc_nodes: Array[Node3D] = []
var affinities := [0,0,0,0,0]
var cash := 1250
var active_npc := -1
var move_vector := Vector2.ZERO
var look_drag := Vector2.ZERO
var is_running := false
var is_paused := false
var jump_requested := false
var ui: CanvasLayer
var info_label: Label
var dialog_panel: PanelContainer
var dialog_text: Label
var affinity_label: Label
var wallet_label: Label
var phone_panel: PanelContainer
var toast_label: Label
var save_path := "user://after_dark_save.cfg"
var cloud_auth_request: HTTPRequest
var cloud_save_request: HTTPRequest
var cloud_init_data := ""
var cloud_api_origin := ""
var cloud_ready := false

func _ready():
    _load_save()
    _build_city()
    _build_player()
    _build_npcs()
    _build_ui()
    _refresh_hud()
    _setup_cloud_sync()

func _mat(color: Color, rough := 0.82, metal := 0.0) -> StandardMaterial3D:
    var m := StandardMaterial3D.new()
    m.albedo_color = color
    m.roughness = rough
    m.metallic = metal
    return m

func _box(parent: Node3D, size: Vector3, pos: Vector3, color: Color, emissive := false) -> MeshInstance3D:
    var mesh := BoxMesh.new()
    mesh.size = size
    var inst := MeshInstance3D.new()
    inst.mesh = mesh
    inst.position = pos
    var m := _mat(color,0.78)
    if emissive:
        m.emission_enabled = true
        m.emission = color
        m.emission_energy_multiplier = 1.8
    inst.material_override = m
    parent.add_child(inst)
    return inst

func _build_city():
    var env := WorldEnvironment.new()
    var environment := Environment.new()
    environment.background_mode = Environment.BG_SKY
    environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    environment.ambient_light_color = Color("#7184a8")
    environment.ambient_light_energy = 0.55
    environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
    env.environment = environment
    add_child(env)
    var sun := DirectionalLight3D.new()
    sun.rotation_degrees = Vector3(-48,-32,0)
    sun.light_color = Color("#8db8ff")
    sun.light_energy = 0.35
    add_child(sun)
    var ground := StaticBody3D.new()
    ground.position.y = -0.36
    add_child(ground)
    var ground_shape := CollisionShape3D.new()
    var ground_box := BoxShape3D.new()
    ground_box.size = Vector3(180,0.3,180)
    ground_shape.shape = ground_box
    ground.add_child(ground_shape)
    _box(self,Vector3(180,0.3,180),Vector3(0,-0.2,0),Color("#151b27"))
    _box(self,Vector3(15,0.12,180),Vector3(0,-0.015,0),Color("#242b37"))
    _box(self,Vector3(180,0.12,15),Vector3(0,-0.01,0),Color("#242b37"))
    for s in [-1,1]:
        _box(self,Vector3(4,0.2,180),Vector3(s*11,0,0),Color("#303744"))
        _box(self,Vector3(180,0.2,4),Vector3(0,0,s*11),Color("#303744"))
    var rng := RandomNumberGenerator.new()
    rng.seed = 604
    var palette = [Color("#202c3b"),Color("#293342"),Color("#252b39"),Color("#303746")]
    for x in range(-70,71,17):
        for z in range(-70,71,17):
            if abs(x)<14 or abs(z)<14: continue
            var h := rng.randf_range(10,25)
            var w := rng.randf_range(8,11)
            var d := rng.randf_range(8,11)
            _box(self,Vector3(w,h,d),Vector3(x,h/2,z),palette[rng.randi_range(0,palette.size()-1)])
            _box(self,Vector3(w+0.2,0.22,d+0.2),Vector3(x,h+0.1,z),Color("#111a27"))
            for yy in range(2,int(h)-1,4):
                for xx in range(-int(w/2)+1,int(w/2),2):
                    if rng.randf()<0.58:
                        _box(self,Vector3(0.75,1.1,0.06),Vector3(x+xx,yy,z-d/2-0.04),[Color("#79d9ff"),Color("#ffc66e"),Color("#ff68b2")][rng.randi_range(0,2)],true)
    for i in range(-68,69,17):
        for side in [-1,1]:
            var lamp_x := float(i)
            var lamp_z := float(side)*8.1
            _box(self,Vector3(0.13,4.2,0.13),Vector3(lamp_x,2.1,lamp_z),Color("#4c5664"))
            _box(self,Vector3(0.9,0.13,0.35),Vector3(lamp_x,4.2,lamp_z),Color("#9edfff"),true)
    _box(self,Vector3(5,0.16,4),Vector3(-15,0.1,-15),Color("#202b3d"))
    _box(self,Vector3(5,0.16,4),Vector3(15,0.1,15),Color("#202b3d"))
    _box(self,Vector3(0.3,5,0.2),Vector3(-15,2.8,-17.2),Color("#55d8ff"),true)
    _box(self,Vector3(0.3,5,0.2),Vector3(15,2.8,12.8),Color("#ff55ae"),true)

func _make_humanoid(parent: Node3D, outfit: Color):
    var body := MeshInstance3D.new()
    var capsule := CapsuleMesh.new()
    capsule.radius = 0.34
    capsule.height = 1.35
    body.mesh = capsule
    body.position.y = 1.05
    body.material_override = _mat(outfit)
    parent.add_child(body)
    var head := MeshInstance3D.new()
    var sphere := SphereMesh.new()
    sphere.radius = 0.24
    sphere.height = 0.48
    head.mesh = sphere
    head.position.y = 1.88
    head.material_override = _mat(Color("#c99478"))
    parent.add_child(head)

func _build_player():
    player = CharacterBody3D.new()
    player.name = "Player"
    add_child(player)
    var shape := CollisionShape3D.new()
    var capsule := CapsuleShape3D.new()
    capsule.radius = 0.34
    capsule.height = 1.8
    shape.shape = capsule
    shape.position.y = 0.9
    player.add_child(shape)
    _make_humanoid(player,Color("#233d58"))
    camera_pivot = Node3D.new()
    camera_pivot.position = Vector3(0,2.4,0)
    player.add_child(camera_pivot)
    camera = Camera3D.new()
    camera.position = Vector3(0,1.3,6.8)
    camera.rotation_degrees.x = -12
    camera.current = true
    camera_pivot.add_child(camera)

func _build_npcs():
    for i in NPCS.size():
        var npc := Node3D.new()
        npc.position = NPCS[i].pos
        npc.name = NPCS[i].name
        add_child(npc)
        _make_humanoid(npc,NPCS[i].color)
        var marker := MeshInstance3D.new()
        var sphere := SphereMesh.new()
        sphere.radius = 0.12
        marker.mesh = sphere
        marker.position.y = 2.45
        marker.material_override = _mat(Color("#ff55ae"),0.4)
        npc.add_child(marker)
        npc_nodes.append(npc)

func _build_ui():
    ui = CanvasLayer.new()
    add_child(ui)
    var root := Control.new()
    root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    ui.add_child(root)
    var top := HBoxContainer.new()
    top.anchor_right = 1
    top.offset_left = 22
    top.offset_top = 18
    top.offset_right = -22
    top.offset_bottom = 64
    root.add_child(top)
    var brand := Label.new()
    brand.text = "AFTER DARK  •  НОЧНОЙ ГОРОД"
    brand.add_theme_font_size_override("font_size",22)
    brand.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    top.add_child(brand)
    wallet_label = Label.new()
    wallet_label.add_theme_font_size_override("font_size",20)
    top.add_child(wallet_label)
    var mission := Label.new()
    mission.text = "СВОБОДНОЕ ИССЛЕДОВАНИЕ  •  Познакомься с кем-нибудь в центре"
    mission.position = Vector2(24,78)
    mission.add_theme_font_size_override("font_size",15)
    root.add_child(mission)
    info_label = Label.new()
    info_label.text = "ДЖОЙСТИК — ДВИЖЕНИЕ     СВАЙП СПРАВА — КАМЕРА"
    info_label.anchor_left = 0.5
    info_label.anchor_top = 1
    info_label.anchor_right = 0.5
    info_label.anchor_bottom = 1
    info_label.offset_left = -210
    info_label.offset_top = -34
    info_label.offset_right = 210
    info_label.offset_bottom = -8
    info_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    root.add_child(info_label)
    var joystick := TouchPad.new()
    joystick.position = Vector2(28,0)
    joystick.anchor_top = 1
    joystick.anchor_bottom = 1
    joystick.offset_top = -205
    joystick.offset_bottom = -28
    joystick.custom_minimum_size = Vector2(180,180)
    joystick.input_changed.connect(func(v): move_vector = v)
    root.add_child(joystick)
    var actions := VBoxContainer.new()
    actions.anchor_left = 1
    actions.anchor_right = 1
    actions.anchor_top = 1
    actions.anchor_bottom = 1
    actions.offset_left = -190
    actions.offset_right = -24
    actions.offset_top = -230
    actions.offset_bottom = -20
    actions.add_theme_constant_override("separation",10)
    root.add_child(actions)
    _add_button(actions,"ВЗАИМОДЕЙСТВИЕ",Callable(self,"_interact"))
    _add_button(actions,"БЕГ",Callable(self,"_toggle_run"))
    _add_button(actions,"ТЕЛЕФОН",Callable(self,"_toggle_phone"))
    _add_button(actions,"ПАУЗА",Callable(self,"_pause_game"))
    dialog_panel = PanelContainer.new()
    dialog_panel.visible = false
    dialog_panel.anchor_left = 0.5
    dialog_panel.anchor_top = 0.5
    dialog_panel.anchor_right = 0.5
    dialog_panel.anchor_bottom = 0.5
    dialog_panel.offset_left = -220
    dialog_panel.offset_top = -150
    dialog_panel.offset_right = 220
    dialog_panel.offset_bottom = 150
    root.add_child(dialog_panel)
    var dialog_box := VBoxContainer.new()
    dialog_box.add_theme_constant_override("separation",10)
    dialog_panel.add_child(dialog_box)
    dialog_text = Label.new()
    dialog_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    dialog_text.add_theme_font_size_override("font_size",19)
    dialog_box.add_child(dialog_text)
    affinity_label = Label.new()
    dialog_box.add_child(affinity_label)
    _add_button(dialog_box,"Поздороваться",Callable(self,"_talk_hello"))
    _add_button(dialog_box,"Немного пофлиртовать",Callable(self,"_talk_flirt"))
    _add_button(dialog_box,"Предложить встречу ($50)",Callable(self,"_invite"))
    _add_button(dialog_box,"Закрыть",Callable(self,"_close_dialog"))
    phone_panel = PanelContainer.new()
    phone_panel.visible = false
    phone_panel.anchor_left = 0.5
    phone_panel.anchor_top = 0.5
    phone_panel.anchor_right = 0.5
    phone_panel.anchor_bottom = 0.5
    phone_panel.offset_left = -200
    phone_panel.offset_top = -160
    phone_panel.offset_right = 200
    phone_panel.offset_bottom = 160
    root.add_child(phone_panel)
    var phone_box := VBoxContainer.new()
    phone_panel.add_child(phone_box)
    var phone_title := Label.new()
    phone_title.text = "СМАРТФОН  •  AFTER DARK"
    phone_title.add_theme_font_size_override("font_size",22)
    phone_box.add_child(phone_title)
    for i in NPCS.size():
        var idx := i
        _add_button(phone_box,NPCS[i].name+"  ·  Контакт",func(): _open_npc(idx))
    _add_button(phone_box,"Закрыть",Callable(self,"_toggle_phone"))
    toast_label = Label.new()
    toast_label.anchor_left = 0.5
    toast_label.anchor_top = 1
    toast_label.anchor_right = 0.5
    toast_label.anchor_bottom = 1
    toast_label.offset_left = -200
    toast_label.offset_top = -85
    toast_label.offset_right = 200
    toast_label.offset_bottom = -55
    toast_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    root.add_child(toast_label)

func _add_button(parent: Node, title: String, action: Callable):
    var button := Button.new()
    button.text = title
    button.custom_minimum_size = Vector2(160,48)
    button.pressed.connect(action)
    parent.add_child(button)

func _input(event):
    if event is InputEventScreenDrag and event.position.x > get_viewport().get_visible_rect().size.x * 0.42:
        camera_pivot.rotation.y -= event.relative.x * 0.006
        camera.rotation.x = clampf(camera.rotation.x - event.relative.y * 0.003, deg_to_rad(-35), deg_to_rad(8))
    elif event is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
        camera_pivot.rotation.y -= event.relative.x * 0.006

func _process(_delta):
    if not dialog_panel or not is_instance_valid(dialog_panel): return
    if Input.is_action_just_pressed("ui_cancel"):
        _close_dialog()
        phone_panel.visible = false
    if move_vector.length() < 0.08 and Input.is_key_pressed(KEY_W): move_vector.y = -1
    if move_vector.length() < 0.08 and Input.is_key_pressed(KEY_S): move_vector.y = 1
    if move_vector.length() < 0.08 and Input.is_key_pressed(KEY_A): move_vector.x = -1
    if move_vector.length() < 0.08 and Input.is_key_pressed(KEY_D): move_vector.x = 1
    if Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
        camera_pivot.rotation.y -= Input.get_last_mouse_velocity().x * 0.002

func _physics_process(delta):
    if is_paused or dialog_panel.visible or phone_panel.visible:
        player.velocity.x = move_toward(player.velocity.x,0,18*delta)
        player.velocity.z = move_toward(player.velocity.z,0,18*delta)
        player.move_and_slide()
        return
    var direction := Vector3(move_vector.x,0,move_vector.y)
    direction = camera.global_transform.basis * direction
    direction.y = 0
    direction = direction.normalized()
    var speed := 7.0 if is_running else 4.0
    player.velocity.x = direction.x * speed
    player.velocity.z = direction.z * speed
    if not player.is_on_floor():
        player.velocity.y -= 20.0*delta
    elif jump_requested:
        player.velocity.y = 6.5
        jump_requested = false
    player.move_and_slide()
    if direction.length() > 0.1:
        player.rotation.y = lerp_angle(player.rotation.y,atan2(direction.x,direction.z),delta*9)
    camera_pivot.rotation.y = lerp_angle(camera_pivot.rotation.y,0.0,delta*0.25)

func _nearest_npc() -> int:
    var best := -1
    var distance := 3.8
    for i in npc_nodes.size():
        var d := player.global_position.distance_to(npc_nodes[i].global_position)
        if d < distance:
            distance = d
            best = i
    return best

func _interact():
    var idx := _nearest_npc()
    if idx >= 0:
        _open_npc(idx)
    else:
        _toast("Подойди ближе к персонажу")

func _open_npc(idx: int):
    active_npc = idx
    dialog_text.text = NPCS[idx].name + "\n" + NPCS[idx].line
    affinity_label.text = "СИМПАТИЯ: "+str(affinities[idx])+"/100"
    dialog_panel.visible = true
    phone_panel.visible = false

func _talk_hello():
    _change_affinity(3,"Рад знакомству!")
func _talk_flirt():
    _change_affinity(7,"Ты умеешь поднять настроение.")
func _change_affinity(amount: int, reply: String):
    if active_npc < 0: return
    affinities[active_npc] = mini(100,affinities[active_npc]+amount)
    dialog_text.text = NPCS[active_npc].name+"\n"+reply
    affinity_label.text = "СИМПАТИЯ: "+str(affinities[active_npc])+"/100"
    _save_game()

func _invite():
    if active_npc < 0: return
    if affinities[active_npc] < 10:
        _toast("Нужно больше симпатии — поговори ещё")
        return
    if cash < 50:
        _toast("Для встречи нужно $50")
        return
    cash -= 50
    affinities[active_npc] = mini(100,affinities[active_npc]+5)
    dialog_text.text = "Встреча назначена!\nВы договорились увидеться в NEON CLUB."
    affinity_label.text = "СИМПАТИЯ: "+str(affinities[active_npc])+"/100"
    _refresh_hud()
    _save_game()
    _toast("Встреча назначена  ·  −$50")

func _close_dialog():
    dialog_panel.visible = false
    active_npc = -1

func _toggle_run():
    is_running = not is_running
    _toast("Бег включён" if is_running else "Обычная скорость")

func _toggle_phone():
    phone_panel.visible = not phone_panel.visible
    dialog_panel.visible = false

func _pause_game():
    is_paused = not is_paused
    _toast("Пауза" if is_paused else "Игра продолжается")

func _refresh_hud():
    wallet_label.text = "$ "+str(cash)

func _toast(message: String):
    toast_label.text = message
    await get_tree().create_timer(2.2).timeout
    if is_instance_valid(toast_label): toast_label.text = ""

func _save_game():
    var cfg := ConfigFile.new()
    cfg.set_value("player","cash",cash)
    cfg.set_value("player","affinities",affinities)
    cfg.save(save_path)
    _cloud_save()

func _setup_cloud_sync():
    if not OS.has_feature("web"):
        return
    cloud_init_data = str(JavaScriptBridge.eval("window.Telegram?.WebApp?.initData || ''", true))
    cloud_api_origin = str(JavaScriptBridge.eval("window.location.origin", true))
    if cloud_init_data.is_empty() or cloud_api_origin.is_empty():
        _toast("Telegram не обнаружен — локальное сохранение")
        return
    cloud_auth_request = HTTPRequest.new()
    cloud_save_request = HTTPRequest.new()
    add_child(cloud_auth_request)
    add_child(cloud_save_request)
    cloud_auth_request.request_completed.connect(_on_cloud_auth_completed)
    var headers := PackedStringArray(["Content-Type: application/json"])
    var body := JSON.stringify({"initData": cloud_init_data})
    var err := cloud_auth_request.request(cloud_api_origin + "/api/auth", headers, HTTPClient.METHOD_POST, body)
    if err != OK:
        _toast("Не удалось подключиться к облаку")

func _on_cloud_auth_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray):
    if result != HTTPRequest.RESULT_SUCCESS or response_code != 200:
        _toast("Облачный профиль недоступен — локальное сохранение")
        return
    var parsed = JSON.parse_string(body.get_string_from_utf8())
    if typeof(parsed) != TYPE_DICTIONARY or not parsed.has("player"):
        return
    var profile: Dictionary = parsed.player
    cash = int(profile.get("cash", cash))
    var saved_affinities = profile.get("affinities", affinities)
    if saved_affinities is Array and saved_affinities.size() == NPCS.size():
        affinities = saved_affinities
    cloud_ready = true
    _refresh_hud()
    _save_local_only()
    _toast("Облачное сохранение подключено")

func _save_local_only():
    var cfg := ConfigFile.new()
    cfg.set_value("player","cash",cash)
    cfg.set_value("player","affinities",affinities)
    cfg.save(save_path)

func _cloud_save():
    if not cloud_ready or not is_instance_valid(cloud_save_request):
        return
    var payload := {"initData":cloud_init_data,"cash":cash,"affinities":affinities}
    var headers := PackedStringArray(["Content-Type: application/json"])
    cloud_save_request.request(cloud_api_origin + "/api/save", headers, HTTPClient.METHOD_POST, JSON.stringify(payload))

func _load_save():
    var cfg := ConfigFile.new()
    if cfg.load(save_path) == OK:
        cash = int(cfg.get_value("player","cash",1250))
        affinities = cfg.get_value("player","affinities",[0,0,0,0,0])

class TouchPad extends Control:
    signal input_changed(value: Vector2)
    var active := false
    var origin := Vector2.ZERO
    var current := Vector2.ZERO
    func _ready():
        custom_minimum_size = Vector2(180,180)
        mouse_filter = Control.MOUSE_FILTER_STOP
    func _gui_input(event):
        if event is InputEventScreenTouch:
            active = event.pressed
            if active:
                origin = event.position
                current = origin
            else:
                input_changed.emit(Vector2.ZERO)
            queue_redraw()
        elif event is InputEventScreenDrag and active:
            current = event.position
            var v := (current-origin)/Vector2(65,65)
            input_changed.emit(Vector2(clampf(v.x,-1,1),clampf(v.y,-1,1)))
            queue_redraw()
        elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
            active = event.pressed
            if active: origin = event.position
            else: input_changed.emit(Vector2.ZERO)
            queue_redraw()
        elif event is InputEventMouseMotion and active:
            var v := (event.position-origin)/Vector2(65,65)
            input_changed.emit(Vector2(clampf(v.x,-1,1),clampf(v.y,-1,1)))
            queue_redraw()
    func _draw():
        var center := size/2
        draw_circle(center,75,Color(0.05,0.08,0.14,0.45))
        draw_arc(center,75,0,TAU,48,Color(0.4,0.7,1,0.7),3)
        var knob := center
        if active: knob += (current-origin).limit_length(48)
        draw_circle(knob,29,Color(0.2,0.65,1,0.75))
