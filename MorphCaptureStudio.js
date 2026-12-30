/**
 * MorphCaptureStudio — Continuous Cinema Storytelling & Multi-Chapter SDF Renderer.
 * Wires CinemaProps, CinemaFX, EpoxyInjectorGun & CinemaDiskCache (.webp folder + IDB) into a
 * 6-chapter seamless movie ending in a glowing twisted helical Christmas Tree finale:
 *   1. Toy Ball-and-Stick Dowels -> Rectangular Lumber + 3D Joint Rotation, Roll & Reforming
 *   2. Spinning Carbide Circular Saw + Exact Complementary Falling Off-Cut Wedges
 *   3. Glossy Sphere -> Sculpted Wood-Hug -> Matte Obsidian -> Sugar-Rush Candy & Taper
 *   4. Dry-Fit Socket Slide + Cordless 2K Epoxy Injector -> Mirror-Gloss Gem Cure
 *   5. Blue Fresnel X-Ray Glass + CAD Wireframe + Smooth 3D Section Cutaway
 *   6. FINALE: Close-Up on Twisted Tree Hub -> Pull-Back Revealing Glowing Christmas Tree!
 */

class MorphCaptureStudio {
  static PRESETS = {
    quick:     { label: '⚡ Fast Preview (72³)',        res: 72,  smoothPasses: 12, smoothNormalPasses: 3, note: 'quick check' },
    hd:        { label: '🎬 Smooth HD (108³)',           res: 108, smoothPasses: 18, smoothNormalPasses: 5, note: 'crisp cinema' },
    cinema:    { label: '💎 Cinema Ultra (140³)',        res: 140, smoothPasses: 24, smoothNormalPasses: 6, note: 'silky gloss' },
    overnight: { label: '🏆 Master Coffee Break (172³)', res: 172, smoothPasses: 32, smoothNormalPasses: 8, note: 'liquid mirror' }
  };

  static SMOOTH_LEVELS = {
    standard: { label: 'Standard (14p)',      smoothPasses: 14, smoothNormalPasses: 4 },
    silky:    { label: 'Silky (22p)',         smoothPasses: 22, smoothNormalPasses: 6 },
    mirror:   { label: 'Liquid Mirror (32p)', smoothPasses: 32, smoothNormalPasses: 8 }
  };

  static ORBIT_MODES = {
    orbit360: { label: '🔄 Slow 360° Orbit (Seamless Loop)' },
    orbit720: { label: '🔁 720° Double Orbit (Long Clips)' },
    arc180:   { label: '↔️ Slow 180° Showcase Arc' },
    drift:    { label: '〰️ Gentle 3/4 Drift' },
    locked:   { label: '📌 Locked Hero Angle' }
  };

  static SHOTS = {
    'ch1-sculpt-morph': {
      id: 'ch1-sculpt-morph',
      chapterIdx: 0,
      label: '🔴 1. Joint Sculpt Morph (Orbit · Colors · Black · Smoked Glass)',
      shortLabel: '1. Joint Morph',
      desc: 'Slow orbiting Venice Sunset showcase: pure glossy red, vivid colors, obsidian black, dark smoked transparent glass over wood, thickness & sleeve morph.'
    },
    'ch2-saw-cuts': {
      id: 'ch2-saw-cuts',
      chapterIdx: 1,
      label: '🪚 2. CNC Saw Shaping & Precision Miter Fit',
      shortLabel: '2. Saw Cuts',
      desc: 'Isolates one raw board, plunge-cuts compound miters with the spinning carbide blade, then nests all beams together.'
    },
    'ch4-dryfit-inject': {
      id: 'ch4-dryfit-inject',
      chapterIdx: 2,
      label: '💉 3. Two Clamshell Halves + 2K Epoxy Injector Cure',
      shortLabel: '3. Halves+Fill',
      desc: 'Two printed shell halves snap shut around the mitered wood, then the 2K epoxy gun fills amber resin to a glossy red finish.'
    },
    'ch5-xray-cutaway': {
      id: 'ch5-xray-cutaway',
      chapterIdx: 3,
      label: '🔬 4. Blue X-Ray Glass + Wireframe + 3D Section Cutaway',
      shortLabel: '4. X-Ray+Cut',
      desc: 'Translucent cyan X-Ray shell & CAD wireframe over the glossy epoxy core, then a 3D cutaway plane slices smoothly in and closes.'
    },
    'ch6-christmas-tree': {
      id: 'ch6-christmas-tree',
      chapterIdx: 4,
      label: '🎄 5. FINALE: Glowing Twisted Helical Christmas Tree',
      shortLabel: '5. Xmas Tree',
      desc: 'Pulls smoothly back from a hero joint to reveal the full twisted helical structure with multi-colored glossy hubs.'
    },
    'ch3-sphere-hug': {
      id: 'ch3-sphere-hug',
      chapterIdx: 5,
      label: '🌐 (Structure) Full Frame: Spheres → Sculpted Hubs',
      shortLabel: 'Struct Spheres',
      desc: 'Wide shot of the full multi-node structure: enclosing sphere hubs smoothly melt into solid pure glossy red wood-hugging connectors.'
    }
  };

  static MOVIE_CHAPTERS = [
    'ch1-sculpt-morph',
    'ch2-saw-cuts',
    'ch4-dryfit-inject',
    'ch5-xray-cutaway',
    'ch6-christmas-tree'
  ];

  constructor(owner) {
      this.owner = owner;
      this.frames = [];
      this.clips = new Map();
      this.activeShotId = 'ch1-sculpt-morph';
      this.width = 0;
      this.height = 0;
      this.isCapturing = false;
      this.cancelRequested = false;

      this.diskCache = typeof CinemaDiskCache !== 'undefined' ? new CinemaDiskCache() : null;
      this._cacheRestored = false;

      this.modal = null;
      this.playerEl = null;
      this.playerCanvas = null;
      this.playBtn = null;
      this.pausedBadge = null;
      this.scrubEl = null;
      this.frameLabel = null;
      this.playing = false;
      this.fps = 24;
      this.curFloatIdx = 0;
      this._raf = null;
      this._lastTs = 0;
      this._keyHandler = null;
      this._shotBtns = {};
      this._batchSelection = new Set(MorphCaptureStudio.MOVIE_CHAPTERS);

      this.lastConfig = {
        shotId: 'ch1-sculpt-morph',
        chapterSec: 18.0,
        fps: 24,
        resolution: 108,
        smoothLevel: 'silky',
        orbitMode: 'orbit360',
        heroNodeIdx: 'auto',
        motionMode: 'full',
        colorMode: 'showcase',
        sphereWrap: true,
        thicknessPulse: true,
        sleevePulse: true,
        featureRedFirst: true,
        cleanVideo: true,
        autoDownloadPng: false
      };
    }
  _clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  _smooth(v) { const u = this._clamp01(v); return u * u * (3 - 2 * u); }
  _smoother(v) { const u = this._clamp01(v); return u * u * u * (u * (u * 6 - 15) + 10); }
  _seg(u, a, b) { return this._smoother((u - a) / Math.max(1e-5, b - a)); }
  _bell(u, a, b) {
    if (u <= a || u >= b) return 0;
    const t = (u - a) / (b - a);
    return 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
  }

  async _ensureCacheLoaded() {
    if (this._cacheRestored || !this.diskCache) return;
    this._cacheRestored = true;
    try {
      const dbClips = await this.diskCache.loadAllFromDB();
      for (const c of dbClips) {
        if (!this.clips.has(c.shotId) && MorphCaptureStudio.SHOTS[c.shotId]) {
          this.clips.set(c.shotId, c);
        }
      }
    } catch (e) {
      console.warn('CinemaDiskCache restore failed:', e);
    }
  }

  _evalOrbitCamera(THREE, heroPos, baseViewDir, u, orbitMode = 'orbit360', dist = 0.305) {
    const base = baseViewDir.clone().normalize();
    const baseAz = Math.atan2(base.x, base.z);
    const baseEl = Math.asin(Math.max(-0.5, Math.min(0.6, base.y)));

    let az = baseAz;
    let el = baseEl;

    if (orbitMode === 'orbit360') {
      az = baseAz + u * Math.PI * 2;
      el = 0.16 + 0.18 * Math.sin(u * Math.PI * 2 + 0.4);
    } else if (orbitMode === 'orbit720') {
      az = baseAz + u * Math.PI * 4;
      el = 0.15 + 0.22 * Math.sin(u * Math.PI * 2);
    } else if (orbitMode === 'arc180') {
      az = baseAz + (u - 0.5) * Math.PI;
      el = 0.16 + 0.16 * Math.sin(u * Math.PI);
    } else if (orbitMode === 'drift') {
      return this._evalConeCamera(THREE, heroPos, base, dist, Math.sin(u * Math.PI * 2) * 0.42, 0.26, 0.12);
    } else {
      const pos = heroPos.clone().addScaledVector(base, dist);
      if (pos.y < 0.05) pos.y = 0.05;
      return { pos, target: heroPos.clone(), camDir: base };
    }

    const cosEl = Math.cos(el);
    const dir = new THREE.Vector3(Math.sin(az) * cosEl, Math.sin(el), Math.cos(az) * cosEl).normalize();
    const pos = heroPos.clone().addScaledVector(dir, dist);
    if (pos.y < 0.055) pos.y = 0.055;
    return { pos, target: heroPos.clone(), camDir: dir };
  }

