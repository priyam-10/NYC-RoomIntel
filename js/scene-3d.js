import { BOROUGH_META } from "./nyc-data.js";

let THREE = null;
let OrbitControls = null;
let RoomEnvironment = null;
let RoundedBoxGeometry = null;
let EffectComposer = null;
let RenderPass = null;
let UnrealBloomPass = null;
let OutputPass = null;

async function loadThree() {
  if (THREE) {
    return {
      THREE,
      OrbitControls,
      RoomEnvironment,
      RoundedBoxGeometry,
      EffectComposer,
      RenderPass,
      UnrealBloomPass,
      OutputPass,
    };
  }
  try {
    const [threeMod, orbitMod, envMod, boxMod, compMod, renderMod, bloomMod, outMod] =
      await Promise.all([
        import("three"),
        import("three/addons/controls/OrbitControls.js"),
        import("three/addons/environments/RoomEnvironment.js"),
        import("three/addons/geometries/RoundedBoxGeometry.js"),
        import("three/addons/postprocessing/EffectComposer.js").catch(() => null),
        import("three/addons/postprocessing/RenderPass.js").catch(() => null),
        import("three/addons/postprocessing/UnrealBloomPass.js").catch(() => null),
        import("three/addons/postprocessing/OutputPass.js").catch(() => null),
      ]);
    THREE = threeMod;
    OrbitControls = orbitMod.OrbitControls;
    RoomEnvironment = envMod.RoomEnvironment;
    RoundedBoxGeometry = boxMod.RoundedBoxGeometry;
    EffectComposer = compMod?.EffectComposer || null;
    RenderPass = renderMod?.RenderPass || null;
    UnrealBloomPass = bloomMod?.UnrealBloomPass || null;
    OutputPass = outMod?.OutputPass || null;
    return {
      THREE,
      OrbitControls,
      RoomEnvironment,
      RoundedBoxGeometry,
      EffectComposer,
      RenderPass,
      UnrealBloomPass,
      OutputPass,
    };
  } catch (err) {
    console.warn("Three.js CDN unavailable, activating Canvas 3D fallback:", err);
    return null;
  }
}

/* =========================================================
   Procedural Realistic PBR Textures (CanvasTexture)
   ========================================================= */

function createWoodPlankTexture(T) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#5c3d28";
  ctx.fillRect(0, 0, 512, 512);

  let s = 77;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const plankH = 32;
  for (let y = 0; y < 512; y += plankH) {
    const offset = ((y / plankH) % 2) * 90;
    for (let x = -offset; x < 512; x += 180) {
      const tone = 0.82 + rand() * 0.34;
      const r = Math.min(255, Math.round(118 * tone));
      const g = Math.min(255, Math.round(78 * tone));
      const b = Math.min(255, Math.round(48 * tone));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 1, y + 1, 178, plankH - 2);

      // Subtle wood grain streaks
      ctx.fillStyle = "rgba(38, 22, 12, 0.16)";
      for (let gLine = 0; gLine < 5; gLine++) {
        const gy = y + 4 + rand() * (plankH - 8);
        ctx.fillRect(x + 4, gy, 170, 1.2);
      }
    }
  }

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createBrickWallTexture(T) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#2b2421";
  ctx.fillRect(0, 0, 512, 512);

  let s = 909;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const bh = 22;
  const bw = 54;
  for (let y = 0; y < 512; y += bh) {
    const shift = ((y / bh) % 2) * (bw / 2);
    for (let x = -shift; x < 512; x += bw) {
      const shade = 0.8 + rand() * 0.38;
      const r = Math.round(126 * shade);
      const g = Math.round(62 * shade);
      const b = Math.round(46 * shade);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createRugTexture(T, accentHex) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#d6cec2";
  ctx.fillRect(0, 0, 256, 256);

  const r = (accentHex >> 16) & 255;
  const g = (accentHex >> 8) & 255;
  const b = accentHex & 255;
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.45)`;
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 224, 224);

  ctx.strokeStyle = "rgba(45, 40, 36, 0.16)";
  ctx.lineWidth = 2;
  for (let i = 28; i < 230; i += 24) {
    ctx.beginPath();
    ctx.moveTo(28, i);
    ctx.lineTo(228, i);
    ctx.stroke();
  }

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function createWaterRippleTexture(T) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);

  let s = 515;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const w = 12 + rand() * 34;
    const shade = Math.round(100 + rand() * 65);
    ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.28)`;
    ctx.fillRect(x, y, w, 2);
  }

  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

/* =========================================================
   Hero 3D NYC 5-Borough Architectural Scale Model (60fps)
   ========================================================= */
