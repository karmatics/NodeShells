/**
 * MorphCaptureStudio — Continuous Cinema Storytelling & Multi-Chapter SDF Renderer.
 * Renders all 6 story chapters into cached .webp frames + seamless .webm movies,
 * with a ~20s Fast Draft Preview -> 1-Click HD Upgrade workflow.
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
      'ch0-dowel-to-truss': {
        id: 'ch0-dowel-to-truss',
        chapterIdx: 0,
        label: '🌉 0. Arch Flight: Big Balls & Dowels → Sculpted Hubs',
        shortLabel: '0. Arch Morph',
        desc: 'Sweeping flight from afar, spiraling around & swooping underneath the Catenary Arch as big balls SDF-morph into sculpted hubs and lock onto one hero joint.'
      },
      'ch1-sculpt-morph': {
        id: 'ch1-sculpt-morph',
        chapterIdx: 1,
        label: '🍯 1. Layered Morph · Honey-Amber Glass · Flat Cuts & Fingers',
        shortLabel: '1. Morph+Amber',
        desc: 'Seamless from Arch joint: 3D angle swings, 180° board twist, thickness/roundness morph, clearish Honey-Amber glass over live flat miter planes, plus Smoky & Blue-Amber finger-joints.'
      },
      'ch2-saw-cuts': {
        id: 'ch2-saw-cuts',
        chapterIdx: 2,
        label: '🪚 2. Rotating CNC Saw Sweep & Clean Downward Off-Cuts',
        shortLabel: '2. Saw Sweep',
        desc: 'Neighbors clear out cleanly first (zero overlap!), rotating camera during 68mm top-down saw cuts with off-cuts falling straight downward.'
      },
      'ch4-dryfit-inject': {
        id: 'ch4-dryfit-inject',
        chapterIdx: 3,
        label: '💉 3. Clamshell Halves → Realistic Slide-In → Side-Wrap Epoxy',
        shortLabel: '3. Halves+Fill',
        desc: 'Two shell halves snap shut, mitered wood slides in realistically (no centerlines), and side-profile camera tracks amber epoxy wrapping around the hub.'
      },
      'ch5-xray-cutaway': {
        id: 'ch5-xray-cutaway',
        chapterIdx: 4,
        label: '🔬 4. Oblique Traveling Solid Cross-Section Plane',
        shortLabel: '4. Solid Slice',
        desc: 'Angled translucent glass slicer glides through the joint revealing true solid cross-sections of shell wall, golden epoxy, and walnut wood grain.'
      },
      'ch6-christmas-tree': {
        id: 'ch6-christmas-tree',
        chapterIdx: 5,
        label: '✨ 5. FINALE: Pull-Back Arch → Tree + Clear Amber Hub Linger',
        shortLabel: '5. Arch→Tree',
        desc: 'Continuous pull-back to the full Arch, transition to the Twisted Helical Tree with evenly spiraled clear Amber hubs, plus a close-up hover & linger on one clear hub.'
      },
      'ch3-sphere-hug': {
        id: 'ch3-sphere-hug',
        chapterIdx: 6,
        label: '🌐 (Alt) Full Frame: Big Spheres → Sculpted Hubs',
        shortLabel: 'Struct Spheres',
        desc: 'Wide showcase of the multi-node structure: large spheres melt smoothly into wood-hugging connectors.'
      }
    };
  static MOVIE_CHAPTERS = [
    'ch0-dowel-to-truss',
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
    this.fps = 30;
    this.curFloatIdx = 0;
    this._raf = null;
    this._lastTs = 0;
    this._keyHandler = null;
    this._shotBtns = {};
    this._batchSelection = new Set(MorphCaptureStudio.MOVIE_CHAPTERS);

    this.lastConfig = {
      shotId: 'ch1-sculpt-morph',
      chapterSec: 20.0,
      fps: 30,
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

      const makeResult = (hexOrCol, opacity = 1.0, roughness = 0.14, clearcoat = 0.65, clearcoatRoughness = 0.09, envMapIntensity = 1.05, label = 'Pure Glossy Red', extra = {}) => (Object.assign({
        color: (hexOrCol && hexOrCol.isColor) ? hexOrCol.clone() : new THREE.Color(hexOrCol),
        opacity, roughness, clearcoat, clearcoatRoughness, envMapIntensity, label,
        amberFactor: 0, smokedFactor: 0, blueAmberFactor: 0
      }, extra));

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
          amberFactor: mix(s0.amb ?? 0, s1.amb ?? 0),
          smokedFactor: mix(s0.smk ?? 0, s1.smk ?? 0),
          blueAmberFactor: mix(s0.ba ?? 0, s1.ba ?? 0)
        };
      };

      if (SOLID_HEX[colorMode]) {
        const labels = { ruby: 'Pure Glossy Red', emerald: 'Glossy Emerald Green', sapphire: 'Glossy Sapphire Blue', tangerine: 'Glossy Amber Orange', amethyst: 'Glossy Amethyst' };
        return makeResult(SOLID_HEX[colorMode], 1.0, 0.14, 0.65, 0.09, 1.05, labels[colorMode]);
      }
      if (colorMode === 'amber-glass') {
        return makeResult('#e2983b', 0.28, 0.022, 1.0, 0.012, 2.35, 'Translucent Honey-Amber Glass', { amberFactor: 1.0 });
      }
      if (colorMode === 'smoked-glass') {
        return makeResult('#07090e', 0.50, 0.035, 1.0, 0.02, 1.75, '50% Neutral-Density Smoky Glass', { smokedFactor: 1.0 });
      }
      if (colorMode === 'cycle') {
        return lerpStops([
          { u: 0.00, hex: '#c4121f', lbl: 'Pure Glossy Red' },
          { u: 0.25, hex: '#0ca44c', lbl: 'Vivid Emerald Green' },
          { u: 0.50, hex: '#1368e0', lbl: 'Electric Blue' },
          { u: 0.75, hex: '#d97706', lbl: 'Warm Honey Amber' },
          { u: 1.00, hex: '#c4121f', lbl: 'Pure Glossy Red' }
        ], u);
      }

      // Full Showcase:
      //   0.00-0.40: Rich Opaque Ruby -> Emerald -> Sapphire -> Violet while 3D angles, rolls & thickness morph
      //   0.42-0.68: Clearish Warm HONEY-AMBER GLASS revealing LIVE MORPHING FLAT MITER PLANES!
      //   0.69-0.84: 50% Smoky Glass & Warm Amber revealing INTERLOCKING FINGER-JOINTS spinning cleanly!
      //   0.85-0.93: Blue Fresnel Crystal Shell + Glowing Amber Epoxy Core!
      //   0.94-1.00: Seamless return to Pure Glossy Red for Ch2 handoff!
      const rEnd = featureRedFirst ? 0.16 : 0.08;
      return lerpStops([
        { u: 0.00, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, amb: 0, smk: 0, ba: 0, lbl: 'Glossy Ruby · 3D Angle & Roll Morph' },
        { u: rEnd, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, amb: 0, smk: 0, ba: 0, lbl: 'Glossy Ruby · Board Rotation' },
        { u: 0.24, hex: '#0ca44c', op: 1.00, r: 0.12, cc: 0.78, ccr: 0.06, env: 1.35, amb: 0, smk: 0, ba: 0, lbl: 'Emerald · Thickness & Roundness Morph' },
        { u: 0.32, hex: '#1368e0', op: 1.00, r: 0.10, cc: 0.85, ccr: 0.05, env: 1.55, amb: 0, smk: 0, ba: 0, lbl: 'Sapphire · Hub Sculpture Morph' },
        { u: 0.39, hex: '#b45309', op: 0.72, r: 0.06, cc: 0.95, ccr: 0.03, env: 1.95, amb: 0.4, smk: 0, ba: 0, lbl: 'Shifting to Translucent Amber…' },
        { u: 0.43, hex: '#e2983b', op: 0.27, r: 0.022, cc: 1.0, ccr: 0.012, env: 2.35, amb: 1, smk: 0, ba: 0, lbl: 'Honey-Amber Glass · Live Flat Cut Planes' },
        { u: 0.66, hex: '#e2983b', op: 0.27, r: 0.022, cc: 1.0, ccr: 0.012, env: 2.35, amb: 1, smk: 0, ba: 0, lbl: 'Honey-Amber Glass · Rotating Flat Cuts' },
        { u: 0.70, hex: '#07090e', op: 0.48, r: 0.035, cc: 1.0, ccr: 0.02, env: 1.85, amb: 0, smk: 1, ba: 0, lbl: '50% Smoky Glass · Interlocking Fingers' },
        { u: 0.82, hex: '#07090e', op: 0.48, r: 0.035, cc: 1.0, ccr: 0.02, env: 1.85, amb: 0, smk: 1, ba: 0, lbl: '50% Smoky Glass · Finger-Joint Spin' },
        { u: 0.85, hex: '#38bdf8', op: 0.42, r: 0.05, cc: 0.95, ccr: 0.03, env: 1.90, amb: 0, smk: 0, ba: 1, lbl: 'Crystal Blue Shell · Glowing Amber Core' },
        { u: 0.93, hex: '#38bdf8', op: 0.42, r: 0.05, cc: 0.95, ccr: 0.03, env: 1.90, amb: 0, smk: 0, ba: 1, lbl: 'Crystal Blue Shell · Glowing Amber Core' },
        { u: 0.97, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, amb: 0, smk: 0, ba: 0, lbl: 'Pure Glossy Ruby' },
        { u: 1.00, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, amb: 0, smk: 0, ba: 0, lbl: 'Pure Glossy Ruby' }
      ], u);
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

  async openConfigDialog() {
      await this._ensureCacheLoaded();
      if (this.modal && this.modal.element && this.modal.element.isConnected) {
        this.modal.bringToFront();
        return;
      }
      const cfg = this.lastConfig;
      const selStyle = { background: '#161b22', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '6px', padding: '5px 8px', fontSize: '11.5px', flex: '1', minWidth: '0' };
      const rowStyle = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '11.5px' };

      const qualityModeSel = makeElement('select', { style: selStyle }, [
        makeElement('option', { value: 'draft', selected: cfg.resolution <= 96 }, '⚡ Fast Crisp Draft (~45s total · 96³ Surface Nets · 16fps)'),
        makeElement('option', { value: 'hd', selected: cfg.resolution > 96 && cfg.resolution <= 120 }, '🎬 Smooth HD (~3–4m total · 116³ Surface Nets · 24fps)'),
        makeElement('option', { value: 'cinema', selected: cfg.resolution > 120 }, '💎 Master Cinema (~7–10m total · 140³ Surface Nets · 30fps)')
      ]);

      const movieLenSel = makeElement('select', { style: selStyle }, [
        makeElement('option', { value: '12', selected: cfg.chapterSec <= 14 }, '⚡ 72s Quick Story (12s / chapter)'),
        makeElement('option', { value: '20', selected: cfg.chapterSec > 14 && cfg.chapterSec <= 22 }, '🎬 120s Full Showcase (20s / chapter — Recommended)'),
        makeElement('option', { value: '28', selected: cfg.chapterSec > 22 }, '💎 168s Extended Director Cut (28s / chapter)')
      ]);

      const replayBanner = this.clips.size > 0 ? makeElement('div', {
        style: {
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px',
          padding: '10px 12px', borderRadius: '10px',
          background: 'linear-gradient(135deg, rgba(16,185,129,0.22), rgba(6,78,59,0.32))',
          border: '1.5px solid #34d399'
        }
      }, [
        makeElement('div', {}, [
          makeElement('div', { style: { fontWeight: '800', fontSize: '12.5px', color: '#a7f3d0' } }, `✅ ${this.clips.size} / ${MorphCaptureStudio.MOVIE_CHAPTERS.length} Story Chapters Ready to Play`),
          makeElement('div', { style: { fontSize: '10.5px', color: '#d1fae5' } }, 'Cached locally — click Play anytime to loop, scrub, or export .webm')
        ]),
        makeElement('button', {
          style: { padding: '8px 14px', borderRadius: '8px', border: '1px solid #34d399', background: '#059669', color: '#fff', fontWeight: '800', fontSize: '12px', cursor: 'pointer', whiteSpace: 'nowrap' },
          onclick: () => {
            this.modal?.close();
            this.selectClip('__ALL_MOVIE__');
            this.openPlayer();
          }
        }, '▶ Play My Movie')
      ]) : null;

      const getOptsFromSimple = (tier) => {
        const chSec = parseFloat(movieLenSel.value) || 20;
        if (tier === 'draft') {
          return Object.assign({}, this.lastConfig, {
            chapterSec: Math.min(9, Math.round(chSec * 0.45)),
            fps: 16,
            resolution: 96,
            smoothLevel: 'silky',
            maxOutW: 960
          });
        }
        if (tier === 'cinema') {
          return Object.assign({}, this.lastConfig, {
            chapterSec: chSec,
            fps: 30,
            resolution: 140,
            smoothLevel: 'mirror',
            maxOutW: 1440
          });
        }
        return Object.assign({}, this.lastConfig, {
          chapterSec: chSec,
          fps: 24,
          resolution: 116,
          smoothLevel: 'silky',
          maxOutW: 1280
        });
      };

      const draftMovieBtn = makeElement('button', {
        style: {
          padding: '11px 14px', borderRadius: '10px', cursor: 'pointer', fontWeight: '900', fontSize: '13px',
          border: '1.5px solid #38bdf8', background: 'linear-gradient(135deg, #0c4a6e, #1e1b4b)', color: '#e0f2fe'
        },
        onclick: () => {
          const opts = getOptsFromSimple('draft');
          this.lastConfig = opts;
          this.modal?.close();
          this.captureSelectedShots(MorphCaptureStudio.MOVIE_CHAPTERS, opts);
        }
      }, '⚡ Render Fast Draft Movie (~45s for All 6 Chapters)');

      const fullMovieBtn = makeElement('button', {
        style: {
          padding: '10px 14px', borderRadius: '10px', cursor: 'pointer', fontWeight: '800', fontSize: '12.5px',
          border: '1.5px solid #f472b6', background: 'linear-gradient(135deg, #500724, #1e1b4b)', color: '#fdf2f8'
        },
        onclick: () => {
          const tier = qualityModeSel.value === 'draft' ? 'hd' : qualityModeSel.value;
          const opts = getOptsFromSimple(tier);
          this.lastConfig = opts;
          this.modal?.close();
          this.captureSelectedShots(MorphCaptureStudio.MOVIE_CHAPTERS, opts);
        }
      }, '🎬 Render Full Quality 6-Chapter Continuous Movie');

      const durInput = makeElement('input', {
        type: 'number', min: '2', max: '120', step: '1', value: String(cfg.chapterSec || 20),
        style: { width: '56px', background: '#161b22', color: '#7dd3fc', border: '1px solid #30363d', borderRadius: '6px', padding: '4px 6px', fontSize: '11px', textAlign: 'center' }
      });
      const fpsSel = makeElement('select', { style: Object.assign({}, selStyle, { maxWidth: '82px' }) }, [
        makeElement('option', { value: '16', selected: cfg.fps === 16 }, '16 fps'),
        makeElement('option', { value: '24', selected: cfg.fps === 24 }, '24 fps'),
        makeElement('option', { value: '30', selected: cfg.fps === 30 }, '30 fps'),
        makeElement('option', { value: '60', selected: cfg.fps === 60 }, '60 fps')
      ]);
      const resSel = makeElement('select', { style: selStyle },
        Object.values(MorphCaptureStudio.PRESETS).map(p =>
          makeElement('option', { value: String(p.res), selected: cfg.resolution === p.res }, `${p.label}`)
        )
      );
      const orbitSel = makeElement('select', { style: selStyle },
        Object.entries(MorphCaptureStudio.ORBIT_MODES).map(([k, v]) =>
          makeElement('option', { value: k, selected: (cfg.orbitMode || 'orbit360') === k }, v.label)
        )
      );
      const motionSel = makeElement('select', { style: selStyle }, [
        makeElement('option', { value: 'full', selected: (cfg.motionMode || 'full') === 'full' }, '🌀 Full (3D Angle Swing + 180° Twist + Resize)'),
        makeElement('option', { value: 'twist', selected: cfg.motionMode === 'twist' }, '🔄 Axial Twist Only'),
        makeElement('option', { value: 'resize', selected: cfg.motionMode === 'resize' }, '📐 Resize Only'),
        makeElement('option', { value: 'swing', selected: cfg.motionMode === 'swing' }, '🧭 3D Swing Only')
      ]);
      const colorSel = makeElement('select', { style: selStyle }, [
        makeElement('option', { value: 'showcase', selected: (cfg.colorMode || 'showcase') === 'showcase' }, '🎬 Full Showcase (Ruby · Honey-Amber Flat Cuts · Smoky Fingers · Blue/Amber)'),
        makeElement('option', { value: 'amber-glass', selected: cfg.colorMode === 'amber-glass' }, '🍯 Translucent Honey-Amber Glass Only'),
        makeElement('option', { value: 'smoked-glass', selected: cfg.colorMode === 'smoked-glass' }, '🕶️ 50% Neutral-Density Smoky Glass Only'),
        makeElement('option', { value: 'ruby', selected: cfg.colorMode === 'ruby' }, '🔴 Pure Glossy Red Only'),
        makeElement('option', { value: 'cycle', selected: cfg.colorMode === 'cycle' }, '🍬 Vivid Color Cycle')
      ]);
      const cleanCb = makeElement('input', { type: 'checkbox', checked: !!cfg.cleanVideo });

      const readAdvOpts = () => {
        this.lastConfig = Object.assign({}, this.lastConfig, {
          chapterSec: Math.max(2, Math.min(120, parseFloat(durInput.value) || 20)),
          fps: parseInt(fpsSel.value, 10) || 24,
          resolution: parseInt(resSel.value, 10) || 116,
          orbitMode: orbitSel.value,
          motionMode: motionSel.value,
          colorMode: colorSel.value,
          cleanVideo: !!cleanCb.checked
        });
        return this.lastConfig;
      };

      const shotCards = Object.values(MorphCaptureStudio.SHOTS).map(s => {
        const hasCached = this.clips.has(s.id);
        const renderOneBtn = makeElement('button', {
          style: { padding: '4px 9px', borderRadius: '6px', cursor: 'pointer', fontWeight: '800', fontSize: '11px', border: '1px solid #a855f7', background: '#3b0764', color: '#f3e8ff' },
          onclick: () => {
            const opts = Object.assign(readAdvOpts(), { shotId: s.id });
            this.modal?.close();
            this.captureAndPlay(opts);
          }
        }, hasCached ? '↻ Re-Render' : '▶ Render');

        const playCachedBtn = hasCached ? makeElement('button', {
          style: { padding: '4px 8px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '11px', border: '1px solid #38bdf8', background: '#0c4a6e', color: '#e0f2fe' },
          onclick: () => { this.modal?.close(); this.selectClip(s.id); this.openPlayer(); }
        }, '👁 Play') : null;

        return makeElement('div', {
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
            padding: '6px 8px', borderRadius: '7px', background: 'rgba(255,255,255,0.03)',
            border: hasCached ? '1px solid rgba(56,189,248,0.45)' : '1px solid rgba(255,255,255,0.08)'
          }
        }, [
          makeElement('div', { style: { minWidth: '0', flex: '1' } }, [
            makeElement('div', { style: { fontSize: '11.5px', fontWeight: '700', color: '#f0f6fc' } }, s.label),
            makeElement('div', { style: { fontSize: '10px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, s.desc)
          ]),
          makeElement('div', { style: { display: 'flex', gap: '4px', flexShrink: '0' } }, [playCachedBtn, renderOneBtn].filter(Boolean))
        ]);
      });

      const advToolsRow = makeElement('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } }, [
        makeElement('button', {
          style: { padding: '4px 8px', borderRadius: '6px', border: '1px solid #38bdf8', background: '#0c4a6e', color: '#e0f2fe', cursor: 'pointer', fontSize: '10.5px', fontWeight: '700' },
          onclick: async () => {
            if (!this.diskCache) return;
            const h = await this.diskCache.pickDirectory();
            if (h) {
              const loaded = await this.diskCache.loadAllFromFolder(Object.keys(MorphCaptureStudio.SHOTS));
              for (const c of loaded) this.clips.set(c.shotId, c);
              this.modal?.close();
              this.openConfigDialog();
            }
          }
        }, this.diskCache?.dirName ? `📁 ${this.diskCache.dirName}` : '📁 WebP Folder'),
        this.clips.size > 0 ? makeElement('button', {
          style: { padding: '4px 8px', borderRadius: '6px', border: '1px solid #f87171', background: '#450a0a', color: '#fecaca', cursor: 'pointer', fontSize: '10.5px', fontWeight: '700' },
          onclick: async () => {
            if (this.diskCache) await this.diskCache.clearDB();
            this.clips.clear();
            this.modal?.close();
            this.openConfigDialog();
          }
        }, '🗑 Clear Cached Clips') : null
      ].filter(Boolean));

      const advDetails = makeElement('details', {
        style: { background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.10)', borderRadius: '8px', padding: '8px 10px' }
      }, [
        makeElement('summary', { style: { cursor: 'pointer', fontSize: '11.5px', fontWeight: '700', color: '#cbd5e1' } }, '⚙️ Advanced Settings & Individual Chapter Renders'),
        makeElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '10px' } }, [
          makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Sec / Ch:'), durInput, fpsSel, makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px' } }, [cleanCb, 'No text overlay'])]),
          makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Resolution:'), resSel]),
          makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Camera:'), orbitSel]),
          makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Morph:'), motionSel]),
          makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Finish:'), colorSel]),
          advToolsRow,
          ...shotCards
        ])
      ]);

      const howBox = makeElement('div', {
        style: { fontSize: '11px', color: '#cbd5e1', lineHeight: '1.45', padding: '8px 10px', borderRadius: '8px', background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.22)' }
      }, '🎬 Movie Maker (offline HQ renderer) vs. Live Demo (real-time 3D): All 6 chapters stay anchored to one continuous Catenary Arch hero joint with true per-frame SDF ball morphing, translucent Honey-Amber glass, top-down saw cuts, oblique solid cross-section plane, and seamless .webm export.');

      const body = makeElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, [
        replayBanner,
        howBox,
        makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '84px', fontWeight: '700' } }, 'Movie Length:'), movieLenSel]),
        makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '84px', fontWeight: '700' } }, 'Final Quality:'), qualityModeSel]),
        draftMovieBtn,
        fullMovieBtn,
        advDetails
      ].filter(Boolean));

      this.modal = UITools.makeDialog({
        env: this.owner.env,
        title: '🎥 NodeShells Cinema Movie Maker',
        contentElement: body,
        size: [540, 595],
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

  _evalSawCutPose(THREE, ch, localPhase) {
    const pDir = ch.plungeDir || ch.sweepDir;
    const sTan = ch.sweepTan || ch.sweepDir;
    const waitD = ch.waitDist || 0.118;
    const cutD = ch.cutCenterDist || 0.036;
    const sweepAmp = Math.min(0.022, (ch.halfCross || 0.014) * 0.65);

    const pos = ch.centroidWorld.clone().addScaledVector(ch.cutNormal, 0.0012);
    if (localPhase < 0.68) {
      const pU = this._smoother(localPhase / 0.68);
      const dist = waitD + (cutD - waitD) * Math.sin(pU * Math.PI * 0.52);
      const tanOff = (-1 + 2 * pU) * sweepAmp;
      pos.addScaledVector(pDir, dist).addScaledVector(sTan, tanOff);
    } else {
      const rU = this._smoother((localPhase - 0.68) / 0.32);
      const dist = cutD + (waitD - cutD) * rU;
      pos.addScaledVector(pDir, dist).addScaledVector(sTan, sweepAmp * (1 - rU * 0.4));
    }
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), ch.cutNormal);
    return { pos, quat };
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

      const THREE = ns.app.THREE;
      const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

      const shotId = MorphCaptureStudio.SHOTS[opts.shotId] ? opts.shotId : 'ch1-sculpt-morph';
      const shotDef = MorphCaptureStudio.SHOTS[shotId];
      const chapterSec = Math.max(2.0, Math.min(120.0, opts.chapterSec || 20.0));
      const fps = Math.max(12, Math.min(60, opts.fps || 24));
      const resolution = Math.max(64, Math.min(200, opts.resolution || 116));
      const smoothLevel = opts.smoothLevel || this.lastConfig.smoothLevel || 'silky';
      const smoothCfg = MorphCaptureStudio.SMOOTH_LEVELS[smoothLevel] || MorphCaptureStudio.SMOOTH_LEVELS.silky;
      const smoothPasses = Math.max(18, smoothCfg.smoothPasses);
      const smoothNormalPasses = Math.max(5, smoothCfg.smoothNormalPasses);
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

      const renderer = ns.app.renderer;
      const scene = ns.app.scene;
      const camera = ns.app.camera;
      const controls = ns.app.controls;
      const glCanvas = renderer.domElement;

      const grp = ns.rootGroup;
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
      if (grp) saveAndHide(grp);

      const baseSleeveMm = ns.state.sleeveLenMm || 48;
      const baseEpoxyMm = Math.max(7.5, ns.state.epoxyJacketMm || 7.5);
      const baseFlare = ns.state.hubFlare !== undefined ? ns.state.hubFlare : 0.38;
      const baseBlendMm = ns.state.blendRMm || 13;

      // Unified Catenary Arch Story Context shared across Chapters 0, 1, 2, 4, 5 & 6 for seamless continuity!
      const storyCtx = (typeof CinemaProps !== 'undefined' && CinemaProps.createStoryArchContext)
        ? CinemaProps.createStoryArchContext(THREE, { seed: 42071, bays: 4 })
        : null;

      const storyModel = storyCtx ? storyCtx.archModel : ns.model;
      const heroIdx = storyCtx ? storyCtx.heroIdx : this._pickBestUnderbellyHero(ns.model).heroIdx;
      const P = storyModel.nodes[heroIdx] || storyModel.nodes[0];
      const storyLiftY = storyCtx ? storyCtx.liftY : (grp?.userData?.groundOffsetY || 0);
      const heroPos = storyCtx ? storyCtx.heroPos.clone() : new THREE.Vector3(P.x, P.y + storyLiftY, P.z);
      const underbellyDir = storyCtx ? storyCtx.heroViewDir.clone() : this._findUnderbellyForNode(storyModel, heroIdx);
      const closeDist = storyCtx ? storyCtx.heroCamDist : 0.295;

      const storyRoot = new THREE.Group();
      storyRoot.name = 'CinemaStoryStageRoot';
      const storyStrutsGrp = new THREE.Group();
      storyStrutsGrp.position.y = storyLiftY;
      const storyShellsGrp = new THREE.Group();
      storyShellsGrp.position.y = storyLiftY;
      storyRoot.add(storyStrutsGrp, storyShellsGrp);
      scene.add(storyRoot);

      const boxHalf = 0.135;
      const fixedBounds = {
        minX: P.x - boxHalf, maxX: P.x + boxHalf,
        minY: P.y - boxHalf, maxY: P.y + boxHalf,
        minZ: P.z - boxHalf, maxZ: P.z + boxHalf
      };

      const srcW = glCanvas.width, srcH = glCanvas.height;
      const maxW = opts.maxOutW || (renderCount > 360 ? 1280 : 1440);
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
      this._showProgress(`${batchTag}${shotDef.label}`, `Preparing ${shotDef.shortLabel} (${chapterSec}s · ${renderCount}f @ ${fps}fps)…`, `Continuous Arch Cinema · ${resolution}³ Surface Nets…`, 0);
      await new Promise(r => setTimeout(r, 16));

      const renderedFrames = [];
      const tStart = performance.now();

      let dowelPack = null;
      let fixedCutMap = null;
      let fixedStubPack = null;
      let sawPack = null;
      let injectPack = null;
      let sectionPack = null;
      let finalePack = null;
      let structSpherePack = null;
      let amberGlassMat = null;
      let smokyGlassMat = null;
      let amberBluePair = null;
      const staticCache = new Map();

      const studioRig = typeof CinemaFX !== 'undefined'
        ? CinemaFX.installCinemaLightRig(THREE, scene, heroPos, { intensityScale: 0.42 })
        : { update() {}, dispose() {} };

      const slerpDir = (d0, d1, t) => {
        const a = d0.clone().normalize(), b = d1.clone().normalize();
        const dot = Math.max(-1, Math.min(1, a.dot(b)));
        if (dot > 0.9995) return b;
        const th = Math.acos(dot);
        const st = Math.sin(th);
        return a.multiplyScalar(Math.sin((1 - t) * th) / st).addScaledVector(b, Math.sin(t * th) / st).normalize();
      };

      try {
        // =========================================================================
        // CHAPTER 0: Catenary Arch — Bigger Balls (~78mm) TRUE SDF Morph + Continuous
        // Sweeping Camera (Far Orbit -> Under-Arch Swoop -> Rise to Exact Hero Joint!)
        // =========================================================================
        if (shotId === 'ch0-dowel-to-truss') {
          const archModel = storyModel;
          const archCutMap = this._buildFreshCutMap(archModel, 'sphere-morph', 0.0, true);

          const strutMorphs = [];
          for (const s of archModel.struts) {
            const pA = archModel.nodes[s.a], pB = archModel.nodes[s.b];
            const midX = (s.startPt.x + s.endPt.x) * 0.5;
            const midY = (s.startPt.y + s.endPt.y) * 0.5;
            const midZ = (s.startPt.z + s.endPt.z) * 0.5;
            const uz = s.frame.uz;
            const zNodeA = (pA.x - midX) * uz.x + (pA.y - midY) * uz.y + (pA.z - midZ) * uz.z;
            const zNodeB = (pB.x - midX) * uz.x + (pB.y - midY) * uz.y + (pB.z - midZ) * uz.z;
            const zLo = Math.min(zNodeA, zNodeB);
            const zHi = Math.max(zNodeA, zNodeB);

            const dGeo = CinemaProps.buildSuperellipseStrutGeo(THREE, s, 1.0, zLo, zHi);
            const bGeo = CinemaProps.buildSuperellipseStrutGeo(THREE, s, 0.0, zLo - 0.004, zHi + 0.004);
            const dPos = new Float32Array(dGeo.getAttribute('position').array);
            const dNrm = new Float32Array(dGeo.getAttribute('normal').array);
            const bPos = new Float32Array(bGeo.getAttribute('position').array);
            const bNrm = new Float32Array(bGeo.getAttribute('normal').array);
            const mGeo = dGeo.clone();
            dGeo.dispose(); bGeo.dispose();
            const mMat = this._makeWoodMat(s, false);
            const xf = TrussRenderer._strutTransform(THREE, s, null);
            const sm = new THREE.Mesh(mGeo, mMat);
            sm.position.copy(xf.pos);
            sm.quaternion.copy(xf.quat);
            sm.castShadow = true;
            storyStrutsGrp.add(sm);
            strutMorphs.push({ mesh: sm, geo: mGeo, mat: mMat, dPos, dNrm, bPos, bNrm });
          }

          const jNodes = [];
          for (let ni = 0; ni < archModel.nodes.length; ni++) {
            if ((archModel.nodeStruts[ni]?.length || 0) >= 2) jNodes.push(ni);
          }
          const hubMat = makeGlossMat('#c4121f');
          const aCenter = storyCtx ? storyCtx.archCenter.clone() : new THREE.Vector3(0, 0.4, 0);
          const aSize = storyCtx ? storyCtx.archSize.clone() : new THREE.Vector3(1.3, 0.7, 0.4);

          const endPos = heroPos.clone().addScaledVector(underbellyDir, closeDist);
          const underArchPos = new THREE.Vector3(aCenter.x - 0.16, 0.14, aCenter.z - 0.34);
          const archCamCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(aCenter.x - 1.35, aCenter.y + 0.62, aCenter.z + 2.05),
            new THREE.Vector3(aCenter.x + 1.12, aCenter.y + 0.36, aCenter.z + 1.32),
            new THREE.Vector3(aCenter.x + 0.92, aCenter.y + 0.08, aCenter.z - 0.78),
            underArchPos,
            new THREE.Vector3(heroPos.x - 0.18, Math.max(0.16, heroPos.y - 0.24), heroPos.z + 0.34),
            endPos
          ], false, 'centripetal', 0.5);

          const archTgtCurve = new THREE.CatmullRomCurve3([
            aCenter.clone(),
            aCenter.clone().add(new THREE.Vector3(0, 0.02, 0)),
            aCenter.clone().add(new THREE.Vector3(0, 0.06, 0)),
            new THREE.Vector3(aCenter.x, aCenter.y + 0.22, aCenter.z),
            heroPos.clone().lerp(aCenter, 0.25),
            heroPos.clone()
          ], false, 'centripetal', 0.5);

          dowelPack = { archModel, archCutMap, aCenter, aSize, strutMorphs, jNodes, hubMat, archCamCurve, archTgtCurve };
        }

        if (shotId === 'ch1-sculpt-morph' && typeof CinemaFX !== 'undefined') {
          amberGlassMat = CinemaFX.createAmberGlassMaterial(THREE, { opacity: 0.27, glow: 0.95 });
          smokyGlassMat = CinemaFX.createSmokySunglassesMaterial(THREE, { opacity: 0.48 });
          amberBluePair = CinemaFX.createAmberBlueGlowPair(THREE, { shellOpacity: 0.42, epoxyOpacity: 0.96 });
        }

        // =========================================================================
        // CHAPTER 2: Zero-Intersection Handoff -> Rotating Saw -> Downward Off-Cuts
        // =========================================================================
        if (shotId === 'ch2-saw-cuts') {
          fixedCutMap = this._buildFreshCutMap(storyModel, 'sphere-morph', 0.0, false);
          const bladeR = 0.068;
          const inc = storyModel.nodeStruts[heroIdx] || [];
          const stubLen = 0.28;
          const beamEntries = [];
          const allDisposable = [];

          for (const entry of inc) {
            const s = entry.strut;
            const outDir = entry.outDir;
            const oDirVec = new THREE.Vector3(outDir.x, outDir.y, outDir.z).normalize();
            const uncutBox = StrutCutter.createStrutBoxPolyhedron(s);
            const farOff = (P.x * outDir.x + P.y * outDir.y + P.z * outDir.z) + stubLen;
            const stubUncut = StrutCutter.clipPolyhedron(uncutBox, outDir, farOff, { isCut: false, tag: 'stubCap' });
            const planes = StrutCutter.computeEndCutPlanes(storyModel, s, entry.end, {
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
            storyStrutsGrp.add(keptMesh);
            allDisposable.push({ mesh: keptMesh, geo: keptGeo, mat: keptMat });

            const chunks = [];
            for (const ch of split.chunks) {
              const cGeo = StrutCutter.polyhedronToBufferGeometry(THREE, ch.poly, s);
              const cMat = this._makeWoodMat(s, false);
              const cMesh = new THREE.Mesh(cGeo, cMat);
              cMesh.position.copy(xf.pos);
              cMesh.quaternion.copy(xf.quat);
              cMesh.castShadow = true;
              storyStrutsGrp.add(cMesh);
              allDisposable.push({ mesh: cMesh, geo: cGeo, mat: cMat });

              const nVec = new THREE.Vector3(ch.normal.x, ch.normal.y, ch.normal.z).normalize();
              const tang = new THREE.Vector3().crossVectors(nVec, new THREE.Vector3(0, 1, 0));
              if (tang.lengthSq() < 0.02) tang.set(1, 0, 0);
              tang.normalize();
              const pf = CinemaProps.computeCutPlungeFrame(THREE, ch, bladeR, 0.011, underbellyDir);
              chunks.push({
                mesh: cMesh,
                basePos: xf.pos.clone(),
                baseQuat: xf.quat.clone(),
                outDir: oDirVec,
                centroidWorld: pf.faceCenter.clone().add(new THREE.Vector3(0, storyLiftY, 0)),
                cutNormal: pf.normal,
                plungeDir: pf.plungeDir,
                sweepTan: pf.sweepTan || tang,
                halfCross: pf.halfCross || 0.015,
                sweepDir: tang,
                cutCenterDist: pf.cutCenterDist,
                waitDist: pf.waitDist
              });
            }
            beamEntries.push({ strut: s, outDir: oDirVec, keptMesh, basePos: xf.pos.clone(), chunks });
          }

          const sawPick = CinemaProps.pickSawCameraAndFocus(THREE, heroPos, beamEntries, underbellyDir);
          const focusEntry = sawPick.focusEntry;
          const zoomDir = sawPick.zoomDir;
          const bgChunks = [];
          for (const be of beamEntries) {
            if (be !== focusEntry) for (const ch of be.chunks) bgChunks.push(ch);
          }

          const sawBlade = typeof CinemaProps !== 'undefined' ? CinemaProps.buildSawBlade(THREE, bladeR) : null;
          if (sawBlade) { sawBlade.visible = false; scene.add(sawBlade); }

          sawPack = { beamEntries, focusEntry, bgChunks, zoomDir, sawBlade, bladeR, allDisposable };
        }

        if (shotId === 'ch3-sphere-hug') {
          const useBigModel = storyModel;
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

        if (shotId === 'ch4-dryfit-inject') {
          fixedCutMap = this._buildFreshCutMap(storyModel, 'sphere-morph', 0.0, true);
          fixedStubPack = this._buildWoodStubsForModel(THREE, storyModel, heroIdx, fixedCutMap, storyStrutsGrp, 0);
        }

        // =========================================================================
        // CHAPTER 4: Clamshell Halves Snap -> Realistic Slide-In (NO Centerlines!)
        // -> Side-Profile Epoxy Wrap Camera -> Clean Gun Retract
        // =========================================================================
        if (shotId === 'ch4-dryfit-inject') {
          const shTight = ShellGenerator.generateNodeShell(THREE, storyModel, heroIdx, {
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

          const inc = storyModel.nodeStruts[heroIdx] || [];
          const dirs = inc.map(e => new THREE.Vector3(e.outDir.x, e.outDir.y, e.outDir.z).normalize());
          const sideRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), underbellyDir).normalize();
          let bestDir = sideRight.clone(), bestScore = -Infinity;
          for (let iy = 0; iy < 7; iy++) {
            const el = -0.55 + iy * 0.18;
            for (let ix = 0; ix < 16; ix++) {
              const az = (ix / 16) * Math.PI * 2;
              const cand = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
              let minAng = Infinity;
              for (const d of dirs) minAng = Math.min(minAng, Math.acos(Math.max(-1, Math.min(1, cand.dot(d)))));
              // Place port cleanly off to the right side so the side-profile camera sees the gun entering from the side!
              const score = minAng * 1.8 + cand.dot(sideRight) * 1.15 - Math.abs(cand.dot(underbellyDir) - 0.12) * 0.9;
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
          const demoPort = typeof EpoxyInjectorGun !== 'undefined'
            ? EpoxyInjectorGun.buildDemoPort(THREE, portWorld, bestDir, { subtle: true })
            : null;
          if (demoPort) scene.add(demoPort.group);
          const injector = typeof EpoxyInjectorGun !== 'undefined' ? EpoxyInjectorGun.buildInto(THREE, scene, { scale: 0.84 }) : null;

          // Compute dramatic side-profile & far-side-wrap camera directions perpendicular to `bestDir`!
          const horizPort = new THREE.Vector3(bestDir.x, 0, bestDir.z);
          if (horizPort.lengthSq() < 0.02) horizPort.set(1, 0, 0);
          horizPort.normalize();
          const perpA = new THREE.Vector3(-horizPort.z, 0.10, horizPort.x).normalize();
          const perpB = new THREE.Vector3( horizPort.z, 0.10, -horizPort.x).normalize();
          // Start side-profile on whichever perpendicular hemisphere is closest to `underbellyDir`
          const injSideDir = perpA.dot(underbellyDir) >= perpB.dot(underbellyDir) ? perpA : perpB;
          // Sweep across toward the opposite side (`-horizPort`) so we watch amber epoxy race around the far side of the hub!
          const injFarWrapDir = injSideDir.clone().multiplyScalar(0.62).addScaledVector(horizPort, -0.78);
          injFarWrapDir.y = 0.14;
          injFarWrapDir.normalize();

          const splitN = sideRight.clone().normalize();
          const planeA = new THREE.Plane(splitN.clone().negate(), 0);
          const planeB = new THREE.Plane(splitN.clone(), 0);
          const matA = makeGlossMat('#c4121f', { isCutaway: true, clippingPlanes: [planeA] });
          const matB = makeGlossMat('#b0101b', { isCutaway: true, clippingPlanes: [planeB] });
          const halfMeshA = new THREE.Mesh(shTight.shellGeo, matA);
          const halfMeshB = new THREE.Mesh(shTight.shellGeo, matB);
          halfMeshA.renderOrder = 6; halfMeshB.renderOrder = 6;
          storyShellsGrp.add(halfMeshA, halfMeshB);

          let fillMesh = null, clearMesh = null, fillUniforms = null, fillBounds = { minD: -0.002, maxD: 0.12 };
          if (shTight?.epoxyGeo) {
            const epGeo = shTight.epoxyGeo;
            const posA = epGeo.getAttribute('position'), nrmA = epGeo.getAttribute('normal');
            const grp0 = (epGeo.groups && epGeo.groups.length) ? epGeo.groups[0] : { start: 0, count: posA.count };
            const cnt = Math.min(grp0.count, posA.count - grp0.start);
            const epPos = new Float32Array(cnt * 3), epNrm = new Float32Array(cnt * 3);
            const clPos = new Float32Array(cnt * 3), clNrm = new Float32Array(cnt * 3);
            const gap = Math.max(0.0022, ns.state.wallThicknessMm / 1000 + 0.0012);
            let bestD2 = Infinity, ox = portWorld.x, oy = portWorld.y - storyLiftY, oz = portWorld.z;
            for (let i = 0; i < cnt; i++) {
              const si = grp0.start + i;
              const px = posA.getX(si), py = posA.getY(si), pz = posA.getZ(si);
              const nx = nrmA.getX(si), ny = nrmA.getY(si), nz = nrmA.getZ(si);
              const i3 = i * 3;
              epPos[i3] = px; epPos[i3 + 1] = py; epPos[i3 + 2] = pz;
              epNrm[i3] = nx; epNrm[i3 + 1] = ny; epNrm[i3 + 2] = nz;
              clPos[i3] = px + nx * gap; clPos[i3 + 1] = py + ny * gap; clPos[i3 + 2] = pz + nz * gap;
              clNrm[i3] = nx; clNrm[i3 + 1] = ny; clNrm[i3 + 2] = nz;
              const d2 = (px - portWorld.x) ** 2 + (py - (portWorld.y - storyLiftY)) ** 2 + (pz - portWorld.z) ** 2;
              if (d2 < bestD2) { bestD2 = d2; ox = px; oy = py; oz = pz; }
            }
            const portOriginWorld = new THREE.Vector3(ox, oy + storyLiftY, oz);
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
              color: 0xd97a1e, emissive: 0x7a3408, emissiveIntensity: 0.24,
              roughness: 0.10, clearcoat: 0.95, clearcoatRoughness: 0.05, envMapIntensity: 1.5, side: THREE.DoubleSide
            });
            fMat.customProgramCacheKey = () => 'nodeshells-cinema-fill-v4';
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
                `)
                .replace('#include <dithering_fragment>', `
                  float fg = uFillRadius - epD;
                  if (fg >= 0.0 && fg < 0.008) {
                    float glowB = 1.0 - fg / 0.008;
                    gl_FragColor.rgb += vec3(1.0, 0.78, 0.28) * (glowB * glowB * 1.1);
                  }
                  #include <dithering_fragment>
                `);
            };
            fillMesh = new THREE.Mesh(fGeo, fMat);
            fillMesh.renderOrder = 4;
            storyShellsGrp.add(fillMesh);

            const cGeo = new THREE.BufferGeometry();
            cGeo.setAttribute('position', new THREE.BufferAttribute(clPos, 3));
            cGeo.setAttribute('normal', new THREE.BufferAttribute(clNrm, 3));
            const cMat = new MatPhys({
              color: 0xdff6ff, roughness: 0.05, clearcoat: 0.95, envMapIntensity: 1.2, transparent: true, opacity: 0.22, depthWrite: false
            });
            clearMesh = new THREE.Mesh(cGeo, cMat);
            clearMesh.renderOrder = 7;
            storyShellsGrp.add(clearMesh);
          }

          const curedMat = makeGlossMat('#c4121f', { opacity: 0.0 });
          const curedMesh = new THREE.Mesh(shTight.shellGeo, curedMat);
          curedMesh.renderOrder = 8;
          curedMesh.visible = false;
          storyShellsGrp.add(curedMesh);

          injectPack = {
            demoPort, injector, portDir: bestDir, injSideDir, injFarWrapDir,
            splitN, planeA, planeB, halfMeshA, halfMeshB, matA, matB,
            fillMesh, clearMesh, curedMesh, curedMat, fillUniforms, fillBounds
          };
        }

        // =========================================================================
        // CHAPTER 5: Smooth Oblique Traveling SOLID Cross-Section Plane!
        // (Exact solid thin ruby shell wall + solid golden epoxy + real clipped walnut end-grain!)
        // =========================================================================
        if (shotId === 'ch5-xray-cutaway') {
          fixedCutMap = this._buildFreshCutMap(storyModel, 'sphere-morph', 0.0, true);
          const inc = storyModel.nodeStruts[heroIdx] || [];
          const stubLen = 0.26;
          const woodStubSources = [];
          for (const entry of inc) {
            const s = entry.strut;
            const outDir = entry.outDir;
            const basePoly = fixedCutMap?.get(s.id)?.jointPoly || StrutCutter.createStrutBoxPolyhedron(s);
            const planeOff = (P.x * outDir.x + P.y * outDir.y + P.z * outDir.z) + stubLen;
            const stubPoly = StrutCutter.clipPolyhedron(basePoly, outDir, planeOff, { isCut: false, tag: 'stubCap' });
            if (stubPoly && stubPoly.length >= 4) {
              const xf = TrussRenderer._strutTransform(THREE, s, null);
              woodStubSources.push({ strut: s, poly: stubPoly, xf, mat: this._makeWoodMat(s, false) });
            }
          }

          // Oblique slicing plane normal angled ~44° off from `underbellyDir` and gently tilted upward so it's visibly angled to the camera!
          const sliceN = underbellyDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.78);
          sliceN.y = Math.max(-0.1, Math.min(0.35, sliceN.y + 0.22));
          sliceN.normalize();

          const rig = typeof CinemaProps !== 'undefined' && CinemaProps.createSolidSectionPlaneRig
            ? CinemaProps.createSolidSectionPlaneRig(THREE, {
                planeSize: 0.24,
                texRes: 224,
                wallThickness: ns.state.wallThicknessMm / 1000
              })
            : null;
          if (rig) scene.add(rig.group);

          const clipPlane = new THREE.Plane(sliceN.clone().negate(), 0);
          const shellMat = makeGlossMat('#c4121f', { clippingPlanes: [clipPlane] });
          const epoxyMat = new MatPhys({
            color: 0xd9821e, emissive: 0x6b3208, emissiveIntensity: 0.22,
            roughness: 0.14, clearcoat: 0.85, envMapIntensity: 1.25,
            side: THREE.FrontSide, clippingPlanes: [clipPlane]
          });

          sectionPack = { woodStubSources, sliceN, rig, clipPlane, shellMat, epoxyMat };
        }

        // =========================================================================
        // CHAPTER 6 FINALE: Continuous Pull-Back from Arch Hero Joint -> Full Arch
        // -> Twisted Helical Tree (Evenly Spiraled Clear Amber Hubs) -> Close-Up Linger on Clear Hub!
        // =========================================================================
        if (shotId === 'ch6-christmas-tree') {
          this._showProgress(`${batchTag}${shotDef.label}`, 'Building Arch & Helical Tree Finale + High-Res Clear Amber Hub…', 'Pre-baking balanced clear Amber & jewel hubs…', 5);
          await new Promise(r => setTimeout(r, 12));

          const finaleRes = Math.min(76, Math.max(48, Math.round(resolution * 0.65)));
          const archModel = storyModel;
          const archBuilt = TrussRenderer.buildGroup(THREE, archModel, {
            cutEnabled: true, tightenGaps: true, bluntTips: true, showShell: true, showEpoxy: false, showStruts: true,
            hubMode: 'shell-first', wallThickness: ns.state.wallThicknessMm / 1000, epoxyJacket: baseEpoxyMm / 1000,
            hubFlare: baseFlare, sleeveLen: baseSleeveMm / 1000, sleeveCollar: ns.state.sleeveCollarMm / 1000,
            blendR: baseBlendMm / 1000, shellResolution: finaleRes, woodPreset: ns.state.woodPreset || 'walnut', woodLightness: ns.state.woodLightness || 1.25
          });
          const builtLiftDiff = storyLiftY - (archBuilt.userData.groundOffsetY || 0);
          archBuilt.position.y = builtLiftDiff;

          const treeModel = typeof CinemaProps !== 'undefined' ? CinemaProps.createChristmasTreeModel() : ns.model;
          treeModel.computeGeometry();
          const treeBuilt = TrussRenderer.buildGroup(THREE, treeModel, {
            cutEnabled: true, tightenGaps: true, bluntTips: true, showShell: true, showEpoxy: false, showStruts: true,
            hubMode: 'shell-first', wallThickness: ns.state.wallThicknessMm / 1000, epoxyJacket: baseEpoxyMm / 1000,
            hubFlare: baseFlare, sleeveLen: baseSleeveMm / 1000, sleeveCollar: ns.state.sleeveCollarMm / 1000,
            blendR: baseBlendMm / 1000, shellResolution: finaleRes, woodPreset: ns.state.woodPreset || 'walnut', woodLightness: ns.state.woodLightness || 1.25
          });

          // Pick a prime mid-upper outward-facing node on the Tree to make a crisp HIGH-RES clear Honey-Amber hub for our close-up linger!
          const treeLiftY = treeBuilt.userData.groundOffsetY || 0;
          const treeAmberSet = new Set();
          const treeLastIdx = treeModel.nodes.length - 1;
          // Spiral the clear Honey-Amber hubs evenly across ALL 3 vertical ribs (fixing the old `k % 3 === 1` single-side bug!)
          for (let ni = 0; ni < treeModel.nodes.length; ni++) {
            const ring = Math.floor(ni / 3);
            const rib = ni % 3;
            if (ni === treeLastIdx || rib === (ring % 3)) treeAmberSet.add(ni);
          }
          // Choose Ring 2's Amber node (ni = 8, mid-upper height, 6 struts!) as our close-up Linger Hero Hub!
          let lingerNodeIdx = 8;
          if (!treeModel.nodes[lingerNodeIdx] || (treeModel.nodeStruts[lingerNodeIdx]?.length || 0) < 4) {
            lingerNodeIdx = Array.from(treeAmberSet).find(id => id > 2 && id < treeLastIdx && (treeModel.nodeStruts[id]?.length || 0) >= 4) || 4;
          }
          treeAmberSet.add(lingerNodeIdx);

          // Upgrade that linger hub's geometry to silky high-res so the close-up linger looks like blown glass!
          const hiLingerSh = ShellGenerator.generateNodeShell(THREE, treeModel, lingerNodeIdx, {
            wallThickness: ns.state.wallThicknessMm / 1000,
            epoxyJacket: baseEpoxyMm / 1000,
            hubFlare: baseFlare,
            sleeveLen: baseSleeveMm / 1000,
            sleeveCollar: ns.state.sleeveCollarMm / 1000,
            blendR: baseBlendMm / 1000,
            hubMode: 'shell-first',
            resolution: Math.min(96, Math.max(72, Math.round(resolution * 0.85))),
            smoothPasses: 18,
            smoothNormalPasses: 5,
            skipEpoxy: true,
            cutItemsById: treeBuilt.userData.cutItemsById || null
          });
          if (hiLingerSh?.shellGeo && treeBuilt.userData.shellResults) {
            const slot = treeBuilt.userData.shellResults.findIndex(s => s.nodeIdx === lingerNodeIdx);
            if (slot >= 0) {
              treeBuilt.userData.shellResults[slot].shellGeo?.dispose();
              treeBuilt.userData.shellResults[slot] = hiLingerSh;
            }
          }

          // Balanced clear Amber hubs across left chord, right chord & ridge of the Arch (keeping heroIdx Glossy Ruby for seamless Ch5->Ch6!)
          const archAmberSet = new Set([1, 4, 7, 10, 12]);
          archAmberSet.delete(heroIdx);

          const palette = ['#c4121f', '#0d9488', '#1d4ed8', '#dc6808', '#7c3aed', '#059669'];
          const colorizeStructure = (builtGrp, amberSet, forceRubyNodeIdx = -1) => {
            const entries = [];
            const sg = builtGrp.userData.shellsGroup;
            if (!sg) return entries;
            const shResults = builtGrp.userData.shellResults || [];
            const toDel = [];
            sg.traverse((o) => { if (o.isMesh) toDel.push(o); });
            for (const o of toDel) sg.remove(o);
            for (let k = 0; k < shResults.length; k++) {
              const sr = shResults[k];
              if (!sr.shellGeo) continue;
              const isAmber = amberSet.has(sr.nodeIdx) && sr.nodeIdx !== forceRubyNodeIdx;
              const hex = sr.nodeIdx === forceRubyNodeIdx ? '#c4121f' : palette[(k * 2 + 1) % palette.length];
              const mat = (isAmber && typeof CinemaFX !== 'undefined')
                ? CinemaFX.createAmberGlassMaterial(THREE, { opacity: 0.27, glow: 0.96 })
                : makeGlossMat(hex);
              const cm = new THREE.Mesh(sr.shellGeo, mat);
              cm.renderOrder = isAmber ? 8 : 6;
              sg.add(cm);
              entries.push({ mesh: cm, mat, baseHex: hex, isAmber, nodeIdx: sr.nodeIdx });
            }
            return entries;
          };

          const archEntries = colorizeStructure(archBuilt, archAmberSet, heroIdx);
          const treeEntries = colorizeStructure(treeBuilt, treeAmberSet, -1);

          archBuilt.updateMatrixWorld(true);
          const archCenter = new THREE.Vector3(); const archSize = new THREE.Vector3();
          new THREE.Box3().setFromObject(archBuilt).getCenter(archCenter);
          new THREE.Box3().setFromObject(archBuilt).getSize(archSize);

          treeBuilt.updateMatrixWorld(true);
          const treeCenter = new THREE.Vector3(); const treeSize = new THREE.Vector3();
          new THREE.Box3().setFromObject(treeBuilt).getCenter(treeCenter);
          new THREE.Box3().setFromObject(treeBuilt).getSize(treeSize);

          const ln = treeModel.nodes[lingerNodeIdx] || treeModel.nodes[0];
          const treeLingerPos = new THREE.Vector3(ln.x, ln.y + treeLiftY, ln.z);
          const treeLingerDir = new THREE.Vector3(ln.x - treeCenter.x, 0.14, ln.z - treeCenter.z);
          if (treeLingerDir.lengthSq() < 0.02) treeLingerDir.set(0.3, 0.14, 0.94);
          treeLingerDir.normalize();

          scene.add(archBuilt);
          scene.add(treeBuilt);
          finalePack = {
            archBuilt, treeBuilt, archEntries, treeEntries,
            archCenter, archSize, treeCenter, treeSize,
            treeLingerPos, treeLingerDir
          };
        }

        const getStaticShell = (key, hubMode, hubMorph, needEpoxy) => {
          if (staticCache.has(key)) return staticCache.get(key);
          const res = ShellGenerator.generateNodeShell(THREE, storyModel, heroIdx, {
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

        const sculptBounds = fixedBounds;

        // =========================================================================
        // MAIN FRAME LOOP
        // =========================================================================
        for (let i = 0; i < renderCount; i++) {
          if (this.cancelRequested) break;
          const u = renderCount > 1 ? i / (renderCount - 1) : 0;
          const elapsedSec = (performance.now() - tStart) / 1000;
          const avgPer = i > 0 ? elapsedSec / i : 0;
          const etaSec = i > 0 ? avgPer * (renderCount - i) : 0;
          const subLine = i > 0
            ? `${avgPer.toFixed(2)}s / frame  •  ETA ${this._formatEta(etaSec)}  •  ${resolution}³ Surface Nets  •  ${outW}×${outH}`
            : `Rendering @ ${resolution}³ Surface Nets…`;

          let captionLbl = shotDef.shortLabel;
          const frameTempObjs = [];
          const frameTempMats = [];
          const frameTempGeos = [];
          let camPose = null;

          if (shotId === 'ch0-dowel-to-truss' && dowelPack) {
            const curveU = this._smoother(u);
            const pos = dowelPack.archCamCurve.getPoint(curveU);
            if (pos.y < 0.08) pos.y = 0.08;
            const tgt = dowelPack.archTgtCurve.getPoint(curveU);
            camPose = { pos, target: tgt };
            studioRig.update(tgt, u * Math.PI * 2.4, 1.15);

            const lumberBlend = this._seg(u, 0.24, 0.68);
            const invL = 1 - lumberBlend;
            for (const sm of dowelPack.strutMorphs) {
              const pAttr = sm.geo.getAttribute('position');
              const nAttr = sm.geo.getAttribute('normal');
              const pa = pAttr.array, na = nAttr.array;
              for (let k = 0; k < pa.length; k += 3) {
                pa[k]     = sm.dPos[k]     * invL + sm.bPos[k]     * lumberBlend;
                pa[k + 1] = sm.dPos[k + 1] * invL + sm.bPos[k + 1] * lumberBlend;
                pa[k + 2] = sm.dPos[k + 2] * invL + sm.bPos[k + 2] * lumberBlend;
                let nx = sm.dNrm[k]     * invL + sm.bNrm[k]     * lumberBlend;
                let ny = sm.dNrm[k + 1] * invL + sm.bNrm[k + 1] * lumberBlend;
                let nz = sm.dNrm[k + 2] * invL + sm.bNrm[k + 2] * lumberBlend;
                const nl = Math.hypot(nx, ny, nz) || 1;
                na[k] = nx / nl; na[k + 1] = ny / nl; na[k + 2] = nz / nl;
              }
              pAttr.needsUpdate = true;
              nAttr.needsUpdate = true;
            }

            const hubMorphVal = 1.0 - this._seg(u, 0.18, 0.72);
            const archRes = Math.min(72, Math.max(46, Math.round(resolution * 0.60)));
            for (const ni of dowelPack.jNodes) {
              const sh = ShellGenerator.generateNodeShell(THREE, dowelPack.archModel, ni, {
                wallThickness: 0.0018,
                epoxyJacket: baseEpoxyMm / 1000,
                hubFlare: baseFlare,
                sleeveLen: baseSleeveMm / 1000,
                sleeveCollar: ns.state.sleeveCollarMm / 1000,
                blendR: baseBlendMm / 1000,
                hubMode: 'sphere-morph',
                hubMorph: hubMorphVal,
                fixedHubSphereR: 0.039,
                smoothContinuous: true,
                resolution: ni === heroIdx ? Math.min(92, Math.round(archRes * 1.25)) : archRes,
                smoothPasses: 14,
                smoothNormalPasses: 4,
                skipEpoxy: true,
                cutItemsById: dowelPack.archCutMap
              });
              if (sh?.shellGeo) {
                const sm = new THREE.Mesh(sh.shellGeo, dowelPack.hubMat);
                sm.renderOrder = 6;
                storyShellsGrp.add(sm);
                frameTempObjs.push(sm);
                frameTempGeos.push(sh.shellGeo);
              }
            }

            captionLbl = u < 0.20
              ? 'Catenary Arch · Dowels & Big Spheres'
              : (u < 0.72 ? `Morphing Spheres → Sculpted Hubs (${Math.round((1 - hubMorphVal) * 100)}%)` : 'Swooping Under Arch → Hero Joint');
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 2));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch1-sculpt-morph') {
            const ev = this._buildEvolvingSculptJoint(THREE, u, motionMode, storyCtx);
            const jModel = ev.model;

            const orbitU = u < 0.40
              ? 0.16 * this._smoother(u / 0.40)
              : 0.16 + 0.84 * this._smoother((u - 0.40) / 0.60);
            const azOff = orbitU * Math.PI * 2.0;
            const camDir = underbellyDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), azOff);
            camDir.y = Math.max(-0.24, Math.min(0.36, camDir.y + 0.16 * Math.sin(u * Math.PI * 2.0)));
            camDir.normalize();
            const distNow = closeDist * (1.0 - 0.05 * Math.sin(u * Math.PI * 2.0));
            const cPos = heroPos.clone().addScaledVector(camDir, distNow);
            if (cPos.y < 0.08) cPos.y = 0.08;
            camPose = { pos: cPos, target: heroPos.clone(), camDir };

            const look = this._evalShowcaseLook(THREE, u, colorMode, featureRedFirst);
            const amb = look.amberFactor || 0;
            const smk = look.smokedFactor || 0;
            const ba = look.blueAmberFactor || 0;
            const lightBoost = 1.0 + 0.65 * Math.max(amb, smk, ba);
            studioRig.update(heroPos, u * Math.PI * 4.2, lightBoost);

            const needAmberCore = ba > 0.45 && !!amberBluePair;
            const useFingerEnds = u >= 0.68 && u <= 0.94;

            let hubMorphVal = 0.0;
            if (sphereWrap) {
              hubMorphVal = 0.64 * this._bell(u, 0.16, 0.37) + 0.38 * this._bell(u, 0.49, 0.64);
            }

            let epoxyMmNow = Math.max(5.0, baseEpoxyMm);
            let wallMmNow = 1.8;
            if (thicknessPulse) {
              const thickWave = this._bell(u, 0.10, 0.38) + 0.72 * this._bell(u, 0.46, 0.65);
              epoxyMmNow = 4.4 + 9.2 * Math.min(1, thickWave);
              wallMmNow = 1.5 + 1.0 * Math.min(1, thickWave);
            }

            let sleeveMmNow = baseSleeveMm;
            if (sleevePulse) {
              const sWave = this._bell(u, 0.06, 0.36) + 0.65 * this._bell(u, 0.45, 0.64);
              sleeveMmNow = 34 + 36 * Math.min(1, sWave);
            }

            const cutRes = StrutCutter.computeAllCuts(jModel, {
              gap: 0.0014,
              angleMode: 'arbitrary',
              maxCutsPolicy: 'unlimited',
              tightenGaps: true,
              bluntTips: false,
              hubMode: sphereWrap ? 'sphere-morph' : 'shell-first',
              hubMorph: hubMorphVal,
              hubBackStop: true,
              hubBackTuck: 0.68,
              hubSpherePad: 0.002,
              wallThickness: wallMmNow / 1000,
              epoxyJacket: epoxyMmNow / 1000
            });
            const cutMap = new Map();
            for (const item of (cutRes.items || [])) cutMap.set(item.strut.id, item);

            if (useFingerEnds && typeof CinemaProps !== 'undefined' && CinemaProps.buildFingerJointGroup) {
              const fjGrp = CinemaProps.buildFingerJointGroup(THREE, jModel, {
                nodeIdx: 0,
                stubLen: 0.28,
                woodPreset: ns.state.woodPreset || 'walnut',
                woodLightness: 1.36
              });
              storyStrutsGrp.add(fjGrp);
              frameTempObjs.push(fjGrp);
              fjGrp.traverse((o) => {
                if (o.isMesh) {
                  if (o.geometry) frameTempGeos.push(o.geometry);
                  if (o.material) frameTempMats.push(o.material);
                }
              });
            } else {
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
                storyStrutsGrp.add(sMesh);
                frameTempObjs.push(sMesh);
                frameTempMats.push(sMat);
                frameTempGeos.push(sGeo);
              }
            }

            const flareMax = epoxyMmNow < 5.5 ? 0.42 : 0.62;
            const flareWave = Math.max(0.18, Math.min(flareMax, baseFlare + 0.16 * Math.sin(u * Math.PI * 4)));
            const blendR = Math.max(0.012, baseBlendMm / 1000);

            const sh = ShellGenerator.generateNodeShell(THREE, jModel, 0, {
              wallThickness: wallMmNow / 1000,
              epoxyJacket: epoxyMmNow / 1000,
              hubFlare: flareWave,
              sleeveLen: sleeveMmNow / 1000,
              sleeveCollar: 0.003,
              blendR,
              hubMode: sphereWrap ? 'sphere-morph' : 'shell-first',
              hubMorph: hubMorphVal,
              smoothContinuous: true,
              resolution,
              smoothPasses,
              smoothNormalPasses,
              fixedBounds: sculptBounds,
              skipEpoxy: !needAmberCore,
              cutItemsById: cutMap
            });

            let activeShellMat = null;
            if (amb > 0.45 && amberGlassMat) {
              CinemaFX.updateAmberGlassMaterial(amberGlassMat, {
                opacity: 0.25 + 0.06 * Math.sin(u * Math.PI * 6),
                glow: 0.96,
                lightPhase: u * Math.PI * 6.0
              });
              activeShellMat = amberGlassMat;
            } else if (smk > 0.45 && smokyGlassMat) {
              activeShellMat = smokyGlassMat;
            } else if (needAmberCore) {
              activeShellMat = amberBluePair.shellMat;
              if (sh?.epoxyGeo) {
                const epMesh = new THREE.Mesh(sh.epoxyGeo, amberBluePair.epoxyMat);
                epMesh.renderOrder = 3;
                storyShellsGrp.add(epMesh);
                frameTempObjs.push(epMesh);
                frameTempGeos.push(sh.epoxyGeo);
              }
            } else {
              activeShellMat = makeGlossMat(look.color, {
                opacity: look.opacity,
                roughness: look.roughness,
                clearcoat: look.clearcoat,
                clearcoatRoughness: look.clearcoatRoughness,
                envMapIntensity: look.envMapIntensity
              });
              frameTempMats.push(activeShellMat);
            }

            if (sh?.shellGeo) {
              const shMesh = new THREE.Mesh(sh.shellGeo, activeShellMat);
              shMesh.renderOrder = 6;
              storyShellsGrp.add(shMesh);
              frameTempObjs.push(shMesh);
              frameTempGeos.push(sh.shellGeo);
            }

            captionLbl = look.label || 'Layered Hub Morph';
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 4));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch2-saw-cuts' && sawPack) {
            // ZERO-INTERSECTION SAW STAGING:
            //  0.00..0.10: All 5 already-cut boards cleanly visible; 4 neighbors slide completely OUT of frame FIRST!
            //  0.10..0.14: Focus board slides back & re-enters as a FRESH UNCUT raw board (zero neighbors near it!)
            //  0.14..0.82: Rotating 68mm saw slices each flat plane; off-cuts fall strictly DOWNWARD!
            //  0.82..1.00: 4 mitered neighbor boards slide smoothly BACK in to nest cleanly against the fresh cuts!
            const enterU = this._seg(u, 0.00, 0.13);
            const returnU = this._seg(u, 0.84, 0.99);
            const sawActiveBlend = enterU * (1.0 - returnU);

            const clearOutU = this._seg(u, 0.00, 0.095);
            const comeBackU = this._seg(u, 0.84, 0.98);
            const othersVisible = (u < 0.098) || (u >= 0.835);
            const othersExplode = u < 0.5 ? (0.24 * clearOutU) : (0.24 * (1.0 - comeBackU));

            // Fresh raw board arrives smoothly ONLY after neighbors have cleared!
            const swapOut = this._seg(u, 0.06, 0.098);
            const freshIn = this._seg(u, 0.102, 0.145);
            const focusSlideOff = u < 0.10 ? (0.14 * swapOut) : (u < 0.15 ? 0.14 * (1.0 - freshIn) : 0.0);
            const showRawChunks = u >= 0.10;

            const focusTip = sawPack.focusEntry
              ? heroPos.clone().addScaledVector(sawPack.focusEntry.outDir, 0.025)
              : heroPos.clone();
            const sawBaseDir = (sawPack.zoomDir || underbellyDir).clone().normalize();
            const sawPhase = this._clamp01((u - 0.12) / 0.72);
            const rotAz = Math.sin(sawPhase * Math.PI * 2.0) * 0.44 * sawActiveBlend;
            const rotatedSawDir = sawBaseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), rotAz);
            rotatedSawDir.y = Math.max(0.06, Math.min(0.42, rotatedSawDir.y + 0.08 * Math.sin(sawPhase * Math.PI * 3.0) * sawActiveBlend));
            rotatedSawDir.normalize();

            const liveDir = slerpDir(underbellyDir, rotatedSawDir, sawActiveBlend);
            const liveTgt = heroPos.clone().lerp(focusTip, sawActiveBlend);
            const liveDist = closeDist * (1.0 - sawActiveBlend) + 0.305 * sawActiveBlend;
            camPose = {
              target: liveTgt,
              pos: liveTgt.clone().addScaledVector(liveDir, liveDist)
            };
            studioRig.update(liveTgt, u * Math.PI * 2.0, 1.05);

            for (const be of sawPack.beamEntries) {
              if (be === sawPack.focusEntry) {
                be.keptMesh.visible = true;
                be.keptMesh.position.copy(be.basePos).addScaledVector(be.outDir, focusSlideOff);
              } else {
                be.keptMesh.visible = othersVisible;
                be.keptMesh.position.copy(be.basePos).addScaledVector(be.outDir, othersExplode);
              }
            }

            const focusChunks = sawPack.focusEntry ? sawPack.focusEntry.chunks : [];
            const focusCount = Math.max(1, focusChunks.length);
            const cutWinStart = 0.15, cutWinEnd = 0.82;
            const cutSlot = (cutWinEnd - cutWinStart) / focusCount;
            let activeIdx = -1, activeCutPhase = 0;

            for (let k = 0; k < focusChunks.length; k++) {
              const cStart = cutWinStart + k * cutSlot;
              const cEnd = cStart + cutSlot;
              if (u >= cStart && u < cEnd) { activeIdx = k; activeCutPhase = (u - cStart) / cutSlot; }
            }

            if (sawPack.sawBlade) {
              if (activeIdx >= 0 && u < cutWinEnd) {
                sawPack.sawBlade.visible = true;
                const curCh = focusChunks[activeIdx];
                if (activeIdx > 0 && activeCutPhase < 0.25 && typeof CinemaProps.evalSawTravelArc === 'function') {
                  const prevExit = this._evalSawCutPose(THREE, focusChunks[activeIdx - 1], 1.0);
                  const nextEntry = this._evalSawCutPose(THREE, curCh, 0.0);
                  const trU = this._smoother(activeCutPhase / 0.25);
                  const arcPose = CinemaProps.evalSawTravelArc(THREE, prevExit, nextEntry, heroPos, curCh.outDir, trU);
                  sawPack.sawBlade.position.copy(arcPose.pos);
                  sawPack.sawBlade.quaternion.copy(arcPose.quat);
                  captionLbl = 'Saw Glides Cleanly to Next Cut Plane';
                } else {
                  const cutPhase = activeIdx > 0 ? (activeCutPhase - 0.25) / 0.75 : activeCutPhase;
                  const pose = this._evalSawCutPose(THREE, curCh, this._clamp01(cutPhase));
                  sawPack.sawBlade.position.copy(pose.pos);
                  sawPack.sawBlade.quaternion.copy(pose.quat);
                  captionLbl = '68mm Blade Slices Flat Miter Plane';
                }
                if (sawPack.sawBlade.userData.spinGrp) sawPack.sawBlade.userData.spinGrp.rotation.z = u * 120.0;
              } else {
                sawPack.sawBlade.visible = false;
                captionLbl = u < cutWinStart ? 'Feeding Raw Board Into Miter Saw' : 'Fresh Mitered Flat Planes Nest Together';
              }
            }

            for (let k = 0; k < focusChunks.length; k++) {
              const ch = focusChunks[k];
              if (!showRawChunks) {
                ch.mesh.visible = false;
                continue;
              }
              const cStart = cutWinStart + k * cutSlot;
              // Release right as saw finishes the through-cut and begins lifting UPWARD!
              const sliceAt = cStart + cutSlot * (k > 0 ? 0.72 : 0.64);

              if (u < sliceAt) {
                ch.mesh.position.copy(ch.basePos).addScaledVector(ch.outDir, focusSlideOff);
                ch.mesh.quaternion.copy(ch.baseQuat);
                ch.mesh.visible = true;
              } else {
                const dtDrop = (u - sliceAt) * 4.2;
                const drop = CinemaProps.evalOffcutDropPose(THREE, ch, dtDrop);
                ch.mesh.position.copy(drop.pos);
                ch.mesh.quaternion.copy(drop.quat);
                ch.mesh.visible = drop.visible;
              }
            }

            for (const ch of sawPack.bgChunks) ch.mesh.visible = false;

            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 2));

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

            const structRes = Math.min(72, Math.max(48, Math.round(resolution * 0.60)));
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
                fixedHubSphereR: 0.039,
                smoothContinuous: true,
                resolution: structRes,
                smoothPasses: Math.max(14, Math.round(smoothPasses * 0.75)),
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

            captionLbl = hubMorph > 0.5 ? 'Structure Hubs: Big Spheres' : 'Structure Hubs: Sculpted Connectors';
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 2));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch4-dryfit-inject' && injectPack) {
            // Dramatic Side-Profile Injection Camera:
            //  0.00..0.44: Starts at exact hero view, gently widens for Clamshell Halves + Wood Slide-In
            //  0.44..0.82: Sweeps to side-profile (`injSideDir`) and wraps around toward the FAR SIDE (`injFarWrapDir`)
            //              so the gun enters from the edge and you watch molten amber epoxy race around the back of the hub!
            //  0.82..1.00: Smoothly glides back to exact `underbellyDir` & `closeDist` for seamless Ch5 handoff!
            let camDirNow;
            if (u < 0.44) {
              const p1 = this._seg(u, 0.28, 0.44);
              camDirNow = slerpDir(underbellyDir, injectPack.injSideDir, p1);
            } else if (u < 0.80) {
              const p2 = this._seg(u, 0.46, 0.78);
              camDirNow = slerpDir(injectPack.injSideDir, injectPack.injFarWrapDir, p2);
            } else {
              const p3 = this._seg(u, 0.80, 0.99);
              camDirNow = slerpDir(injectPack.injFarWrapDir, underbellyDir, p3);
            }
            const distArc = closeDist * (1.0 + 0.28 * this._bell(u, 0.04, 0.95));
            camPose = {
              target: heroPos.clone(),
              pos: heroPos.clone().addScaledVector(camDirNow, distArc)
            };
            studioRig.update(heroPos, u * Math.PI * 2.4, 1.15);

            const closeU = this._seg(u, 0.04, 0.23);
            const sep = 0.062 * (1.0 - closeU);
            const slideInU = this._seg(u, 0.25, 0.44);
            const stubExplode = 0.078 * (1.0 - slideInU);

            if (fixedStubPack) {
              for (let si = 0; si < fixedStubPack.stubs.length; si++) {
                const st = fixedStubPack.stubs[si];
                st.mesh.position.copy(st.basePos).addScaledVector(st.outDir, stubExplode);
                const gl = fixedStubPack.guides[si];
                if (gl) gl.line.visible = false;
              }
            }

            const showHalves = u < 0.46;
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

            const showGun = u >= 0.45 && u < 0.85;
            const injectP = this._seg(u, 0.48, 0.78);
            const cureP = this._seg(u, 0.80, 0.96);

            if (injectPack.demoPort) {
              const portAlpha = showGun ? (1.0 - this._seg(u, 0.76, 0.81)) : 0.0;
              if (typeof injectPack.demoPort.setOpacity === 'function') injectPack.demoPort.setOpacity(portAlpha);
              else injectPack.demoPort.group.visible = portAlpha > 0.02;
            }
            if (injectPack.injector) {
              injectPack.injector.group.visible = showGun;
              if (showGun && injectPack.demoPort) {
                const approach = this._seg(u, 0.45, 0.51);
                const retract = this._seg(u, 0.78, 0.85);
                const pullOut = (1 - approach) + retract * 1.45;
                injectPack.injector.group.position.copy(injectPack.demoPort.tipWorld).addScaledVector(injectPack.portDir, pullOut * 0.095);
                injectPack.injector.group.lookAt(injectPack.demoPort.tipWorld.clone().add(injectPack.portDir));
                injectPack.injector.setInjectProgress(injectP, u * 4.5);
              }
            }

            if (injectPack.fillUniforms) {
              injectPack.fillUniforms.uFillRadius.value = injectPack.fillBounds.minD + injectP * (injectPack.fillBounds.maxD - injectPack.fillBounds.minD);
            }
            if (injectPack.fillMesh) injectPack.fillMesh.visible = u >= 0.46 && cureP < 0.95;
            if (injectPack.clearMesh) injectPack.clearMesh.visible = !showHalves && cureP < 0.84;
            if (injectPack.curedMesh) {
              injectPack.curedMesh.visible = cureP > 0.04;
              injectPack.curedMat.opacity = cureP;
              injectPack.curedMat.transparent = cureP < 0.99;
              injectPack.curedMat.depthWrite = cureP >= 0.95;
            }

            captionLbl = u < 0.24
              ? '1. Two Clamshell Halves Snap Shut'
              : (u < 0.45 ? '2. Mitered Wood Slides Cleanly Into Sockets' : (u < 0.80 ? '3. 2K Amber Epoxy Wraps Around Hub' : '4. Clean Glossy Cure'));
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 2));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch5-xray-cutaway' && sectionPack) {
            // SMOOTH, GLITCH-FREE OBLIQUE TRAVELING SOLID CROSS-SECTION!
            // Camera gently holds an oblique ~42° 3/4 view relative to `sectionPack.sliceN` (starts & ends on exact `underbellyDir`!)
            const obliqueSwing = -0.22 * this._bell(u, 0.02, 0.98) + 0.14 * Math.sin(u * Math.PI * 2.0) * this._bell(u, 0.05, 0.95);
            const camDirNow = underbellyDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), obliqueSwing);
            camDirNow.y = Math.max(-0.18, Math.min(0.32, camDirNow.y + 0.12 * this._bell(u, 0.04, 0.96)));
            camDirNow.normalize();
            const distNow = closeDist * (1.0 + 0.10 * this._bell(u, 0.04, 0.96));
            camPose = {
              target: heroPos.clone(),
              pos: heroPos.clone().addScaledVector(camDirNow, distNow),
              camDir: camDirNow
            };
            studioRig.update(heroPos, u * Math.PI * 2.5, 1.25);

            const sh = getStaticShell('tight_xray', 'sphere-morph', 0.0, true);
            // Smooth travel of the oblique slicer plane: enters from +0.095m -> slices deep to -0.052m -> glides smoothly back out to +0.095m!
            const travelU = this._bell(u, 0.04, 0.96);
            const sDist = 0.095 - 0.147 * travelU;
            const sliceN = sectionPack.sliceN;
            const sliceCenterModel = new THREE.Vector3(P.x, P.y, P.z).addScaledVector(sliceN, sDist);
            const sliceCenterWorld = new THREE.Vector3(sliceCenterModel.x, sliceCenterModel.y + storyLiftY, sliceCenterModel.z);
            const planeOffModel = sliceCenterModel.dot(sliceN);
            const isActivelySlicing = travelU > 0.015;

            sectionPack.clipPlane.setFromNormalAndCoplanarPoint(sliceN.clone().negate(), sliceCenterWorld);

            // 1. Exact clipped 3D walnut wood struts (real solid procedural end-grain right on the oblique slice plane!)
            const woodPolysModel = [];
            for (const ws of sectionPack.woodStubSources) {
              woodPolysModel.push(ws.poly);
              const clippedPoly = isActivelySlicing
                ? StrutCutter.clipPolyhedron(ws.poly, sliceN, planeOffModel, { isCut: true, tag: 'sectionCap' })
                : ws.poly;
              if (clippedPoly && clippedPoly.length >= 4) {
                const wGeo = StrutCutter.polyhedronToBufferGeometry(THREE, clippedPoly, ws.strut);
                const wMesh = new THREE.Mesh(wGeo, ws.mat);
                wMesh.position.copy(ws.xf.pos);
                wMesh.quaternion.copy(ws.xf.quat);
                wMesh.castShadow = true;
                storyStrutsGrp.add(wMesh);
                frameTempObjs.push(wMesh);
                frameTempGeos.push(wGeo);
              }
            }

            // 2. Clipped outer ruby shell & inner golden epoxy meshes (FrontSide only -> zero hollow backface artifacts!)
            if (sh?.shellGeo) {
              const sm = new THREE.Mesh(sh.shellGeo, sectionPack.shellMat);
              sm.renderOrder = 6;
              storyShellsGrp.add(sm);
              frameTempObjs.push(sm);
            }
            if (sh?.epoxyGeo && isActivelySlicing) {
              const em = new THREE.Mesh(sh.epoxyGeo, sectionPack.epoxyMat);
              em.renderOrder = 4;
              storyShellsGrp.add(em);
              frameTempObjs.push(em);
            }

            // 3. Exact SOLID 3-material section cap + sleek translucent oblique glass slicer plane!
            if (sectionPack.rig) {
              const sheetFade = this._bell(u, 0.01, 0.99);
              sectionPack.rig.group.visible = sheetFade > 0.02;
              if (sectionPack.rig.group.visible && sh?.evalOuterFn) {
                sectionPack.rig.sheetMesh.material.opacity = 0.13 * Math.min(1, sheetFade * 3.0);
                sectionPack.rig.borderLine.material.opacity = 0.72 * Math.min(1, sheetFade * 3.0);
                sectionPack.rig.capMesh.visible = isActivelySlicing;
                sectionPack.rig.update(sliceCenterModel, sliceN, sh.evalOuterFn, woodPolysModel, storyLiftY, '#d91636', '#e08922');
              }
            }

            captionLbl = isActivelySlicing
              ? `Solid Cross-Section: Shell Wall · Epoxy · Walnut (${Math.round(travelU * 100)}%)`
              : 'Glossy Cured NodeShell Hub';
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 2));

            camera.position.copy(camPose.pos);
            controls.target.copy(camPose.target);
            camera.lookAt(camPose.target);
            camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            bctx.clearRect(0, 0, outW, outH);
            bctx.drawImage(glCanvas, 0, 0, outW, outH);

          } else if (shotId === 'ch6-christmas-tree' && finalePack) {
            // FINALE CHOREOGRAPHY:
            //  0.00..0.24: Continuous pull-back from exact Ch5 Arch hero joint -> full soaring Catenary Arch!
            //  0.24..0.40: Wide showcase orbit around the Arch
            //  0.40..0.54: Smooth stage glide: Arch slides left -> Twisted Helical Tree glides in
            //  0.54..0.64: Wide orbit of full Tree (with evenly spiraled clear Honey-Amber hubs on ALL sides!)
            //  0.64..0.88: LINGER & HOVER closely around one glowing clear Honey-Amber Tree hub!
            //  0.88..1.00: Graceful pull-back to final full-Tree silhouette!
            const pullU = this._seg(u, 0.00, 0.24);
            const slideU = this._seg(u, 0.40, 0.54);
            const hoverInU = this._seg(u, 0.64, 0.72);
            const hoverOutU = this._seg(u, 0.88, 0.99);
            const hoverBlend = hoverInU * (1.0 - hoverOutU);

            finalePack.archBuilt.position.x = -slideU * 2.6;
            finalePack.archBuilt.visible = slideU < 0.99;
            finalePack.treeBuilt.position.x = (1.0 - slideU) * 2.6;
            finalePack.treeBuilt.visible = slideU > 0.01;

            for (const e of [...finalePack.archEntries, ...finalePack.treeEntries]) {
              if (e.isAmber && typeof CinemaFX !== 'undefined') {
                CinemaFX.updateAmberGlassMaterial(e.mat, { lightPhase: u * Math.PI * 6.5 });
              }
            }

            const archDim = Math.max(finalePack.archSize.x, finalePack.archSize.y, finalePack.archSize.z, 1.0);
            const treeDim = Math.max(finalePack.treeSize.x, finalePack.treeSize.y, finalePack.treeSize.z, 1.2);
            const wideArchDist = archDim * 1.44;
            const wideTreeDist = treeDim * 1.48;
            const targetWideDist = wideArchDist * (1 - slideU) + wideTreeDist * slideU;

            // Base wide pull-back trajectory
            const baseDist = closeDist * Math.pow(targetWideDist / Math.max(0.1, closeDist), pullU);
            const wideTarget = finalePack.archCenter.clone().lerp(finalePack.treeCenter, slideU).add(new THREE.Vector3(0, 0.02, 0));
            const baseTarget = heroPos.clone().lerp(wideTarget, pullU);

            const baseAz0 = Math.atan2(underbellyDir.x, underbellyDir.z);
            const azWide = baseAz0 + this._smoother(Math.min(1, u / 0.66)) * Math.PI * 1.35 + Math.max(0, u - 0.86) * 1.6;
            const startEl = Math.asin(Math.max(-0.5, Math.min(0.5, underbellyDir.y)));
            const endEl = 0.22 + 0.06 * Math.sin(u * Math.PI * 2);
            const elWide = startEl * (1 - pullU) + endEl * pullU;
            const cosElW = Math.cos(elWide);
            const wideDir = new THREE.Vector3(Math.sin(azWide) * cosElW, Math.sin(elWide), Math.cos(azWide) * cosElW).normalize();

            // Close-up hover & linger orbit around the glowing clear Honey-Amber Tree hub!
            const lingerSpin = this._clamp01((u - 0.64) / 0.26) * 1.95; // ~112° silky lingering hover orbit!
            const lingerDir = finalePack.treeLingerDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), lingerSpin - 0.55);
            lingerDir.y = 0.14 + 0.10 * Math.sin(lingerSpin * 1.5);
            lingerDir.normalize();
            const lingerDist = 0.29;

            const curTarget = baseTarget.clone().lerp(finalePack.treeLingerPos, hoverBlend);
            const curDir = slerpDir(wideDir, lingerDir, hoverBlend);
            const curDist = baseDist * Math.pow(lingerDist / Math.max(0.1, baseDist), hoverBlend);
            const pos = curTarget.clone().addScaledVector(curDir, curDist);
            if (pos.y < 0.08) pos.y = 0.08;

            camPose = { pos, target: curTarget, camDir: curDir };
            studioRig.update(curTarget, u * Math.PI * 4.5, 1.25 + 0.45 * hoverBlend);

            captionLbl = u < 0.24
              ? 'Pulling Back: One Joint → Full Catenary Arch'
              : (u < 0.40 ? 'Catenary Arch · Sculpted Amber & Jewel Hubs'
                : (u < 0.54 ? 'Variety Showcase: Arch → Twisted Helical Tree'
                  : (u < 0.64 ? 'Twisted Helical Tree · Spiraling Clear Amber Hubs'
                    : (u < 0.89 ? 'Close-Up Linger: Translucent Honey-Amber Hub' : 'Grand Finale: NodeShells Space-Frame'))));
            this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
            await new Promise(r => setTimeout(r, 2));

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
        if (dowelPack) {
          for (const sm of dowelPack.strutMorphs) { sm.geo?.dispose(); sm.mat?.dispose(); }
          dowelPack.hubMat?.dispose();
        }
        if (amberGlassMat) { amberGlassMat.dispose(); amberGlassMat = null; }
        if (smokyGlassMat) { smokyGlassMat.dispose(); smokyGlassMat = null; }
        if (amberBluePair) { amberBluePair.shellMat?.dispose(); amberBluePair.epoxyMat?.dispose(); amberBluePair = null; }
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
        if (sectionPack) {
          sectionPack.rig?.dispose();
          sectionPack.shellMat?.dispose();
          sectionPack.epoxyMat?.dispose();
          for (const ws of (sectionPack.woodStubSources || [])) ws.mat?.dispose();
        }
        if (finalePack) {
          for (const e of [...finalePack.archEntries, ...finalePack.treeEntries]) e.mat?.dispose();
          if (finalePack.archBuilt) { scene.remove(finalePack.archBuilt); TrussRenderer.disposeGroup(finalePack.archBuilt); }
          if (finalePack.treeBuilt) { scene.remove(finalePack.treeBuilt); TrussRenderer.disposeGroup(finalePack.treeBuilt); }
        }
        this._disposeWoodStubs(fixedStubPack);
        if (storyRoot) { scene.remove(storyRoot); }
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
    this.frameLabel = makeElement('span', { className: 'ns-qval', style: { color: '#7dd3fc', minWidth: '185px' } }, `1 / ${this.frames.length}`);
    this.scrubEl = makeElement('input', {
      type: 'range', min: '0', max: String(Math.max(0, this.frames.length - 1)), step: '1', value: '0',
      style: { flex: '1', minWidth: '120px', accentColor: '#00f2fe', cursor: 'pointer' },
      oninput: (e) => { this.curFloatIdx = parseInt(e.target.value, 10) || 0; this._drawCurrentFrame(); }
    });

    const fpsSel = makeElement('select', {
      className: 'ns-qselect',
      onchange: (e) => { this.fps = parseInt(e.target.value, 10) || 30; }
    }, [
      makeElement('option', { value: '18', selected: this.fps === 18 }, '18 fps'),
      makeElement('option', { value: '24', selected: this.fps === 24 }, '24 fps'),
      makeElement('option', { value: '30', selected: this.fps === 30 }, '30 fps'),
      makeElement('option', { value: '60', selected: this.fps === 60 }, '60 fps')
    ]);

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
    }, `🎬 Save Master .webm (${this.clips.size}ch)`);

    const upgradeHdBtn = makeElement('button', {
      className: 'ns-demo-btn',
      title: 'Re-render all 6 chapters at Smooth HD 1080p 30fps!',
      style: { borderColor: '#38bdf8', background: '#0c4a6e', color: '#e0f2fe', display: this.width <= 1000 ? 'inline-block' : 'none' },
      onclick: () => {
        this.closePlayer();
        const hdOpts = Object.assign({}, this.lastConfig, { chapterSec: 20, fps: 30, resolution: 108, smoothLevel: 'silky', maxOutW: 1280 });
        this.captureSelectedShots(MorphCaptureStudio.MOVIE_CHAPTERS, hdOpts);
      }
    }, '💎 Upgrade Draft → HD');

    const newShotBtn = makeElement('button', {
      className: 'ns-demo-btn',
      style: { borderColor: '#c084fc', background: '#3b0764', color: '#f5d0fe' },
      onclick: () => { this.closePlayer(); this.openConfigDialog(); }
    }, '🎥 Video Maker');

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
        this.playBtn, this.scrubEl, this.frameLabel, fpsSel, upgradeHdBtn, exportWebmBtn, movieExportBtn, newShotBtn, closeBtn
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
    const fpsVal = targetFps || 30;
    const frameMs = 1000 / fpsVal;
    const stream = recCanvas.captureStream(0);
    const track = stream.getVideoTracks()[0];
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 14_000_000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

    const donePromise = new Promise((resolve) => { recorder.onstop = resolve; });
    recorder.start();

    const t0 = performance.now();
    for (let i = 0; i < frameSeq.length; i++) {
      const f = frameSeq[i];
      if (f && f.img) {
        rctx.clearRect(0, 0, recCanvas.width, recCanvas.height);
        rctx.drawImage(f.img, 0, 0, recCanvas.width, recCanvas.height);
      }
      if (track && typeof track.requestFrame === 'function') track.requestFrame();
      const targetTime = t0 + (i + 1) * frameMs;
      const wait = targetTime - performance.now();
      if (wait > 2) await new Promise(r => setTimeout(r, wait));
      else await new Promise(r => requestAnimationFrame(r));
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
      await this._encodeFramesToWebM(fullSeq, w, h, fps, `NodeShells_FullStory_${fullSeq.length}f_${fps}fps.webm`);
      if (btnEl) btnEl.textContent = '✅ Movie Saved!';
    } catch (err) {
      console.error('exportStoryReelWebM failed:', err);
      if (btnEl) btnEl.textContent = '⚠ Failed';
    } finally {
      setTimeout(() => { if (btnEl) { btnEl.disabled = false; btnEl.textContent = origTxt || '🎬 Save Master .webm'; } }, 1800);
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

  _buildEvolvingSculptJoint(THREE, u, motionMode = 'full', storyCtx = null) {
      const baseModel = storyCtx?.archModel || null;
      const baseIdx = storyCtx?.heroIdx !== undefined ? storyCtx.heroIdx : 0;
      const baseNode = baseModel?.nodes?.[baseIdx] || { x: 0, y: 0.48, z: 0 };
      const P = { id: 0, x: baseNode.x, y: baseNode.y, z: baseNode.z };
      const armLen = 0.36;

      const baseInc = (baseModel && baseModel.nodeStruts && baseModel.nodeStruts[baseIdx]?.length >= 3)
        ? baseModel.nodeStruts[baseIdx]
        : null;

      const baseDirs = baseInc
        ? baseInc.map(e => new THREE.Vector3(e.outDir.x, e.outDir.y, e.outDir.z).normalize())
        : [
            new THREE.Vector3( 0.74, -0.34,  0.58).normalize(),
            new THREE.Vector3(-0.76, -0.28,  0.58).normalize(),
            new THREE.Vector3( 0.14,  0.70,  0.70).normalize(),
            new THREE.Vector3(-0.18,  0.56, -0.81).normalize()
          ];

      const baseRolls = baseInc ? baseInc.map(e => e.strut.roll || 0) : [0.20, 0.65, 0.10, 0.85];
      const baseWs = baseInc ? baseInc.map(e => e.strut.w) : [0.036, 0.018, 0.008, 0.020];
      const baseHs = baseInc ? baseInc.map(e => e.strut.h) : [0.036, 0.058, 0.020, 0.038];
      const fixedProfiles = baseInc ? baseInc.map(e => e.strut.profileId || '1x2') : ['2x2', '1x3', 'lath', '1x2'];

      const doTwist = motionMode === 'full' || motionMode === 'twist';
      const doResize = motionMode === 'full' || motionMode === 'resize';
      const doSwing = motionMode === 'full' || motionMode === 'swing';

      // Two rich morph arcs:
      //  1) Opaque sculpture showcase (u: 0.04..0.38): bold 3D angle swing + full 180° axial twist + resize
      //  2) Translucent Honey-Amber Glass with FLAT MITER CUT PLANES (u: 0.44..0.66): bold 2nd swing + twist
      //     so you watch the internal flat saw-cut planes dynamically re-angle right inside clearish Amber!
      //  3) Finger-Joints (u: 0.68..0.94): settled at exact Arch pose while spinning smoothly!
      const swingWaveA = doSwing ? this._bell(u, 0.03, 0.37) : 0;
      const swingWaveB = doSwing ? this._bell(u, 0.44, 0.66) : 0;
      const rollWaveA  = doTwist ? this._bell(u, 0.05, 0.38) : 0;
      const rollWaveB  = doTwist ? this._bell(u, 0.45, 0.66) : 0;
      const sizeWaveA  = doResize ? this._bell(u, 0.08, 0.38) : 0;
      const sizeWaveB  = doResize ? this._bell(u, 0.47, 0.65) : 0;

      // Build deterministic perpendicular swing axes for each strut so angles visibly fan, tilt, and skew in 3D
      const curDirs = baseDirs.map((d0, idx) => {
        const ref = Math.abs(d0.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        const ax1 = new THREE.Vector3().crossVectors(d0, ref).normalize();
        const ax2 = new THREE.Vector3().crossVectors(d0, ax1).normalize();
        const sign1 = (idx % 2 === 0 ? 1 : -1);
        const sign2 = (idx % 3 === 0 ? -1 : 1);
        const ang1 = (0.46 * swingWaveA - 0.38 * swingWaveB) * sign1; // up to ~26° swing!
        const ang2 = (0.30 * swingWaveA + 0.34 * swingWaveB) * sign2;
        return d0.clone().applyAxisAngle(ax1, ang1).applyAxisAngle(ax2, ang2).normalize();
      });

      // Gentle pairwise repulsion guard so no two swinging struts ever approach < 34°
      const minCos = Math.cos((34 * Math.PI) / 180);
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < curDirs.length; i++) {
          for (let j = i + 1; j < curDirs.length; j++) {
            const dot = curDirs[i].dot(curDirs[j]);
            if (dot > minCos) {
              const diff = curDirs[i].clone().sub(curDirs[j]);
              if (diff.lengthSq() > 1e-5) {
                diff.normalize();
                const push = (dot - minCos) * 0.55;
                curDirs[i].addScaledVector(diff, push).normalize();
                curDirs[j].addScaledVector(diff, -push).normalize();
              }
            }
          }
        }
      }

      const lerp = (a, b, t) => a + (b - a) * t;
      const altWs = [0.016, 0.038, 0.028, 0.014, 0.034, 0.018];
      const altHs = [0.056, 0.022, 0.044, 0.048, 0.018, 0.042];

      const nodes = [P];
      const struts = [];
      for (let i = 0; i < curDirs.length; i++) {
        const d = curDirs[i];
        nodes.push({ id: i + 1, x: P.x + d.x * armLen, y: P.y + d.y * armLen, z: P.z + d.z * armLen });
        const rDir = (i % 2 === 0) ? 1 : -1;
        const roll = baseRolls[i] + rDir * (rollWaveA * Math.PI + rollWaveB * Math.PI * 0.85);
        const sMix = Math.min(1, sizeWaveA + sizeWaveB * 0.72);
        const wNow = lerp(baseWs[i], altWs[i % altWs.length], sMix);
        const hNow = lerp(baseHs[i], altHs[i % altHs.length], sMix);
        struts.push({
          id: i, a: 0, b: i + 1, profileId: fixedProfiles[i], roll,
          customW: wNow, customH: hNow, maxCutsOverride: 'unlimited',
          priorityBias: 0, explodeOffset: 0
        });
      }

      const model = new TrussModel({ seed: 108, mode: 'single', nodes, struts, margin: 0.004 });
      const viewDir = (storyCtx?.heroViewDir || new THREE.Vector3(0.24, -0.10, 0.96)).clone().normalize();
      return { model, viewDir, rollWave: rollWaveA + rollWaveB, sizeWave: sizeWaveA + sizeWaveB, swingWave: swingWaveA + swingWaveB };
    }
}

globalThis.MorphCaptureStudio = MorphCaptureStudio;
if (typeof module !== 'undefined' && module.exports) module.exports = MorphCaptureStudio;