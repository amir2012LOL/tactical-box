/* =========================================================================
       TACTICAL BOX 3.0: MINECRAFT EDITION
       Voxel/Pixel-Art 3D FPS Arena Shooter (Three.js + Web Audio API)
       ========================================================================= */

    // ---------- 1. PROCEDURAL RETRO / TACTICAL AUDIO ----------
    class SoundFX {
      constructor() { this.ctx = null; }
      init() {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      }
      playTone(freq, endFreq, dur, type = 'square', vol = 0.16) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur);
      }
      playNoise(dur, filterFreq = 1200, vol = 0.24) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const bufSize = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, now);
        filter.frequency.exponentialRampToValueAtTime(140, now + dur);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);
      }
      rifleShot() {
        this.playNoise(0.1, 2200, 0.26);
        this.playTone(210, 55, 0.08, 'square', 0.14);
      }
      shotgunShot() {
        this.playNoise(0.24, 1300, 0.42);
        this.playTone(135, 34, 0.2, 'sawtooth', 0.3);
      }
      emptyClick() { this.playTone(880, 420, 0.04, 'square', 0.07); }
      hitmarker(isKill, isHeadshot) {
        if (isHeadshot) {
          this.playTone(1500, 2100, 0.09, 'triangle', 0.24);
          setTimeout(() => this.playTone(1950, 2450, 0.07, 'sine', 0.18), 45);
        } else if (isKill) {
          this.playTone(620, 120, 0.11, 'square', 0.14); // Minecraft pop/thud
          setTimeout(() => this.playTone(980, 1420, 0.08, 'triangle', 0.16), 35);
        } else {
          this.playTone(260, 110, 0.055, 'square', 0.12); // blocky hit thud
        }
      }
      reloadStart() { this.playTone(400, 260, 0.08, 'square', 0.08); }
      reloadFinish() {
        this.playTone(540, 880, 0.08, 'triangle', 0.14);
        setTimeout(() => this.playTone(880, 1240, 0.07, 'triangle', 0.13), 75);
      }
      switchWeapon() { this.playTone(500, 720, 0.05, 'square', 0.08); }
      dash() {
        this.playNoise(0.16, 950, 0.18);
        this.playTone(260, 80, 0.16, 'sine', 0.12);
      }
      playerHurt() {
        this.playNoise(0.14, 650, 0.22);
        this.playTone(150, 45, 0.15, 'sawtooth', 0.24);
      }
      pickup(isAmmo) {
        if (isAmmo) {
          this.playTone(660, 990, 0.08, 'square', 0.1);
          setTimeout(() => this.playTone(990, 1320, 0.1, 'square', 0.1), 65);
        } else {
          this.playTone(523, 659, 0.09, 'triangle', 0.16);
          setTimeout(() => this.playTone(784, 1046, 0.13, 'triangle', 0.16), 80);
        }
      }
      waveStart() {
        this.playTone(220, 220, 0.25, 'square', 0.09);
        setTimeout(() => this.playTone(293, 293, 0.4, 'square', 0.1), 160);
      }
      enemyShoot() { this.playTone(700, 220, 0.11, 'triangle', 0.11); }
    }
    const sfx = new SoundFX();

    // ---------- 2. PIXEL-ART CANVAS TEXTURE GENERATOR (16x16 Minecraft style) ----------
    function makePixelTex(drawFn, repeatX = 1, repeatY = 1) {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const ctx = c.getContext('2d');
      drawFn(ctx);
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      return tex;
    }

    function noiseBlock(ctx, palette, seed = 1) {
      let s = seed;
      const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    // Minecraft Textures
    const grassTex = makePixelTex(ctx => {
      noiseBlock(ctx, ['#5d9b37', '#67a83c', '#4f8a2d', '#71b442', '#4a7f2a'], 11);
      // Little flower/pebble specks
      ctx.fillStyle = '#3f6e22'; ctx.fillRect(3, 5, 1, 1); ctx.fillRect(11, 12, 1, 1);
    }, 12, 12);

    const cobbleTex = makePixelTex(ctx => {
      noiseBlock(ctx, ['#7a7a7a', '#6b6b6b', '#8d8d8d', '#5c5c5c'], 29);
      ctx.fillStyle = '#4a4a4a';
      ctx.fillRect(0, 4, 16, 1); ctx.fillRect(0, 9, 16, 1); ctx.fillRect(0, 14, 16, 1);
      ctx.fillRect(5, 0, 1, 4); ctx.fillRect(11, 5, 1, 4); ctx.fillRect(3, 10, 1, 4); ctx.fillRect(12, 10, 1, 4);
      // Subtle mossy pixels
      ctx.fillStyle = '#4f8a2d';
      ctx.fillRect(6, 4, 2, 1); ctx.fillRect(1, 14, 2, 1); ctx.fillRect(13, 9, 2, 1);
    }, 12, 3);

    const plankTex = makePixelTex(ctx => {
      noiseBlock(ctx, ['#b68a51', '#a87d46', '#c2975c', '#9c713e'], 47);
      ctx.fillStyle = '#755127';
      ctx.fillRect(0, 3, 16, 1); ctx.fillRect(0, 7, 16, 1); ctx.fillRect(0, 11, 16, 1); ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(7, 0, 1, 3); ctx.fillRect(12, 4, 1, 3); ctx.fillRect(4, 8, 1, 3); ctx.fillRect(10, 12, 1, 3);
    }, 2, 2);

    const ironBlockTex = makePixelTex(ctx => {
      noiseBlock(ctx, ['#dcdcdc', '#d0d0d0', '#e5e5e5'], 73);
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1); ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(1, 1, 14, 1); ctx.fillRect(1, 1, 1, 14);
      ctx.fillStyle = '#b4b4b4';
      ctx.fillRect(2, 2, 1, 1); ctx.fillRect(13, 2, 1, 1); ctx.fillRect(2, 13, 1, 1); ctx.fillRect(13, 13, 1, 1);
    }, 2, 2);

    const glowstoneTex = makePixelTex(ctx => {
      noiseBlock(ctx, ['#fde047', '#f59e0b', '#fef08a', '#d97706', '#fbbf24'], 99);
    }, 1, 1);

    // Mob Face Textures (Pixel Art!)
    const zombieFaceTex = makePixelTex(ctx => {
      noiseBlock(ctx, ['#558b3e', '#4c7c37', '#619a47'], 5);
      // Eyes
      ctx.fillStyle = '#1f2937'; ctx.fillRect(3, 6, 3, 2); ctx.fillRect(10, 6, 3, 2);
      ctx.fillStyle = '#111827'; ctx.fillRect(4, 7, 1, 1); ctx.fillRect(11, 7, 1, 1);
      // Nose
      ctx.fillStyle = '#3b6129'; ctx.fillRect(7, 8, 2, 2);
      // Mouth
      ctx.fillStyle = '#2d4a20'; ctx.fillRect(5, 11, 6, 2);
    });

    const skeletonFaceTex = makePixelTex(ctx => {
      noiseBlock(ctx, ['#e5e7eb', '#d1d5db', '#f3f4f6'], 17);
      // Hollow eyes
      ctx.fillStyle = '#18181b'; ctx.fillRect(3, 6, 3, 3); ctx.fillRect(10, 6, 3, 3);
      // Nose
      ctx.fillStyle = '#3f3f46'; ctx.fillRect(7, 9, 2, 2);
      // Mouth
      ctx.fillStyle = '#18181b'; ctx.fillRect(3, 12, 10, 2);
    });

    const golemFaceTex = makePixelTex(ctx => {
      noiseBlock(ctx, ['#d4d4d8', '#c4c4c8', '#e4e4e7'], 33);
      // Unibrow
      ctx.fillStyle = '#52525b'; ctx.fillRect(2, 4, 12, 2);
      // Red/Dark eyes
      ctx.fillStyle = '#18181b'; ctx.fillRect(3, 6, 3, 2); ctx.fillRect(10, 6, 3, 2);
      ctx.fillStyle = '#dc2626'; ctx.fillRect(4, 6, 1, 1); ctx.fillRect(11, 6, 1, 1);
      // Big villager/golem nose
      ctx.fillStyle = '#a1a1aa'; ctx.fillRect(6, 6, 4, 6);
      ctx.fillStyle = '#71717a'; ctx.fillRect(6, 11, 4, 1);
    });

    // ---------- 3. THREE.JS SCENE, SKY, CLOUDS & ARENA ----------
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x78b7ff);
    scene.fog = new THREE.FogExp2(0x78b7ff, 0.014);

    const BASE_FOV = 75;
    const camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.1, 150);
    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(renderer.domElement);

    const ARENA_HALF = 12;
    const WALL_HEIGHT = 5.5;
    const PLAYER_RADIUS = 0.55;
    const PLAYER_EYE_HEIGHT = 1.65;

    // Bright crisp daylight lighting
    scene.add(new THREE.HemisphereLight(0xdff2ff, 0x4f7a32, 0.85));
    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.05);
    sunLight.position.set(14, 24, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 55;
    sunLight.shadow.camera.left = -18;
    sunLight.shadow.camera.right = 18;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    scene.add(sunLight);

    // Blocky Minecraft Sun
    const sunCube = new THREE.Mesh(
      new THREE.BoxGeometry(4, 4, 0.6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    sunCube.position.set(22, 30, -32);
    sunCube.lookAt(0, 0, 0);
    scene.add(sunCube);

    // Floating Blocky Clouds
    const clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 10; i++) {
      const c = new THREE.Mesh(
        new THREE.BoxGeometry(4 + Math.random() * 6, 1.1, 3 + Math.random() * 4),
        cloudMat
      );
      c.position.set((Math.random() - 0.5) * 65, 16 + Math.random() * 5, (Math.random() - 0.5) * 65);
      scene.add(c);
      clouds.push({ mesh: c, speed: 0.4 + Math.random() * 0.5 });
    }

    const colliders = [];
    const shootableMeshes = [];

    // Grass Block Arena Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95, metalness: 0.0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    shootableMeshes.push(floor);

    // Cobblestone & Mossy Arena Walls
    const wallMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.9, metalness: 0.05 });
    const wallDefs = [
      { w: 24, d: 1, x: 0, z: -ARENA_HALF - 0.5 },
      { w: 24, d: 1, x: 0, z: ARENA_HALF + 0.5 },
      { w: 1, d: 24, x: ARENA_HALF + 0.5, z: 0 },
      { w: 1, d: 24, x: -ARENA_HALF - 0.5, z: 0 }
    ];
    wallDefs.forEach(w => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w.w, WALL_HEIGHT, w.d), wallMat);
      m.position.set(w.x, WALL_HEIGHT / 2, w.z);
      m.receiveShadow = true;
      m.castShadow = true;
      scene.add(m);
      shootableMeshes.push(m);
    });

    // Cover Blocks (Oak Planks & Iron Blocks)
    const plankMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.85 });
    const ironMat = new THREE.MeshStandardMaterial({ map: ironBlockTex, roughness: 0.45, metalness: 0.35 });
    function addCover(x, z, w, h, d, isIron = false) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), isIron ? ironMat : plankMat);
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      shootableMeshes.push(mesh);
      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, maxY: h });
    }

    // Center Iron & Oak Bunker
    addCover(0, 0, 3.6, 2.2, 3.6, true);
    const centerGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.25, 1.0),
      new THREE.MeshBasicMaterial({ map: glowstoneTex })
    );
    centerGlow.position.set(0, 2.32, 0);
    scene.add(centerGlow);

    // 4 Corner Cover Crates
    addCover(-7.2, -7.2, 2.2, 2.0, 2.2, false);
    addCover(7.2, -7.2, 2.4, 1.3, 1.8, true);
    addCover(-7.2, 7.2, 2.4, 1.3, 1.8, true);
    addCover(7.2, 7.2, 2.2, 2.0, 2.2, false);

    // 4 Spawn Doors with Glowing Glowstone Lamps
    const spawnPoints = [
      { x: 0, z: -11.0, rotY: 0 },
      { x: 0, z: 11.0, rotY: Math.PI },
      { x: 11.0, z: 0, rotY: -Math.PI / 2 },
      { x: -11.0, z: 0, rotY: Math.PI / 2 }
    ];
    const doorGlows = [];
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 });
    const glowMat = new THREE.MeshBasicMaterial({ map: glowstoneTex });
    spawnPoints.forEach((sp, i) => {
      const g = new THREE.Group();
      g.position.set(sp.x, 0, sp.z);
      g.rotation.y = sp.rotY;
      const arch = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.2, 0.3), doorFrameMat);
      arch.position.set(0, 1.6, -0.82);
      g.add(arch);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.55), glowMat);
      lamp.position.set(0, 3.45, -0.65);
      g.add(lamp);
      const pLight = new THREE.PointLight(0xfbbf24, 1.2, 9, 1.5);
      pLight.position.set(0, 3.0, 0.1);
      g.add(pLight);
      doorGlows.push({ pLight, phase: i * 1.4 });
      scene.add(g);
    });

    // ---------- 4. VOXEL WEAPONS (First-Person Viewmodels) ----------
    const WEAPONS = {
      rifle: {
        id: 'rifle',
        name: 'OLMOS AVTOMAT',
        damage: 28,
        maxAmmo: 25,
        fireRate: 0.11,
        reloadTime: 1.4,
        pellets: 1,
        spread: 0.008,
        recoilZ: 0.075,
        recoilRot: 0.15,
        shake: 0.014,
        auto: true
      },
      shotgun: {
        id: 'shotgun',
        name: 'DROBOVIK',
        damage: 20,
        maxAmmo: 6,
        fireRate: 0.6,
        reloadTime: 1.7,
        pellets: 7,
        spread: 0.064,
        recoilZ: 0.16,
        recoilRot: 0.32,
        shake: 0.04,
        auto: false
      }
    };

    const weaponRoot = new THREE.Group();
    const diamondMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.28, metalness: 0.35 });
    const ironGunMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.35, metalness: 0.45 });
    const netheriteMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.5, metalness: 0.55 });
    const woodGunMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });

    // [1] Olmos Avtomat (Blocky Diamond/Iron voxel rifle)
    const rifleGroup = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.54), ironGunMat);
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.38), diamondMat);
    rTop.position.set(0, 0.08, -0.06);
    const rBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.34), netheriteMat);
    rBarrel.position.set(0, 0.02, -0.4);
    const rMag = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.18, 0.1), diamondMat);
    rMag.position.set(0, -0.11, -0.12);
    rifleGroup.add(rBody, rTop, rBarrel, rMag);

    // [2] Drobovik (Blocky Netherite/Wood voxel shotgun)
    const shotgunGroup = new THREE.Group();
    const sStock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.48), woodGunMat);
    const sBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.48), netheriteMat);
    sBarrel.position.set(0, 0.05, -0.34);
    const sPump = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.18), woodGunMat);
    sPump.position.set(0, -0.02, -0.26);
    shotgunGroup.add(sStock, sBarrel, sPump);
    shotgunGroup.visible = false;

    const muzzleFlashLight = new THREE.PointLight(0xfef08a, 0, 7);
    muzzleFlashLight.position.set(0, 0.03, -0.65);
    const muzzleFlashCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 })
    );
    muzzleFlashCube.position.set(0, 0.03, -0.65);

    weaponRoot.add(rifleGroup, shotgunGroup, muzzleFlashLight, muzzleFlashCube);
    weaponRoot.position.set(0.3, -0.25, -0.46);
    camera.add(weaponRoot);
    scene.add(camera);

    // ---------- 5. GAME STATE ----------
    const STATE = { START: 'START', PLAYING: 'PLAYING', PAUSED: 'PAUSED', GAMEOVER: 'GAMEOVER' };
    let gameState = STATE.START;
    let isPointerLocked = false;
    let isMouseDown = false;

    let playerPos = new THREE.Vector3(0, PLAYER_EYE_HEIGHT, 8.2);
    let playerVel = new THREE.Vector3(0, 0, 0);
    let yaw = 0, pitch = 0;
    let isGrounded = true;
    let hp = 100;
    const maxHp = 100;

    let activeWeaponKey = 'rifle';
    const weaponAmmo = { rifle: WEAPONS.rifle.maxAmmo, shotgun: WEAPONS.shotgun.maxAmmo };
    let isReloading = false, reloadTimer = 0, fireCooldown = 0;
    let recoilOffsetZ = 0, recoilRotX = 0, swayX = 0, swayY = 0, bobPhase = 0;
    let muzzleTimer = 0, shakeAmount = 0, crosshairSpread = 0;

    let dashTimer = 0, dashCooldown = 0;
    const DASH_DURATION = 0.16, DASH_COOLDOWN = 1.8;
    const dashDir = new THREE.Vector3();

    let currentWave = 1, kills = 0, score = 0;
    let comboCount = 0, comboTimer = 0;
    let bestScore = parseInt(localStorage.getItem('tactical_box_mc_best') || '0', 10);
    let enemiesToSpawn = 0, spawnTimer = 0, waveBreakTimer = 0;

    let enemies = [], projectiles = [], pickups = [], particles = [], tracers = [];
    const keys = {};

    // DOM refs
    const hud = document.getElementById('hud');
    const crosshair = document.getElementById('crosshair');
    const hitmarker = document.getElementById('hitmarker');
    const startOverlay = document.getElementById('start-overlay');
    const gameoverOverlay = document.getElementById('gameover-overlay');
    const damageOverlay = document.getElementById('damage-overlay');
    const pickupOverlay = document.getElementById('pickup-overlay');
    const dashOverlay = document.getElementById('dash-overlay');
    const waveBanner = document.getElementById('wave-banner');
    const toastContainer = document.getElementById('toast-container');

    document.getElementById('best-score-start').textContent = bestScore;

    function addToast(text, cls = 'text-amber-300 border-amber-400') {
      const el = document.createElement('div');
      el.className = `toast-anim mc-panel px-3 py-1 font-pixel text-[9px] ${cls}`;
      el.textContent = text;
      toastContainer.appendChild(el);
      if (toastContainer.children.length > 3) toastContainer.removeChild(toastContainer.firstChild);
      setTimeout(() => el.remove(), 1350);
    }

    function updateHUD() {
      const w = WEAPONS[activeWeaponKey];
      document.getElementById('hud-wave').textContent = currentWave;
      document.getElementById('hud-remaining').textContent = enemies.length + enemiesToSpawn;
      document.getElementById('hud-score').textContent = score;
      document.getElementById('hud-hp-text').textContent = Math.max(0, Math.round(hp));
      const hpBar = document.getElementById('hud-hp-bar');
      hpBar.style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
      hpBar.className = hp <= 30 ? 'h-full bg-red-500 transition-all duration-150' : 'h-full bg-emerald-500 transition-all duration-150';
      document.getElementById('hud-hp-text').className = hp <= 30 ? 'font-pixel text-xs text-red-400' : 'font-pixel text-xs text-emerald-400';

      const cb = document.getElementById('combo-badge');
      if (comboCount >= 2) {
        cb.classList.remove('hidden');
        document.getElementById('hud-combo').textContent = `x${comboCount}`;
      } else cb.classList.add('hidden');

      const s1 = document.getElementById('slot-1');
      const s2 = document.getElementById('slot-2');
      if (activeWeaponKey === 'rifle') {
        s1.className = 'flex-1 text-center py-1.5 px-1 border-2 border-cyan-400 bg-cyan-950/80 text-cyan-200 font-pixel text-[8px]';
        s2.className = 'flex-1 text-center py-1.5 px-1 border-2 border-zinc-700 bg-zinc-900 text-zinc-500 font-pixel text-[8px]';
      } else {
        s1.className = 'flex-1 text-center py-1.5 px-1 border-2 border-zinc-700 bg-zinc-900 text-zinc-500 font-pixel text-[8px]';
        s2.className = 'flex-1 text-center py-1.5 px-1 border-2 border-amber-400 bg-amber-950/80 text-amber-200 font-pixel text-[8px]';
      }

      document.getElementById('hud-ammo').textContent = weaponAmmo[activeWeaponKey];
      document.getElementById('hud-max-ammo').textContent = w.maxAmmo;
      const rLabel = document.getElementById('reload-label');
      const rWrap = document.getElementById('reload-bar-wrap');
      if (isReloading) {
        rLabel.textContent = "O'QLANMOQDA...";
        rLabel.className = 'font-pixel text-[8px] text-amber-300';
        rWrap.classList.remove('hidden');
        document.getElementById('reload-bar').style.width = `${Math.min(100, (1 - reloadTimer / w.reloadTime) * 100)}%`;
      } else {
        rLabel.textContent = w.name;
        rLabel.className = 'font-pixel text-[8px] text-zinc-300';
        rWrap.classList.add('hidden');
      }

      const dBar = document.getElementById('hud-dash-bar');
      const dTxt = document.getElementById('hud-dash-text');
      if (dashCooldown > 0) {
        dBar.style.width = `${Math.max(0, 1 - dashCooldown / DASH_COOLDOWN) * 100}%`;
        dBar.className = 'h-full bg-zinc-500 transition-all duration-75';
        dTxt.textContent = `${dashCooldown.toFixed(1)}s`;
      } else {
        dBar.style.width = '100%';
        dBar.className = 'h-full bg-cyan-400 transition-all duration-75';
        dTxt.textContent = 'TAYYOR';
      }
    }

    let hmTimer = null;
    function showHitmarker(isKill, isHeadshot) {
      hitmarker.classList.add('active');
      hitmarker.classList.toggle('headshot', isHeadshot);
      hitmarker.classList.toggle('kill', isKill && !isHeadshot);
      clearTimeout(hmTimer);
      hmTimer = setTimeout(() => hitmarker.classList.remove('active'), 120);
    }

    function flashOverlay(el, dur = 180) {
      el.style.opacity = '1';
      setTimeout(() => { el.style.opacity = '0'; }, dur);
    }

    function showWaveBanner(title, sub, dur = 2500) {
      document.getElementById('wave-banner-title').textContent = title;
      document.getElementById('wave-banner-sub').textContent = sub;
      waveBanner.classList.remove('hidden');
      setTimeout(() => waveBanner.classList.add('hidden'), dur);
    }

    // ---------- 6. VOXEL VFX & MINECRAFT PICKUPS ----------
    function spawnTracer(start, end, colorHex = 0x7dd3fc) {
      const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
      const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      tracers.push({ line, life: 0.065 });
    }

    const cubeGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    function spawnVoxelBurst(pos, colorHex = 0x558b3e, count = 12, speed = 7) {
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.8 });
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(cubeGeo, mat);
        mesh.position.copy(pos);
        const vel = new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * 5.2 + 1.5, (Math.random() - 0.5) * speed);
        scene.add(mesh);
        particles.push({ mesh, vel, life: 0.45 + Math.random() * 0.35 });
      }
    }

    function spawnPickup(pos, guaranteed = false) {
      if (!guaranteed && Math.random() > 0.48) return;
      const isAmmo = Math.random() < 0.5;
      const g = new THREE.Group();
      if (isAmmo) {
        // Blocky Golden Ammo Crate
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.42, 0.42),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35 })
        );
        g.add(box);
      } else {
        // Blocky Golden Apple / Medkit
        const apple = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.38, 0.38),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xeab308, emissiveIntensity: 0.4 })
        );
        const stem = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.14, 0.08),
          new THREE.MeshBasicMaterial({ color: 0x713f12 })
        );
        stem.position.y = 0.25;
        g.add(apple, stem);
      }
      g.position.set(pos.x, 0.65, pos.z);
      scene.add(g);
      pickups.push({ mesh: g, isAmmo, life: 22, baseY: 0.65, phase: Math.random() * 6 });
    }

    // ---------- 7. MINECRAFT BLOCKY HUMANOID MOBS ----------
    function createMinecraftMob(type, x, z) {
      const group = new THREE.Group();
      const isSkeleton = type === 'shooter';
      const isGolem = type === 'heavy';
      const scale = isGolem ? 1.28 : 1.0;

      const skinMat = new THREE.MeshStandardMaterial({
        color: isGolem ? 0xd4d4d8 : (isSkeleton ? 0xe5e7eb : 0x558b3e),
        roughness: 0.85
      });
      const faceMat = new THREE.MeshStandardMaterial({
        map: isGolem ? golemFaceTex : (isSkeleton ? skeletonFaceTex : zombieFaceTex),
        roughness: 0.85
      });
      const shirtMat = new THREE.MeshStandardMaterial({
        color: isGolem ? 0xa1a1aa : (isSkeleton ? 0xd4d4d8 : 0x0f766e),
        roughness: 0.9
      });
      const pantsMat = new THREE.MeshStandardMaterial({
        color: isGolem ? 0x71717a : (isSkeleton ? 0xb4b4b8 : 0x3b3d91),
        roughness: 0.9
      });

      // Head (face texture on front +Z)
      const headMaterials = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), headMaterials);
      head.position.set(0, 1.7, 0);
      head.castShadow = true;
      group.add(head);

      // Torso
      const torsoW = isGolem ? 0.82 : (isSkeleton ? 0.48 : 0.52);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, 0.72, isGolem ? 0.44 : 0.28), shirtMat);
      torso.position.set(0, 1.08, 0);
      torso.castShadow = true;
      group.add(torso);

      // Arms (with pivots at shoulder for walking swing)
      const armW = isGolem ? 0.26 : (isSkeleton ? 0.14 : 0.22);
      const armH = isGolem ? 0.95 : 0.72;
      const armX = torsoW / 2 + armW / 2 + 0.01;

      const leftArmPivot = new THREE.Group();
      leftArmPivot.position.set(-armX, 1.4, 0);
      const leftArm = new THREE.Mesh(new THREE.BoxGeometry(armW, armH, armW), skinMat);
      leftArm.position.y = -armH / 2 + 0.06;
      leftArm.castShadow = true;
      leftArmPivot.add(leftArm);
      group.add(leftArmPivot);

      const rightArmPivot = new THREE.Group();
      rightArmPivot.position.set(armX, 1.4, 0);
      const rightArm = new THREE.Mesh(new THREE.BoxGeometry(armW, armH, armW), skinMat);
      rightArm.position.y = -armH / 2 + 0.06;
      rightArm.castShadow = true;
      rightArmPivot.add(rightArm);
      group.add(rightArmPivot);

      // Zombie holds arms straight forward!
      if (!isSkeleton && !isGolem) {
        leftArmPivot.rotation.x = -Math.PI / 2.1;
        rightArmPivot.rotation.x = -Math.PI / 2.1;
      }

      // Legs (with pivots at hip for walking swing)
      const legW = isGolem ? 0.28 : (isSkeleton ? 0.14 : 0.24);
      const legH = 0.72;
      const leftLegPivot = new THREE.Group();
      leftLegPivot.position.set(-legW / 2 - 0.02, 0.72, 0);
      const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(legW, legH, legW), pantsMat);
      leftLeg.position.y = -legH / 2;
      leftLeg.castShadow = true;
      leftLegPivot.add(leftLeg);
      group.add(leftLegPivot);

      const rightLegPivot = new THREE.Group();
      rightLegPivot.position.set(legW / 2 + 0.02, 0.72, 0);
      const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(legW, legH, legW), pantsMat);
      rightLeg.position.y = -legH / 2;
      rightLeg.castShadow = true;
      rightLegPivot.add(rightLeg);
      group.add(rightLegPivot);

      group.scale.setScalar(scale);
      group.position.set(x, 0, z);
      scene.add(group);

      const maxHP = isGolem ? 190 : (isSkeleton ? 75 : 55);
      const mob = {
        group, type, hp: maxHP, maxHp: maxHP,
        burstColor: isGolem ? 0xa1a1aa : (isSkeleton ? 0xe5e7eb : 0x558b3e),
        speed: isGolem ? 2.15 : (isSkeleton ? 2.6 : 4.2),
        radius: isGolem ? 0.8 : 0.55,
        attackCooldown: 1.0,
        aimTimer: 0,
        walkPhase: Math.random() * 10,
        leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot
      };

      head.userData = { enemy: mob, isHead: true };
      [torso, leftArm, rightArm, leftLeg, rightLeg].forEach(m => {
        m.userData = { enemy: mob, isHead: false };
      });
      enemies.push(mob);
    }

    function damageEnemy(enemy, amount, hitPoint, isHeadshot) {
      const dmg = isHeadshot ? amount * 2 : amount;
      enemy.hp -= dmg;
      spawnVoxelBurst(hitPoint, isHeadshot ? 0xfacc15 : enemy.burstColor, isHeadshot ? 10 : 5, 5.5);

      const isKill = enemy.hp <= 0;
      sfx.hitmarker(isKill, isHeadshot);
      showHitmarker(isKill, isHeadshot);
      if (isHeadshot) addToast("CRIT! x2", "text-amber-300 border-amber-400");

      if (isKill) {
        const base = enemy.type === 'heavy' ? 250 : (enemy.type === 'shooter' ? 150 : 100);
        comboCount++;
        comboTimer = 4.2;
        score += base * Math.min(comboCount, 6);
        if (score > bestScore) {
          bestScore = score;
          localStorage.setItem('tactical_box_mc_best', String(bestScore));
        }

        // Minecraft death puff voxel burst
        spawnVoxelBurst(enemy.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)), enemy.burstColor, 20, 8.5);
        spawnPickup(enemy.group.position, enemy.type === 'heavy');
        scene.remove(enemy.group);
        enemies = enemies.filter(e => e !== enemy);
        kills++;
      }
      updateHUD();
    }

    // ---------- 8. SHOOTING, SWITCHING & RELOAD ----------
    function switchWeapon(key) {
      if (activeWeaponKey === key || gameState !== STATE.PLAYING) return;
      activeWeaponKey = key;
      isReloading = false;
      reloadTimer = 0;
      rifleGroup.visible = key === 'rifle';
      shotgunGroup.visible = key === 'shotgun';
      sfx.switchWeapon();
      updateHUD();
    }

    function startReload() {
      const w = WEAPONS[activeWeaponKey];
      if (isReloading || weaponAmmo[activeWeaponKey] >= w.maxAmmo) return;
      isReloading = true;
      reloadTimer = w.reloadTime;
      sfx.reloadStart();
      updateHUD();
    }

    const raycaster = new THREE.Raycaster();
    function fireWeapon() {
      if (gameState !== STATE.PLAYING || !isPointerLocked) return;
      const w = WEAPONS[activeWeaponKey];
      if (isReloading || fireCooldown > 0) return;
      if (weaponAmmo[activeWeaponKey] <= 0) {
        sfx.emptyClick();
        startReload();
        return;
      }

      weaponAmmo[activeWeaponKey]--;
      fireCooldown = w.fireRate;
      recoilOffsetZ = w.recoilZ;
      recoilRotX = w.recoilRot;
      muzzleTimer = 0.055;
      shakeAmount = w.shake;
      crosshairSpread = Math.min(18, crosshairSpread + (w.id === 'shotgun' ? 14 : 6));
      if (w.id === 'shotgun') sfx.shotgunShot(); else sfx.rifleShot();

      const muzzlePos = new THREE.Vector3(0.3, -0.2, -0.9).applyMatrix4(camera.matrixWorld);
      const enemyMeshes = [];
      enemies.forEach(e => e.group.traverse(c => { if (c.isMesh) enemyMeshes.push(c); }));
      const allTargets = [...enemyMeshes, ...shootableMeshes];

      for (let i = 0; i < w.pellets; i++) {
        const sx = (Math.random() - 0.5) * 2 * w.spread;
        const sy = (Math.random() - 0.5) * 2 * w.spread;
        raycaster.setFromCamera(new THREE.Vector2(sx, sy), camera);
        const hits = raycaster.intersectObjects(allTargets, false);
        let endPoint = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 42);
        if (hits.length > 0) {
          const hit = hits[0];
          endPoint = hit.point;
          if (hit.object.userData && hit.object.userData.enemy) {
            damageEnemy(hit.object.userData.enemy, w.damage, hit.point, hit.object.userData.isHead);
          } else {
            spawnVoxelBurst(hit.point, 0xfef08a, 3, 4);
          }
        }
        spawnTracer(muzzlePos, endPoint, w.id === 'shotgun' ? 0xfbbf24 : 0x22d3ee);
      }

      if (weaponAmmo[activeWeaponKey] === 0) startReload();
      updateHUD();
    }

    // ---------- 9. WAVES & RESET ----------
    function startWave(waveNum) {
      currentWave = waveNum;
      enemiesToSpawn = 4 + waveNum * 3;
      spawnTimer = 0.65;
      sfx.waveStart();
      showWaveBanner(`${waveNum}-TO'LQIN`, `${enemiesToSpawn} ta mob kelmoqda!`, 2400);
      addToast(`TO'LQIN ${waveNum}`, "text-cyan-300 border-cyan-400");
      updateHUD();
    }

    function resetGame() {
      enemies.forEach(e => scene.remove(e.group)); enemies = [];
      projectiles.forEach(p => scene.remove(p.mesh)); projectiles = [];
      pickups.forEach(p => scene.remove(p.mesh)); pickups = [];
      particles.forEach(p => scene.remove(p.mesh)); particles = [];
      tracers.forEach(t => scene.remove(t.line)); tracers = [];

      playerPos.set(0, PLAYER_EYE_HEIGHT, 8.2);
      playerVel.set(0, 0, 0);
      yaw = 0; pitch = 0; hp = maxHp;
      activeWeaponKey = 'rifle';
      rifleGroup.visible = true; shotgunGroup.visible = false;
      weaponAmmo.rifle = WEAPONS.rifle.maxAmmo;
      weaponAmmo.shotgun = WEAPONS.shotgun.maxAmmo;
      isReloading = false; reloadTimer = 0;
      dashTimer = 0; dashCooldown = 0;
      kills = 0; score = 0; comboCount = 0; comboTimer = 0;
      waveBreakTimer = 0;
      startWave(1);
      updateHUD();
    }

    function resolveCircleAABB(pos, radius) {
      const limit = ARENA_HALF - radius;
      pos.x = Math.max(-limit, Math.min(limit, pos.x));
      pos.z = Math.max(-limit, Math.min(limit, pos.z));
      for (const box of colliders) {
        const cx = Math.max(box.minX, Math.min(pos.x, box.maxX));
        const cz = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
        const dx = pos.x - cx, dz = pos.z - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < radius * radius) {
          const d = Math.sqrt(dSq) || 0.001;
          pos.x += (dx / d) * (radius - d);
          pos.z += (dz / d) * (radius - d);
        }
      }
    }

    // ---------- 10. INPUT ----------
    function lockPointer() { renderer.domElement.requestPointerLock(); }

    document.addEventListener('pointerlockchange', () => {
      isPointerLocked = document.pointerLockElement === renderer.domElement;
      if (isPointerLocked) {
        gameState = STATE.PLAYING;
        startOverlay.classList.add('hidden');
        gameoverOverlay.classList.add('hidden');
        hud.classList.remove('hidden');
        crosshair.classList.remove('hidden');
      } else if (gameState === STATE.PLAYING) {
        gameState = STATE.PAUSED;
        document.getElementById('overlay-subtitle').textContent = "O'yin to'xtatildi. Davom etish uchun bosing.";
        document.getElementById('start-btn').textContent = "DAVOM ETISH";
        document.getElementById('best-score-start').textContent = bestScore;
        startOverlay.classList.remove('hidden');
        crosshair.classList.add('hidden');
      }
    });

    document.addEventListener('mousemove', e => {
      if (!isPointerLocked || gameState !== STATE.PLAYING) return;
      const sens = 0.0022;
      yaw -= e.movementX * sens;
      pitch = Math.max(-Math.PI / 2 + 0.06, Math.min(Math.PI / 2 - 0.06, pitch - e.movementY * sens));
      swayX = THREE.MathUtils.clamp(swayX - e.movementX * 0.0008, -0.04, 0.04);
      swayY = THREE.MathUtils.clamp(swayY + e.movementY * 0.0008, -0.03, 0.03);
    });

    document.addEventListener('mousedown', e => {
      if (e.button === 0) {
        isMouseDown = true;
        if (isPointerLocked && gameState === STATE.PLAYING) fireWeapon();
      }
    });
    document.addEventListener('mouseup', e => { if (e.button === 0) isMouseDown = false; });
    window.addEventListener('wheel', () => {
      if (gameState === STATE.PLAYING) switchWeapon(activeWeaponKey === 'rifle' ? 'shotgun' : 'rifle');
    });

    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (e.code === 'Digit1') switchWeapon('rifle');
      if (e.code === 'Digit2') switchWeapon('shotgun');
      if (e.code === 'KeyR') {
        if (gameState === STATE.GAMEOVER) { resetGame(); lockPointer(); }
        else if (gameState === STATE.PLAYING) startReload();
      }
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && gameState === STATE.PLAYING && dashCooldown <= 0 && dashTimer <= 0) {
        const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const rgt = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        dashDir.set(0, 0, 0);
        if (keys['KeyW']) dashDir.add(fwd);
        if (keys['KeyS']) dashDir.sub(fwd);
        if (keys['KeyD']) dashDir.add(rgt);
        if (keys['KeyA']) dashDir.sub(rgt);
        if (dashDir.lengthSq() === 0) dashDir.copy(fwd);
        dashDir.normalize();
        dashTimer = DASH_DURATION;
        dashCooldown = DASH_COOLDOWN;
        sfx.dash();
        flashOverlay(dashOverlay, 150);
      }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    document.getElementById('start-btn').addEventListener('click', () => {
      sfx.init();
      if (gameState === STATE.START || gameState === STATE.GAMEOVER) resetGame();
      lockPointer();
    });
    document.getElementById('restart-btn').addEventListener('click', () => {
      sfx.init(); resetGame(); lockPointer();
    });
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // ---------- 11. MAIN GAME LOOP ----------
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Drifting Minecraft clouds
      clouds.forEach(c => {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 35) c.mesh.position.x = -35;
      });
      doorGlows.forEach(d => {
        d.pLight.intensity = 1.0 + 0.35 * Math.sin(elapsed * 3.5 + d.phase);
      });

      if (gameState === STATE.PLAYING) {
        if (fireCooldown > 0) fireCooldown -= dt;
        if (dashCooldown > 0) { dashCooldown -= dt; updateHUD(); }
        if (comboTimer > 0) {
          comboTimer -= dt;
          if (comboTimer <= 0) { comboCount = 0; updateHUD(); }
        }
        if (isMouseDown && WEAPONS[activeWeaponKey].auto) fireWeapon();

        if (muzzleTimer > 0) {
          muzzleTimer -= dt;
          muzzleFlashLight.intensity = 3.2;
          muzzleFlashCube.material.opacity = 0.92;
        } else {
          muzzleFlashLight.intensity = 0;
          muzzleFlashCube.material.opacity = 0;
        }

        if (isReloading) {
          reloadTimer -= dt;
          if (reloadTimer <= 0) {
            isReloading = false;
            weaponAmmo[activeWeaponKey] = WEAPONS[activeWeaponKey].maxAmmo;
            sfx.reloadFinish();
          }
          updateHUD();
        }

        // Player Movement & FOV Dash Kick
        const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const rgt = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const move = new THREE.Vector3();
        if (keys['KeyW']) move.add(fwd);
        if (keys['KeyS']) move.sub(fwd);
        if (keys['KeyD']) move.add(rgt);
        if (keys['KeyA']) move.sub(rgt);
        const moving = move.lengthSq() > 0;
        if (moving) move.normalize();

        if (dashTimer > 0) {
          dashTimer -= dt;
          playerPos.addScaledVector(dashDir, 24 * dt);
          camera.fov = THREE.MathUtils.lerp(camera.fov, BASE_FOV + 10, dt * 16);
        } else {
          playerPos.addScaledVector(move, 7.8 * dt);
          camera.fov = THREE.MathUtils.lerp(camera.fov, BASE_FOV, dt * 10);
        }
        camera.updateProjectionMatrix();

        if (keys['Space'] && isGrounded) { playerVel.y = 6.6; isGrounded = false; }
        playerVel.y -= 17 * dt;
        playerPos.y += playerVel.y * dt;
        if (playerPos.y <= PLAYER_EYE_HEIGHT) { playerPos.y = PLAYER_EYE_HEIGHT; playerVel.y = 0; isGrounded = true; }
        resolveCircleAABB(playerPos, PLAYER_RADIUS);

        shakeAmount = Math.max(0, shakeAmount - dt * 0.14);
        camera.position.copy(playerPos);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = yaw + (Math.random() - 0.5) * shakeAmount;
        camera.rotation.x = pitch + (Math.random() - 0.5) * shakeAmount;

        // Voxel weapon bob, sway, recoil & reload
        if (moving && isGrounded && dashTimer <= 0) bobPhase += dt * 10;
        swayX = THREE.MathUtils.lerp(swayX, 0, dt * 10);
        swayY = THREE.MathUtils.lerp(swayY, 0, dt * 10);
        recoilOffsetZ = THREE.MathUtils.lerp(recoilOffsetZ, 0, dt * 14);
        recoilRotX = THREE.MathUtils.lerp(recoilRotX, 0, dt * 14);
        const bobX = moving ? Math.cos(bobPhase) * 0.012 : 0;
        const bobY = moving ? Math.abs(Math.sin(bobPhase)) * 0.015 : 0;
        const rTilt = isReloading ? 0.65 : 0;

        weaponRoot.position.set(0.3 + swayX + bobX, -0.25 + swayY - bobY, -0.46 + recoilOffsetZ);
        weaponRoot.rotation.set(recoilRotX - rTilt * 0.35, 0, THREE.MathUtils.lerp(weaponRoot.rotation.z, rTilt, dt * 11));

        // Crosshair spread
        crosshairSpread = Math.max(moving ? 4 : 0, crosshairSpread - dt * 36);
        document.getElementById('ch-t').style.transform = `translateY(${-crosshairSpread}px)`;
        document.getElementById('ch-b').style.transform = `translateY(${crosshairSpread}px)`;
        document.getElementById('ch-l').style.transform = `translateX(${-crosshairSpread}px)`;
        document.getElementById('ch-r').style.transform = `translateX(${crosshairSpread}px)`;

        // Wave Spawner
        if (enemiesToSpawn > 0) {
          spawnTimer -= dt;
          if (spawnTimer <= 0) {
            const sp = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
            const roll = Math.random();
            let type = 'rusher';
            if (currentWave >= 2 && roll > 0.56) type = 'shooter';
            if (currentWave >= 2 && roll > 0.84) type = 'heavy';
            createMinecraftMob(type, sp.x + (Math.random() - 0.5) * 1.4, sp.z + (Math.random() - 0.5) * 1.4);
            enemiesToSpawn--;
            spawnTimer = Math.max(0.65, 1.75 - currentWave * 0.12);
            updateHUD();
          }
        } else if (enemies.length === 0) {
          if (waveBreakTimer <= 0) {
            waveBreakTimer = 3.8;
            showWaveBanner(`${currentWave}-TO'LQIN TUGADI!`, `Keyingi to'lqin 4 soniyadan keyin...`, 3400);
          } else {
            waveBreakTimer -= dt;
            if (waveBreakTimer <= 0) startWave(currentWave + 1);
          }
        }

        // Blocky Mob AI & Limb Walk Animation
        enemies.forEach(e => {
          const ep = e.group.position;
          const toP = new THREE.Vector3(playerPos.x - ep.x, 0, playerPos.z - ep.z);
          const dist = toP.length();
          toP.normalize();
          e.group.rotation.y = Math.atan2(toP.x, toP.z);

          let movingMob = false;
          if (e.type === 'rusher' || e.type === 'heavy') {
            if (dist > (e.type === 'heavy' ? 1.6 : 1.25)) {
              ep.addScaledVector(toP, e.speed * dt);
              resolveCircleAABB(ep, e.radius);
              movingMob = true;
            } else {
              e.attackCooldown -= dt;
              if (e.attackCooldown <= 0) {
                takePlayerDamage(e.type === 'heavy' ? 22 : 14);
                e.attackCooldown = e.type === 'heavy' ? 1.25 : 0.95;
              }
            }
          } else {
            // Skeleton keeps distance and fires glowing blocky bolts
            if (dist > 10.5) { ep.addScaledVector(toP, e.speed * dt); resolveCircleAABB(ep, e.radius); movingMob = true; }
            else if (dist < 6.5) { ep.addScaledVector(toP, -e.speed * 0.7 * dt); resolveCircleAABB(ep, e.radius); movingMob = true; }
            e.attackCooldown -= dt;
            if (e.attackCooldown <= 0) {
              e.attackCooldown = 2.0;
              sfx.enemyShoot();
              const dir = new THREE.Vector3(playerPos.x - ep.x, playerPos.y - 1.35, playerPos.z - ep.z).normalize();
              const pm = new THREE.Mesh(
                new THREE.BoxGeometry(0.16, 0.16, 0.55),
                new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
              );
              pm.position.set(ep.x, 1.35, ep.z);
              pm.lookAt(playerPos);
              scene.add(pm);
              projectiles.push({ mesh: pm, dir, speed: 17.5, life: 3.0 });
            }
          }

          // Swinging Minecraft arms & legs
          if (movingMob) {
            e.walkPhase += dt * (e.type === 'heavy' ? 6 : 10);
            const swing = Math.sin(e.walkPhase) * 0.65;
            e.leftLegPivot.rotation.x = swing;
            e.rightLegPivot.rotation.x = -swing;
            if (e.type !== 'rusher') {
              e.leftArmPivot.rotation.x = -swing;
              e.rightArmPivot.rotation.x = swing;
            }
          }
        });

        // Projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.mesh.position.addScaledVector(p.dir, p.speed * dt);
          p.life -= dt;
          if (p.mesh.position.distanceTo(playerPos) < 0.75) {
            takePlayerDamage(12); scene.remove(p.mesh); projectiles.splice(i, 1); continue;
          }
          if (p.life <= 0 || Math.abs(p.mesh.position.x) > ARENA_HALF || Math.abs(p.mesh.position.z) > ARENA_HALF) {
            scene.remove(p.mesh); projectiles.splice(i, 1);
          }
        }

        // Pickups
        for (let i = pickups.length - 1; i >= 0; i--) {
          const pk = pickups[i];
          pk.life -= dt;
          pk.mesh.rotation.y += dt * 2.6;
          pk.mesh.position.y = pk.baseY + Math.sin(elapsed * 4 + pk.phase) * 0.14;
          if (pk.mesh.position.distanceTo(new THREE.Vector3(playerPos.x, pk.mesh.position.y, playerPos.z)) < 1.35) {
            if (pk.isAmmo) {
              weaponAmmo.rifle = WEAPONS.rifle.maxAmmo;
              weaponAmmo.shotgun = WEAPONS.shotgun.maxAmmo;
              addToast("O'Q-DORI TO'LDI!", "text-amber-300 border-amber-400");
            } else {
              hp = Math.min(maxHp, hp + 30);
              addToast("+30 HP OLMA!", "text-emerald-300 border-emerald-400");
            }
            sfx.pickup(pk.isAmmo);
            flashOverlay(pickupOverlay, 170);
            scene.remove(pk.mesh); pickups.splice(i, 1); updateHUD(); continue;
          }
          if (pk.life <= 0) { scene.remove(pk.mesh); pickups.splice(i, 1); }
        }

        // Tracers & Voxel Burst Particles
        for (let i = tracers.length - 1; i >= 0; i--) {
          tracers[i].life -= dt;
          tracers[i].line.material.opacity = Math.max(0, tracers[i].life / 0.065);
          if (tracers[i].life <= 0) { scene.remove(tracers[i].line); tracers.splice(i, 1); }
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life -= dt;
          pt.vel.y -= 16 * dt;
          pt.mesh.position.addScaledVector(pt.vel, dt);
          pt.mesh.rotation.x += dt * 9;
          pt.mesh.rotation.y += dt * 7;
          if (pt.mesh.position.y < 0.08) { pt.mesh.position.y = 0.08; pt.vel.y *= -0.35; }
          if (pt.life <= 0) { scene.remove(pt.mesh); particles.splice(i, 1); }
        }
      }

      renderer.render(scene, camera);
    }

    function takePlayerDamage(amount) {
      if (dashTimer > 0) return;
      hp -= amount;
      shakeAmount = 0.045;
      sfx.playerHurt();
      flashOverlay(damageOverlay, 200);
      updateHUD();
      if (hp <= 0) {
        gameState = STATE.GAMEOVER;
        document.exitPointerLock();
        document.getElementById('go-wave').textContent = currentWave;
        document.getElementById('go-kills').textContent = kills;
        document.getElementById('go-score').textContent = score;
        document.getElementById('go-best').textContent = bestScore;
        hud.classList.add('hidden');
        crosshair.classList.add('hidden');
        startOverlay.classList.add('hidden');
        gameoverOverlay.classList.remove('hidden');
      }
    }

    window.onload = () => {
      camera.position.copy(playerPos);
      animate();
    };