export class SkylineStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.hiddenOrSkipped = false;
    this.rafId = null;
    this.lastTime = 0;
    this.activeBorough = "overview";
    this.targetCamPos = null;
    this.targetLookAt = null;
    this.beacons = [];
    this.boroughRings = {};
    this.dataPulses = [];
    this.ferries = [];
    this.waterTex = null;
    this.waterGeo = null;
    this.waterBaseY = null;
    this.pointerOffset = { x: 0, y: 0 };
    this.fallbackMode = false;
  }

  async init() {
    const libs = await loadThree();
    if (!libs) {
      this.initCanvasFallback();
      return;
    }

    const {
      THREE: T,
      OrbitControls: Controls,
      RoomEnvironment: Env,
    } = libs;
    this.T = T;

    this.scene = new T.Scene();
    this.scene.fog = new T.FogExp2(0x05070e, 0.015);

    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || 720;

    this.camera = new T.PerspectiveCamera(40, width / height, 0.2, 260);
    this.camera.position.set(2.2, 5.2, 20.5);

    this.renderer = new T.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;

    const pmrem = new T.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new Env(), 0.04).texture;
    this.scene.environmentIntensity = 0.3;
    pmrem.dispose();

    this.controls = new Controls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enableZoom = false;
    this.controls.enablePan = false;
    this.controls.maxPolarAngle = Math.PI / 2.08;
    this.controls.minPolarAngle = 0.22;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.42;
    this.controls.target.set(-0.8, 3.0, 0.0);

    // Immediately yield camera control if user drags so it never feels stuck
    this.controls.addEventListener("start", () => {
      this.isFlying = false;
    });

    this.targetCamPos = new T.Vector3(2.2, 5.2, 20.5);
    this.targetLookAt = new T.Vector3(-0.8, 3.0, 0.0);

    this.buildLights(T);
    this.buildHarborWater(T);
    this.buildCityscape(T);
    this.buildLandmarks(T);
    this.buildDataArcs(T);
    this.buildHarborFerries(T);
    this.buildParticles(T);

    // Pre-compile shaders before first frame to avoid initial stutter
    this.renderer.compile(this.scene, this.camera);

    this.canvas.addEventListener(
      "pointermove",
      (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.pointerOffset.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        this.pointerOffset.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      },
      { passive: true }
    );

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.canvas);
    this.handleResize();
    this.rafId = requestAnimationFrame(this.animate);
  }

  buildLights(T) {
    // Low-key NYC moonlight & ambient fill for authentic night skyline look
    const hemi = new T.HemisphereLight(0x5271ad, 0x050811, 0.42);
    this.scene.add(hemi);

    this.sunLight = new T.DirectionalLight(0x9ec5ff, 0.68);
    this.sunLight.position.set(18, 22, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 68;
    const d = 20;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);

    const coolRim = new T.DirectionalLight(0x38bdf8, 0.5);
    coolRim.position.set(-20, 14, -18);
    this.scene.add(coolRim);

    const midtownWarm = new T.PointLight(0xf59e0b, 2.2, 22);
    midtownWarm.position.set(-2.2, 6.5, -0.5);
    this.scene.add(midtownWarm);
    this.pointerLight = midtownWarm;

    const brooklynTeal = new T.PointLight(0x2dd4bf, 1.35, 18);
    brooklynTeal.position.set(4.8, 4.5, 3.6);
    this.scene.add(brooklynTeal);
  }

  buildHarborWater(T) {
    // Subtle dark spatial grid across New York Harbor
    const grid = new T.GridHelper(38, 30, 0x1e4e5f, 0x0b1526);
    grid.position.y = 0.02;
    grid.material.opacity = 0.14;
    grid.material.transparent = true;
    this.scene.add(grid);

    // Radial alpha fade so harbor water frames the 5 boroughs without covering the background skyline
    const alphaCanvas = document.createElement("canvas");
    alphaCanvas.width = 256;
    alphaCanvas.height = 256;
    const aCtx = alphaCanvas.getContext("2d");
    const rad = aCtx.createRadialGradient(128, 128, 36, 128, 128, 126);
    rad.addColorStop(0, "rgba(255,255,255,1)");
    rad.addColorStop(0.68, "rgba(255,255,255,0.78)");
    rad.addColorStop(1, "rgba(0,0,0,0)");
    aCtx.fillStyle = rad;
    aCtx.fillRect(0, 0, 256, 256);
    const waterAlphaMap = new T.CanvasTexture(alphaCanvas);

    // Lightweight 24x24 animated rippling dark night harbor water
    this.waterTex = createWaterRippleTexture(T);
    const geo = new T.PlaneGeometry(42, 42, 24, 24);
    geo.rotateX(-Math.PI / 2);
    this.waterGeo = geo;
    this.waterBaseY = new Float32Array(geo.attributes.position.count);
    for (let i = 0; i < geo.attributes.position.count; i++) {
      this.waterBaseY[i] = geo.attributes.position.getY(i);
    }

    const waterMat = new T.MeshPhysicalMaterial({
      color: 0x030812,
      metalness: 0.45,
      roughness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      bumpMap: this.waterTex,
      bumpScale: 0.03,
      roughnessMap: this.waterTex,
      alphaMap: waterAlphaMap,
      transparent: true,
      opacity: 0.78,
    });
    const water = new T.Mesh(geo, waterMat);
    water.position.y = -0.02;
    water.receiveShadow = true;
    this.scene.add(water);
  }

  buildCityscape(T) {
    // Sleek dark architectural glass & brushed-metal PBR materials (no 2D window textures)
    const towerMats = [
      new T.MeshPhysicalMaterial({
        color: 0x0f172a,
        metalness: 0.78,
        roughness: 0.18,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
      }),
      new T.MeshPhysicalMaterial({
        color: 0x132036,
        metalness: 0.82,
        roughness: 0.15,
        clearcoat: 0.95,
        clearcoatRoughness: 0.1,
      }),
      new T.MeshPhysicalMaterial({
        color: 0x181f2c,
        metalness: 0.7,
        roughness: 0.24,
        clearcoat: 0.75,
        clearcoatRoughness: 0.18,
      }),
    ];

    const bandMats = {
      0xf5bd58: new T.MeshBasicMaterial({ color: 0xf5bd58, transparent: true, opacity: 0.72 }),
      0x2dd4bf: new T.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.68 }),
      0x38bdf8: new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.68 }),
      0xfb7185: new T.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.65 }),
      0xa78bfa: new T.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.65 }),
    };

    const plinthBaseMat = new T.MeshStandardMaterial({ color: 0x0d1320, roughness: 0.82, metalness: 0.15 });
    const parkMat = new T.MeshStandardMaterial({ color: 0x0c1f1a, roughness: 0.92, metalness: 0.05 });
    const treeMat = new T.MeshStandardMaterial({ color: 0x14382c, roughness: 0.88 });
    const roofMechMat = new T.MeshStandardMaterial({ color: 0x1e2738, roughness: 0.6, metalness: 0.5 });

    const clusterDefs = [
      { name: "Manhattan", cx: -2.2, cz: -1.0, cols: 4, rows: 10, stepX: 0.92, stepZ: 1.05, minH: 2.0, maxH: 7.4, color: 0xf5bd58, isManhattan: true },
      { name: "Brooklyn", cx: 4.8, cz: 3.6, cols: 5, rows: 5, stepX: 1.0, stepZ: 1.0, minH: 0.9, maxH: 3.8, color: 0x2dd4bf },
      { name: "Queens", cx: 9.8, cz: -2.6, cols: 5, rows: 4, stepX: 1.02, stepZ: 1.05, minH: 0.9, maxH: 4.4, color: 0x38bdf8 },
      { name: "Bronx", cx: 2.4, cz: -10.5, cols: 5, rows: 3, stepX: 1.05, stepZ: 1.05, minH: 0.8, maxH: 2.7, color: 0xfb7185 },
      { name: "Staten Island", cx: -10.5, cz: 9.5, cols: 4, rows: 3, stepX: 1.1, stepZ: 1.1, minH: 0.55, maxH: 1.8, color: 0xa78bfa },
    ];

    let seed = 101;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    clusterDefs.forEach((cluster, cIdx) => {
      const group = new T.Group();
      const totalW = cluster.cols * cluster.stepX;
      const totalD = cluster.rows * cluster.stepZ;
      const rx = totalW * 0.66;
      const rz = totalD * 0.62;

      // Oval / circular island plinth with individual emissive material for selective highlight
      const padMat = plinthBaseMat.clone();
      padMat.emissive = new T.Color(cluster.color);
      padMat.emissiveIntensity = 0.0;

      const pad = new T.Mesh(
        new T.CylinderGeometry(1.0, 1.07, 0.28, 48),
        padMat
      );
      pad.position.set(cluster.cx, 0.11, cluster.cz);
      pad.scale.set(rx, 1, rz);
      pad.receiveShadow = true;
      pad.castShadow = true;
      group.add(pad);

      // Calm steady oval/circular shoreline curb
      const curb = new T.Mesh(
        new T.RingGeometry(0.98, 1.015, 64),
        new T.MeshBasicMaterial({
          color: cluster.color,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.22,
        })
      );
      curb.rotation.x = -Math.PI / 2;
      curb.position.set(cluster.cx, 0.255, cluster.cz);
      curb.scale.set(rx, rz, 1);
      group.add(curb);

      // Selective radar ring — ONLY visible & pulsing when this specific borough is selected
      const radarRing = new T.Mesh(
        new T.RingGeometry(0.97, 1.02, 64),
        new T.MeshBasicMaterial({
          color: cluster.color,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.75,
        })
      );
      radarRing.rotation.x = -Math.PI / 2;
      radarRing.position.set(cluster.cx, 0.06, cluster.cz);
      const baseRx = rx * 1.04;
      const baseRz = rz * 1.04;
      radarRing.scale.set(baseRx, baseRz, 1);
      radarRing.visible = false;
      group.add(radarRing);

      this.boroughRings[cluster.name] = {
        padMat,
        curb,
        radarRing,
        baseRx,
        baseRz,
        phase: cIdx * 0.25,
      };

      // Central Park oasis inside Midtown/Upper Manhattan
      if (cluster.isManhattan) {
        const park = new T.Mesh(new T.BoxGeometry(1.45, 0.04, 2.4), parkMat);
        park.position.set(cluster.cx, 0.26, cluster.cz - 2.3);
        park.receiveShadow = true;
        group.add(park);

        for (let t = 0; t < 16; t++) {
          const tx = cluster.cx + (rand() - 0.5) * 1.15;
          const tz = cluster.cz - 2.3 + (rand() - 0.5) * 2.1;
          const crown = new T.Mesh(new T.DodecahedronGeometry(0.14 + rand() * 0.08, 0), treeMat);
          crown.position.set(tx, 0.39, tz);
          crown.castShadow = true;
          group.add(crown);
        }
      }

      // Non-overlapping city street-block grid clipped cleanly inside the oval/circular island
      for (let gx = 0; gx < cluster.cols; gx++) {
        for (let gz = 0; gz < cluster.rows; gz++) {
          const x = cluster.cx + (gx - (cluster.cols - 1) / 2) * cluster.stepX;
          const z = cluster.cz + (gz - (cluster.rows - 1) / 2) * cluster.stepZ;

          const nx = (x - cluster.cx) / rx;
          const nz = (z - cluster.cz) / rz;
          if (nx * nx + nz * nz > 0.74) continue;

          // Reserve blocks for Central Park and Landmark towers
          if (cluster.isManhattan) {
            if (Math.abs(x - cluster.cx) < 0.85 && z < cluster.cz - 0.9 && z > cluster.cz - 3.7) continue;
            if (Math.hypot(x - -2.6, z - 2.4) < 0.95) continue; // One WTC
            if (Math.hypot(x - -1.8, z - 0.1) < 0.95) continue; // Empire State
            if (Math.hypot(x - -2.8, z - -0.6) < 0.8) continue; // Chrysler
          }

          if (rand() < 0.1) continue; // Open plaza / avenue breathing room

          const w = cluster.stepX * (0.58 + rand() * 0.16);
          const d = cluster.stepZ * (0.58 + rand() * 0.16);

          // Manhattan towers taper realistically higher in Midtown & Lower Manhattan
          let heightBias = 1.0;
          if (cluster.isManhattan) {
            const isDowntown = z > cluster.cz + 2.0;
            const isMidtown = Math.abs(z - cluster.cz) < 1.8;
            heightBias = isMidtown ? 1.15 : isDowntown ? 0.95 : 0.48;
          }

          const h = Math.max(
            0.55,
            (cluster.minH + Math.pow(rand(), 1.35) * (cluster.maxH - cluster.minH)) * heightBias
          );

          const mat = towerMats[(gx + gz + cIdx) % towerMats.length];
          const bandMat = bandMats[cluster.color] || bandMats[0xf5bd58];

          const body = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
          body.position.set(x, h / 2 + 0.24, z);
          body.castShadow = true;
          body.receiveShadow = true;
          group.add(body);

          // 3D architectural sky-lobby light band & structural roof fin details (replaces window texture)
          if (h > 1.8) {
            const topBand = new T.Mesh(new T.BoxGeometry(w + 0.025, 0.038, d + 0.025), bandMat);
            topBand.position.set(x, h + 0.16, z);
            group.add(topBand);
          }

          if (h > 3.2) {
            const midBand = new T.Mesh(new T.BoxGeometry(w + 0.02, 0.03, d + 0.02), bandMat);
            midBand.position.set(x, h * 0.62 + 0.24, z);
            group.add(midBand);

            const tierH = h * 0.22;
            const tier = new T.Mesh(new T.BoxGeometry(w * 0.68, tierH, d * 0.68), mat);
            tier.position.set(x, h + tierH / 2 + 0.24, z);
            tier.castShadow = true;
            group.add(tier);

            const crown = new T.Mesh(
              new T.BoxGeometry(w * 0.56, 0.045, d * 0.56),
              bandMat
            );
            crown.position.set(x, h + tierH + 0.26, z);
            group.add(crown);

            const mech = new T.Mesh(new T.BoxGeometry(w * 0.34, 0.18, d * 0.34), roofMechMat);
            mech.position.set(x, h + tierH + 0.36, z);
            group.add(mech);
          }
        }
      }

      // Rotating octahedral beacon (wireframe + bright core + pulsing halo ring)
      const pinGroup = new T.Group();
      pinGroup.position.set(cluster.cx, cluster.maxH + 1.7, cluster.cz);

      const diamond = new T.Mesh(
        new T.OctahedronGeometry(0.32, 0),
        new T.MeshBasicMaterial({ color: cluster.color, wireframe: true })
      );
      pinGroup.add(diamond);

      const core = new T.Mesh(
        new T.OctahedronGeometry(0.16, 0),
        new T.MeshBasicMaterial({ color: 0xffffff })
      );
      pinGroup.add(core);

      const ring = new T.Mesh(
        new T.RingGeometry(0.46, 0.62, 32),
        new T.MeshBasicMaterial({
          color: cluster.color,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      pinGroup.add(ring);

      group.add(pinGroup);
      this.beacons.push({
        group: pinGroup,
        head: diamond,
        ring,
        baseY: cluster.maxH + 1.7,
        phase: cIdx * 1.15,
      });

      this.scene.add(group);
    });
  }

  buildLandmarks(T) {
    // 1. One World Trade Center (Lower Manhattan chamfered tapered glass spire)
    const wtcGroup = new T.Group();
    wtcGroup.position.set(-2.6, 0.24, 2.4);

    const wtcGlass = new T.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      metalness: 0.82,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const wtcBase = new T.Mesh(
      new T.BoxGeometry(0.86, 1.5, 0.86),
      new T.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
    );
    wtcBase.position.y = 0.75;
    wtcBase.castShadow = true;
    wtcGroup.add(wtcBase);

    const wtcShaft = new T.Mesh(new T.CylinderGeometry(0.34, 0.6, 7.6, 8), wtcGlass);
    wtcShaft.position.y = 5.3;
    wtcShaft.rotation.y = Math.PI / 8;
    wtcShaft.castShadow = true;
    wtcGroup.add(wtcShaft);

    const wtcRing = new T.Mesh(
      new T.CylinderGeometry(0.36, 0.36, 0.14, 16),
      new T.MeshBasicMaterial({ color: 0xbae6fd })
    );
    wtcRing.position.y = 9.15;
    wtcGroup.add(wtcRing);

    const wtcSpire = new T.Mesh(
      new T.CylinderGeometry(0.02, 0.055, 2.5, 8),
      new T.MeshBasicMaterial({ color: 0xffffff })
    );
    wtcSpire.position.y = 10.45;
    wtcGroup.add(wtcSpire);
    this.scene.add(wtcGroup);

    // 2. Empire State Building (Sleek dark Art Deco limestone setbacks + golden setback collars & mast)
    const esbGroup = new T.Group();
    esbGroup.position.set(-1.8, 0.24, 0.1);
    const esbMat = new T.MeshPhysicalMaterial({
      color: 0x1b2436,
      roughness: 0.34,
      metalness: 0.55,
      clearcoat: 0.6,
    });
    const esbTrimMat = new T.MeshBasicMaterial({ color: 0xf5bd58, transparent: true, opacity: 0.78 });

    [
      { w: 0.92, d: 0.78, h: 1.5, y: 0.75 },
      { w: 0.72, d: 0.6, h: 4.1, y: 3.55 },
      { w: 0.5, d: 0.44, h: 1.8, y: 6.5 },
      { w: 0.34, d: 0.32, h: 0.85, y: 7.82 },
    ].forEach((t, idx) => {
      const m = new T.Mesh(new T.BoxGeometry(t.w, t.h, t.d), esbMat);
      m.position.y = t.y;
      m.castShadow = true;
      esbGroup.add(m);

      if (idx > 0) {
        const collar = new T.Mesh(new T.BoxGeometry(t.w + 0.03, 0.04, t.d + 0.03), esbTrimMat);
        collar.position.y = t.y + t.h / 2 - 0.04;
        esbGroup.add(collar);
      }
    });

    const esbMast = new T.Mesh(
      new T.CylinderGeometry(0.03, 0.14, 1.9, 12),
      new T.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf5bd58, emissiveIntensity: 0.95 })
    );
    esbMast.position.y = 9.2;
    esbGroup.add(esbMast);
    this.scene.add(esbGroup);

    // 3. Chrysler-Inspired Art Deco Spire
    const chryslerGroup = new T.Group();
    chryslerGroup.position.set(-2.8, 0.24, -0.6);
    const chryslerBody = new T.Mesh(new T.BoxGeometry(0.64, 5.4, 0.64), esbMat);
    chryslerBody.position.y = 2.7;
    chryslerBody.castShadow = true;
    chryslerGroup.add(chryslerBody);

    const silverMat = new T.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.3,
      metalness: 0.92,
      roughness: 0.15,
    });
    for (let i = 0; i < 4; i++) {
      const dome = new T.Mesh(
        new T.CylinderGeometry(0.28 - i * 0.06, 0.32 - i * 0.06, 0.36, 12),
        silverMat
      );
      dome.position.y = 5.58 + i * 0.34;
      chryslerGroup.add(dome);
    }
    const needle = new T.Mesh(new T.ConeGeometry(0.06, 1.2, 8), silverMat);
    needle.position.y = 7.4;
    chryslerGroup.add(needle);
    this.scene.add(chryslerGroup);

    // 4. Brooklyn Bridge & Queensboro Span
    this.buildDetailedBridge(T, new T.Vector3(-0.3, 0.2, 2.2), new T.Vector3(2.8, 0.2, 3.3), 0xf5bd58);
    this.buildDetailedBridge(T, new T.Vector3(-0.3, 0.2, -2.5), new T.Vector3(6.8, 0.2, -2.6), 0x2dd4bf);
  }

  buildDetailedBridge(T, p1, p2, lightColor) {
    const mid = p1.clone().lerp(p2, 0.5);
    const len = p1.distanceTo(p2);
    const angle = Math.atan2(p2.x - p1.x, p2.z - p1.z);

    const bridgeGroup = new T.Group();
    bridgeGroup.position.copy(mid);
    bridgeGroup.rotation.y = angle;

    const stoneMat = new T.MeshStandardMaterial({ color: 0x7c7468, roughness: 0.78, metalness: 0.1 });
    const steelMat = new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.8 });

    const deck = new T.Mesh(new T.BoxGeometry(0.56, 0.12, len), steelMat);
    deck.position.y = 0.72;
    deck.castShadow = true;
    bridgeGroup.add(deck);

    const lampStrip = new T.Mesh(
      new T.BoxGeometry(0.08, 0.04, len * 0.94),
      new T.MeshBasicMaterial({ color: lightColor })
    );
    lampStrip.position.y = 0.8;
    bridgeGroup.add(lampStrip);

    const z1 = -len * 0.25;
    const z2 = len * 0.25;
    [z1, z2].forEach((zOff) => {
      [-0.2, 0, 0.2].forEach((xCol) => {
        const col = new T.Mesh(new T.BoxGeometry(0.11, 2.55, 0.24), stoneMat);
        col.position.set(xCol, 1.27, zOff);
        col.castShadow = true;
        bridgeGroup.add(col);
      });
      const crown = new T.Mesh(new T.BoxGeometry(0.62, 0.22, 0.28), stoneMat);
      crown.position.set(0, 2.52, zOff);
      bridgeGroup.add(crown);
    });

    const cableMat = new T.MeshBasicMaterial({ color: 0xe2e8f0 });
    const stayVertices = [];
    const necklacePoints = [];

    [-0.25, 0.25].forEach((xSide) => {
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(xSide, 0.78, -len * 0.5),
        new T.Vector3(xSide, 2.55, z1),
        new T.Vector3(xSide, 1.15, 0),
        new T.Vector3(xSide, 2.55, z2),
        new T.Vector3(xSide, 0.78, len * 0.5),
      ]);
      bridgeGroup.add(new T.Mesh(new T.TubeGeometry(curve, 28, 0.02, 6, false), cableMat));

      // Iconic NYC suspension-cable necklace string lights
      curve.getPoints(26).forEach((pt) => necklacePoints.push(pt.x, pt.y + 0.03, pt.z));

      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        stayVertices.push(xSide, 2.5, z1, xSide, 0.78, z1 + i * (len * 0.07));
        stayVertices.push(xSide, 2.5, z2, xSide, 0.78, z2 + i * (len * 0.07));
      }
    });

    const bulbGeo = new T.BufferGeometry();
    bulbGeo.setAttribute("position", new T.Float32BufferAttribute(necklacePoints, 3));
    bridgeGroup.add(
      new T.Points(bulbGeo, new T.PointsMaterial({ color: lightColor, size: 0.11 }))
    );

    const stayGeo = new T.BufferGeometry();
    stayGeo.setAttribute("position", new T.Float32BufferAttribute(stayVertices, 3));
    bridgeGroup.add(
      new T.LineSegments(
        stayGeo,
        new T.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 })
      )
    );

    this.scene.add(bridgeGroup);
  }

  buildDataArcs(T) {
    const arcs = [
      { from: [-2.2, 4.5, -0.5], to: [4.8, 2.8, 3.6], peak: 8.2, color: 0x2dd4bf },
      { from: [-2.2, 4.5, -1.5], to: [9.8, 2.8, -2.6], peak: 9.0, color: 0x38bdf8 },
      { from: [-2.2, 4.5, -3.5], to: [2.4, 2.4, -10.5], peak: 8.5, color: 0xfb7185 },
      { from: [-2.6, 4.5, 2.4], to: [-10.5, 1.9, 9.5], peak: 9.2, color: 0xa78bfa },
    ];

    arcs.forEach((def, idx) => {
      const pStart = new T.Vector3(...def.from);
      const pEnd = new T.Vector3(...def.to);
      const pMid = pStart.clone().lerp(pEnd, 0.5);
      pMid.y = def.peak;

      const curve = new T.QuadraticBezierCurve3(pStart, pMid, pEnd);
      const lineGeo = new T.BufferGeometry().setFromPoints(curve.getPoints(44));
      this.scene.add(
        new T.Line(
          lineGeo,
          new T.LineBasicMaterial({ color: def.color, transparent: true, opacity: 0.3 })
        )
      );

      const orb = new T.Mesh(
        new T.SphereGeometry(0.13, 10, 10),
        new T.MeshBasicMaterial({ color: 0xffffff })
      );
      const halo = new T.Mesh(
        new T.SphereGeometry(0.26, 10, 10),
        new T.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.42 })
      );
      orb.add(halo);
      this.scene.add(orb);

      this.dataPulses.push({ orb, curve, speed: 0.18 + idx * 0.03, offset: idx * 0.25 });
    });
  }

  buildHarborFerries(T) {
    // Subtle animated NYC harbor ferry boats gliding across the water
    const routes = [
      { from: new T.Vector3(-8.5, 0.08, 8.2), to: new T.Vector3(-2.6, 0.08, 4.8), speed: 0.045 },
      { from: new T.Vector3(1.2, 0.08, 5.2), to: new T.Vector3(1.2, 0.08, -4.8), speed: 0.038 },
    ];

    routes.forEach((r, i) => {
      const boat = new T.Group();
      const hull = new T.Mesh(
        new T.BoxGeometry(0.18, 0.1, 0.48),
        new T.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 0.4 })
      );
      boat.add(hull);
      const cabin = new T.Mesh(
        new T.BoxGeometry(0.14, 0.1, 0.26),
        new T.MeshBasicMaterial({ color: 0xfef3c7 })
      );
      cabin.position.y = 0.08;
      boat.add(cabin);

      boat.lookAt(r.to);
      this.scene.add(boat);
      this.ferries.push({ boat, from: r.from, to: r.to, speed: r.speed, offset: i * 0.4 });
    });
  }

  buildParticles(T) {
    const count = 200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 56;
      positions[i * 3 + 1] = 1.2 + Math.random() * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 56;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(positions, 3));
    this.particles = new T.Points(
      geo,
      new T.PointsMaterial({ color: 0xe2e8f0, size: 0.1, transparent: true, opacity: 0.4 })
    );
    this.scene.add(this.particles);
  }

  flyToBorough(boroughKey) {
    this.activeBorough = boroughKey;
    const meta = BOROUGH_META[boroughKey] || BOROUGH_META.overview;
    if (this.fallbackMode) return;
    if (this.T && this.targetCamPos && this.targetLookAt) {
      this.targetCamPos.set(...meta.cameraPos);
      this.targetLookAt.set(...meta.target);
      this.isFlying = true;
    }
  }

  setVisibilitySkipped(skipped) {
    this.hiddenOrSkipped = skipped;
  }

  handleResize() {
    if (!this.renderer || !this.camera) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    this.camera.aspect = aspect;
    // Widen FOV on narrow portrait phone screens so all 5 NYC boroughs fit cleanly
    this.camera.fov = aspect < 0.9 ? Math.min(64, 40 / Math.max(aspect, 0.62)) : 40;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
  }

  animate = (time = 0) => {
    this.rafId = requestAnimationFrame(this.animate);
    if (this.hiddenOrSkipped) {
      this.lastTime = time;
      return;
    }

    const dt = this.lastTime ? Math.min((time - this.lastTime) * 0.001, 0.05) : 0.016;
    this.lastTime = time;
    const t = time * 0.001;

    // GPU texture offset scroll + lightweight vertex wave on 28x28 water plane
    if (this.waterTex) {
      this.waterTex.offset.x = (this.waterTex.offset.x + dt * 0.018) % 1;
      this.waterTex.offset.y = (this.waterTex.offset.y + dt * 0.012) % 1;
    }
    if (this.waterGeo && this.waterBaseY) {
      const pos = this.waterGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setY(
          i,
          this.waterBaseY[i] + Math.sin(x * 0.25 + t * 1.4) * 0.04 + Math.cos(z * 0.28 + t * 1.1) * 0.04
        );
      }
      pos.needsUpdate = true;
    }

    // Rotating octahedral beacons + halo rings
    for (const b of this.beacons) {
      b.group.position.y = b.baseY + Math.sin(t * 2.0 + b.phase) * 0.28;
      b.head.rotation.y += dt * 1.25;
      if (b.ring) {
        const s = 1 + Math.sin(t * 2.3 + b.phase) * 0.14;
        b.ring.scale.set(s, s, 1);
      }
    }

    // Selective borough base highlight: ONLY the selected city base glows & pulses; others stay calm
    for (const [name, vis] of Object.entries(this.boroughRings)) {
      const isSelected = this.activeBorough !== "overview" && name === this.activeBorough;
      if (isSelected) {
        const cycle = (t * 0.45) % 1;
        const expand = 1 + cycle * 0.18;
        vis.radarRing.visible = true;
        vis.radarRing.scale.set(vis.baseRx * expand, vis.baseRz * expand, 1);
        vis.radarRing.material.opacity = 0.78 * (1 - cycle);
        vis.curb.material.opacity = 0.88;
        vis.padMat.emissiveIntensity = 0.22;
      } else {
        vis.radarRing.visible = false;
        vis.curb.material.opacity = this.activeBorough === "overview" ? 0.22 : 0.1;
        vis.padMat.emissiveIntensity = 0.0;
      }
    }

    // Traveling light orbs along 3D Bezier data arcs
    for (const dp of this.dataPulses) {
      const u = (t * dp.speed + dp.offset) % 1;
      dp.curve.getPointAt(u, dp.orb.position);
    }

    for (const f of this.ferries) {
      const pingPong = Math.abs(((t * f.speed + f.offset) % 2) - 1);
      f.boat.position.lerpVectors(f.from, f.to, pingPong);
    }

    // Subtle pointer-reactive lighting & particle drift
    if (this.sunLight) {
      this.sunLight.position.x = 18 + this.pointerOffset.x * 5;
    }
    if (this.pointerLight) {
      this.pointerLight.position.x = -2.2 + this.pointerOffset.x * 2.5;
      this.pointerLight.position.z = -0.5 + this.pointerOffset.y * 2.5;
    }
    if (this.particles) {
      this.particles.rotation.y += dt * 0.025 + this.pointerOffset.x * 0.0012;
    }

    if (this.isFlying && this.targetCamPos && this.targetLookAt) {
      const alpha = 1 - Math.exp(-4.5 * dt);
      this.camera.position.lerp(this.targetCamPos, alpha);
      this.controls.target.lerp(this.targetLookAt, alpha);
      if (this.camera.position.distanceTo(this.targetCamPos) < 0.1) {
        this.isFlying = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  initCanvasFallback() {
    this.fallbackMode = true;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;

    const draw = (time = 0) => {
      this.rafId = requestAnimationFrame(draw);
      if (this.hiddenOrSkipped) return;
      const w = (this.canvas.width = this.canvas.clientWidth || 960);
      const h = (this.canvas.height = this.canvas.clientHeight || 540);
      ctx.clearRect(0, 0, w, h);

      const t = time * 0.0007;
      for (let i = 0; i < 36; i++) {
        const x = w * 0.22 + i * (w * 0.56 / 36) + Math.sin(t + i) * 6;
        const bh = 55 + ((i * 41) % 175);
        ctx.fillStyle = i % 3 === 0 ? "rgba(245, 189, 88, 0.55)" : "rgba(45, 212, 191, 0.35)";
        ctx.fillRect(x, h * 0.74 - bh, 14, bh);
      }
    };
    draw();
  }
}

/* =========================================================
   Photorealistic Studio 3D Architectural Cutaway Room Model
   ========================================================= */
export class RoomHologramStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.hiddenOrSkipped = false;
    this.currentType = "Entire home/apt";
    this.morphScale = 1;
  }

  async init() {
    const libs = await loadThree();
    if (!libs) return;

    const { THREE: T, OrbitControls: Controls, RoomEnvironment: Env, RoundedBoxGeometry: RBox } = libs;
    this.T = T;
    this.RBox = RBox;

    this.scene = new T.Scene();
    const width = this.canvas.clientWidth || 500;
    const height = this.canvas.clientHeight || 340;

    this.camera = new T.PerspectiveCamera(36, width / height, 0.1, 100);
    this.camera.position.set(5.4, 4.4, 5.8);

    this.renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    // Realistic PBR environment reflections
    const pmrem = new T.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new Env(), 0.04).texture;
    this.scene.environmentIntensity = 0.65;

    this.controls = new Controls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enableZoom = false;
    this.controls.maxPolarAngle = Math.PI / 2.15;
    this.controls.minPolarAngle = 0.3;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.55;
    this.controls.target.set(0, 0.72, 0);

    // Studio 3-Point Architectural Lighting with Real Soft Shadows
    const hemi = new T.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
    this.scene.add(hemi);

    const sunLight = new T.DirectionalLight(0xfff1d6, 2.2);
    sunLight.position.set(5.5, 8.5, 4.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 22;
    const s = 4.2;
    sunLight.shadow.camera.left = -s;
    sunLight.shadow.camera.right = s;
    sunLight.shadow.camera.top = s;
    sunLight.shadow.camera.bottom = -s;
    sunLight.shadow.bias = -0.0008;
    this.scene.add(sunLight);

    const coolFill = new T.DirectionalLight(0x7dd3fc, 0.9);
    coolFill.position.set(-5, 4, -4);
    this.scene.add(coolFill);

    this.interiorLampLight = new T.PointLight(0xffca7a, 3.2, 8);
    this.interiorLampLight.position.set(0, 1.6, 0);
    this.interiorLampLight.castShadow = true;
    this.scene.add(this.interiorLampLight);

    // Subtle matte gallery shadow-catcher floor beneath the architectural model
    const stageBase = new T.Mesh(
      new T.CylinderGeometry(3.8, 4.0, 0.08, 48),
      new T.MeshStandardMaterial({ color: 0x090e1a, roughness: 0.85, metalness: 0.1 })
    );
    stageBase.position.y = -0.14;
    stageBase.receiveShadow = true;
    this.scene.add(stageBase);

    this.woodTex = createWoodPlankTexture(T);
    this.brickTex = createBrickWallTexture(T);

    this.roomGroup = new T.Group();
    this.scene.add(this.roomGroup);
    this.buildLayout("Entire home/apt");

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.canvas);
    this.animate();
  }

  makeBox(w, h, d, radius = 0.03) {
    if (this.RBox) {
      return new this.RBox(w, h, d, 3, radius);
    }
    return new this.T.BoxGeometry(w, h, d);
  }

  buildLayout(roomType) {
    if (!this.T || !this.roomGroup) return;
    const T = this.T;
    this.currentType = roomType;
    this.morphScale = 0.84;

    while (this.roomGroup.children.length > 0) {
      this.roomGroup.remove(this.roomGroup.children[0]);
    }

    const accentPalette = {
      "Entire home/apt": 0xd97706,
      "Private room": 0x0f766e,
      "Shared room": 0xbe123c,
    };
    const accent = accentPalette[roomType] || 0xd97706;

    // Realistic Architectural Materials
    const slabMat = new T.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.75, metalness: 0.1 });
    const floorMat = new T.MeshStandardMaterial({ map: this.woodTex, roughness: 0.42, metalness: 0.05 });
    const plasterMat = new T.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.88, metalness: 0.02 });
    const brickMat = new T.MeshStandardMaterial({ map: this.brickTex, roughness: 0.9, metalness: 0.02 });
    const walnutMat = new T.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.45, metalness: 0.08 });
    const oakMat = new T.MeshStandardMaterial({ color: 0x9c7248, roughness: 0.55, metalness: 0.05 });
    const brassMat = new T.MeshStandardMaterial({ color: 0xd4a24e, roughness: 0.25, metalness: 0.88 });
    const steelMat = new T.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.82 });
    const marbleMat = new T.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.12, metalness: 0.05, clearcoat: 0.9 });
    const glassMat = new T.MeshPhysicalMaterial({
      color: 0xcbe7ff,
      roughness: 0.05,
      metalness: 0.05,
      transmission: 0.72,
      transparent: true,
      opacity: 0.42,
      ior: 1.5,
    });
    const linenMat = new T.MeshStandardMaterial({ color: 0xe7e2d9, roughness: 0.92 });
    const accentFabricMat = new T.MeshStandardMaterial({ color: accent, roughness: 0.82 });
    const rugMat = new T.MeshStandardMaterial({ map: createRugTexture(T, accent), roughness: 0.95 });

    // Architectural Plinth & Hardwood Floor Deck
    const plinth = new T.Mesh(this.makeBox(4.7, 0.16, 3.7, 0.02), slabMat);
    plinth.position.y = -0.02;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    this.roomGroup.add(plinth);

    const woodFloor = new T.Mesh(new T.BoxGeometry(4.5, 0.04, 3.5), floorMat);
    woodFloor.position.y = 0.08;
    woodFloor.receiveShadow = true;
    this.roomGroup.add(woodFloor);

    // Back Exposed-Brick Wall + Left Cutaway Wall with Cast-Iron NYC Industrial Window
    const backWall = new T.Mesh(new T.BoxGeometry(4.6, 1.75, 0.12), brickMat);
    backWall.position.set(0, 0.92, -1.78);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.roomGroup.add(backWall);

    // Baseboard trim
    const baseboard = new T.Mesh(new T.BoxGeometry(4.52, 0.1, 0.04), plasterMat);
    baseboard.position.set(0, 0.14, -1.7);
    this.roomGroup.add(baseboard);

    // Left Wall with Real Window Frame + Glass Pane
    const leftWallBottom = new T.Mesh(new T.BoxGeometry(0.12, 0.45, 3.58), plasterMat);
    leftWallBottom.position.set(-2.28, 0.28, 0);
    leftWallBottom.castShadow = true;
    leftWallBottom.receiveShadow = true;
    this.roomGroup.add(leftWallBottom);

    const leftWallTop = new T.Mesh(new T.BoxGeometry(0.12, 0.25, 3.58), plasterMat);
    leftWallTop.position.set(-2.28, 1.67, 0);
    leftWallTop.castShadow = true;
    this.roomGroup.add(leftWallTop);

    [-1.4, 1.4].forEach((zPos) => {
      const pillar = new T.Mesh(new T.BoxGeometry(0.12, 1.15, 0.72), plasterMat);
      pillar.position.set(-2.28, 1.05, zPos);
      pillar.castShadow = true;
      this.roomGroup.add(pillar);
    });

    // Industrial steel-mullioned NYC loft window on left wall
    const windowGlass = new T.Mesh(new T.BoxGeometry(0.03, 1.05, 2.05), glassMat);
    windowGlass.position.set(-2.28, 1.02, 0);
    this.roomGroup.add(windowGlass);

    [-1.02, -0.34, 0.34, 1.02].forEach((mz) => {
      const mullion = new T.Mesh(new T.BoxGeometry(0.06, 1.08, 0.04), steelMat);
      mullion.position.set(-2.28, 1.02, mz);
      this.roomGroup.add(mullion);
    });
    const transBar = new T.Mesh(new T.BoxGeometry(0.06, 0.04, 2.08), steelMat);
    transBar.position.set(-2.28, 1.02, 0);
    this.roomGroup.add(transBar);

    // Helper: Realistic Multi-Part Bed
    const addBed = (x, z, w = 1.32, d = 1.68) => {
      const bedGroup = new T.Group();
      bedGroup.position.set(x, 0.1, z);

      // Wooden frame + legs
      const base = new T.Mesh(this.makeBox(w, 0.18, d, 0.02), walnutMat);
      base.position.y = 0.14;
      base.castShadow = true;
      base.receiveShadow = true;
      bedGroup.add(base);

      // Upholstered headboard
      const headboard = new T.Mesh(this.makeBox(w + 0.04, 0.72, 0.1, 0.03), accentFabricMat);
      headboard.position.set(0, 0.42, -d / 2 + 0.04);
      headboard.castShadow = true;
      bedGroup.add(headboard);

      // Plush mattress
      const mattress = new T.Mesh(this.makeBox(w - 0.06, 0.18, d - 0.08, 0.04), linenMat);
      mattress.position.y = 0.31;
      mattress.castShadow = true;
      bedGroup.add(mattress);

      // Folded duvet blanket
      const duvet = new T.Mesh(this.makeBox(w - 0.02, 0.12, d * 0.62, 0.04), accentFabricMat);
      duvet.position.set(0, 0.37, d * 0.16);
      duvet.castShadow = true;
      bedGroup.add(duvet);

      // Two pillows
      [-w * 0.23, w * 0.23].forEach((px) => {
        const pillow = new T.Mesh(this.makeBox(w * 0.38, 0.1, 0.28, 0.035), linenMat);
        pillow.position.set(px, 0.43, -d / 2 + 0.28);
        pillow.rotation.x = 0.18;
        pillow.castShadow = true;
        bedGroup.add(pillow);
      });

      this.roomGroup.add(bedGroup);
    };

    // Helper: Realistic Warm Table/Floor Lamp
    const addLamp = (x, y, z) => {
      const stem = new T.Mesh(new T.CylinderGeometry(0.018, 0.024, 0.34, 10), brassMat);
      stem.position.set(x, y + 0.17, z);
      this.roomGroup.add(stem);

      const shade = new T.Mesh(
        new T.CylinderGeometry(0.08, 0.14, 0.16, 16),
        new T.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xffb347, emissiveIntensity: 1.2, roughness: 0.6 })
      );
      shade.position.set(x, y + 0.38, z);
      this.roomGroup.add(shade);
    };

    if (roomType === "Entire home/apt") {
      // Full SoHo Penthouse: Living Room (Sofa + Marble Coffee Table + Rug), Kitchen Island + Stools, Glass Partition + Master Suite
      this.interiorLampLight.position.set(-0.9, 1.45, 0.4);
      this.interiorLampLight.color.setHex(0xffcb7d);

      // Glass + black steel interior loft partition
      const partGlass = new T.Mesh(new T.BoxGeometry(0.04, 1.42, 2.2), glassMat);
      partGlass.position.set(0.25, 0.81, -0.62);
      this.roomGroup.add(partGlass);

      const partFrame = new T.Mesh(new T.BoxGeometry(0.07, 1.44, 0.07), steelMat);
      partFrame.position.set(0.25, 0.82, 0.48);
      this.roomGroup.add(partFrame);

      // Woven area rug
      const rug = new T.Mesh(this.makeBox(2.05, 0.025, 1.85, 0.01), rugMat);
      rug.position.set(-1.05, 0.11, 0.52);
      rug.receiveShadow = true;
      this.roomGroup.add(rug);

      // Designer Sofa (base, cushions, backrest, armrests)
      const sofaGroup = new T.Group();
      sofaGroup.position.set(-1.12, 0.12, 0.92);
      const sFrame = new T.Mesh(this.makeBox(1.58, 0.14, 0.72, 0.02), walnutMat);
      sFrame.position.y = 0.12;
      sFrame.castShadow = true;
      sofaGroup.add(sFrame);

      [-0.36, 0.36].forEach((cx) => {
        const seat = new T.Mesh(this.makeBox(0.7, 0.15, 0.64, 0.04), linenMat);
        seat.position.set(cx, 0.26, -0.02);
        seat.castShadow = true;
        sofaGroup.add(seat);
      });
      const sBack = new T.Mesh(this.makeBox(1.56, 0.46, 0.16, 0.04), linenMat);
      sBack.position.set(0, 0.42, 0.28);
      sBack.castShadow = true;
      sofaGroup.add(sBack);

      [-0.72, 0.72].forEach((ax) => {
        const arm = new T.Mesh(this.makeBox(0.14, 0.36, 0.7, 0.03), linenMat);
        arm.position.set(ax, 0.34, 0);
        arm.castShadow = true;
        sofaGroup.add(arm);
      });

      const throwPillow = new T.Mesh(this.makeBox(0.24, 0.22, 0.1, 0.03), accentFabricMat);
      throwPillow.position.set(-0.48, 0.44, 0.14);
      throwPillow.rotation.set(-0.2, 0.25, 0);
      sofaGroup.add(throwPillow);
      this.roomGroup.add(sofaGroup);

      // Marble & Brass Coffee Table
      const cTop = new T.Mesh(this.makeBox(0.9, 0.05, 0.5, 0.02), marbleMat);
      cTop.position.set(-1.12, 0.38, 0.05);
      cTop.castShadow = true;
      this.roomGroup.add(cTop);
      [[-1.48, -0.14], [-0.76, -0.14], [-1.48, 0.24], [-0.76, 0.24]].forEach(([lx, lz]) => {
        const leg = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.28, 8), brassMat);
        leg.position.set(lx, 0.24, lz);
        this.roomGroup.add(leg);
      });

      // Waterfall Marble Kitchen Island + Barstools
      const islandBody = new T.Mesh(this.makeBox(1.28, 0.54, 0.54, 0.02), walnutMat);
      islandBody.position.set(-1.05, 0.37, -1.02);
      islandBody.castShadow = true;
      this.roomGroup.add(islandBody);
      const islandTop = new T.Mesh(this.makeBox(1.34, 0.06, 0.62, 0.02), marbleMat);
      islandTop.position.set(-1.05, 0.66, -1.02);
      islandTop.castShadow = true;
      this.roomGroup.add(islandTop);

      // Master Bedroom Suite
      addBed(1.32, -0.58, 1.42, 1.72);
      const nightStand = new T.Mesh(this.makeBox(0.36, 0.34, 0.36, 0.02), walnutMat);
      nightStand.position.set(1.32, 0.27, -1.45);
      nightStand.castShadow = true;
      this.roomGroup.add(nightStand);
      addLamp(0.45, 0.1, -1.42);

      // Front glass terrace balustrade
      const balconyGlass = new T.Mesh(new T.BoxGeometry(4.48, 0.44, 0.04), glassMat);
      balconyGlass.position.set(0, 0.32, 1.72);
      this.roomGroup.add(balconyGlass);
      const rail = new T.Mesh(new T.BoxGeometry(4.52, 0.04, 0.06), steelMat);
      rail.position.set(0, 0.55, 1.72);
      this.roomGroup.add(rail);
    } else if (roomType === "Private room") {
      // Enclosed Private Suite: Right wall, Queen Bed, Rug, Study Desk + Chair + Nightstand Lamp
      this.interiorLampLight.position.set(-0.5, 1.25, -0.9);
      this.interiorLampLight.color.setHex(0xffe0b2);

      const rightWall = new T.Mesh(new T.BoxGeometry(0.12, 1.75, 3.58), plasterMat);
      rightWall.position.set(2.28, 0.92, 0);
      rightWall.castShadow = true;
      rightWall.receiveShadow = true;
      this.roomGroup.add(rightWall);

      const rug = new T.Mesh(this.makeBox(2.45, 0.025, 2.2, 0.01), rugMat);
      rug.position.set(0.25, 0.11, -0.15);
      rug.receiveShadow = true;
      this.roomGroup.add(rug);

      addBed(0.55, -0.58, 1.55, 1.82);

      const nightStand = new T.Mesh(this.makeBox(0.4, 0.38, 0.38, 0.02), oakMat);
      nightStand.position.set(-0.55, 0.29, -1.42);
      nightStand.castShadow = true;
      this.roomGroup.add(nightStand);
      addLamp(-0.55, 0.48, -1.42);

      // Study Desk + Chair
      const deskTop = new T.Mesh(this.makeBox(1.25, 0.05, 0.54, 0.02), oakMat);
      deskTop.position.set(-1.35, 0.56, 0.92);
      deskTop.castShadow = true;
      this.roomGroup.add(deskTop);
      [[-1.9, 0.7], [-0.8, 0.7], [-1.9, 1.12], [-0.8, 1.12]].forEach(([lx, lz]) => {
        const leg = new T.Mesh(new T.BoxGeometry(0.04, 0.46, 0.04), steelMat);
        leg.position.set(lx, 0.33, lz);
        this.roomGroup.add(leg);
      });

      const chairSeat = new T.Mesh(this.makeBox(0.38, 0.06, 0.38, 0.02), accentFabricMat);
      chairSeat.position.set(-1.35, 0.34, 0.48);
      chairSeat.castShadow = true;
      this.roomGroup.add(chairSeat);
      const chairBack = new T.Mesh(this.makeBox(0.38, 0.34, 0.05, 0.02), accentFabricMat);
      chairBack.position.set(-1.35, 0.5, 0.31);
      this.roomGroup.add(chairBack);
    } else {
      // Shared Room Loft: Slatted Oak Privacy Screen, Dual Beds + Bunk Frame, Shared Table, Warm Edison Pendants
      this.interiorLampLight.position.set(0, 1.55, 0.2);
      this.interiorLampLight.color.setHex(0xffc999);

      for (let z = -1.35; z <= 0.65; z += 0.2) {
        const slat = new T.Mesh(this.makeBox(0.05, 1.5, 0.1, 0.01), oakMat);
        slat.position.set(0, 0.85, z);
        slat.castShadow = true;
        this.roomGroup.add(slat);
      }

      addBed(-1.25, -0.58, 1.15, 1.62);
      addBed(1.25, -0.58, 1.15, 1.62);

      // Steel Bunk Frame on right sleeping pod
      [[0.7, -1.35], [1.8, -1.35], [0.7, 0.2], [1.8, 0.2]].forEach(([px, pz]) => {
        const post = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 1.38, 10), steelMat);
        post.position.set(px, 0.78, pz);
        post.castShadow = true;
        this.roomGroup.add(post);
      });
      const bunkDeck = new T.Mesh(this.makeBox(1.16, 0.12, 1.6, 0.03), walnutMat);
      bunkDeck.position.set(1.25, 1.12, -0.58);
      bunkDeck.castShadow = true;
      this.roomGroup.add(bunkDeck);

      const bunkMattress = new T.Mesh(this.makeBox(1.08, 0.14, 1.52, 0.035), linenMat);
      bunkMattress.position.set(1.25, 1.24, -0.58);
      this.roomGroup.add(bunkMattress);

      // Shared Oak Dining / Work Table + 2 Stools
      const tableTop = new T.Mesh(this.makeBox(1.5, 0.05, 0.68, 0.02), oakMat);
      tableTop.position.set(0, 0.56, 1.12);
      tableTop.castShadow = true;
      this.roomGroup.add(tableTop);
      [[-0.65, 0.84], [0.65, 0.84], [-0.65, 1.4], [0.65, 1.4]].forEach(([lx, lz]) => {
        const leg = new T.Mesh(new T.BoxGeometry(0.04, 0.46, 0.04), steelMat);
        leg.position.set(lx, 0.33, lz);
        this.roomGroup.add(leg);
      });

      addLamp(-0.45, 0.58, 1.12);
    }
  }

  setVisibilitySkipped(skipped) {
    this.hiddenOrSkipped = skipped;
  }

  handleResize() {
    if (!this.renderer || !this.camera) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1.05 ? Math.min(50, 36 / Math.max(aspect, 0.72)) : 36;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    if (this.hiddenOrSkipped) return;

    if (this.roomGroup && this.morphScale < 1) {
      this.morphScale += (1 - this.morphScale) * 0.12;
      this.roomGroup.scale.setScalar(this.morphScale);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };
}