  _evalShowcaseLook(THREE, u, colorMode = 'showcase', featureRedFirst = true) {
    const SOLID_HEX = {
      ruby: '#c4121f',
      emerald: '#0ca44c',
      sapphire: '#1368e0',
      tangerine: '#dc6808',
      amethyst: '#6e28d9'
    };

    const makeResult = (hexOrCol, opacity = 1.0, roughness = 0.14, clearcoat = 0.65, clearcoatRoughness = 0.09, envMapIntensity = 1.05, label = 'Pure Glossy Red') => ({
      color: (hexOrCol && hexOrCol.isColor) ? hexOrCol.clone() : new THREE.Color(hexOrCol),
      opacity, roughness, clearcoat, clearcoatRoughness, envMapIntensity, label
    });

    const lerpStops = (stops, t) => {
      const x = this._clamp01(t);
      let s0 = stops[0], s1 = stops[stops.length - 1];
      for (let i = 0; i < stops.length - 1; i++) {
        if (x >= stops[i].u && x <= stops[i + 1].u) { s0 = stops[i]; s1 = stops[i + 1]; break; }
      }
      const f = this._smoother((x - s0.u) / Math.max(1e-5, s1.u - s0.u));
      const c0 = new THREE.Color(s0.hex);
      const c1 = new THREE.Color(s1.hex);
      const col = c0.lerp(c1, f);
      const mix = (a, b) => a + (b - a) * f;
      return {
        color: col,
        opacity: mix(s0.op ?? 1.0, s1.op ?? 1.0),
        roughness: mix(s0.r ?? 0.14, s1.r ?? 0.14),
        clearcoat: mix(s0.cc ?? 0.65, s1.cc ?? 0.65),
        clearcoatRoughness: mix(s0.ccr ?? 0.09, s1.ccr ?? 0.09),
        envMapIntensity: mix(s0.env ?? 1.05, s1.env ?? 1.05),
        label: f < 0.5 ? (s0.lbl || '') : (s1.lbl || ''),
        smokedFactor: mix(s0.smk ?? 0, s1.smk ?? 0)
      };
    };

    if (colorMode === 'ruby' || colorMode === 'emerald' || colorMode === 'sapphire' || colorMode === 'tangerine' || colorMode === 'amethyst') {
      const labels = { ruby: 'Pure Glossy Red', emerald: 'Glossy Emerald Green', sapphire: 'Glossy Sapphire Blue', tangerine: 'Glossy Amber Orange', amethyst: 'Glossy Amethyst' };
      return makeResult(SOLID_HEX[colorMode], 1.0, 0.14, 0.65, 0.09, 1.05, labels[colorMode]);
    }

    if (colorMode === 'smoked-glass') {
      return Object.assign(
        makeResult('#161b24', 0.28, 0.05, 0.95, 0.035, 1.38, 'Smoked Reflective Glass · Wood Inside'),
        { smokedFactor: 1.0 }
      );
    }

    if (colorMode === 'cycle') {
      const stops = [
        { u: 0.00, hex: '#c4121f', lbl: 'Pure Glossy Red' },
        { u: 0.20, hex: '#0ca44c', lbl: 'Vivid Emerald Green' },
        { u: 0.40, hex: '#0891b2', lbl: 'Glossy Cyan' },
        { u: 0.60, hex: '#1368e0', lbl: 'Electric Blue' },
        { u: 0.80, hex: '#6e28d9', lbl: 'Royal Violet' },
        { u: 1.00, hex: '#c4121f', lbl: 'Pure Glossy Red' }
      ];
      return lerpStops(stops, u);
    }

    if (colorMode === 'colors-black') {
      const redEnd = featureRedFirst ? 0.22 : 0.06;
      const stops = [
        { u: 0.00,   hex: '#c4121f', r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, lbl: 'Pure Glossy Red' },
        { u: redEnd, hex: '#c4121f', r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, lbl: 'Pure Glossy Red' },
        { u: redEnd + 0.12, hex: '#0ca44c', r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, lbl: 'Vivid Emerald Green' },
        { u: redEnd + 0.26, hex: '#1368e0', r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, lbl: 'Electric Blue' },
        { u: redEnd + 0.39, hex: '#dc6808', r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, lbl: 'Warm Amber Orange' },
        { u: redEnd + 0.52, hex: '#0b0d12', r: 0.09, cc: 0.82, ccr: 0.06, env: 1.15, lbl: 'Obsidian Gloss Black' },
        { u: Math.min(0.88, redEnd + 0.64), hex: '#0b0d12', r: 0.09, cc: 0.82, ccr: 0.06, env: 1.15, lbl: 'Obsidian Gloss Black' },
        { u: 1.00,   hex: '#c4121f', r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, lbl: 'Pure Glossy Red' }
      ];
      return lerpStops(stops, u);
    }

    if (colorMode === 'red-black-glass') {
      const redEnd = featureRedFirst ? 0.28 : 0.10;
      const stops = [
        { u: 0.00,   hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Pure Glossy Red' },
        { u: redEnd, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Pure Glossy Red' },
        { u: redEnd + 0.16, hex: '#0b0d12', op: 1.00, r: 0.09, cc: 0.82, ccr: 0.060, env: 1.15, smk: 0, lbl: 'Obsidian Gloss Black' },
        { u: redEnd + 0.26, hex: '#161b24', op: 0.27, r: 0.05, cc: 0.95, ccr: 0.035, env: 1.38, smk: 1, lbl: 'Smoked Reflective Glass' },
        { u: 0.84,   hex: '#161b24', op: 0.27, r: 0.05, cc: 0.95, ccr: 0.035, env: 1.38, smk: 1, lbl: 'Smoked Glass · Wood Inside' },
        { u: 0.95,   hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Pure Glossy Red' },
        { u: 1.00,   hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Pure Glossy Red' }
      ];
      return lerpStops(stops, u);
    }

    // Default 'showcase': Pure Glossy Red Hero -> Vivid Green -> Blue -> Orange -> Violet -> Glossy Black -> Smoked Reflective Glass -> Pure Red
    const rEnd = featureRedFirst ? 0.22 : 0.04;
    const stops = [
      { u: 0.00,        hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Pure Glossy Red · Venice Sunset' },
      { u: rEnd,        hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Pure Glossy Red · Venice Sunset' },
      { u: rEnd + 0.09, hex: '#0ca44c', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Vivid Emerald Green' },
      { u: rEnd + 0.18, hex: '#1368e0', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Glossy Electric Blue' },
      { u: rEnd + 0.26, hex: '#dc6808', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Warm Glossy Orange' },
      { u: rEnd + 0.34, hex: '#6e28d9', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Deep Glossy Violet' },
      { u: rEnd + 0.41, hex: '#0b0d12', op: 1.00, r: 0.09, cc: 0.82, ccr: 0.060, env: 1.15, smk: 0, lbl: 'Mirror Obsidian Black' },
      { u: rEnd + 0.46, hex: '#0b0d12', op: 1.00, r: 0.09, cc: 0.82, ccr: 0.060, env: 1.15, smk: 0, lbl: 'Mirror Obsidian Black' },
      { u: rEnd + 0.53, hex: '#161b24', op: 0.26, r: 0.05, cc: 0.95, ccr: 0.035, env: 1.38, smk: 1, lbl: 'Smoked Reflective Glass · Wood Inside' },
      { u: 0.88,        hex: '#161b24', op: 0.26, r: 0.05, cc: 0.95, ccr: 0.035, env: 1.38, smk: 1, lbl: 'Thin Smoked Glass · Wood Inside' },
      { u: 0.95,        hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Pure Glossy Red Finale' },
      { u: 1.00,        hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.090, env: 1.05, smk: 0, lbl: 'Pure Glossy Red Finale' }
    ];
    return lerpStops(stops, u);
  }

  _buildEvolvingToyJoint(THREE, p) {
    const P = { id: 0, x: 0, y: 0.48, z: 0 };
    const armLen = 0.40;

    const baseDirs = [
      new THREE.Vector3( 0.72, -0.34,  0.60).normalize(),
      new THREE.Vector3(-0.74, -0.30,  0.60).normalize(),
      new THREE.Vector3( 0.04,  0.84, -0.54).normalize()
    ];
    const swingDirs = [
      new THREE.Vector3( 0.86, -0.10,  0.50).normalize(),
      new THREE.Vector3(-0.46, -0.64,  0.61).normalize(),
      new THREE.Vector3(-0.32,  0.76,  0.56).normalize()
    ];

    const roundness = 1.0 - this._seg(p, 0.16, 0.40);
    const swingWave = Math.sin(this._seg(p, 0.36, 0.94) * Math.PI);
    const rollU = this._seg(p, 0.38, 0.86);
    const sizeU = this._bell(p, 0.44, 0.96);

    const curDirs = baseDirs.map((d0, idx) => d0.clone().lerp(swingDirs[idx], swingWave * 0.88).normalize());
    const rolls = [rollU * 1.15, -rollU * 1.45, rollU * 2.10];

    const lerp = (a, b, t) => a + (b - a) * t;
    const sqU = 1.0 - roundness;
    const widths = [
      lerp(0.018, lerp(0.036, 0.044, sizeU), sqU),
      lerp(0.018, lerp(0.019, 0.014, sizeU), sqU),
      lerp(0.018, lerp(0.008, 0.028, sizeU), sqU)
    ];
    const heights = [
      lerp(0.018, lerp(0.036, 0.052, sizeU), sqU),
      lerp(0.018, lerp(0.056, 0.068, sizeU), sqU),
      lerp(0.018, lerp(0.022, 0.012, sizeU), sqU)
    ];
    const profiles = [
      sqU < 0.3 ? '1x2' : '2x2',
      sqU < 0.3 ? '1x2' : '1x3',
      sqU < 0.3 ? '1x2' : 'lath'
    ];

    const nodes = [P];
    const struts = [];
    for (let i = 0; i < curDirs.length; i++) {
      const d = curDirs[i];
      nodes.push({ id: i + 1, x: P.x + d.x * armLen, y: P.y + d.y * armLen, z: P.z + d.z * armLen });
      struts.push({
        id: i, a: 0, b: i + 1, profileId: profiles[i], roll: rolls[i],
        customW: widths[i], customH: heights[i], maxCutsOverride: null,
        priorityBias: i === 0 ? 0.0014 : (i === 2 ? -0.0005 : 0), explodeOffset: 0
      });
    }
    const model = new TrussModel({ seed: 101, mode: 'single', nodes, struts, margin: 0.003 });
    const viewDir = new THREE.Vector3(0.28, 0.28, 0.92).normalize();
    return { model, roundness, viewDir };
  }

  _pickBestUnderbellyHero(targetModel = null) {
    const model = targetModel || this.owner.model;
    const THREE = this.owner.app?.THREE;
    if (!model || !THREE || !model.nodes.length) {
      return {
        heroIdx: 0,
        structCenter: new THREE.Vector3(),
        structMaxDim: 1.0,
        underbellyDir: new THREE.Vector3(0.45, -0.24, 0.86).normalize()
      };
    }

    const sc = new THREE.Vector3();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const n of model.nodes) {
      sc.add(new THREE.Vector3(n.x, n.y, n.z));
      if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
      if (n.z < minZ) minZ = n.z; if (n.z > maxZ) maxZ = n.z;
    }
    sc.divideScalar(model.nodes.length);
    const heightSpan = Math.max(0.2, maxY - minY);
    const structMaxDim = Math.max(maxX - minX, heightSpan, maxZ - minZ, 0.55);

    let bestIdx = 0;
    let bestDir = new THREE.Vector3(0.45, -0.24, 0.86).normalize();
    let bestScore = -Infinity;

    for (let i = 0; i < model.nodes.length; i++) {
      const inc = model.nodeStruts[i] || [];
      if (inc.length < 3) continue;
      const n = model.nodes[i];
      if (model.mode !== 'single' && n.y < 0.22 && maxY > 0.45) continue;

      const rad = new THREE.Vector3(n.x - sc.x, 0, n.z - sc.z);
      const radLen = rad.length();
      const radDir = radLen > 0.02 ? rad.clone().divideScalar(radLen) : new THREE.Vector3(0.3, 0, 0.95).normalize();

      let sx = 0, sy = 0, sz = 0;
      let hasSlender = false, hasHeavy = false;
      const dirs = [];
      for (const e of inc) {
        sx += e.outDir.x; sy += e.outDir.y; sz += e.outDir.z;
        dirs.push(new THREE.Vector3(e.outDir.x, e.outDir.y, e.outDir.z).normalize());
        if (Math.min(e.strut.w, e.strut.h) <= 0.010 || Math.max(e.strut.w, e.strut.h) <= 0.024) hasSlender = true;
        if (Math.max(e.strut.w, e.strut.h) >= 0.036) hasHeavy = true;
      }
      const avgRaw = new THREE.Vector3(sx / inc.length, sy / inc.length, sz / inc.length);
      const coneLen = avgRaw.length();
      const avgDir = coneLen > 0.04 ? avgRaw.clone().divideScalar(coneLen) : new THREE.Vector3(0, -1, 0);

      let nodeBestDir = null, nodeBestScore = -Infinity;
      for (const yVal of [-0.34, -0.24, -0.14]) {
        const horizR = Math.sqrt(Math.max(0.01, 1 - yVal * yVal));
        for (let ai = 0; ai < 16; ai++) {
          const az = (ai / 16) * Math.PI * 2;
          const cand = new THREE.Vector3(Math.cos(az) * horizR, yVal, Math.sin(az) * horizR).normalize();
          if (n.y + cand.y * 0.28 < 0.05) continue;

          let minAng = Infinity;
          for (const d of dirs) {
            const ang = Math.acos(Math.max(-1, Math.min(1, cand.dot(d))));
            if (ang < minAng) minAng = ang;
          }
          if (minAng < 0.40) continue;
          const outDot = cand.dot(radDir);
          if (model.mode !== 'single' && outDot < -0.15) continue;

          const dScore = cand.dot(avgDir) * 2.4
            + (1.0 - Math.abs(yVal - (-0.24)) * 2.2) * 0.9
            + Math.min(minAng, 0.90) * 1.5
            + (model.mode === 'single' ? 0.4 : Math.min(0.8, outDot + 0.35) * 1.2);
          if (dScore > nodeBestScore) { nodeBestScore = dScore; nodeBestDir = cand; }
        }
      }
      if (!nodeBestDir) continue;

      const relH = (n.y - minY) / heightSpan;
      const mixBonus = (hasSlender && hasHeavy) ? 1.3 : (hasSlender ? 0.5 : 0);
      const total = nodeBestScore + radLen * 1.7 + coneLen + (1.2 - Math.abs(relH - 0.55) * 1.8) + mixBonus + Math.min(inc.length, 6) * 0.42;
      if (total > bestScore) { bestScore = total; bestIdx = i; bestDir = nodeBestDir; }
    }

    return { heroIdx: bestIdx, underbellyDir: bestDir, structCenter: sc, structMaxDim };
  }

  _findUnderbellyForNode(model, nodeIdx) {
    const THREE = this.owner.app?.THREE;
    if (!model || !THREE || !model.nodes[nodeIdx]) return new THREE.Vector3(0.45, -0.24, 0.86).normalize();
    const n = model.nodes[nodeIdx];
    const inc = model.nodeStruts[nodeIdx] || [];
    let sx = 0, sy = 0, sz = 0;
    const dirs = [];
    for (const e of inc) {
      sx += e.outDir.x; sy += e.outDir.y; sz += e.outDir.z;
      dirs.push(new THREE.Vector3(e.outDir.x, e.outDir.y, e.outDir.z).normalize());
    }
    const avg = new THREE.Vector3(sx, sy, sz);
    const avgDir = avg.lengthSq() > 0.02 ? avg.normalize() : new THREE.Vector3(0.3, -0.32, 0.88).normalize();
    let bestDir = avgDir.clone(), bestScore = -Infinity;
    for (const yVal of [-0.34, -0.24, -0.14]) {
      const horizR = Math.sqrt(Math.max(0.01, 1 - yVal * yVal));
      for (let ai = 0; ai < 16; ai++) {
        const az = (ai / 16) * Math.PI * 2;
        const cand = new THREE.Vector3(Math.cos(az) * horizR, yVal, Math.sin(az) * horizR).normalize();
        if (n.y + cand.y * 0.25 < 0.04) continue;
        let minAng = Infinity;
        for (const d of dirs) {
          const ang = Math.acos(Math.max(-1, Math.min(1, cand.dot(d))));
          if (ang < minAng) minAng = ang;
        }
        const score = cand.dot(avgDir) * 2.2 + Math.min(minAng, 0.90) * 1.4;
        if (score > bestScore) { bestScore = score; bestDir = cand; }
      }
    }
    return bestDir;
  }

  _evalConeCamera(THREE, heroPos, underbellyDir, dist, theta, ampX = 0.44, ampY = 0.26) {
    const upWorld = new THREE.Vector3(0, 1, 0);
    const V0 = underbellyDir.clone().normalize();
    const right = new THREE.Vector3().crossVectors(upWorld, V0);
    if (right.lengthSq() < 0.02) right.set(1, 0, 0);
    right.normalize();
    const camUp = new THREE.Vector3().crossVectors(V0, right).normalize();

    const dir = V0.clone()
      .addScaledVector(right, Math.cos(theta) * ampX)
      .addScaledVector(camUp, Math.sin(theta) * ampY)
      .normalize();

    const pos = heroPos.clone().addScaledVector(dir, dist);
    if (pos.y < 0.045) pos.y = 0.045;
    return { pos, target: heroPos.clone(), camDir: dir };
  }

  _readDialogForm(refs) {
      const customSec = parseFloat(refs.durInput ? refs.durInput.value : refs.durSel.value);
      const chapterSec = Math.max(2.0, Math.min(120.0, isFinite(customSec) ? customSec : 18.0));
      const next = {
        shotId: this.lastConfig.shotId,
        chapterSec,
        fps: parseInt(refs.fpsSel.value, 10) || 24,
        resolution: parseInt(refs.resSel.value, 10) || 108,
        smoothLevel: refs.smoothSel ? refs.smoothSel.value : 'silky',
        orbitMode: refs.orbitSel ? refs.orbitSel.value : 'orbit360',
        heroNodeIdx: refs.nodeSel.value,
        motionMode: refs.motionSel ? refs.motionSel.value : 'full',
        colorMode: refs.colorSel ? refs.colorSel.value : 'showcase',
        sphereWrap: refs.sphereWrapCb ? !!refs.sphereWrapCb.checked : true,
        thicknessPulse: refs.thickCb ? !!refs.thickCb.checked : true,
        sleevePulse: refs.sleeveCb ? !!refs.sleeveCb.checked : true,
        featureRedFirst: refs.redFirstCb ? !!refs.redFirstCb.checked : true,
        cleanVideo: !!refs.cleanCb.checked,
        autoDownloadPng: !!refs.savePngCb.checked
      };
      this.lastConfig = next;
      return next;
    }

  async openConfigDialog() {
      await this._ensureCacheLoaded();
      if (this.modal && this.modal.element && this.modal.element.isConnected) {
        this.modal.bringToFront();
        return;
      }
      const cfg = this.lastConfig;
      const selStyle = { background: '#161b22', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '6px', padding: '4px 7px', fontSize: '11.5px', flex: '1', minWidth: '0' };
      const rowStyle = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '7px', fontSize: '11.5px' };

      const durPresets = [6, 9, 12, 18, 24, 30];
      const durInput = makeElement('input', {
        type: 'number', min: '2', max: '120', step: '1', value: String(cfg.chapterSec || 18),
        title: 'Custom duration in seconds (2–120s)',
        style: { width: '58px', background: '#161b22', color: '#7dd3fc', border: '1px solid #30363d', borderRadius: '6px', padding: '4px 6px', fontSize: '11.5px', fontWeight: '700', textAlign: 'center' }
      });
      const durSel = makeElement('select', {
        style: selStyle,
        onchange: (e) => { durInput.value = e.target.value; }
      }, [
        ...durPresets.map(sec => makeElement('option', { value: String(sec), selected: Math.abs((cfg.chapterSec || 18) - sec) < 0.2 }, `${sec}s / clip${sec === 18 ? ' (cinema default)' : (sec >= 24 ? ' (coffee break)' : '')}`))
      ]);

      const fpsSel = makeElement('select', { style: Object.assign({}, selStyle, { maxWidth: '82px' }) }, [
        makeElement('option', { value: '24', selected: cfg.fps === 24 }, '24 fps'),
        makeElement('option', { value: '30', selected: cfg.fps === 30 }, '30 fps'),
        makeElement('option', { value: '60', selected: cfg.fps === 60 }, '60 fps')
      ]);

      const resSel = makeElement('select', { style: selStyle },
        Object.values(MorphCaptureStudio.PRESETS).map(p =>
          makeElement('option', { value: String(p.res), selected: cfg.resolution === p.res }, `${p.label} — ${p.note}`)
        )
      );

      const smoothSel = makeElement('select', { style: Object.assign({}, selStyle, { maxWidth: '148px' }) },
        Object.entries(MorphCaptureStudio.SMOOTH_LEVELS).map(([k, v]) =>
          makeElement('option', { value: k, selected: (cfg.smoothLevel || 'silky') === k }, v.label)
        )
      );

      const orbitSel = makeElement('select', { style: selStyle },
        Object.entries(MorphCaptureStudio.ORBIT_MODES).map(([k, v]) =>
          makeElement('option', { value: k, selected: (cfg.orbitMode || 'orbit360') === k }, v.label)
        )
      );

      const junctionNodes = (this.owner.model?.nodes || [])
        .map((n, i) => ({ i, val: this.owner.model?.nodeStruts?.[i]?.length || 0 }))
        .filter(x => x.val >= 2);
      const nodeSel = makeElement('select', { style: selStyle }, [
        makeElement('option', { value: 'auto', selected: cfg.heroNodeIdx === 'auto' }, '✨ Auto (Best Hero Joint)'),
        ...junctionNodes.map(j => makeElement('option', { value: String(j.i), selected: String(cfg.heroNodeIdx) === String(j.i) }, `Joint N${j.i} (${j.val}-way)`))
      ]);

      const motionSel = makeElement('select', { style: selStyle }, [
        makeElement('option', { value: 'full', selected: (cfg.motionMode || 'full') === 'full' }, '🌀 Full (Twist + Resize + 3D Swing)'),
        makeElement('option', { value: 'twist', selected: cfg.motionMode === 'twist' }, '🔄 Axial Twist (Roll Only)'),
        makeElement('option', { value: 'resize', selected: cfg.motionMode === 'resize' }, '📐 Cross-Section Resize Only'),
        makeElement('option', { value: 'swing', selected: cfg.motionMode === 'swing' }, '🧭 3D Angle Swing Only')
      ]);

      const colorSel = makeElement('select', { style: selStyle }, [
        makeElement('option', { value: 'showcase', selected: (cfg.colorMode || 'showcase') === 'showcase' }, '🎬 Full Showcase (Red → Colors → Black → Smoked Glass → Red)'),
        makeElement('option', { value: 'red-black-glass', selected: cfg.colorMode === 'red-black-glass' }, '🔴→🖤→🪟 Red → Black → Smoked Glass (See Wood)'),
        makeElement('option', { value: 'colors-black', selected: cfg.colorMode === 'colors-black' }, '🌈 Bright Colors → Glossy Black (All Opaque)'),
        makeElement('option', { value: 'ruby', selected: cfg.colorMode === 'ruby' }, '🔴 Pure Glossy Red Only'),
        makeElement('option', { value: 'smoked-glass', selected: cfg.colorMode === 'smoked-glass' }, '🪟 Dark Smoked Transparent Glass Only'),
        makeElement('option', { value: 'cycle', selected: cfg.colorMode === 'cycle' }, '🍬 Vivid Color Cycle (Opaque)'),
        makeElement('option', { value: 'emerald', selected: cfg.colorMode === 'emerald' }, '🍏 Glossy Emerald Green'),
        makeElement('option', { value: 'sapphire', selected: cfg.colorMode === 'sapphire' }, '💎 Glossy Sapphire Blue'),
        makeElement('option', { value: 'tangerine', selected: cfg.colorMode === 'tangerine' }, '🍊 Glossy Amber Orange'),
        makeElement('option', { value: 'amethyst', selected: cfg.colorMode === 'amethyst' }, '🍇 Glossy Amethyst')
      ]);

      const sphereWrapCb = makeElement('input', { type: 'checkbox', checked: cfg.sphereWrap !== false });
      const thickCb = makeElement('input', { type: 'checkbox', checked: cfg.thicknessPulse !== false });
      const sleeveCb = makeElement('input', { type: 'checkbox', checked: cfg.sleevePulse !== false });
      const redFirstCb = makeElement('input', { type: 'checkbox', checked: cfg.featureRedFirst !== false });
      const cleanCb = makeElement('input', { type: 'checkbox', checked: !!cfg.cleanVideo });
      const savePngCb = makeElement('input', { type: 'checkbox', checked: !!cfg.autoDownloadPng });
      const refs = { durSel, durInput, fpsSel, resSel, smoothSel, orbitSel, nodeSel, motionSel, colorSel, sphereWrapCb, thickCb, sleeveCb, redFirstCb, cleanCb, savePngCb };

      const cacheStatus = makeElement('span', { style: { fontSize: '10.5px', color: '#7ee787' } },
        this.diskCache?.dirName ? `📁 Folder: ${this.diskCache.dirName}` : `💾 IDB Cache (${this.clips.size} ready)`
      );

      const pickFolderBtn = makeElement('button', {
        style: { padding: '4px 8px', borderRadius: '6px', border: '1px solid #38bdf8', background: '#0c4a6e', color: '#e0f2fe', cursor: 'pointer', fontWeight: '700', fontSize: '10.5px' },
        onclick: async () => {
          if (!this.diskCache) return;
          const h = await this.diskCache.pickDirectory();
          if (h) {
            const loaded = await this.diskCache.loadAllFromFolder(Object.keys(MorphCaptureStudio.SHOTS));
            for (const c of loaded) this.clips.set(c.shotId, c);
            cacheStatus.textContent = `📁 ${this.diskCache.dirName} (${this.clips.size} ch)`;
            this.modal?.close();
            this.openConfigDialog();
          }
        }
      }, this.diskCache?.dirName ? '📁 Switch WebP Folder' : '📁 Save/Load .webp Folder');

      const playMovieBtn = this.clips.size > 0 ? makeElement('button', {
        style: { padding: '4px 9px', borderRadius: '6px', border: '1px solid #3fb950', background: '#0d2818', color: '#7ee787', cursor: 'pointer', fontWeight: '700', fontSize: '10.5px' },
        onclick: () => {
          this.modal?.close();
          this.selectClip('__ALL_MOVIE__');
          this.openPlayer();
        }
      }, `▶ Play Cached (${this.clips.size})`) : null;

      const clearCacheBtn = this.clips.size > 0 ? makeElement('button', {
        title: 'Delete all cached IndexedDB chapter frames so you render completely fresh',
        style: { padding: '4px 8px', borderRadius: '6px', border: '1px solid #f87171', background: '#450a0a', color: '#fecaca', cursor: 'pointer', fontWeight: '700', fontSize: '10.5px' },
        onclick: async () => {
          if (this.diskCache) await this.diskCache.clearDB();
          this.clips.clear();
          this.modal?.close();
          this.openConfigDialog();
        }
      }, '🗑 Clear') : null;

      const heroMorphBtn = makeElement('button', {
        title: 'Offline high-res SDF render with smooth slow orbit, sphere shrink-wrap, pure glossy red, colors, obsidian black, dark smoked glass reveal, thickness & sleeve morph!',
        style: {
          padding: '10px 12px', borderRadius: '9px', cursor: 'pointer', fontWeight: '900', fontSize: '12.5px',
          border: '1px solid #f87171', background: 'linear-gradient(135deg, #7f1d1d, #1e1b4b)', color: '#fef2f2'
        },
        onclick: () => {
          const opts = Object.assign(this._readDialogForm(refs), { shotId: 'ch1-sculpt-morph' });
          this.modal?.close();
          this.captureAndPlay(opts);
        }
      }, '🔴 Render Orbiting Morph Showcase (Venice Sunset · WebP)');

      const movieBtn = makeElement('button', {
        style: {
          padding: '8px 12px', borderRadius: '9px', cursor: 'pointer', fontWeight: '800', fontSize: '12px',
          border: '1px solid #f472b6', background: 'linear-gradient(135deg, #500724, #1e1b4b)', color: '#fdf2f8'
        },
        onclick: () => {
          const ids = Array.from(this._batchSelection);
          if (!ids.length) return;
          const opts = this._readDialogForm(refs);
          this.modal?.close();
          this.captureSelectedShots(ids, opts);
        }
      }, `🎬 Render Selected Chapters (${this._batchSelection.size} → WebP + WebM)`);

      const batchChecks = new Map();
      const updateCount = () => {
        movieBtn.textContent = `🎬 Render Selected Chapters (${this._batchSelection.size} → WebP + WebM)`;
        movieBtn.disabled = this._batchSelection.size === 0;
      };

      const shotCards = Object.values(MorphCaptureStudio.SHOTS).map(s => {
        const hasCached = this.clips.has(s.id);
        const cb = makeElement('input', {
          type: 'checkbox',
          checked: this._batchSelection.has(s.id),
          onchange: (e) => {
            if (e.target.checked) this._batchSelection.add(s.id);
            else this._batchSelection.delete(s.id);
            updateCount();
          }
        });
        batchChecks.set(s.id, cb);

        const renderOneBtn = makeElement('button', {
          style: {
            padding: '4px 9px', borderRadius: '6px', cursor: 'pointer', fontWeight: '800', fontSize: '11px', whiteSpace: 'nowrap',
            border: '1px solid #a855f7', background: '#3b0764', color: '#f3e8ff'
          },
          onclick: () => {
            const opts = Object.assign(this._readDialogForm(refs), { shotId: s.id });
            this.modal?.close();
            this.captureAndPlay(opts);
          }
        }, hasCached ? '↻ Re-Render' : '▶ Render');

        const playCachedBtn = hasCached ? makeElement('button', {
          style: {
            padding: '4px 8px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '11px',
            border: '1px solid #38bdf8', background: '#0c4a6e', color: '#e0f2fe'
          },
          onclick: () => {
            this.modal?.close();
            this.selectClip(s.id);
            this.openPlayer();
          }
        }, '👁 Play') : null;

        return makeElement('div', {
          title: s.desc,
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
            padding: '6px 8px', borderRadius: '7px',
            background: s.id === 'ch1-sculpt-morph' ? 'rgba(220,38,38,0.14)' : (s.id === 'ch6-christmas-tree' ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.035)'),
            border: hasCached ? '1px solid rgba(56,189,248,0.45)' : (s.id === 'ch1-sculpt-morph' ? '1px solid rgba(248,113,113,0.48)' : '1px solid rgba(255,255,255,0.08)')
          }
        }, [
          makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', flex: '1', minWidth: '0' } }, [
            cb,
            makeElement('div', { style: { minWidth: '0' } }, [
              makeElement('div', { style: { fontSize: '11.5px', fontWeight: '700', color: '#f0f6fc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, s.label),
              makeElement('div', { style: { fontSize: '10px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, s.desc)
            ])
          ]),
          makeElement('div', { style: { display: 'flex', gap: '4px', flexShrink: '0' } }, [playCachedBtn, renderOneBtn].filter(Boolean))
        ]);
      });

      const batchHeader = makeElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' } }, [
        makeElement('span', { style: { fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8' } }, 'Chapters (Auto-Saved as .webp)'),
        makeElement('div', { style: { display: 'flex', gap: '5px' } }, [
          makeElement('button', {
            style: { fontSize: '10px', padding: '2px 6px', borderRadius: '4px', border: '1px solid #30363d', background: '#161b22', color: '#7dd3fc', cursor: 'pointer' },
            onclick: () => {
              for (const id of MorphCaptureStudio.MOVIE_CHAPTERS) {
                if (batchChecks.has(id)) batchChecks.get(id).checked = true;
                this._batchSelection.add(id);
              }
              updateCount();
            }
          }, 'Story 5'),
          makeElement('button', {
            style: { fontSize: '10px', padding: '2px 6px', borderRadius: '4px', border: '1px solid #30363d', background: '#161b22', color: '#94a3b8', cursor: 'pointer' },
            onclick: () => {
              for (const cb of batchChecks.values()) cb.checked = false;
              this._batchSelection.clear();
              updateCount();
            }
          }, 'None')
        ])
      ]);

      const body = makeElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '7px' } }, [
        makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '58px' } }, 'Length:'), durSel, durInput, makeElement('span', { style: { fontSize: '10px', color: '#94a3b8' } }, 'sec'), fpsSel]),
        makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '58px' } }, 'Camera:'), orbitSel]),
        makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '58px' } }, 'Quality:'), resSel, smoothSel]),
        makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '58px' } }, 'Morph:'), motionSel, nodeSel]),
        makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '58px' } }, 'Finish:'), colorSel]),
        makeElement('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', padding: '4px 6px', borderRadius: '6px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' } }, [
          makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.8px', color: '#f5d0fe', cursor: 'pointer' } }, [sphereWrapCb, 'Sphere → Hug melt']),
          makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.8px', color: '#fde68a', cursor: 'pointer' } }, [redFirstCb, 'Feature red first']),
          makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.8px', color: '#7dd3fc', cursor: 'pointer' } }, [thickCb, 'Thickness pulse']),
          makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10.8px', color: '#a7f3d0', cursor: 'pointer' } }, [sleeveCb, 'Sleeve pulse'])
        ]),
        makeElement('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', padding: '4px 7px', borderRadius: '6px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' } }, [
          cacheStatus,
          makeElement('div', { style: { display: 'flex', gap: '5px' } }, [pickFolderBtn, playMovieBtn, clearCacheBtn].filter(Boolean))
        ]),
        makeElement('div', { style: { display: 'flex', gap: '14px', flexWrap: 'wrap' } }, [
          makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#e2e8f0', cursor: 'pointer' } }, [cleanCb, 'Spotless video (no text overlay)']),
          makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#fde68a', cursor: 'pointer' } }, [savePngCb, 'Also download PNGs'])
        ]),
        heroMorphBtn,
        movieBtn,
        batchHeader,
        makeElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '205px', overflowY: 'auto', paddingRight: '2px' } }, shotCards)
      ]);

      this.modal = UITools.makeDialog({
        env: this.owner.env,
        title: '🎬 NodeShells Offline Morph & Cinema Studio',
        contentElement: body,
        size: [620, 775],
        onClose: () => { this.modal = null; }
      });
    }
  _showProgress(titleMsg, msg, subMsg = null, pct = 0, thumbDataUrl = null) {
    if (!this._progOverlay) {
      this._progTitle = makeElement('div', { className: 'ns-demo-loader-title' }, titleMsg || '🎬 Rendering Cinema…');
      this._progTxt = makeElement('div', { className: 'ns-demo-loader-txt' }, msg);
      this._progSub = makeElement('div', { className: 'ns-demo-loader-sub' }, subMsg || 'Building frames…');
      this._progBarFill = makeElement('div', { className: 'ns-demo-prog-fill', style: { width: '0%' } });
      this._progThumb = makeElement('img', {
        style: {
          display: 'none', width: '100%', maxHeight: '190px', objectFit: 'contain',
          borderRadius: '10px', marginTop: '12px', border: '1px solid rgba(255,255,255,0.16)', background: '#070a10'
        }
      });
      const stopBtn = makeElement('button', {
        className: 'ns-demo-btn ns-demo-btn-exit',
        style: { marginTop: '14px' },
        onclick: () => { this.cancelRequested = true; }
      }, '⏹ Stop & Keep Rendered Frames');
      this._progOverlay = makeElement('div', { className: 'ns-demo-loader' }, [
        makeElement('div', { className: 'ns-demo-loader-card', style: { maxWidth: '520px' } }, [
          this._progTitle, this._progTxt,
          makeElement('div', { className: 'ns-demo-prog', style: { marginTop: '10px' } }, [this._progBarFill]),
          this._progSub, this._progThumb, stopBtn
        ])
      ]);
      this.owner.rootElement.appendChild(this._progOverlay);
    } else {
      if (this._progTitle && titleMsg) this._progTitle.textContent = titleMsg;
      if (this._progTxt) this._progTxt.textContent = msg;
      if (this._progSub && subMsg) this._progSub.textContent = subMsg;
      if (this._progBarFill) this._progBarFill.style.width = `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`;
      if (this._progThumb && thumbDataUrl) {
        this._progThumb.src = thumbDataUrl;
        this._progThumb.style.display = 'block';
      }
    }
  }

  _hideProgress() {
    if (this._progOverlay && this._progOverlay.parentElement) this._progOverlay.parentElement.removeChild(this._progOverlay);
    this._progOverlay = null;
    this._progTitle = null; this._progTxt = null; this._progSub = null; this._progBarFill = null; this._progThumb = null;
  }

  _setChrome(visible) {
    const ns = this.owner;
    const disp = visible ? 'flex' : 'none';
    if (ns._topBar) ns._topBar.style.display = disp;
    if (ns._quickBar) ns._quickBar.style.display = disp;
    if (ns._modeBar) ns._modeBar.style.display = disp;
    if (ns.controlsDialog?.element) ns.controlsDialog.element.style.display = disp;
    if (ns.inspector?.dialog?.element) ns.inspector.dialog.element.style.display = disp;
  }

  _formatEta(sec) {
    if (!isFinite(sec) || sec <= 0) return 'finishing…';
    if (sec < 60) return `${Math.ceil(sec)}s`;
    return `${Math.floor(sec / 60)}m ${Math.ceil(sec % 60)}s`;
  }

  _triggerDownload(url, filename) {
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => document.body.removeChild(a), 300);
  }

  _buildFreshCutMap(model, hubMode = 'sphere-morph', hubMorph = 0.0, useBlunt = true) {
    const ns = this.owner;
    if (!ns.state.cutEnabled || typeof StrutCutter === 'undefined') return null;
    const cutRes = StrutCutter.computeAllCuts(model, {
      gap: ns.state.gapMm / 1000,
      angleMode: ns.state.angleMode,
      maxCutsPolicy: ns.state.maxCutsPolicy,
      tightenGaps: ns.state.tightenGaps,
      bluntTips: useBlunt,
      bluntMinAngleDeg: Math.max(82, ns.state.bluntMinAngleDeg || 82),
      bluntChamferMm: ns.state.bluntChamferMm || 7,
      bluntPasses: Math.max(3, ns.state.bluntPasses || 3),
      hubMode, hubMorph,
      hubBackStop: true,
      hubBackTuck: ns.state.hubBackTuck,
      hubSpherePad: ns.state.hubSpherePadMm / 1000,
      wallThickness: ns.state.wallThicknessMm / 1000,
      epoxyJacket: ns.state.epoxyJacketMm / 1000
    });
    const map = new Map();
    for (const item of (cutRes.items || [])) map.set(item.strut.id, item);
    return map;
  }

  _makeWoodMat(s, tintCut = false) {
    const ns = this.owner;
    const THREE = ns.app.THREE;
    const seed = [((s.id * 1.73 + 0.41) % 7.3), ((s.id * 2.39 + 0.83) % 5.9), ((s.id * 0.97 + 0.27) % 6.1)];
    if (typeof WoodMaterial3D !== 'undefined') {
      return WoodMaterial3D.create(THREE, {
        preset: ns.state.woodPreset || 'walnut', profileId: s.profileId, grainAxis: 'z',
        scaleRef: 0.12, boardSeed: seed, lightness: ns.state.woodLightness || 1.25, xray: false, tintCut
      });
    }
    return new THREE.MeshStandardMaterial({ color: 0xa67642, roughness: 0.62 });
  }

  _buildWoodStubsForModel(THREE, targetModel, nodeIdx, cutMap, strutsGroup, liftY = 0) {
    const ns = this.owner;
    const P = targetModel.nodes[nodeIdx];
    const inc = targetModel.nodeStruts[nodeIdx] || [];
    const stubLen = Math.max(0.20, (ns.state.sleeveLenMm / 1000) + 0.11);
    const guideMat = new THREE.LineDashedMaterial({ color: 0xf97316, dashSize: 0.007, gapSize: 0.0045, transparent: true, opacity: 0.80 });
    const stubs = [];
    const guides = [];

    for (const entry of inc) {
      const s = entry.strut;
      const outDir = entry.outDir;
      const basePoly = cutMap?.get(s.id)?.jointPoly || StrutCutter.createStrutBoxPolyhedron(s);
      const planeOff = (P.x * outDir.x + P.y * outDir.y + P.z * outDir.z) + stubLen;
      const stubPoly = StrutCutter.clipPolyhedron(basePoly, outDir, planeOff, { isCut: false, tag: 'stubCap' });
      if (!stubPoly || stubPoly.length < 4) continue;
      const geo = StrutCutter.polyhedronToBufferGeometry(THREE, stubPoly, s);
      const mat = this._makeWoodMat(s, false);
      const xf = TrussRenderer._strutTransform(THREE, s, null);
      const sm = new THREE.Mesh(geo, mat);
      sm.position.set(xf.pos.x, xf.pos.y - liftY, xf.pos.z);
      sm.quaternion.copy(xf.quat);
      sm.castShadow = true; sm.receiveShadow = true;
      let wire = null;
      if (typeof VisualModes !== 'undefined') {
        wire = VisualModes.createWireOverlay(THREE, geo, { color: '#4ade80', opacity: 0.0, renderOrder: 12 });
        wire.visible = false;
        sm.add(wire);
      }
      strutsGroup.add(sm);
      const oDir = new THREE.Vector3(outDir.x, outDir.y, outDir.z).normalize();
      stubs.push({ mesh: sm, geo, mat, wire, basePos: sm.position.clone(), outDir: oDir });

      const gOrigin = new THREE.Vector3(P.x, P.y - liftY, P.z);
      const gGeo = new THREE.BufferGeometry().setFromPoints([gOrigin.clone(), gOrigin.clone().addScaledVector(oDir, 0.04)]);
      const gl = new THREE.Line(gGeo, guideMat);
      gl.visible = false;
      strutsGroup.add(gl);
      guides.push({ line: gl, geo: gGeo, origin: gOrigin, outDir: oDir });
    }
    return { stubs, guides, guideMat };
  }

  _disposeWoodStubs(pack) {
    if (!pack) return;
    for (const st of pack.stubs) {
      st.mesh.parent?.remove(st.mesh);
      st.geo.dispose(); st.mat?.dispose();
      if (st.wire) st.wire.material?.dispose();
    }
    for (const gl of pack.guides) {
      gl.line.parent?.remove(gl.line);
      gl.geo.dispose();
    }
    pack.guideMat?.dispose();
  }

  async captureSelectedShots(shotIds, baseOpts = {}) {
    const validIds = (shotIds || []).filter(id => !!MorphCaptureStudio.SHOTS[id]);
    if (!validIds.length) return;
    for (let si = 0; si < validIds.length; si++) {
      if (this.cancelRequested) break;
      await this.captureAndPlay(Object.assign({}, baseOpts, {
        shotId: validIds[si],
        batchIndex: si + 1,
        batchTotal: validIds.length,
        openPlayerAfter: false
      }));
      if (this.cancelRequested) break;
    }
    if (this.clips.size > 0) {
      this.selectClip('__ALL_MOVIE__');
      this.openPlayer();
    } else {
      this._setChrome(true);
    }
  }

  async captureAllShots(baseOpts = {}) {
    return this.captureSelectedShots(MorphCaptureStudio.MOVIE_CHAPTERS, baseOpts);
  }

  selectClip(shotId) {
    if (shotId === '__ALL_MOVIE__') {
      const combined = [];
      let w = this.width, h = this.height, fps = this.fps;
      for (const id of MorphCaptureStudio.MOVIE_CHAPTERS) {
        const c = this.clips.get(id);
        if (!c) continue;
        combined.push(...c.frames);
        w = c.width; h = c.height; fps = c.fps;
      }
      if (!combined.length) {
        const first = Array.from(this.clips.values())[0];
        if (!first) return false;
        return this.selectClip(first.shotId);
      }
      this.activeShotId = '__ALL_MOVIE__';
      this.frames = combined;
      this.width = w; this.height = h; this.fps = fps;
      this.curFloatIdx = 0;
      if (this.scrubEl) { this.scrubEl.max = String(Math.max(0, this.frames.length - 1)); this.scrubEl.value = '0'; }
      for (const [id, btn] of Object.entries(this._shotBtns)) btn.classList.toggle('active', id === '__ALL_MOVIE__');
      this._drawCurrentFrame();
      return true;
    }

    const c = this.clips.get(shotId);
    if (!c) return false;
    this.activeShotId = shotId;
    this.frames = c.frames;
    this.width = c.width; this.height = c.height; this.fps = c.fps;
    this.curFloatIdx = 0;
    if (this.scrubEl) {
      this.scrubEl.max = String(Math.max(0, this.frames.length - 1));
      this.scrubEl.value = '0';
    }
    for (const [id, btn] of Object.entries(this._shotBtns)) {
      btn.classList.toggle('active', id === shotId);
    }
    this._drawCurrentFrame();
    return true;
  }

  async captureAndPlay(opts = {}) {
      const ns = this.owner;
      if (this.isCapturing || !ns.model || !ns.app || typeof ShellGenerator === 'undefined') return;
      if (ns.demo && ns.demo.active) ns.demo.stop();

      const shotId = MorphCaptureStudio.SHOTS[opts.shotId] ? opts.shotId : 'ch1-sculpt-morph';
      const shotDef = MorphCaptureStudio.SHOTS[shotId];
      const chapterSec = Math.max(2.0, Math.min(120.0, opts.chapterSec || 18.0));
      const fps = Math.max(12, Math.min(60, opts.fps || 24));
      const resolution = Math.max(44, Math.min(200, opts.resolution || 108));
      const smoothLevel = opts.smoothLevel || this.lastConfig.smoothLevel || 'silky';
      const smoothCfg = MorphCaptureStudio.SMOOTH_LEVELS[smoothLevel] || MorphCaptureStudio.SMOOTH_LEVELS.silky;
      const smoothPasses = smoothCfg.smoothPasses;
      const smoothNormalPasses = smoothCfg.smoothNormalPasses;
      const orbitMode = opts.orbitMode || this.lastConfig.orbitMode || 'orbit360';
      const motionMode = opts.motionMode || this.lastConfig.motionMode || 'full';
      const colorMode = opts.colorMode || this.lastConfig.colorMode || 'showcase';
      const sphereWrap = opts.sphereWrap !== undefined ? !!opts.sphereWrap : (this.lastConfig.sphereWrap !== false);
      const thicknessPulse = opts.thicknessPulse !== false;
      const sleevePulse = opts.sleevePulse !== false;
      const featureRedFirst = opts.featureRedFirst !== false;
      const cleanVideo = opts.cleanVideo !== false;
      const autoDownloadPng = !!opts.autoDownloadPng;
      const openPlayerAfter = opts.openPlayerAfter !== false;
      const renderCount = Math.max(18, Math.round(chapterSec * fps));

      const makeGlossMat = (colorVal, extra = {}) => (
        typeof CinemaFX !== 'undefined' && CinemaFX.createRichGlossMaterial
          ? CinemaFX.createRichGlossMaterial(THREE, Object.assign({ color: colorVal }, extra))
          : new MatPhys(Object.assign({
              color: new THREE.Color(colorVal),
              roughness: 0.14, metalness: 0.0,
              clearcoat: 0.65, clearcoatRoughness: 0.09,
              ior: 1.49, reflectivity: 0.62, envMapIntensity: 1.05
            }, extra))
      );

      this.isCapturing = true;
      this.cancelRequested = false;
      this.fps = fps;

      const THREE = ns.app.THREE;
      const renderer = ns.app.renderer;
      const scene = ns.app.scene;
      const camera = ns.app.camera;
      const controls = ns.app.controls;
      const glCanvas = renderer.domElement;

      const grp = ns.rootGroup;
      const liftY = grp?.userData?.groundOffsetY || 0;
      const shellsGroup = grp.userData.shellsGroup;
      const strutsGroup = grp.userData.strutsGroup;

      const savedPaused = !!ns.app.isPaused;
      ns.app.isPaused = true;
      if (ns._view3d?.flickWobble) ns._view3d.flickWobble.stop({ bake: true });

      const savedCamPos = camera.position.clone();
      const savedCamTgt = controls.target.clone();
      const savedNear = camera.near;
      const savedDamping = controls.enableDamping;
      const savedAutoRotate = controls.autoRotate;
      controls.enableDamping = false;
      controls.autoRotate = false;
      camera.near = 0.006;
      camera.updateProjectionMatrix();

      const savedVis = [];
      const saveAndHide = (o) => { if (o) { savedVis.push([o, o.visible]); o.visible = false; } };
      if (ns._gridHelper) saveAndHide(ns._gridHelper);
      for (const g of (grp.userData.explodeGuideLines || [])) saveAndHide(g);
      if (shellsGroup) {
        shellsGroup.traverse((o) => { if (o.isMesh || o.isLineSegments || o.isLine) saveAndHide(o); });
      }
      for (const m of (grp.userData.strutMeshes || [])) saveAndHide(m);

      const baseSleeveMm = ns.state.sleeveLenMm || 48;
      const baseEpoxyMm = Math.max(7.5, ns.state.epoxyJacketMm || 7.5);
      const baseFlare = ns.state.hubFlare !== undefined ? ns.state.hubFlare : 0.38;
      const baseBlendMm = ns.state.blendRMm || 13;

      const autoPick = this._pickBestUnderbellyHero(ns.model);
      const heroIdx = (opts.heroNodeIdx !== undefined && opts.heroNodeIdx !== 'auto' && ns.model.nodes[parseInt(opts.heroNodeIdx, 10)])
        ? parseInt(opts.heroNodeIdx, 10)
        : autoPick.heroIdx;
      const underbellyDir = (opts.heroNodeIdx === undefined || opts.heroNodeIdx === 'auto')
        ? autoPick.underbellyDir
        : this._findUnderbellyForNode(ns.model, heroIdx);
      const P = ns.model.nodes[heroIdx] || ns.model.nodes[0];
      const heroPos = new THREE.Vector3(P.x, P.y + liftY, P.z);
      const boxHalf = 0.125;
      const fixedBounds = {
        minX: P.x - boxHalf, maxX: P.x + boxHalf,
        minY: P.y - boxHalf, maxY: P.y + boxHalf,
        minZ: P.z - boxHalf, maxZ: P.z + boxHalf
      };
      const closeDist = Math.max(0.25, Math.min(0.31, (baseSleeveMm / 1000) * 4.8 + 0.06));

      const srcW = glCanvas.width, srcH = glCanvas.height;
      const maxW = renderCount > 360 ? 1280 : 1440;
      const ramScale = Math.min(1.0, maxW / Math.max(1, srcW));
      const outW = Math.round(srcW * ramScale);
      const outH = Math.round(srcH * ramScale);
      this.width = outW;
      this.height = outH;

      const blitCanvas = document.createElement('canvas');
      blitCanvas.width = outW; blitCanvas.height = outH;
      const bctx = blitCanvas.getContext('2d');
      bctx.imageSmoothingEnabled = true;
      bctx.imageSmoothingQuality = 'high';

      this._setChrome(false);
      const batchTag = opts.batchTotal ? `[${opts.batchIndex}/${opts.batchTotal}] ` : '';
      this._showProgress(`${batchTag}${shotDef.label}`, `Preparing ${shotDef.shortLabel} (${chapterSec}s · ${renderCount}f)…`, 'Locking voxel grid & Venice Sunset reflections…', 0);
      await new Promise(r => setTimeout(r, 16));

      const renderedFrames = [];
      const tStart = performance.now();

      let fixedCutMap = null;
      let fixedStubPack = null;
      let sawPack = null;
      let injectPack = null;
      let treePack = null;
      let structSpherePack = null;
      const staticCache = new Map();

      const studioRig = typeof CinemaFX !== 'undefined'
        ? CinemaFX.installCinemaLightRig(THREE, scene, heroPos, { intensityScale: 0.25 })
        : { update() {}, dispose() {} };

      try {
        const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

        if (shotId === 'ch2-saw-cuts') {
          fixedCutMap = this._buildFreshCutMap(ns.model, 'sphere-morph', 0.0, false);
          const inc = ns.model.nodeStruts[heroIdx] || [];
          const stubLen = 0.22;
          const beamEntries = [];
          const allDisposable = [];

          for (const entry of inc) {
            const s = entry.strut;
            const outDir = entry.outDir;
            const oDirVec = new THREE.Vector3(outDir.x, outDir.y, outDir.z).normalize();
            const uncutBox = StrutCutter.createStrutBoxPolyhedron(s);
            const farOff = (P.x * outDir.x + P.y * outDir.y + P.z * outDir.z) + stubLen;
            const stubUncut = StrutCutter.clipPolyhedron(uncutBox, outDir, farOff, { isCut: false, tag: 'stubCap' });
            const planes = StrutCutter.computeEndCutPlanes(ns.model, s, entry.end, {
              gap: ns.state.gapMm / 1000,
              angleMode: ns.state.angleMode,
              maxCutsPolicy: ns.state.maxCutsPolicy,
              tightenGaps: ns.state.tightenGaps,
              hubMode: 'sphere-morph', hubMorph: 0.0, hubBackStop: true,
              hubBackTuck: ns.state.hubBackTuck,
              hubSpherePad: ns.state.hubSpherePadMm / 1000,
              wallThickness: ns.state.wallThicknessMm / 1000,
              epoxyJacket: baseEpoxyMm / 1000
            });
            const split = typeof CinemaProps !== 'undefined'
              ? CinemaProps.splitStrutWithSawPlanes(s, P, entry.end, stubUncut, planes)
              : { keptPoly: stubUncut, chunks: [] };

            const xf = TrussRenderer._strutTransform(THREE, s, null);
            const keptGeo = StrutCutter.polyhedronToBufferGeometry(THREE, split.keptPoly, s);
            const keptMat = this._makeWoodMat(s, false);
            const keptMesh = new THREE.Mesh(keptGeo, keptMat);
            keptMesh.position.copy(xf.pos);
            keptMesh.quaternion.copy(xf.quat);
            keptMesh.castShadow = true;
            strutsGroup.add(keptMesh);
            allDisposable.push({ mesh: keptMesh, geo: keptGeo, mat: keptMat });

            const chunks = [];
            for (const ch of split.chunks) {
              const cGeo = StrutCutter.polyhedronToBufferGeometry(THREE, ch.poly, s);
              const cMat = this._makeWoodMat(s, false);
              const cMesh = new THREE.Mesh(cGeo, cMat);
              cMesh.position.copy(xf.pos);
              cMesh.quaternion.copy(xf.quat);
              cMesh.castShadow = true;
              strutsGroup.add(cMesh);
              allDisposable.push({ mesh: cMesh, geo: cGeo, mat: cMat });

              const nVec = new THREE.Vector3(ch.normal.x, ch.normal.y, ch.normal.z).normalize();
              const tang = new THREE.Vector3().crossVectors(nVec, new THREE.Vector3(0, 1, 0));
              if (tang.lengthSq() < 0.02) tang.set(1, 0, 0);
              tang.normalize();
              const pf = typeof CinemaProps.computeCutPlungeFrame === 'function'
                ? CinemaProps.computeCutPlungeFrame(THREE, ch, 0.056, 0.011, underbellyDir)
                : { faceCenter: new THREE.Vector3(ch.centroid.x, ch.centroid.y, ch.centroid.z), normal: nVec, plungeDir: tang, cutCenterDist: 0.032, waitDist: 0.095 };
              chunks.push({
                mesh: cMesh,
                basePos: xf.pos.clone(),
                baseQuat: xf.quat.clone(),
                outDir: oDirVec,
                centroidWorld: pf.faceCenter.clone().add(new THREE.Vector3(0, liftY, 0)),
                cutNormal: pf.normal,
                plungeDir: pf.plungeDir,
                sweepDir: tang,
                cutCenterDist: pf.cutCenterDist,
                waitDist: pf.waitDist
              });
            }
            beamEntries.push({ strut: s, outDir: oDirVec, keptMesh, basePos: xf.pos.clone(), chunks });
          }

          let focusEntry = beamEntries[0] || null;
          let bestScore = -Infinity;
          for (const be of beamEntries) {
            if (!be.chunks.length) continue;
            const viewDot = Math.abs(be.outDir.dot(underbellyDir));
            const score = be.chunks.length * 1.4 + (1 - viewDot) * 1.5 + (be.strut.w + be.strut.h) * 12;
            if (score > bestScore) { bestScore = score; focusEntry = be; }
          }
          const bgChunks = [];
          for (const be of beamEntries) {
            if (be !== focusEntry) for (const ch of be.chunks) bgChunks.push(ch);
          }
          let zoomDir = underbellyDir.clone();
          if (focusEntry) {
            const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), focusEntry.outDir);
            if (side.lengthSq() < 0.02) side.set(1, 0, 0);
            side.normalize();
            if (side.dot(underbellyDir) < 0) side.negate();
            zoomDir = underbellyDir.clone().lerp(side, 0.45).normalize();
          }
          const sawBlade = typeof CinemaProps !== 'undefined' ? CinemaProps.buildSawBlade(THREE, 0.056) : null;
          if (sawBlade) { sawBlade.visible = false; scene.add(sawBlade); }

          sawPack = { beamEntries, focusEntry, bgChunks, zoomDir, sawBlade, allDisposable };
        }

        if (shotId === 'ch3-sphere-hug') {
          const useBigModel = (ns.model.mode !== 'single' && ns.model.nodes.length >= 4)
            ? ns.model
            : (typeof ArchGenerator !== 'undefined' ? ArchGenerator.generateCatenaryArch({ seed: 42071, bays: 4 }) : ns.model);
          useBigModel.computeGeometry();
          const cutMapBig = this._buildFreshCutMap(useBigModel, 'sphere-morph', 0.0, true);
          const woodOnly = TrussRenderer.buildGroup(THREE, useBigModel, {
            cutEnabled: true, tightenGaps: true, bluntTips: true,
            showShell: false, showEpoxy: false, showStruts: true,
            woodPreset: ns.state.woodPreset || 'walnut',
            woodLightness: ns.state.woodLightness || 1.25
          });
          woodOnly.updateMatrixWorld(true);
          const sBox = new THREE.Box3().setFromObject(woodOnly);
          const sCenter = new THREE.Vector3(), sSize = new THREE.Vector3();
          sBox.getCenter(sCenter); sBox.getSize(sSize);
          const sShellsGrp = new THREE.Group();
          sShellsGrp.position.y = woodOnly.userData.groundOffsetY || 0;
          woodOnly.add(sShellsGrp);
          scene.add(woodOnly);

          const jNodes = [];
          for (let ni = 0; ni < useBigModel.nodes.length; ni++) {
            if ((useBigModel.nodeStruts[ni]?.length || 0) >= 2) jNodes.push(ni);
          }
          structSpherePack = { model: useBigModel, cutMap: cutMapBig, root: woodOnly, shellsGrp: sShellsGrp, center: sCenter, size: sSize, jNodes };
        }

        if (shotId === 'ch4-dryfit-inject' || shotId === 'ch5-xray-cutaway') {
          fixedCutMap = this._buildFreshCutMap(ns.model, 'sphere-morph', 0.0, true);
          fixedStubPack = this._buildWoodStubsForModel(THREE, ns.model, heroIdx, fixedCutMap, strutsGroup, 0);
        }

        if (shotId === 'ch4-dryfit-inject') {
          const shTight = ShellGenerator.generateNodeShell(THREE, ns.model, heroIdx, {
            wallThickness: ns.state.wallThicknessMm / 1000,
            epoxyJacket: baseEpoxyMm / 1000,
            hubFlare: baseFlare,
            sleeveLen: baseSleeveMm / 1000,
            sleeveCollar: ns.state.sleeveCollarMm / 1000,
            blendR: baseBlendMm / 1000,
            hubMode: 'sphere-morph', hubMorph: 0.0,
            hubBackTuck: ns.state.hubBackTuck,
            hubSpherePad: ns.state.hubSpherePadMm / 1000,
            resolution, smoothPasses, smoothNormalPasses,
            fixedBounds, skipEpoxy: false, cutItemsById: fixedCutMap
          });
          staticCache.set('tight_full', shTight);

          const inc = ns.model.nodeStruts[heroIdx] || [];
          const dirs = inc.map(e => new THREE.Vector3(e.outDir.x, e.outDir.y, e.outDir.z).normalize());
          const sideRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), underbellyDir).normalize();
          let bestDir = sideRight.clone(), bestScore = -Infinity;
          for (let iy = 0; iy < 7; iy++) {
            const el = -0.75 + iy * 0.25;
            for (let ix = 0; ix < 16; ix++) {
              const az = (ix / 16) * Math.PI * 2;
              const cand = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
              let minAng = Infinity;
              for (const d of dirs) minAng = Math.min(minAng, Math.acos(Math.max(-1, Math.min(1, cand.dot(d)))));
              const score = minAng * 1.8 + cand.dot(sideRight) * 0.7 + (1 - Math.abs(cand.dot(underbellyDir) - 0.15)) * 0.6;
              if (score > bestScore) { bestScore = score; bestDir = cand; }
            }
          }
          let rSurf = 0.036;
          if (shTight && typeof shTight.evalOuterFn === 'function') {
            let lo = 0.010, hi = 0.11;
            for (let it = 0; it < 14; it++) {
              const mid = (lo + hi) * 0.5;
              if (shTight.evalOuterFn(P.x + bestDir.x * mid, P.y + bestDir.y * mid, P.z + bestDir.z * mid) < 0) lo = mid;
              else hi = mid;
            }
            rSurf = Math.max(0.016, lo - 0.001);
          }
          const portWorld = heroPos.clone().addScaledVector(bestDir, rSurf);
          const demoPort = typeof EpoxyInjectorGun !== 'undefined' ? EpoxyInjectorGun.buildDemoPort(THREE, portWorld, bestDir) : null;
          if (demoPort) scene.add(demoPort.group);
          const injector = typeof EpoxyInjectorGun !== 'undefined' ? EpoxyInjectorGun.buildInto(THREE, scene, { scale: 0.84 }) : null;

          const splitN = sideRight.clone().normalize();
          const planeA = new THREE.Plane(splitN.clone().negate(), 0);
          const planeB = new THREE.Plane(splitN.clone(), 0);
          const matA = makeGlossMat('#c4121f', { isCutaway: true, clippingPlanes: [planeA] });
          const matB = makeGlossMat('#b0101b', { isCutaway: true, clippingPlanes: [planeB] });
          const halfMeshA = new THREE.Mesh(shTight.shellGeo, matA);
          const halfMeshB = new THREE.Mesh(shTight.shellGeo, matB);
          halfMeshA.renderOrder = 6; halfMeshB.renderOrder = 6;
          shellsGroup.add(halfMeshA, halfMeshB);

          let fillMesh = null, clearMesh = null, fillUniforms = null, fillBounds = { minD: -0.002, maxD: 0.12 };
          if (shTight?.epoxyGeo) {
            const epGeo = shTight.epoxyGeo;
            const posA = epGeo.getAttribute('position'), nrmA = epGeo.getAttribute('normal');
            const grp0 = (epGeo.groups && epGeo.groups.length) ? epGeo.groups[0] : { start: 0, count: posA.count };
            const cnt = Math.min(grp0.count, posA.count - grp0.start);
            const epPos = new Float32Array(cnt * 3), epNrm = new Float32Array(cnt * 3);
            const clPos = new Float32Array(cnt * 3), clNrm = new Float32Array(cnt * 3);
            const gap = Math.max(0.0022, ns.state.wallThicknessMm / 1000 + 0.0012);
            let bestD2 = Infinity, ox = portWorld.x, oy = portWorld.y - liftY, oz = portWorld.z;
            for (let i = 0; i < cnt; i++) {
              const si = grp0.start + i;
              const px = posA.getX(si), py = posA.getY(si), pz = posA.getZ(si);
              const nx = nrmA.getX(si), ny = nrmA.getY(si), nz = nrmA.getZ(si);
              const i3 = i * 3;
              epPos[i3] = px; epPos[i3 + 1] = py; epPos[i3 + 2] = pz;
              epNrm[i3] = nx; epNrm[i3 + 1] = ny; epNrm[i3 + 2] = nz;
              clPos[i3] = px + nx * gap; clPos[i3 + 1] = py + ny * gap; clPos[i3 + 2] = pz + nz * gap;
              clNrm[i3] = nx; clNrm[i3 + 1] = ny; clNrm[i3 + 2] = nz;
              const d2 = (px - portWorld.x) ** 2 + (py - (portWorld.y - liftY)) ** 2 + (pz - portWorld.z) ** 2;
              if (d2 < bestD2) { bestD2 = d2; ox = px; oy = py; oz = pz; }
            }
            const portOriginWorld = new THREE.Vector3(ox, oy + liftY, oz);
            let minD = Infinity, maxD = -Infinity;
            for (let i = 0; i < cnt; i++) {
              const i3 = i * 3;
              const eff = Math.hypot(epPos[i3] - ox, epPos[i3 + 1] - oy, epPos[i3 + 2] - oz) + 0.16 * (epPos[i3 + 1] - oy);
              if (eff < minD) minD = eff; if (eff > maxD) maxD = eff;
            }
            fillBounds = { minD: Math.min(-0.002, minD - 0.002), maxD: Math.max(0.05, maxD + 0.008) };
            const fGeo = new THREE.BufferGeometry();
            fGeo.setAttribute('position', new THREE.BufferAttribute(epPos, 3));
            fGeo.setAttribute('normal', new THREE.BufferAttribute(epNrm, 3));
            fillUniforms = { uPortOrigin: { value: portOriginWorld }, uFillRadius: { value: fillBounds.minD } };
            const fMat = new MatPhys({
              color: 0xc96a16, roughness: 0.14, clearcoat: 0.72, clearcoatRoughness: 0.08, envMapIntensity: 1.0, side: THREE.DoubleSide
            });
            fMat.customProgramCacheKey = () => 'nodeshells-cinema-fill-v2';
            fMat.onBeforeCompile = (shader) => {
              Object.assign(shader.uniforms, fillUniforms);
              shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vEpW;')
                .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvEpW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
              shader.fragmentShader = shader.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vEpW;\nuniform vec3 uPortOrigin;\nuniform float uFillRadius;')
                .replace('#include <clipping_planes_fragment>', `
                  #include <clipping_planes_fragment>
                  vec3 epRel = vEpW - uPortOrigin;
                  float epD = length(epRel) + 0.16 * epRel.y;
                  if (epD > uFillRadius) discard;
                `);
            };
            fillMesh = new THREE.Mesh(fGeo, fMat);
            fillMesh.renderOrder = 4;
            shellsGroup.add(fillMesh);

            const cGeo = new THREE.BufferGeometry();
            cGeo.setAttribute('position', new THREE.BufferAttribute(clPos, 3));
            cGeo.setAttribute('normal', new THREE.BufferAttribute(clNrm, 3));
            const cMat = new MatPhys({
              color: 0xdff6ff, roughness: 0.06, clearcoat: 0.85, envMapIntensity: 1.0, transparent: true, opacity: 0.22, depthWrite: false
            });
            clearMesh = new THREE.Mesh(cGeo, cMat);
            clearMesh.renderOrder = 7;
            shellsGroup.add(clearMesh);
          }

          const curedMat = makeGlossMat('#c4121f', { opacity: 0.0 });
          const curedMesh = new THREE.Mesh(shTight.shellGeo, curedMat);
          curedMesh.renderOrder = 8;
          curedMesh.visible = false;
          shellsGroup.add(curedMesh);

          injectPack = {
            demoPort, injector, portDir: bestDir,
            splitN, planeA, planeB, halfMeshA, halfMeshB, matA, matB,
            fillMesh, clearMesh, curedMesh, curedMat, fillUniforms, fillBounds
          };
        }

        if (shotId === 'ch6-christmas-tree') {
          this._showProgress(`${batchTag}${shotDef.label}`, 'Sculpting 16-Node Twisted Christmas Tree…', 'Baking Pure Glossy Shells…', 5);
          await new Promise(r => setTimeout(r, 12));

          const treeModel = typeof CinemaProps !== 'undefined'
            ? CinemaProps.createChristmasTreeModel()
            : SculptureGenerator.generateSpiralHorn({ bays: 4, height: 1.48, orbit: 0.08, tubeR: 0.40, taper: 0.72, turns: 0.52, twistDeg: 118, capStyle: 'finial' });
          treeModel.computeGeometry();

          const treeRes = Math.min(84, Math.max(56, Math.round(resolution * 0.72)));
          const treeBuilt = TrussRenderer.buildGroup(THREE, treeModel, {
            cutEnabled: true, tightenGaps: true, bluntTips: true,
            showShell: true, showEpoxy: false, showStruts: true,
            hubMode: 'shell-first',
            wallThickness: ns.state.wallThicknessMm / 1000,
            epoxyJacket: baseEpoxyMm / 1000,
            hubFlare: baseFlare,
            sleeveLen: baseSleeveMm / 1000,
            sleeveCollar: ns.state.sleeveCollarMm / 1000,
            blendR: baseBlendMm / 1000,
            shellResolution: treeRes,
            woodPreset: ns.state.woodPreset || 'walnut',
            woodLightness: ns.state.woodLightness || 1.25
          });

          const treeLiftY = treeBuilt.userData.groundOffsetY || 0;
          const treeCenter = new THREE.Vector3();
          treeBuilt.updateMatrixWorld(true);
          const tBox = new THREE.Box3().setFromObject(treeBuilt);
          tBox.getCenter(treeCenter);
          const tSize = new THREE.Vector3();
          tBox.getSize(tSize);

          const tHero = this._pickBestUnderbellyHero(treeModel);
          const thNode = treeModel.nodes[tHero.heroIdx] || treeModel.nodes[0];
          const treeHeroPos = new THREE.Vector3(thNode.x, thNode.y + treeLiftY, thNode.z);

          const palette = typeof CinemaProps !== 'undefined' ? CinemaProps.TREE_COLORS : ['#c4121f', '#047857', '#0284c7', '#c2410c', '#6d28d9', '#1d4ed8'];
          const nodeShellEntries = [];
          const shResults = treeBuilt.userData.shellResults || [];
          const tShellsGrp = treeBuilt.userData.shellsGroup;

          if (tShellsGrp) {
            const toDetach = [];
            tShellsGrp.traverse((o) => { if (o.isMesh) toDetach.push(o); });
            for (const o of toDetach) tShellsGrp.remove(o);

            for (let k = 0; k < shResults.length; k++) {
              const sr = shResults[k];
              const baseHex = palette[k % palette.length];
              const mat = makeGlossMat(baseHex);
              if (sr.shellGeo) {
                const cm = new THREE.Mesh(sr.shellGeo, mat);
                cm.renderOrder = 6;
                tShellsGrp.add(cm);
                nodeShellEntries.push({ mesh: cm, mat, baseHex, idx: k });
              }
            }
          }

          scene.add(treeBuilt);
          treePack = {
            treeBuilt, treeCenter, tSize, treeHeroPos,
            treeHeroDir: tHero.underbellyDir, nodeShellEntries
          };
        }

        const getStaticShell = (key, hubMode, hubMorph, needEpoxy) => {
          if (staticCache.has(key)) return staticCache.get(key);
          const res = ShellGenerator.generateNodeShell(THREE, ns.model, heroIdx, {
            wallThickness: ns.state.wallThicknessMm / 1000,
            epoxyJacket: baseEpoxyMm / 1000,
            hubFlare: baseFlare,
            sleeveLen: baseSleeveMm / 1000,
            sleeveCollar: ns.state.sleeveCollarMm / 1000,
            blendR: baseBlendMm / 1000,
            hubMode, hubMorph,
            hubBackTuck: ns.state.hubBackTuck,
            hubSpherePad: ns.state.hubSpherePadMm / 1000,
            resolution, smoothPasses, smoothNormalPasses,
            fixedBounds,
            skipEpoxy: !needEpoxy,
            cutItemsById: fixedCutMap
          });
          staticCache.set(key, res);
          return res;
        };

        const sculptP = { x: 0, y: 0.48, z: 0 };
        const sculptBounds = {
          minX: sculptP.x - 0.124, maxX: sculptP.x + 0.124,
          minY: sculptP.y - 0.124, maxY: sculptP.y + 0.124,
          minZ: sculptP.z - 0.124, maxZ: sculptP.z + 0.124
        };

        for (let i = 0; i < renderCount; i++) {
          if (this.cancelRequested) break;
          const u = renderCount > 1 ? i / (renderCount - 1) : 0;
          const elapsedSec = (performance.now() - tStart) / 1000;
          const avgPer = i > 0 ? elapsedSec / i : 0;
          const etaSec = i > 0 ? avgPer * (renderCount - i) : 0;
          const subLine = i > 0
            ? `${avgPer.toFixed(2)}s / frame  •  ETA ${this._formatEta(etaSec)}  •  ${resolution}³ / ${smoothPasses}p  •  ${outW}×${outH}`
            : `Rendering @ ${resolution}³ SDF (${smoothPasses} Taubin + ${smoothNormalPasses} normal passes)…`;

          let captionLbl = shotDef.shortLabel;
          const frameTempObjs = [];
          const frameTempMats = [];
          const frameTempGeos = [];
          let camPose = null;

          if (shotId === 'ch1-sculpt-morph') {
            const ev = this._buildEvolvingSculptJoint(THREE, u, motionMode);
            const jModel = ev.model;
            const jP = jModel.nodes[0];
            const jHeroPos = new THREE.Vector3(jP.x, jP.y + liftY, jP.z);

            camPose = this._evalOrbitCamera(THREE, jHeroPos, ev.viewDir, u, orbitMode, 0.31);
            studioRig.update(jHeroPos, u * Math.PI * 2.0);

            const look = this._evalShowcaseLook(THREE, u, colorMode, featureRedFirst);
            const smk = look.smokedFactor || 0;

            // Optional Sphere -> Sculpted Hub shrink-wrap (seamless loop on orbit360/orbit720!)
            let hubMorphVal = 0.0;
            if (sphereWrap) {
              const isSeamlessLoop = orbitMode === 'orbit360' || orbitMode === 'orbit720';
              if (u < 0.22) hubMorphVal = 1.0 - this._smoother(u / 0.22);
              else if (isSeamlessLoop && u > 0.90) hubMorphVal = this._smoother((u - 0.90) / 0.10);
            }

            let epoxyMmNow = Math.max(7.2, baseEpoxyMm);
            let wallMmNow = Math.max(1.7, ns.state.wallThicknessMm || 1.8);
            if (thicknessPulse) {
              const thinWave = (colorMode === 'showcase' || colorMode === 'red-black-glass')
                ? Math.max(smk * 0.92, this._bell(u, 0.28, 0.62) * 0.55)
                : this._bell(u, 0.18, 0.86);
              epoxyMmNow = epoxyMmNow * (1 - thinWave) + 1.45 * thinWave;
              wallMmNow = wallMmNow * (1 - thinWave) + 1.25 * thinWave;
            }

            let sleeveMmNow = Math.max(46, baseSleeveMm);
            if (sleevePulse) {
              const sWave = 0.5 - 0.5 * Math.cos(u * Math.PI * 4.0);
              sleeveMmNow = 35 + 31 * sWave;
            }

            const cutRes = StrutCutter.computeAllCuts(jModel, {
              gap: 0.0014,
              angleMode: 'arbitrary',
              maxCutsPolicy: 'unlimited',
              tightenGaps: false,
              bluntTips: false,
              hubMode: sphereWrap ? 'sphere-morph' : 'shell-first',
              hubMorph: hubMorphVal,
              hubBackStop: true,
              hubBackTuck: 0.65,
              hubSpherePad: 0.002,
              wallThickness: wallMmNow / 1000,
              epoxyJacket: epoxyMmNow / 1000
            });
            const cutMap = new Map();
            for (const item of (cutRes.items || [])) cutMap.set(item.strut.id, item);

            for (const item of (cutRes.items || [])) {
              const s = item.strut;
              const sGeo = StrutCutter.polyhedronToBufferGeometry(THREE, item.jointPoly, s);
              const sMat = this._makeWoodMat(s, false);
              const xf = TrussRenderer._strutTransform(THREE, s, null);
              const sMesh = new THREE.Mesh(sGeo, sMat);
              sMesh.position.copy(xf.pos);
              sMesh.quaternion.copy(xf.quat);
              sMesh.castShadow = true;
              sMesh.receiveShadow = true;
              strutsGroup.add(sMesh);
              frameTempObjs.push(sMesh);
              frameTempMats.push(sMat);
              frameTempGeos.push(sGeo);
            }

            const flareMax = epoxyMmNow < 3.0 ? 0.42 : 0.58;
            const flareWave = Math.max(0.18, Math.min(flareMax, baseFlare + 0.12 * Math.sin(u * Math.PI * 2)));

            const sh = ShellGenerator.generateNodeShell(THREE, jModel, 0, {
              wallThickness: wallMmNow / 1000,
              epoxyJacket: epoxyMmNow / 1000,
              hubFlare: flareWave,
              sleeveLen: sleeveMmNow / 1000,
              sleeveCollar: 0.003,
              blendR: Math.max(0.013, baseBlendMm / 1000),
              hubMode: sphereWrap ? 'sphere-morph' : 'shell-first',
              hubMorph: hubMorphVal,
              smoothContinuous: true,
              resolution,
              smoothPasses,
              smoothNormalPasses,
              fixedBounds: sculptBounds,
              skipEpoxy: true,
              cutItemsById: cutMap
            });

            const glossMat = makeGlossMat(look.color, {
              opacity: look.opacity,
              roughness: look.roughness,
              clearcoat: look.clearcoat,
              clearcoatRoughness: look.clearcoatRoughness,
              envMapIntensity: look.envMapIntensity
            });
            frameTempMats.push(glossMat);

            if (sh?.shellGeo) {
              const shMesh = new THREE.Mesh(sh.shellGeo, glossMat);
              shMesh.renderOrder = 6;
              shellsGroup.add(shMesh);
              frameTempObjs.push(shMesh);
              frameTempGeos.push(sh.shellGeo);
            }

            captionLbl = hubMorphVal > 0.12
              ? `Sphere → Hub Wrap (${Math.round(hubMorphVal * 100)}%)`
              : (look.label || 'Pure Glossy Red · Venice Sunset');
            if (thicknessPulse && epoxyMmNow < 2.6) captionLbl += ` • Thin ${epoxyMmNow.toFixed(1)}mm`;

            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 6));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch2-saw-cuts' && sawPack) {
            const isolateOthers = u < 0.80;
            const returnU = this._seg(u, 0.80, 0.96);
            const othersExplode = 0.095 * (1.0 - returnU);

            const focusTip = sawPack.focusEntry
              ? heroPos.clone().addScaledVector(sawPack.focusEntry.outDir, 0.025)
              : heroPos.clone();
            const steadyDir = (sawPack.zoomDir || underbellyDir).clone().normalize();
            camPose = {
              target: focusTip.clone().lerp(heroPos, returnU),
              pos: focusTip.clone().lerp(heroPos, returnU).addScaledVector(steadyDir, 0.29 + 0.09 * returnU)
            };

            for (const be of sawPack.beamEntries) {
              if (be === sawPack.focusEntry) {
                be.keptMesh.visible = true;
                be.keptMesh.position.copy(be.basePos);
              } else {
                be.keptMesh.visible = !isolateOthers;
                be.keptMesh.position.copy(be.basePos).addScaledVector(be.outDir, othersExplode);
              }
            }

            const focusChunks = sawPack.focusEntry ? sawPack.focusEntry.chunks : [];
            const focusCount = Math.max(1, focusChunks.length);
            const cutWinStart = 0.08, cutWinEnd = 0.78;
            const cutSlot = (cutWinEnd - cutWinStart) / focusCount;
            let activeCut = null, activeCutPhase = 0;

            for (let k = 0; k < focusChunks.length; k++) {
              const ch = focusChunks[k];
              const cStart = cutWinStart + k * cutSlot;
              const cEnd = cStart + cutSlot;
              const sliceAt = cStart + cutSlot * 0.60;

              if (u < sliceAt) {
                ch.mesh.position.copy(ch.basePos);
                ch.mesh.quaternion.copy(ch.baseQuat);
                ch.mesh.visible = true;
              } else {
                const dtDrop = (u - sliceAt) * 4.2;
                ch.mesh.position.copy(ch.basePos)
                  .addScaledVector(ch.cutNormal, Math.min(0.055, dtDrop * 0.048))
                  .add(new THREE.Vector3(0, -0.5 * 0.32 * dtDrop * dtDrop, 0));
                const qSpin = new THREE.Quaternion().setFromAxisAngle(ch.sweepDir, dtDrop * 1.9);
                ch.mesh.quaternion.copy(ch.baseQuat).premultiply(qSpin);
                ch.mesh.visible = dtDrop < 1.8;
              }
              if (u >= cStart && u < cEnd) { activeCut = ch; activeCutPhase = (u - cStart) / cutSlot; }
            }

            for (const ch of sawPack.bgChunks) ch.mesh.visible = false;

            if (sawPack.sawBlade) {
              if (activeCut && u < 0.79) {
                sawPack.sawBlade.visible = true;
                const pDir = activeCut.plungeDir || activeCut.sweepDir;
                const waitD = activeCut.waitDist || 0.095;
                const cutD = activeCut.cutCenterDist || 0.032;
                let distOff = waitD;
                if (activeCutPhase < 0.56) {
                  distOff = waitD + (cutD - waitD) * this._smoother(activeCutPhase / 0.56);
                } else if (activeCutPhase < 0.68) {
                  distOff = cutD;
                } else {
                  distOff = cutD + (waitD - cutD) * this._smoother((activeCutPhase - 0.68) / 0.32);
                }
                sawPack.sawBlade.position.copy(activeCut.centroidWorld)
                  .addScaledVector(pDir, distOff)
                  .addScaledVector(activeCut.cutNormal, 0.0012);
                sawPack.sawBlade.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), activeCut.cutNormal);
                if (sawPack.sawBlade.userData.spinGrp) sawPack.sawBlade.userData.spinGrp.rotation.z = u * 92.0;
                captionLbl = 'Precision Plunge Saw Shaping Tip';
              } else {
                sawPack.sawBlade.visible = false;
                captionLbl = u < 0.10 ? 'Single Raw Square Board Isolated' : 'Mitered Tips Nest Cleanly Together';
              }
            }

            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 6));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch3-sphere-hug' && structSpherePack) {
            const maxDim = Math.max(structSpherePack.size.x, structSpherePack.size.y, structSpherePack.size.z, 0.9);
            const wideDist = maxDim * 1.48;
            const orbitAz = -0.35 + u * Math.PI * (orbitMode === 'orbit360' ? 2.0 : 1.0);
            const dir = new THREE.Vector3(Math.sin(orbitAz), 0.22, Math.cos(orbitAz)).normalize();
            camPose = {
              target: structSpherePack.center.clone(),
              pos: structSpherePack.center.clone().addScaledVector(dir, wideDist)
            };

            const hubMorph = 1.0 - this._seg(u, 0.12, 0.82);
            const look = this._evalShowcaseLook(THREE, u, colorMode, featureRedFirst);
            const glossMat = makeGlossMat(look.color, {
              opacity: look.opacity, roughness: look.roughness,
              clearcoat: look.clearcoat, clearcoatRoughness: look.clearcoatRoughness,
              envMapIntensity: look.envMapIntensity
            });
            frameTempMats.push(glossMat);

            const structRes = Math.min(72, Math.max(44, Math.round(resolution * 0.60)));
            for (const ni of structSpherePack.jNodes) {
              const sh = ShellGenerator.generateNodeShell(THREE, structSpherePack.model, ni, {
                wallThickness: ns.state.wallThicknessMm / 1000,
                epoxyJacket: baseEpoxyMm / 1000,
                hubFlare: baseFlare,
                sleeveLen: baseSleeveMm / 1000,
                sleeveCollar: ns.state.sleeveCollarMm / 1000,
                blendR: baseBlendMm / 1000,
                hubMode: 'sphere-morph',
                hubMorph,
                smoothContinuous: true,
                resolution: structRes,
                smoothPasses: Math.max(12, Math.round(smoothPasses * 0.75)),
                smoothNormalPasses: Math.max(4, Math.round(smoothNormalPasses * 0.75)),
                skipEpoxy: true,
                cutItemsById: structSpherePack.cutMap
              });
              if (sh?.shellGeo) {
                const sm = new THREE.Mesh(sh.shellGeo, glossMat);
                sm.renderOrder = 6;
                structSpherePack.shellsGrp.add(sm);
                frameTempObjs.push(sm);
                frameTempGeos.push(sh.shellGeo);
              }
            }

            captionLbl = hubMorph > 0.5 ? 'Structure Hubs: Concept Spheres' : 'Structure Hubs: Sculpted Connectors';
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 6));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch4-dryfit-inject' && injectPack) {
            camPose = this._evalOrbitCamera(THREE, heroPos, underbellyDir, u, orbitMode === 'locked' ? 'locked' : 'arc180', closeDist * 1.18);
            const closeU = this._seg(u, 0.02, 0.34);
            const sep = 0.055 * (1.0 - closeU);
            const showHalves = u < 0.42;
            injectPack.halfMeshA.visible = showHalves;
            injectPack.halfMeshB.visible = showHalves;
            if (showHalves) {
              injectPack.halfMeshA.position.copy(injectPack.splitN).multiplyScalar(-sep);
              injectPack.halfMeshB.position.copy(injectPack.splitN).multiplyScalar(+sep);
              const seamA = heroPos.clone().addScaledVector(injectPack.splitN, -sep);
              const seamB = heroPos.clone().addScaledVector(injectPack.splitN, +sep);
              injectPack.planeA.setFromNormalAndCoplanarPoint(injectPack.splitN.clone().negate(), seamA);
              injectPack.planeB.setFromNormalAndCoplanarPoint(injectPack.splitN.clone(), seamB);
            }

            const showGun = u >= 0.38 && u < 0.86;
            const injectP = this._seg(u, 0.42, 0.82);
            const cureP = this._seg(u, 0.82, 0.96);

            if (injectPack.demoPort) injectPack.demoPort.group.visible = showGun;
            if (injectPack.injector) {
              injectPack.injector.group.visible = showGun;
              if (showGun && injectPack.demoPort) {
                const approach = this._seg(u, 0.38, 0.46);
                const retract = this._seg(u, 0.80, 0.86);
                const pullOut = (1 - approach) + retract;
                injectPack.injector.group.position.copy(injectPack.demoPort.tipWorld).addScaledVector(injectPack.portDir, pullOut * 0.09);
                injectPack.injector.group.lookAt(injectPack.demoPort.tipWorld.clone().add(injectPack.portDir));
                injectPack.injector.setInjectProgress(injectP, u * 4.5);
              }
            }

            if (injectPack.fillUniforms) {
              injectPack.fillUniforms.uFillRadius.value = injectPack.fillBounds.minD + injectP * (injectPack.fillBounds.maxD - injectPack.fillBounds.minD);
            }
            if (injectPack.fillMesh) injectPack.fillMesh.visible = u >= 0.40 && cureP < 0.95;
            if (injectPack.clearMesh) injectPack.clearMesh.visible = !showHalves && cureP < 0.84;
            if (injectPack.curedMesh) {
              injectPack.curedMesh.visible = cureP > 0.04;
              injectPack.curedMat.opacity = cureP;
              injectPack.curedMat.transparent = cureP < 0.99;
              injectPack.curedMat.depthWrite = cureP >= 0.95;
            }

            captionLbl = showHalves ? 'Two Clamshell Halves Snap Shut'
              : (u < 0.82 ? 'Motorized 2K Epoxy Injection' : 'Pure Glossy Red Cure');
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 6));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch5-xray-cutaway') {
            camPose = this._evalOrbitCamera(THREE, heroPos, underbellyDir, u, orbitMode === 'locked' ? 'locked' : 'arc180', closeDist * 1.04);
            const sh = getStaticShell('tight_xray', 'sphere-morph', 0.0, true);

            const wireWave = this._bell(u, 0.02, 0.48);
            const cutFrac = this._bell(u, 0.36, 0.96) * 0.64;
            const clipPlanes = [];
            if (cutFrac > 0.005) {
              const livePlaneN = camPose.camDir.clone().multiplyScalar(-1).normalize();
              const worldDepth = heroPos.dot(livePlaneN);
              const sliceOff = 0.075 * (1 - 2 * cutFrac);
              clipPlanes.push(new THREE.Plane(livePlaneN, -(worldDepth - sliceOff)));
            }

            const sCol = new THREE.Color('#0284c7').lerp(new THREE.Color('#c4121f'), this._seg(u, 0.32, 0.56));
            const shellOp = 0.48 + this._seg(u, 0.32, 0.56) * 0.52;
            const shellMat = makeGlossMat(sCol, {
              opacity: shellOp,
              isCutaway: clipPlanes.length > 0,
              clippingPlanes: clipPlanes
            });
            const epoxyMat = new MatPhys({
              color: new THREE.Color('#c96a16'), roughness: 0.16, clearcoat: 0.6, envMapIntensity: 1.0,
              side: clipPlanes.length > 0 ? THREE.DoubleSide : THREE.FrontSide, clippingPlanes: clipPlanes
            });
            frameTempMats.push(shellMat, epoxyMat);

            if (sh?.shellGeo) {
              const sm = new THREE.Mesh(sh.shellGeo, shellMat);
              sm.renderOrder = 6;
              shellsGroup.add(sm);
              frameTempObjs.push(sm);
              if (wireWave > 0.03 && typeof VisualModes !== 'undefined') {
                const sw = VisualModes.createWireOverlay(THREE, sh.shellGeo, { color: '#38bdf8', opacity: 0.82 * wireWave, clippingPlanes, renderOrder: 10 });
                shellsGroup.add(sw);
                frameTempObjs.push(sw);
              }
            }
            if (sh?.epoxyGeo && shellOp < 0.95) {
              const em = new THREE.Mesh(sh.epoxyGeo, epoxyMat);
              em.renderOrder = 3;
              shellsGroup.add(em);
              frameTempObjs.push(em);
              if (wireWave > 0.03 && typeof VisualModes !== 'undefined') {
                const ew = VisualModes.createWireOverlay(THREE, sh.epoxyGeo, { color: '#fbbf24', opacity: 0.75 * wireWave, clippingPlanes, renderOrder: 9 });
                shellsGroup.add(ew);
                frameTempObjs.push(ew);
              }
            }

            if (fixedStubPack) {
              for (const stb of fixedStubPack.stubs) {
                if (stb.wire) { stb.wire.visible = wireWave > 0.05; if (stb.wire.material) stb.wire.material.opacity = 0.78 * wireWave; }
              }
            }

            captionLbl = cutFrac > 0.04 ? `3D Section Cutaway (${Math.round(cutFrac * 100)}%)` : 'Blue X-Ray Glass + CAD Wireframe';
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 6));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch6-christmas-tree' && treePack) {
            const pullU = this._smoother(this._clamp01(u / 0.56));
            const treeDim = Math.max(treePack.tSize.x, treePack.tSize.y, treePack.tSize.z, 1.2);
            const wideTreeDist = treeDim * 1.48;
            const startDist = Math.max(0.28, closeDist * 1.05);
            const dist = startDist * Math.pow(wideTreeDist / startDist, pullU);

            const startTgt = treePack.treeHeroPos;
            const endTgt = treePack.treeCenter.clone().add(new THREE.Vector3(0, 0.04, 0));
            const target = startTgt.clone().lerp(endTgt, Math.pow(pullU, 0.78));

            const orbitAz = u * Math.PI * 1.45;
            const startDir = treePack.treeHeroDir.clone().normalize();
            const endDir = new THREE.Vector3(Math.sin(orbitAz), 0.16 + 0.06 * Math.sin(u * Math.PI), Math.cos(orbitAz)).normalize();
            const camDir = startDir.clone().lerp(endDir, Math.pow(pullU, 0.55)).normalize();
            const pos = target.clone().addScaledVector(camDir, dist);
            if (pos.y < 0.08) pos.y = 0.08;
            camPose = { pos, target, camDir };

            captionLbl = u < 0.42 ? 'Pulling Back Across Twisted Structure' : 'Glossy Helical Tree · Venice Sunset';
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 6));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);
          }

          if (!cleanVideo) {
            bctx.save();
            bctx.font = `700 ${Math.max(14, Math.round(outH * 0.025))}px system-ui, sans-serif`;
            bctx.fillStyle = 'rgba(255,255,255,0.94)';
            bctx.shadowColor = 'rgba(0,0,0,0.88)';
            bctx.shadowBlur = 9;
            bctx.fillText(captionLbl, Math.round(outW * 0.03), Math.round(outH * 0.94));
            bctx.restore();
          }

          const dataUrl = blitCanvas.toDataURL('image/webp', 0.96);
          if (autoDownloadPng) {
            this._triggerDownload(blitCanvas.toDataURL('image/png'), `NodeShells_${shotId}_${resolution}res_${String(i + 1).padStart(4, '0')}.png`);
          }

          const img = new Image();
          img.src = dataUrl;
          await new Promise((res) => { img.onload = res; img.onerror = res; });
          renderedFrames.push({ src: dataUrl, img, label: captionLbl });

          this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, ((i + 1) / renderCount) * 100, dataUrl);

          for (const obj of frameTempObjs) {
            if (obj.parent) obj.parent.remove(obj);
          }
          for (const g of frameTempGeos) g.dispose();
          for (const m of frameTempMats) m.dispose();
        }
      } catch (err) {
        console.error('MorphCaptureStudio failed:', err);
      } finally {
        studioRig.dispose();
        for (const shRes of staticCache.values()) {
          shRes?.shellGeo?.dispose();
          shRes?.epoxyGeo?.dispose();
        }
        if (sawPack) {
          for (const d of (sawPack.allDisposable || [])) { d.mesh.parent?.remove(d.mesh); d.geo?.dispose(); d.mat?.dispose(); }
          if (sawPack.sawBlade) { sawPack.sawBlade.parent?.remove(sawPack.sawBlade); sawPack.sawBlade.userData.dispose?.(); }
        }
        if (structSpherePack) {
          if (structSpherePack.root) { scene.remove(structSpherePack.root); TrussRenderer.disposeGroup(structSpherePack.root); }
        }
        if (injectPack) {
          if (injectPack.demoPort) injectPack.demoPort.dispose();
          if (injectPack.injector) injectPack.injector.dispose();
          for (const obj of [injectPack.halfMeshA, injectPack.halfMeshB]) { if (obj) obj.parent?.remove(obj); }
          injectPack.matA?.dispose(); injectPack.matB?.dispose();
          for (const m of [injectPack.fillMesh, injectPack.clearMesh, injectPack.curedMesh]) {
            if (m) { m.parent?.remove(m); m.geometry?.dispose(); if (m.material) m.material.dispose(); }
          }
        }
        if (treePack) {
          if (treePack.treeBuilt) { scene.remove(treePack.treeBuilt); TrussRenderer.disposeGroup(treePack.treeBuilt); }
        }
        this._disposeWoodStubs(fixedStubPack);
        for (const [obj, vis] of savedVis) obj.visible = vis;
        camera.position.copy(savedCamPos);
        controls.target.copy(savedCamTgt);
        controls.enableDamping = savedDamping;
        controls.autoRotate = savedAutoRotate;
        camera.near = savedNear;
        camera.updateProjectionMatrix();
        controls.update();
        ns.app.isPaused = savedPaused;
        this._hideProgress();
        this.isCapturing = false;
      }

      if (renderedFrames.length > 0) {
        const clipData = { shotId, label: shotDef.shortLabel, frames: renderedFrames, width: outW, height: outH, fps };
        this.clips.set(shotId, clipData);
        this.activeShotId = shotId;
        this.frames = renderedFrames;
        if (this.diskCache) {
          try { await this.diskCache.saveChapter(shotId, clipData); } catch (e) {}
        }
        if (openPlayerAfter) this.openPlayer();
      } else if (openPlayerAfter) {
        this._setChrome(true);
      }
    }
  openPlayer() {
    if (!this.frames.length) return;
    this.closePlayer();
    this._setChrome(false);

    const w = this.width || 1280;
    const h = this.height || 720;
    this.playerCanvas = makeElement('canvas', { width: w, height: h, className: 'ns-theater-canvas' });
    this.pausedBadge = makeElement('div', { className: 'ns-big-paused', style: { display: 'none' } }, '⏸ PAUSED');

    this.playBtn = makeElement('button', { className: 'ns-big-pause-btn', onclick: () => this.togglePlay() }, '⏸ PAUSE');
    this.frameLabel = makeElement('span', { className: 'ns-qval', style: { color: '#7dd3fc', minWidth: '175px' } }, `1 / ${this.frames.length}`);
    this.scrubEl = makeElement('input', {
      type: 'range', min: '0', max: String(Math.max(0, this.frames.length - 1)), step: '1', value: '0',
      style: { flex: '1', minWidth: '120px', accentColor: '#00f2fe', cursor: 'pointer' },
      oninput: (e) => { this.curFloatIdx = parseInt(e.target.value, 10) || 0; this._drawCurrentFrame(); }
    });

    const fpsSel = makeElement('select', {
      className: 'ns-qselect',
      onchange: (e) => { this.fps = parseInt(e.target.value, 10) || 24; }
    }, [
      makeElement('option', { value: '15', selected: this.fps === 15 }, '15 fps'),
      makeElement('option', { value: '24', selected: this.fps === 24 }, '24 fps'),
      makeElement('option', { value: '30', selected: this.fps === 30 }, '30 fps'),
      makeElement('option', { value: '60', selected: this.fps === 60 }, '60 fps')
    ]);

    const saveWebpBtn = this.diskCache?.hasFolderAccess() ? makeElement('button', {
      className: 'ns-demo-btn',
      title: 'Write all cached chapter frames out to a folder on disk as .webp files',
      style: { borderColor: '#38bdf8', background: '#0c4a6e', color: '#e0f2fe' },
      onclick: async () => {
        if (!this.diskCache.dirHandle) await this.diskCache.pickDirectory();
        if (!this.diskCache.dirHandle) return;
        saveWebpBtn.textContent = '💾 Saving WebP…';
        for (const [id, c] of this.clips.entries()) {
          await this.diskCache.saveChapter(id, c);
        }
        saveWebpBtn.textContent = `✅ Saved ${this.clips.size}ch .webp!`;
        setTimeout(() => { saveWebpBtn.textContent = '📁 Export .webp'; }, 1800);
      }
    }, this.diskCache?.dirHandle ? '📁 Sync .webp' : '📁 Export .webp') : null;

    const exportWebmBtn = makeElement('button', {
      className: 'ns-demo-btn',
      style: { borderColor: '#3fb950', background: '#0d2818', color: '#7ee787' },
      onclick: () => this.exportWebM(exportWebmBtn)
    }, '⬇️ Save Clip .webm');

    const movieExportBtn = makeElement('button', {
      className: 'ns-demo-btn',
      title: 'Export all rendered chapters stitched into ONE seamless Master Movie .webm!',
      style: { borderColor: '#f472b6', background: '#500724', color: '#fbcfe8', display: this.clips.size > 1 ? 'inline-block' : 'none' },
      onclick: () => this.exportStoryReelWebM(movieExportBtn)
    }, `🎬 Export Master Movie (${this.clips.size}ch)`);

    const newShotBtn = makeElement('button', {
      className: 'ns-demo-btn',
      style: { borderColor: '#c084fc', background: '#3b0764', color: '#f5d0fe' },
      onclick: () => { this.closePlayer(); this.openConfigDialog(); }
    }, '🎛️ Studio');

    const closeBtn = makeElement('button', {
      className: 'ns-demo-btn ns-demo-btn-exit',
      onclick: () => this.closePlayer()
    }, '✕ Exit');

    this._shotBtns = {};
    const clipPills = [];
    if (this.clips.size > 1) {
      const allBtn = makeElement('button', {
        className: `ns-demo-pill${this.activeShotId === '__ALL_MOVIE__' ? ' active' : ''}`,
        onclick: () => this.selectClip('__ALL_MOVIE__')
      }, '🎬 Full Movie');
      this._shotBtns['__ALL_MOVIE__'] = allBtn;
      clipPills.push(allBtn);
    }
    for (const s of Object.values(MorphCaptureStudio.SHOTS)) {
      const hasClip = this.clips.has(s.id);
      const b = makeElement('button', {
        className: `ns-demo-pill${s.id === this.activeShotId ? ' active' : ''}`,
        title: hasClip ? `Jump to ${s.label}` : `Render & play ${s.label}`,
        style: hasClip ? { borderColor: 'rgba(56,189,248,0.55)' } : { opacity: '0.68' },
        onclick: () => {
          if (this.clips.has(s.id)) this.selectClip(s.id);
          else { this.closePlayer(); this.captureAndPlay(Object.assign({}, this.lastConfig, { shotId: s.id })); }
        }
      }, `${hasClip ? '✓ ' : '▶ '}${s.shortLabel}`);
      this._shotBtns[s.id] = b;
      clipPills.push(b);
    }

    const dock = makeElement('div', { className: 'ns-theater-dock', style: { flexDirection: 'column', gap: '6px' } }, [
      makeElement('div', { className: 'ns-demo-row' }, clipPills),
      makeElement('div', { className: 'ns-demo-row' }, [
        this.playBtn, this.scrubEl, this.frameLabel, fpsSel, saveWebpBtn, exportWebmBtn, movieExportBtn, newShotBtn, closeBtn
      ].filter(Boolean))
    ]);

    this.playerEl = makeElement('div', { className: 'ns-theater-overlay' }, [
      this.playerCanvas, this.pausedBadge, dock
    ]);
    this.owner.rootElement.appendChild(this.playerEl);

    this._keyHandler = (e) => {
      if (e.code === 'Space') { e.preventDefault(); this.togglePlay(); }
      else if (e.key === 'Escape') this.closePlayer();
    };
    window.addEventListener('keydown', this._keyHandler);

    this.curFloatIdx = 0;
    this.playing = true;
    this._lastTs = performance.now();
    this._drawCurrentFrame();
    this._raf = requestAnimationFrame((ts) => this._tick(ts));
  }

  togglePlay() {
    this.playing = !this.playing;
    if (this.playBtn) this.playBtn.textContent = this.playing ? '⏸ PAUSE' : '▶ PLAY';
    if (this.pausedBadge) this.pausedBadge.style.display = this.playing ? 'none' : 'block';
    this._lastTs = performance.now();
  }

  _drawCurrentFrame() {
    if (!this.playerCanvas || !this.frames.length) return;
    const idx = Math.max(0, Math.min(this.frames.length - 1, Math.round(this.curFloatIdx)));
    const f = this.frames[idx];
    const ctx = this.playerCanvas.getContext('2d');
    ctx.clearRect(0, 0, this.playerCanvas.width, this.playerCanvas.height);
    if (f && f.img) ctx.drawImage(f.img, 0, 0, this.playerCanvas.width, this.playerCanvas.height);
    if (this.scrubEl) this.scrubEl.value = String(idx);
    if (this.frameLabel) this.frameLabel.textContent = `${idx + 1}/${this.frames.length} • ${f?.label || ''}`;
  }

  _tick(ts) {
    if (!this.playerEl) return;
    const dt = Math.min(0.1, Math.max(0.001, (ts - this._lastTs) / 1000));
    this._lastTs = ts;
    if (this.playing && this.frames.length > 1) {
      this.curFloatIdx = (this.curFloatIdx + dt * this.fps) % this.frames.length;
      this._drawCurrentFrame();
    }
    this._raf = requestAnimationFrame((n) => this._tick(n));
  }

  async _encodeFramesToWebM(frameSeq, width, height, targetFps, filename) {
    const recCanvas = document.createElement('canvas');
    recCanvas.width = width || 1280;
    recCanvas.height = height || 720;
    const rctx = recCanvas.getContext('2d');
    const frameMs = 1000 / (targetFps || 24);
    const stream = recCanvas.captureStream(0);
    const track = stream.getVideoTracks()[0];
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 14_000_000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

    const donePromise = new Promise((resolve) => { recorder.onstop = resolve; });
    recorder.start();

    for (const f of frameSeq) {
      if (f && f.img) rctx.drawImage(f.img, 0, 0, recCanvas.width, recCanvas.height);
      if (track && typeof track.requestFrame === 'function') track.requestFrame();
      await new Promise(r => setTimeout(r, frameMs));
    }
    recorder.stop();
    await donePromise;

    const blob = new Blob(chunks, { type: mime });
    const url = URL.createObjectURL(blob);
    this._triggerDownload(url, filename);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async exportWebM(btnEl = null) {
    if (!this.frames.length || typeof MediaRecorder === 'undefined') return;
    const origTxt = btnEl ? btnEl.textContent : '';
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏺ Encoding…'; }
    try {
      await this._encodeFramesToWebM(this.frames, this.width, this.height, this.fps, `NodeShells_${this.activeShotId}_${this.frames.length}f_${this.fps}fps.webm`);
      if (btnEl) btnEl.textContent = '✅ Saved!';
    } catch (err) {
      console.error('exportWebM failed:', err);
      if (btnEl) btnEl.textContent = '⚠ Failed';
    } finally {
      setTimeout(() => { if (btnEl) { btnEl.disabled = false; btnEl.textContent = origTxt || '⬇️ Save Clip .webm'; } }, 1500);
    }
  }

  async exportStoryReelWebM(btnEl = null) {
    if (!this.clips.size || typeof MediaRecorder === 'undefined') return;
    const origTxt = btnEl ? btnEl.textContent : '';
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏺ Encoding Movie…'; }
    try {
      const fullSeq = [];
      let w = this.width, h = this.height, fps = this.fps;
      for (const id of MorphCaptureStudio.MOVIE_CHAPTERS) {
        const c = this.clips.get(id);
        if (!c) continue;
        fullSeq.push(...c.frames);
        w = c.width; h = c.height; fps = c.fps;
      }
      if (!fullSeq.length) {
        for (const c of this.clips.values()) { fullSeq.push(...c.frames); w = c.width; h = c.height; fps = c.fps; }
      }
      await this._encodeFramesToWebM(fullSeq, w, h, fps, `NodeShells_ChristmasTreeStory_${fullSeq.length}f_${fps}fps.webm`);
      if (btnEl) btnEl.textContent = '✅ Movie Saved!';
    } catch (err) {
      console.error('exportStoryReelWebM failed:', err);
      if (btnEl) btnEl.textContent = '⚠ Failed';
    } finally {
      setTimeout(() => { if (btnEl) { btnEl.disabled = false; btnEl.textContent = origTxt || '🎬 Export Master Movie'; } }, 1800);
    }
  }

  closePlayer() {
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    if (this._keyHandler) { window.removeEventListener('keydown', this._keyHandler); this._keyHandler = null; }
    if (this.playerEl && this.playerEl.parentElement) this.playerEl.parentElement.removeChild(this.playerEl);
    this.playerEl = null;
    this.playing = false;
    this._setChrome(true);
  }

  destroy() {
    this.cancelRequested = true;
    this._hideProgress();
    this.closePlayer();
    this.frames = [];
    this.clips.clear();
  }

  _buildEvolvingSculptJoint(THREE, u, motionMode = 'full') {
      const P = { id: 0, x: 0, y: 0.48, z: 0 };
      const armLen = 0.44;

      const baseDirs = [
        new THREE.Vector3( 0.74, -0.34,  0.58).normalize(),
        new THREE.Vector3(-0.76, -0.28,  0.58).normalize(),
        new THREE.Vector3( 0.14,  0.70,  0.70).normalize(),
        new THREE.Vector3(-0.18,  0.56, -0.81).normalize()
      ];

      const swingDirs = [
        new THREE.Vector3( 0.88,  0.04,  0.47).normalize(),
        new THREE.Vector3(-0.56, -0.62,  0.55).normalize(),
        new THREE.Vector3(-0.34,  0.66,  0.67).normalize(),
        new THREE.Vector3( 0.28,  0.48, -0.83).normalize()
      ];

      const doTwist = motionMode === 'full' || motionMode === 'twist';
      const doResize = motionMode === 'full' || motionMode === 'resize';
      const doSwing = motionMode === 'full' || motionMode === 'swing';

      const rollWave = doTwist ? this._seg(u, 0.06, 0.94) : 0;
      const sizeWave = doResize ? (motionMode === 'resize' ? this._bell(u, 0.04, 0.96) : this._bell(u, 0.22, 0.72)) : 0;
      const sizeWaveB = doResize ? (motionMode === 'resize' ? this._bell(u, 0.14, 0.98) : this._bell(u, 0.34, 0.84)) : 0;
      const swingWave = doSwing ? (motionMode === 'swing' ? this._bell(u, 0.04, 0.96) : this._bell(u, 0.48, 0.96)) : 0;

      const lerp = (a, b, t) => a + (b - a) * t;
      const curDirs = baseDirs.map((d0, idx) => d0.clone().lerp(swingDirs[idx], swingWave * 0.92).normalize());

      // Exact 2π integer roll cycles so procedural 3D wood grain loops seamlessly across u=0 and u=1!
      const rolls = [
        0.20 + rollWave * Math.PI * 2.0,
        0.65 - rollWave * Math.PI * 2.0,
        0.10 + rollWave * Math.PI * 2.0,
        0.85 - rollWave * Math.PI * 2.0
      ];

      const widths = [
        lerp(0.036, 0.014, sizeWave),
        lerp(0.018, 0.042, sizeWave),
        lerp(0.008, 0.030, sizeWaveB),
        lerp(0.020, 0.034, sizeWaveB)
      ];
      const heights = [
        lerp(0.036, 0.056, sizeWave),
        lerp(0.058, 0.026, sizeWave),
        lerp(0.020, 0.044, sizeWaveB),
        lerp(0.038, 0.018, sizeWaveB)
      ];

      const fixedProfiles = ['2x2', '1x3', 'lath', '1x2'];

      const nodes = [P];
      const struts = [];
      for (let i = 0; i < curDirs.length; i++) {
        const d = curDirs[i];
        nodes.push({ id: i + 1, x: P.x + d.x * armLen, y: P.y + d.y * armLen, z: P.z + d.z * armLen });
        struts.push({
          id: i, a: 0, b: i + 1, profileId: fixedProfiles[i], roll: rolls[i],
          customW: widths[i], customH: heights[i], maxCutsOverride: 'unlimited',
          priorityBias: 0, explodeOffset: 0
        });
      }

      const model = new TrussModel({ seed: 108, mode: 'single', nodes, struts, margin: 0.004 });
      const viewDir = new THREE.Vector3(0.24, 0.16, 0.96).normalize();
      return { model, viewDir, rollWave, sizeWave, swingWave };
    }
}

globalThis.MorphCaptureStudio = MorphCaptureStudio;
if (typeof module !== 'undefined' && module.exports) module.exports = MorphCaptureStudio;