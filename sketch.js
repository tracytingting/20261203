
/* global THREE, p5, HospitalScene */

new p5(p => {

  let world, camera, renderer, canvas;
  let player, flashlight, dangerLight;
  let arrow, marker, exitPortal;

  let azimuth = Math.PI / 4;
  let pitch = 45;
  let viewSize = 20;

  let dragging = false;
  let mouseX = 0;
  let follow = true;

  let time = 0;
  let last = 0;

  let level = 0;
  let power = 60;
  let collected = 0;

  let quizOpen = false;
  let finished = false;
  let flashlightOn = true;
  let effect = null;

  let retryUntil = 0;
  let noticeUntil = 0;

  let hud, quiz, prompt, notice, overlay;
  let questions = [];
  let lights = [];
  let barriers = [];
  let particles = [];
  let toys = [];
  let memoryTiles = [];

  const keys = {};
  const inventory = [];

  const target = new THREE.Vector3(-10, 1, 2);

  const fixedPositions = [
    [0, 0.05, 2.5],
    [-10, 0.05, 3.4],
    [11.4, 0.05, 3.4]
  ];

  // ===================================
  // 01. 五個關卡資料
  // ===================================

  function createQuestions() {

    questions = [

      {
        name: "午夜護士",
        title: "第一關｜消失的時間",
        question:
          "午夜十二點距離凌晨三點還有多少分鐘？",
        options: [
          "120 分鐘",
          "180 分鐘",
          "240 分鐘",
          "360 分鐘"
        ],
        answer: 1,
        reward: "醫院通行證",
        target: world.actors[1].root,
        color: 0xffd27a,
        position: [-10, 3, 0]
      },

      {
        name: "狗屁",
        title: "第二關｜被遺忘的病房",
        question:
          "仔細觀察走廊，這裡一共有幾扇病房門？",
        options: [
          "兩扇",
          "四扇",
          "三扇",
          "五扇"
        ],
        answer: 2,
        reward: "病房鑰匙",
        target: world.actors[0].root,
        color: 0x91ffb3,
        position: [0, 3, 0]
      },

      {
        name: "小布",
        title: "第三關｜消失的玩偶",
        question:
          "幫小布找回三隻失蹤的玩偶。",
        reward: "密碼紙條：3 → 6 → 9",
        target: world.actors[2].root,
        color: 0x79c8ff,
        position: [10, 3, 0]
      },

      {
        name: "古井",
        title: "第四關｜古井封印",
        question:
          "記住四個符號的順序，解除古井的詛咒。",
        reward: "逃生鑰匙",
        target: world.well,
        color: 0x5dffb1,
        position: [7.2, 2, 2.7]
      },

      {
        name: "逃生出口",
        title: "第五關｜黎明前的逃亡",
        question:
          "使用小布給你的密碼紙條，輸入三位數密碼。",
        reward: "自由",
        target: world.exit,
        color: 0xffe4a0,
        position: [11.3, 3, -3.3]
      }
    ];

    lights = questions.map(q => {

      const light = new THREE.PointLight(
        q.color, 0, 13, 1.5
      );

      light.position.set(...q.position);

      world.scene.add(light);

      return light;
    });
  }

  // ===================================
  // 02. 玩家手電筒
  // ===================================

  function createFlashlight() {

    const arm = player.arms[1];

    const torch = world.cyl(
      arm, 0, -0.51, 0.12,
      0.09, 0.07, 0.3,
      world.mat(0x11151a)
    );

    torch.rotation.x = Math.PI / 2;

    flashlight = new THREE.SpotLight(
      0xffefbf,
      32,
      16,
      Math.PI / 6,
      0.65,
      1.4
    );

    flashlight.position.set(
      0.32, 1.1, 0.55
    );

    player.root.add(flashlight);

    flashlight.target = world.group(
      player.root, 0, 0.2, 8
    );

    dangerLight = new THREE.PointLight(
      0xff2028, 0, 12, 1.5
    );

    dangerLight.position.set(0, 2.5, 0);

    player.root.add(dangerLight);
  }

  // ===================================
  // 03. 橋梁封印
  // ===================================

  function createBarriers() {

    for (const x of [-5, 5]) {

      const g = world.group(
        world.scene, x, 0, 0
      );

      world.box(
        g, 0, 1.25, 0,
        0.08, 2.5, 2,

        new THREE.MeshBasicMaterial({
          color: 0xff303b,
          transparent: true,
          opacity: 0.28,
          depthWrite: false
        })
      );

      for (let i = 0; i < 8; i++) {

        world.box(
          g, 0,
          0.25 + i * 0.29,
          0,
          0.1, 0.025, 2,

          new THREE.MeshBasicMaterial({
            color: 0xff4550
          })
        );
      }

      barriers.push(g);
    }
  }

  // ===================================
  // 04. 發光任務箭頭
  // ===================================

  function createNavigation() {

    arrow = new THREE.Group();

    const material =
      new THREE.MeshBasicMaterial({
        color: 0xe8ff96,
        transparent: true,
        opacity: 0.85
      });

    // 箭頭尾部

    world.box(
      arrow, 0, 0, -0.25,
      0.18, 0.045, 0.7,
      material
    );

    // 箭頭前端

    const shape = new THREE.Shape();

    shape.moveTo(-0.4, 0);
    shape.lineTo(0.4, 0);
    shape.lineTo(0, 0.7);
    shape.closePath();

    const tip = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshBasicMaterial({
        color: 0xe8ff96,
        side: THREE.DoubleSide
      })
    );

    tip.rotation.x = Math.PI / 2;

    // 將箭頭指向正 Z 軸
    tip.scale.y = -1;

    tip.position.y = 0.03;

    arrow.add(tip);

    world.scene.add(arrow);

    // 任務目標光圈

    marker = new THREE.Mesh(
      new THREE.RingGeometry(
        0.85, 1.0, 40
      ),

      new THREE.MeshBasicMaterial({
        color: 0xf7de80,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );

    marker.rotation.x = -Math.PI / 2;

    world.scene.add(marker);
  }

  // ===================================
  // 05. 第三關：三隻隱藏玩偶
  // ===================================

  function createToys() {

    const positions = [
      [6.2, 0, 1.4],
      [9.5, 0, 3.7],
      [12.0, 0, -0.5]
    ];

    positions.forEach((pos, i) => {

      const g = world.group(
        world.scene, ...pos
      );

      const brown = world.mat(
        0xa77945
      );

      const black = world.mat(
        0x15191c
      );

      // 玩偶身體

      world.ball(
        g, 0, 0.25, 0,
        0.19, brown
      );

      // 玩偶頭部

      world.ball(
        g, 0, 0.55, 0,
        0.17, brown
      );

      // 耳朵及手腳

      for (const s of [-1, 1]) {

        world.ball(
          g, s * 0.13, 0.68, 0,
          0.075, brown
        );

        world.ball(
          g, s * 0.2, 0.29, 0,
          0.08, brown
        );

        world.ball(
          g, s * 0.1, 0.09, 0,
          0.08, brown
        );

        world.ball(
          g, s * 0.06, 0.57, 0.15,
          0.025, black
        );
      }

      const ring = new THREE.Mesh(

        new THREE.RingGeometry(
          0.36, 0.46, 24
        ),

        new THREE.MeshBasicMaterial({
          color: 0xffd46b,
          side: THREE.DoubleSide
        })
      );

      ring.rotation.x = -Math.PI / 2;

      ring.position.y = 0.08;

      g.add(ring);

      const glow = new THREE.PointLight(
        0xffc65d, 5, 3, 2
      );

      glow.position.set(0, 0.6, 0);

      g.add(glow);

      g.visible = false;

      toys.push({
        root: g,
        found: false,
        id: i
      });
    });
  }

  // ===================================
  // 06. 第四關：古井封印符號
  // ===================================

  function createMemoryTiles() {

    const colors = [
      0xe77878,
      0x80bbff,
      0x90ed9c,
      0xf5ce75
    ];

    const positions = [
      [6.0, 0.12, 2.0],
      [8.4, 0.12, 2.0],
      [6.0, 0.12, 3.7],
      [8.4, 0.12, 3.7]
    ];

    positions.forEach((pos, i) => {

      const tile = world.box(

        world.scene,

        ...pos,

        0.65, 0.08, 0.65,

        new THREE.MeshBasicMaterial({
          color: colors[i],
          transparent: true,
          opacity: 0.7
        })
      );

      tile.visible = false;

      memoryTiles.push(tile);
    });
  }

  // ===================================
  // 07. 最後的逃生光門
  // ===================================

  function createExitPortal() {

    exitPortal = world.group(
      world.scene, 11.3, 0, -3.45
    );

    const gold = new THREE.MeshBasicMaterial({
      color: 0xffe8ac,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });

    world.box(
      exitPortal, 0, 1.25, 0,
      1.25, 2.5, 0.08, gold
    );

    const light = new THREE.PointLight(
      0xffddb0, 45, 10, 1.5
    );

    light.position.set(0, 1.5, 0.5);

    exitPortal.add(light);

    exitPortal.visible = false;
  }

  // ===================================
  // 08. 遊戲介面
  // ===================================

  function element(id) {

    const div =
      document.createElement("div");

    div.id = id;

    document.body.appendChild(div);

    return div;
  }

  function createUI() {

    hud = element("gameHUD");
    quiz = element("quizPanel");
    prompt = element("interactionPrompt");
    notice = element("gameNotice");
    overlay = element("horrorOverlay");

    const style =
      document.createElement("style");

    style.textContent = `

      #gameHUD {
        position: fixed;
        right: 16px;
        top: 16px;
        width: min(260px, 38vw);
        z-index: 5;
        padding: 18px;
        background: rgba(9,16,20,.88);
        color: #e0e9df;
        border-top: 2px solid #95b69c;
        pointer-events: none;
      }

      .stage-list {
        display: grid;
        gap: 5px;
        margin: 12px 0;
        font-size: 12px;
      }

      .stage-row {
        padding: 7px 8px;
        background: #263237;
        border-left: 3px solid #52615b;
      }

      .stage-row.done {
        color: #a8deb1;
        border-color: #8ddba2;
      }

      .stage-row.active {
        color: #ffe5a3;
        border-color: #e1c06d;
      }

      #quizPanel,
      #endingPanel {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 30;
        align-items: center;
        justify-content: center;
        background: rgba(0,0,0,.55);
      }

      .quiz-card,
      .ending-card {
        width: min(540px, 90vw);
        max-height: 85vh;
        overflow-y: auto;
        padding: 25px;
        background: #172326;
        border-top: 3px solid #a6bd91;
        color: #edf0e9;
      }

      .quiz-option {
        display: block;
        width: 100%;
        padding: 13px;
        margin: 8px 0;
        background: #293b3e;
        color: white;
        border: 1px solid #637d73;
        cursor: pointer;
        font-size: 16px;
      }

      .quiz-option:hover {
        background: #476255;
      }

      .memory-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        margin: 20px 0;
      }

      .memory-button {
        height: 85px;
        font-size: 38px;
        background: #283638;
        border: 1px solid #657973;
        border-radius: 8px;
        cursor: pointer;
      }

      .memory-sequence {
        font-size: 36px;
        letter-spacing: 10px;
        text-align: center;
        margin: 18px 0;
      }

      .code-input {
        display: block;
        width: 100%;
        padding: 15px;
        margin: 18px 0;
        font-size: 32px;
        letter-spacing: 15px;
        text-align: center;
        color: #e1edb0;
        background: #10191b;
        border: 1px solid #839b85;
      }

      #interactionPrompt {
        display: none;
        position: fixed;
        bottom: 8%;
        left: 50%;
        transform: translateX(-50%);
        padding: 12px 22px;
        background: #0e191de8;
        color: #fff;
        border: 1px solid #a9be8d;
        z-index: 8;
        pointer-events: none;
      }

      #gameNotice {
        display: none;
        position: fixed;
        top: 8%;
        left: 50%;
        transform: translateX(-50%);
        max-width: 65vw;
        padding: 15px 22px;
        background: #152422ee;
        color: #e1eecb;
        z-index: 15;
        text-align: center;
        pointer-events: none;
      }

      #horrorOverlay {
        position: fixed;
        inset: 0;
        z-index: 10;
        opacity: 0;
        pointer-events: none;
      }

      .power-track {
        height: 9px;
        background: #344044;
      }

      #powerBar {
        height: 100%;
      }

      .mission {
        font-size: 13px;
        color: #ffe1a0;
        line-height: 1.7;
      }
    `;

    document.head.appendChild(style);

    updateHUD();
  }

  function updateHUD() {

    const names = [
      "午夜護士",
      "狗屁",
      "尋找小布的玩偶",
      "古井封印",
      "逃生出口"
    ];

    const mission = [

      "前往接待大廳，尋找午夜護士。",

      "第一座橋已開啟！沿箭頭前往狗屁所在的走廊。",

      collected < 3
        ? "尋找發光玩偶：" + collected + " / 3"
        : "已找到所有玩偶，現在去找小布。",

      "靠近古井，完成符號記憶挑戰。",

      "前往逃生出口，輸入密碼。"
    ];

    hud.innerHTML = `

      <div style="
        font-size:11px;
        letter-spacing:3px;
        color:#a5b8af;
      ">
        MIDNIGHT WARD 2.0
      </div>

      <h3>關卡進度 ${level} / 5</h3>

      <div class="stage-list">

        ${names.map((name, i) => `

          <div class="stage-row
            ${
              i < level ? "done" :
              i === level ? "active" : ""
            }">

            ${
              i < level ? "✓" :
              i === level ? "▶" : "🔒"
            }

            ${i + 1}．${name}

          </div>

        `).join("")}

      </div>

      <div>
        剩餘電力：${power}%
      </div>

      <div class="power-track">

        <div id="powerBar"
          style="
            width:${power}%;
            background:${
              power <= 20
                ? "#c44747"
                : "#9acbab"
            };
          ">
        </div>

      </div>

      <p class="mission">

        ${
          level < 5
            ? mission[level]
            : "五道封印全部解除！"
        }

      </p>

      <small>
        道具：${
          inventory.length
            ? inventory.join("、")
            : "尚未取得"
        }
      </small>
    `;
  }

  function message(text, duration = 4) {

    notice.textContent = text;

    notice.style.display = "block";

    noticeUntil = time + duration;
  }

  // ===================================
  // 09. 防止角色掉進水中
  // ===================================

  const obstacles = [

    // 第一平台

    [-10.6, -2.6, 1.65, 0.51],
    [-12.3, 2.3, 1.05, 0.35],
    [-8.2, 1.7, 0.65, 0.65],
    [-13.45, -1.3, 0.25, 0.25],
    [-6.55, 2.9, 0.2, 0.2],

    // 第二平台

    [-3.9, -2.7, 0.11, 1.1],

    // 第三平台

    [7.6, -1.3, 0.56, 1.05],
    [10.1, -1.3, 0.56, 1.05],
    [9.1, 0.15, 0.35, 0.35],
    [13.2, -2.8, 0.55, 0.3],
    [12.7, 1.65, 0.7, 0.38],
    [7.2, 2.7, 0.9, 0.9]
  ];

  function canWalk(x, z) {

    const onPlatform =
      [-10, 0, 10].some(cx =>

        Math.abs(x - cx) <= 4.38 &&
        z >= -3.5 &&
        z <= 4.38
      );

    // 放寬兩座橋梁的可移動範圍

    const onBridge = (

      (
        x >= -5.7 &&
        x <= -4.3
      ) ||

      (
        x >= 4.3 &&
        x <= 5.7
      )

    ) && Math.abs(z) <= 0.94;

    if (!onPlatform && !onBridge) {

      return false;
    }

    // 第一關答對才能過第一座橋

    if (level < 1 && x > -5.25) {

      return false;
    }

    // 第二關答對才能過第二座橋

    if (level < 2 && x > 4.75) {

      return false;
    }

    for (const [ox, oz, w, d] of obstacles) {

      if (
        Math.abs(x - ox) < w + 0.18 &&
        Math.abs(z - oz) < d + 0.18
      ) {

        return false;
      }
    }

    return true;
  }

  // ===================================
  // 10. 鍵盤操作及走路動畫
  // ===================================

  function updatePlayer(dt) {

    let x = 0;
    let z = 0;

    if (
      !quizOpen &&
      !finished &&
      !effect
    ) {

      if (keys.arrowleft || keys.a) x--;

      if (keys.arrowright || keys.d) x++;

      if (keys.arrowup || keys.w) z--;

      if (keys.arrowdown || keys.s) z++;
    }

    const forward =
      new THREE.Vector3();

    camera.getWorldDirection(forward);

    forward.y = 0;

    forward.normalize();

    const right = new THREE.Vector3(
      -forward.z, 0, forward.x
    );

    const direction = right
      .multiplyScalar(x)
      .add(
        forward.multiplyScalar(-z)
      );

    const root = player.root;

    let moving = false;

    if (direction.lengthSq() > 0) {

      direction.normalize();

      const speed = keys.shift ? 4.2 : 2.8;

      const oldX = root.position.x;
      const oldZ = root.position.z;

      const nx =
        oldX + direction.x * speed * dt;

      const nz =
        oldZ + direction.z * speed * dt;

      // 分別檢查 X、Z 軸
      // 避免撞到家具就完全卡住

      if (canWalk(nx, oldZ)) {

        root.position.x = nx;
      }

      if (canWalk(root.position.x, nz)) {

        root.position.z = nz;
      }

      moving =

        Math.abs(root.position.x - oldX) +

        Math.abs(root.position.z - oldZ)

        > 0.00001;

      world.face(
        player,
        root.position.x + direction.x,
        root.position.z + direction.z,
        dt
      );
    }

    player.frequency =
      keys.shift ? 14 : 8;

    world.walk(player, moving, dt);

    player.arms[1].rotation.x = -0.75;

    const xx = root.position.x;

    root.position.y = (

      (
        xx > -5.5 &&
        xx < -4.5
      ) ||

      (
        xx > 4.5 &&
        xx < 5.5
      )

    ) ? 0.02 : 0.05;

    flashlight.visible =

      flashlightOn &&
      power > 0 &&

      !(
        effect &&
        !effect.correct &&
        effect.stage === 3
      );

    flashlight.intensity =
      15 + power * 0.2;
  }

  // ===================================
  // 11. 固定目前任務角色的位置
  // ===================================

  function stabilizeActors(dt) {

    world.actors.forEach((a, i) => {

      const isCurrent =

        level < 5 &&

        questions[level].target === a.root;

      // 等待挑戰的角色停止巡邏

      if (isCurrent) {

        a.root.position.set(
          ...fixedPositions[i]
        );

        world.walk(a, false, dt);

        world.face(
          a,
          player.root.position.x,
          player.root.position.z,
          dt
        );
      }

      // 尚未完成的角色保持可見

      if (!effect) {

        a.root.visible = true;
      }
    });
  }

  // ===================================
  // 12. 尋找下一個任務目標
  // ===================================

  function getMissionTarget() {

    if (level >= 5 || finished) {

      return null;
    }

    // 第三關優先尋找未取得的玩偶

    if (level === 2 && collected < 3) {

      let nearest = null;
      let best = Infinity;

      for (const toy of toys) {

        if (toy.found) continue;

        const d =
          toy.root.position.distanceTo(
            player.root.position
          );

        if (d < best) {

          best = d;
          nearest = toy.root;
        }
      }

      return nearest;
    }

    return questions[level].target;
  }

  function missionPosition() {

    const object = getMissionTarget();

    if (!object) return null;

    const pos = new THREE.Vector3();

    object.getWorldPosition(pos);

    return pos;
  }

  // ===================================
  // 13. 跨橋方向導航
  // ===================================

  function navigationWaypoint(destination) {

    const root = player.root.position;

    // 前往第二平台

    if (
      root.x < -4.4 &&
      destination.x >= -4.4
    ) {

      // 先走到橋梁中央

      if (Math.abs(root.z) > 0.4) {

        return new THREE.Vector3(
          root.x, 0, 0
        );
      }

      return new THREE.Vector3(
        -4.0, 0, 0
      );
    }

    // 前往第三平台

    if (
      root.x < 5.6 &&
      destination.x >= 5.6
    ) {

      if (Math.abs(root.z) > 0.4) {

        return new THREE.Vector3(
          root.x, 0, 0
        );
      }

      return new THREE.Vector3(
        6.1, 0, 0
      );
    }

    // 返回前一座平台時，也指向橋梁

    if (
      root.x > 4.4 &&
      destination.x <= 4.4
    ) {

      if (Math.abs(root.z) > 0.4) {

        return new THREE.Vector3(
          root.x, 0, 0
        );
      }

      return new THREE.Vector3(
        4.0, 0, 0
      );
    }

    if (
      root.x > -5.6 &&
      destination.x <= -5.6
    ) {

      if (Math.abs(root.z) > 0.4) {

        return new THREE.Vector3(
          root.x, 0, 0
        );
      }

      return new THREE.Vector3(
        -6.1, 0, 0
      );
    }

    return destination;
  }

  function updateNavigation() {

    const destination = missionPosition();

    if (!destination || quizOpen || effect) {

      arrow.visible = false;
      marker.visible = false;

      return;
    }

    arrow.visible = true;
    marker.visible = true;

    const root = player.root.position;

    const waypoint =
      navigationWaypoint(destination);

    const dx = waypoint.x - root.x;
    const dz = waypoint.z - root.z;

    arrow.rotation.y =
      Math.atan2(dx, dz);

    arrow.position.set(

      root.x,

      0.15 + Math.sin(time * 3) * 0.035,

      root.z
    );

    marker.position.set(

      destination.x,

      0.09,

      destination.z
    );

    marker.material.opacity =

      0.55 + Math.sin(time * 2) * 0.2;
  }

  // ===================================
  // 14. 蒐集玩偶
  // ===================================

  function updateToys() {

    toys.forEach(toy => {

      toy.root.visible =
        level === 2 && !toy.found;

      if (
        !toy.root.visible ||
        quizOpen ||
        effect ||
        finished
      ) return;

      toy.root.rotation.y =
        time * 1.5;

      toy.root.position.y =
        0.05 +
        Math.sin(time * 2 + toy.id) * 0.04;

      const d = Math.hypot(

        player.root.position.x -
          toy.root.position.x,

        player.root.position.z -
          toy.root.position.z
      );

      // 靠近玩偶自動取得

      if (d < 1.05) {

        toy.found = true;

        toy.root.visible = false;

        collected++;

        spawnParticles(
          toy.root.position,
          0xffd777,
          25
        );

        updateHUD();

        if (collected === 3) {

          message(
            "三隻玩偶全部找到了！現在去找小布。"
          );

        } else {

          message(
            "找到失蹤玩偶！" +
            collected + " / 3"
          );
        }
      }
    });
  }

  // ===================================
  // 15. 自動觸發下一關
  // ===================================

  function nearQuestion() {

    if (

      level >= 5 ||
      finished ||
      quizOpen ||
      effect ||
      time < retryUntil

    ) {

      return false;
    }

    // 玩偶尚未找完，不能提前通關

    if (level === 2 && collected < 3) {

      return false;
    }

    const pos = missionPosition();

    if (!pos) return false;

    return Math.hypot(

      player.root.position.x - pos.x,

      player.root.position.z - pos.z

    ) < 2.0;
  }

  function updateInteraction() {

    if (quizOpen || finished || effect) {

      prompt.style.display = "none";

      return;
    }

    if (nearQuestion()) {

      // 自動跳出考題
      openQuiz();

      return;
    }

    const pos = missionPosition();

    if (!pos) {

      prompt.style.display = "none";

      return;
    }

    const distance = Math.hypot(

      player.root.position.x - pos.x,

      player.root.position.z - pos.z
    );

    prompt.style.display = "block";

    prompt.textContent =

      "沿發光箭頭前進｜距離任務 " +

      distance.toFixed(1);
  }

  // ===================================
  // 16. 建立考題視窗
  // ===================================

  function openQuiz() {

    if (!nearQuestion()) return;

    quizOpen = true;

    Object.keys(keys).forEach(k => {

      keys[k] = false;
    });

    const q = questions[level];

    quiz.innerHTML = `

      <div class="quiz-card">

        <div class="quiz-chapter">

          CHAPTER ${level + 1} / 5

        </div>

        <h2>${q.title}</h2>

        <p class="quiz-speaker">

          ${q.name}：
          「完成我的考驗，才能繼續……」

        </p>

        <p class="quiz-question">

          ${q.question}

        </p>

        <div id="quizContent"></div>

        <button id="closeQuiz"
          class="quiz-option">

          暫時離開

        </button>

      </div>
    `;

    quiz.style.display = "flex";

    prompt.style.display = "none";

    document.getElementById("closeQuiz")
      .onclick = () => {

        closeQuiz();

        retryUntil = time + 4;
      };

    // 第一、二關：四選一

    if (level === 0 || level === 1) {

      createChoiceQuiz(q);
    }

    // 第三關：交還玩偶

    if (level === 2) {

      createToyQuiz();
    }

    // 第四關：記憶遊戲

    if (level === 3) {

      createMemoryQuiz();
    }

    // 第五關：輸入密碼

    if (level === 4) {

      createPasswordQuiz();
    }
  }

  function closeQuiz() {

    quizOpen = false;

    quiz.style.display = "none";

    Object.keys(keys).forEach(k => {

      keys[k] = false;
    });
  }

  // ===================================
  // 17. 四選一考題
  // ===================================

  function createChoiceQuiz(q) {

    const content =
      document.getElementById("quizContent");

    q.options.forEach((option, i) => {

      const btn =
        document.createElement("button");

      btn.className = "quiz-option";

      btn.textContent =

        ["A", "B", "C", "D"][i] +

        "．" + option;

      btn.onclick = () => {

        if (!quizOpen) return;

        finishQuestion(i === q.answer);
      };

      content.appendChild(btn);
    });
  }

  // ===================================
  // 18. 第三關：小布的玩偶
  // ===================================

  function createToyQuiz() {

    const content =
      document.getElementById("quizContent");

    content.innerHTML = `

      <p style="
        font-size:32px;
        text-align:center;
      ">

        🧸 🧸 🧸

      </p>

      <p>
        小布：「謝謝你幫我找回玩偶。
        我有一個秘密要告訴你……」
      </p>

      <p>
        如果三隻玩偶各有兩隻耳朵，
        一共有幾隻耳朵？
      </p>
    `;

    ["4 隻", "5 隻", "6 隻", "8 隻"]
      .forEach((option, i) => {

        const btn =
          document.createElement("button");

        btn.className = "quiz-option";

        btn.textContent = option;

        btn.onclick = () => {

          finishQuestion(i === 2);
        };

        content.appendChild(btn);
      });
  }

  // ===================================
  // 19. 第四關：古井記憶遊戲
  // ===================================

  function createMemoryQuiz() {

    const content =
      document.getElementById("quizContent");

    const symbols = [
      "◆", "●", "▲", "✦"
    ];

    const colors = [
      "#e77878",
      "#80bbff",
      "#90ed9c",
      "#f5ce75"
    ];

    // 每次挑戰隨機排序

    const sequence = [0, 1, 2, 3];

    for (
      let i = sequence.length - 1;
      i > 0;
      i--
    ) {

      const j =
        Math.floor(Math.random() * (i + 1));

      [sequence[i], sequence[j]] =

        [sequence[j], sequence[i]];
    }

    let progress = 0;

    content.innerHTML = `

      <p>
        記住下方四個符號的順序。
      </p>

      <div class="memory-sequence">

        ${sequence.map(n => `

          <span style="color:${colors[n]}">

            ${symbols[n]}

          </span>

        `).join("")}

      </div>

      <button id="memoryStart"
        class="quiz-option">

        記住了，開始挑戰

      </button>
    `;

    document.getElementById("memoryStart")
      .onclick = () => {

        content.innerHTML = `

          <p id="memoryProgress">

            已輸入：0 / 4

          </p>

          <div class="memory-grid">

            ${symbols.map((symbol, i) => `

              <button

                class="memory-button"

                data-symbol="${i}"

                style="color:${colors[i]}">

                ${symbol}

              </button>

            `).join("")}

          </div>
        `;

        content.querySelectorAll(
          ".memory-button"
        ).forEach(btn => {

          btn.onclick = () => {

            if (!quizOpen) return;

            const value = Number(
              btn.dataset.symbol
            );

            // 順序錯誤

            if (value !== sequence[progress]) {

              finishQuestion(false);

              return;
            }

            progress++;

            btn.style.background =
              "#55766b";

            document.getElementById(
              "memoryProgress"
            ).textContent =

              "已輸入：" +
              progress +
              " / 4";

            if (progress === 4) {

              finishQuestion(true);
            }
          };
        });
      };
  }

  // ===================================
  // 20. 第五關：密碼鎖
  // ===================================

  function createPasswordQuiz() {

    const content =
      document.getElementById("quizContent");

    content.innerHTML = `

      <p>
        小布留下的紙條寫著：
      </p>

      <p>
        第一個數字是 3，
        第二個是第一個的兩倍，
        第三個是前兩個的總和。
      </p>

      <input

        id="exitPassword"

        class="code-input"

        type="text"

        inputmode="numeric"

        maxlength="3"

        placeholder="---"

        autocomplete="off"

      >

      <button
        id="submitPassword"
        class="quiz-option">

        解鎖逃生出口

      </button>
    `;

    const input =
      document.getElementById("exitPassword");

    function submit() {

      if (!quizOpen) return;

      const value = input.value.trim();

      if (!/^\d{3}$/.test(value)) {

        message("請輸入三位數字。");

        return;
      }

      finishQuestion(value === "369");
    }

    document.getElementById(
      "submitPassword"
    ).onclick = submit;

    input.addEventListener(
      "keydown", e => {

        e.stopPropagation();

        if (e.key === "Enter") {

          submit();
        }

        if (e.key === "Escape") {

          closeQuiz();

          retryUntil = time + 4;
        }
      }
    );

    input.focus();
  }

  // ===================================
  // 21. 發光粒子特效
  // ===================================

  function spawnParticles(
    position, color, count = 70
  ) {

    for (let i = 0; i < count; i++) {

      const obj = new THREE.Mesh(

        new THREE.IcosahedronGeometry(
          0.065, 0
        ),

        new THREE.MeshBasicMaterial({
          color,
          transparent: true
        })
      );

      obj.position.copy(position);

      obj.position.y += 0.6;

      world.scene.add(obj);

      const a = Math.random() * Math.PI * 2;

      particles.push({

        obj,

        vx: Math.cos(a) *
          Math.random() * 1.5,

        vz: Math.sin(a) *
          Math.random() * 1.5,

        vy: 0.7 + Math.random() * 2,

        life: 3
      });
    }
  }

  function updateParticles(dt) {

    for (
      let i = particles.length - 1;
      i >= 0;
      i--
    ) {

      const a = particles[i];

      a.life -= dt;

      a.obj.position.x += a.vx * dt;

      a.obj.position.y += a.vy * dt;

      a.obj.position.z += a.vz * dt;

      a.obj.material.opacity =
        Math.max(0, a.life / 3);

      if (a.life <= 0) {

        world.scene.remove(a.obj);

        a.obj.geometry.dispose();

        a.obj.material.dispose();

        particles.splice(i, 1);
      }
    }
  }

  // ===================================
  // 22. 答題及關卡解鎖
  // ===================================

  function finishQuestion(correct) {

    if (!quizOpen || level >= 5) return;

    const stage = level;

    const q = questions[stage];

    closeQuiz();

    effect = {

      correct,

      stage,

      start: time,

      end: time + 3
    };

    if (correct) {

      power = Math.min(
        100, power + 20
      );

      inventory.push(q.reward);

      const pos = new THREE.Vector3();

      q.target.getWorldPosition(pos);

      spawnParticles(pos, q.color);

      // 正式進入下一個關卡

      level++;

      // 更新橋梁封印

      barriers[0].visible = level < 1;
      barriers[1].visible = level < 2;

      const messages = [

        "第一關完成！第一座橋已開啟，沿箭頭尋找狗屁。",

        "第二關完成！前往第三平台尋找三隻玩偶。",

        "第三關完成！你已取得密碼紙條 369。",

        "第四關完成！前往逃生出口輸入密碼。",

        "五道封印全部解除！黎明即將到來。"
      ];

      message(messages[stage], 6);

      if (stage === 2) {

        if (world.actors[2].toy) {

          world.actors[2].toy.visible =
            false;
        }
      }

    } else {

      power = Math.max(
        0, power - 20
      );

      const messages = [

        "護士正在凝視你……",

        "狗屁生氣了……",

        "小布不相信你的答案……",

        "封印順序錯誤，手電筒暫時失效！",

        "密碼錯誤，鬼怪正在甦醒……"
      ];

      message(
        messages[stage] +
        " 電力 -20%",
        4
      );
    }

    retryUntil = time + 4;

    updateHUD();
  }

  // ===================================
  // 23. 五關專屬燈光特效
  // ===================================

  function updateEffects(dt) {

    lights.forEach((light, i) => {

      light.intensity =
        i < level ? 38 : 0;
    });

    dangerLight.intensity = 0;

    overlay.style.opacity = "0";

    memoryTiles.forEach((tile, i) => {

      tile.visible =
        level === 3;

      tile.material.opacity =

        0.5 +
        Math.sin(time * 2 + i) * 0.2;
    });

    if (effect) {

      const elapsed =
        time - effect.start;

      const pulse =

        0.5 +
        Math.sin(elapsed * 4) * 0.5;

      if (effect.correct) {

        // 三秒持續明暗脈動

        lights[effect.stage].intensity =

          25 + pulse * 65;

        overlay.style.background =

          "radial-gradient(transparent,#a9eac2)";

        overlay.style.opacity =

          String(pulse * 0.14);

        // 第二關：狗屁消失

        if (effect.stage === 1) {

          world.actors[0].root.visible =
            false;
        }

        // 第四關：古井粒子升起

        if (
          effect.stage === 3 &&
          Math.random() < dt * 12
        ) {

          const pos = new THREE.Vector3();

          world.well.getWorldPosition(pos);

          spawnParticles(
            pos,
            0x8dffd0,
            3
          );
        }

        // 第五關：所有燈光亮起

        if (effect.stage === 4) {

          lights.forEach((light, i) => {

            light.intensity =

              35 +

              Math.sin(
                elapsed * 2 + i
              ) * 12;
          });

          exitPortal.visible = true;
        }

      } else {

        dangerLight.intensity =

          10 + pulse * 25;

        overlay.style.background =

          "radial-gradient(transparent,#a31826)";

        overlay.style.opacity =

          String(0.12 + pulse * 0.2);

        // 護士伸手

        if (effect.stage === 0) {

          const nurse = world.actors[1];

          nurse.arms.forEach(arm => {

            arm.rotation.x = -1.3;
          });

          world.face(
            nurse,
            player.root.position.x,
            player.root.position.z,
            dt
          );
        }

        // 狗屁歪頭

        if (effect.stage === 1) {

          world.actors[0].head.rotation.z =

            Math.sin(elapsed * 3) * 0.65;
        }

        // 小布消失

        if (effect.stage === 2) {

          world.actors[2].root.visible =
            false;
        }

        // 第五關鬼怪同時轉頭

        if (effect.stage === 4) {

          world.actors.forEach(a => {

            world.face(

              a,

              player.root.position.x,

              player.root.position.z,

              dt
            );
          });
        }
      }

      // 特效播放完畢

      if (time >= effect.end) {

        world.actors.forEach(a => {

          a.root.visible = true;
        });

        effect = null;

        if (level === 5) {

          showEnding(true);

        } else if (power <= 0) {

          showEnding(false);
        }
      }
    }

    // 通關後從深夜轉為黎明

    if (finished && level === 5) {

      world.scene.background.lerp(

        new THREE.Color(0xd6a58b),

        Math.min(1, dt * 0.5)
      );

      if (world.scene.fog) {

        world.scene.fog.color.copy(

          world.scene.background
        );
      }

      lights.forEach(light => {

        light.intensity = 50;
      });

      exitPortal.visible = true;
    }
  }

  // ===================================
  // 24. 遊戲結局
  // ===================================

  function showEnding(win) {

    if (finished) return;

    finished = true;

    const ending = element("endingPanel");

    ending.innerHTML = `

      <div class="ending-card">

        <h2 style="
          letter-spacing:5px;
          color:#f6dfa6;
        ">

          ${win ? "GAME CLEAR" : "GAME OVER"}

        </h2>

        <h1>

          ${
            win
              ? "黎明終於來了"
              : "你被困在午夜病棟"
          }

        </h1>

        <p>

          ${
            win
              ? "你成功解除五道詛咒，讓整座醫院重新亮起。"
              : "手電筒電力耗盡，黑暗吞噬了醫院。"
          }

        </p>

        <p>

          完成關卡：${level} / 5

        </p>

        <p>

          剩餘電力：${power}%

        </p>

        <button id="restartGame"
          class="quiz-option">

          重新開始遊戲

        </button>

      </div>
    `;

    ending.style.display = "flex";

    document.getElementById("restartGame")
      .onclick = () => location.reload();
  }

  // ===================================
  // 25. 透視攝影機
  // ===================================

  function updateCamera() {

    const a =
      THREE.MathUtils.degToRad(pitch);

    camera.position.set(

      viewSize *
        Math.cos(a) *
        Math.sin(azimuth),

      viewSize *
        Math.sin(a),

      viewSize *
        Math.cos(a) *
        Math.cos(azimuth)
    );

    camera.position.add(target);

    camera.lookAt(target);
  }

  // ===================================
  // 26. 初始化
  // ===================================

  p.setup = () => {

    p.noCanvas();

    renderer = new THREE.WebGLRenderer({

      antialias: true
    });

    renderer.setPixelRatio(

      Math.min(devicePixelRatio, 1.5)
    );

    renderer.setSize(

      innerWidth, innerHeight
    );

    renderer.shadowMap.enabled = true;

    renderer.shadowMap.type =
      THREE.PCFSoftShadowMap;

    renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.35;

    canvas = renderer.domElement;

    document.body.appendChild(canvas);

    camera = new THREE.PerspectiveCamera(

      46,

      innerWidth / innerHeight,

      0.1,

      180
    );

    // 使用上一版已完成的醫院

    world = HospitalScene();

    player = world.player;

    // 建立所有遊戲功能

    createQuestions();

    createFlashlight();

    createBarriers();

    createNavigation();

    createToys();

    createMemoryTiles();

    createExitPortal();

    createUI();

    updateCamera();

    message(
      "歡迎來到午夜病棟。沿著發光箭頭，尋找午夜護士。",
      6
    );

    // =================================
    // 滑鼠旋轉
    // =================================

    canvas.addEventListener(
      "pointerdown", e => {

        if (e.button !== 0) return;

        dragging = true;

        mouseX = e.clientX;

        canvas.setPointerCapture(
          e.pointerId
        );
      }
    );

    canvas.addEventListener(
      "pointermove", e => {

        pitch =

          50 - 30 *

          THREE.MathUtils.clamp(

            e.clientY / innerHeight,

            0,

            1
          );

        if (dragging) {

          azimuth -=

            (e.clientX - mouseX) * 0.009;

          mouseX = e.clientX;
        }

        updateCamera();
      }
    );

    const stop = () => {

      dragging = false;
    };

    canvas.addEventListener(
      "pointerup", stop
    );

    canvas.addEventListener(
      "pointercancel", stop
    );

    canvas.addEventListener(
      "lostpointercapture", stop
    );

    // 滾輪縮放

    canvas.addEventListener(

      "wheel",

      e => {

        e.preventDefault();

        viewSize = THREE.MathUtils.clamp(

          viewSize *
            Math.exp(e.deltaY * 0.001),

          8,

          75
        );

        updateCamera();
      },

      { passive: false }
    );

    // =================================
    // 鍵盤操作
    // =================================

    window.addEventListener(
      "keydown", e => {

        const key = e.key.toLowerCase();

        if (key.startsWith("arrow")) {

          e.preventDefault();
        }

        if (finished) return;

        // 答題期間停止移動

        if (quizOpen) {

          if (key === "escape") {

            closeQuiz();

            retryUntil = time + 4;
          }

          // 第一、二關可用 ABCD 作答

          if (
            !e.repeat &&
            level < 2 &&
            ["a", "b", "c", "d"].includes(key)
          ) {

            const choice =

              ["a", "b", "c", "d"]
                .indexOf(key);

            finishQuestion(

              choice === questions[level].answer
            );
          }

          return;
        }

        keys[key] = true;

        if (e.repeat) return;

        // E：手動觸發目前考題

        if (key === "e") {

          openQuiz();
        }

        // F：手電筒

        if (key === "f") {

          flashlightOn = !flashlightOn;
        }

        // R：回到玩家視角

        if (key === "r") {

          follow = true;

          azimuth = Math.PI / 4;

          pitch = 45;

          viewSize = 20;
        }

        // V：醫院全景

        if (key === "v") {

          follow = !follow;

          if (!follow) {

            target.set(0, 0, 0);

            viewSize = 48;

          } else {

            viewSize = 20;
          }
        }

        // 1、2、3：查看各平台

        if (["1", "2", "3"].includes(key)) {

          follow = false;

          target.set(

            (Number(key) - 2) * 10,

            1,

            0
          );

          viewSize = 17;
        }

        updateCamera();
      }
    );

    window.addEventListener(
      "keyup", e => {

        keys[e.key.toLowerCase()] = false;
      }
    );

    window.addEventListener(
      "blur", () => {

        Object.keys(keys).forEach(k => {

          keys[k] = false;
        });
      }
    );

    console.log(
      "午夜病棟 2.0 初始化成功"
    );

    console.log(
      "五個關卡已建立",
      questions
    );

    console.log(
      "三隻隱藏玩偶已建立",
      toys
    );
  };

  // ===================================
  // 27. 每一幀動畫更新
  // ===================================

  p.draw = () => {

    if (!world || !player) return;

    const now = p.millis() / 1000;

    const dt = Math.min(

      Math.max(now - last, 0),

      0.05
    );

    last = now;

    time += dt;

    // 原本的醫院場景動畫

    if (!quizOpen && !finished) {

      world.update(time, dt);
    }

    // 遊戲角色及玩家

    if (!finished) {

      stabilizeActors(dt);

      updatePlayer(dt);

      updateToys();

      updateInteraction();
    }

    updateNavigation();

    updateEffects(dt);

    updateParticles(dt);

    // 攝影機跟隨玩家

    if (follow) {

      const desired =
        new THREE.Vector3(

          player.root.position.x,

          1,

          player.root.position.z
        );

      target.lerp(

        desired,

        Math.min(1, dt * 5)
      );
    }

    updateCamera();

    if (time > noticeUntil) {

      notice.style.display = "none";
    }

    renderer.render(

      world.scene,

      camera
    );
  };

  // ===================================
  // 28. 視窗大小調整
  // ===================================

  p.windowResized = () => {

    if (!renderer) return;

    renderer.setSize(

      innerWidth,

      innerHeight
    );

    camera.aspect =

      innerWidth / innerHeight;

    camera.updateProjectionMatrix();
  };

});
