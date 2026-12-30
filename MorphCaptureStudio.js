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
      label: '⚪ 0. Distant Dowel & Ball → Mixed Lumber Tree',
      shortLabel: '0. Dowel→Tree',
      desc: 'Wide shot of the full structure in 18mm dowels & compact 33mm balls (<2x dowel), morphing into rectangular lumber & sculpted hubs.'
    },
    'ch1-sculpt-morph': {
      id: 'ch1-sculpt-morph',
      chapterIdx: 1,
      label: '🔴 1. Angle Swing · ShrinkWrap · Finger-Joints & Glass',
      shortLabel: '1. Morph+Glass',
      desc: 'Struts swing 3D angles from the start -> back-hugging ShrinkWrap -> 50% smoky glass over finger-joints -> blue shell + yellow glow.'
    },
    'ch2-saw-cuts': {
      id: 'ch2-saw-cuts',
      chapterIdx: 2,
      label: '🪚 2. Continuous CNC Saw Sweep & Miter Fit',
      shortLabel: '2. Saw Sweep',
      desc: '68mm blade cuts all the way through each face, wedge drops, and the same saw glides smoothly in 3D to the next cut.'
    },
    'ch4-dryfit-inject': {
      id: 'ch4-dryfit-inject',
      chapterIdx: 3,
      label: '💉 3. Two Halves Snap → Wood Slides In → Epoxy Cure',
      shortLabel: '3. Halves+Fill',
      desc: 'Two printed shell halves lock shut in empty space first, then mitered wood slides into the sockets and 2K epoxy cures glossy.'
    },
    'ch5-xray-cutaway': {
      id: 'ch5-xray-cutaway',
      chapterIdx: 4,
      label: '🔬 4. Blue X-Ray Glass + Wireframe + 3D Cutaway',
      shortLabel: '4. X-Ray+Cut',
      desc: 'Translucent blue Fresnel shell & CAD wireframe over glowing amber epoxy core, then a 3D cutaway plane slices in.'
    },
    'ch6-christmas-tree': {
      id: 'ch6-christmas-tree',
      chapterIdx: 5,
      label: '🎄 5. FINALE: Glowing Twisted Helical Christmas Tree',
      shortLabel: '5. Xmas Tree',
      desc: 'Silky pull-back from hero joint revealing the full twisted helical structure with jewel-gloss sculpted hubs.'
    },
    'ch3-sphere-hug': {
      id: 'ch3-sphere-hug',
      chapterIdx: 6,
      label: '🌐 (Alt) Full Frame: Spheres → Sculpted Hubs',
      shortLabel: 'Struct Spheres',
      desc: 'Wide shot of the multi-node structure: enclosing sphere hubs melt smoothly into wood-hugging connectors.'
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
      smokedFactor: 0, blueAmberFactor: 0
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
        smokedFactor: mix(s0.smk ?? 0, s1.smk ?? 0),
        blueAmberFactor: mix(s0.ba ?? 0, s1.ba ?? 0)
      };
    };

    if (SOLID_HEX[colorMode]) {
      const labels = { ruby: 'Pure Glossy Red', emerald: 'Glossy Emerald Green', sapphire: 'Glossy Sapphire Blue', tangerine: 'Glossy Amber Orange', amethyst: 'Glossy Amethyst' };
      return makeResult(SOLID_HEX[colorMode], 1.0, 0.14, 0.65, 0.09, 1.05, labels[colorMode]);
    }

    if (colorMode === 'smoked-glass') {
      return makeResult('#07090e', 0.50, 0.035, 1.0, 0.02, 1.75, '50% Neutral-Density Smoky Glass · Wood Inside', { smokedFactor: 1.0 });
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

    if (colorMode === 'red-black-glass') {
      const stops = [
        { u: 0.00, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, smk: 0, ba: 0, lbl: 'Pure Glossy Red' },
        { u: 0.26, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, smk: 0, ba: 0, lbl: 'Pure Glossy Red' },
        { u: 0.38, hex: '#090b10', op: 1.00, r: 0.08, cc: 0.85, ccr: 0.05, env: 1.25, smk: 0, ba: 0, lbl: 'Mirror Obsidian Black' },
        { u: 0.48, hex: '#07090e', op: 0.50, r: 0.035, cc: 1.0, ccr: 0.02, env: 1.75, smk: 1, ba: 0, lbl: '50% Smoky Glass + Finger-Joints' },
        { u: 0.72, hex: '#07090e', op: 0.50, r: 0.035, cc: 1.0, ccr: 0.02, env: 1.75, smk: 1, ba: 0, lbl: '50% Neutral-Density Glass' },
        { u: 0.78, hex: '#38bdf8', op: 0.44, r: 0.06, cc: 0.95, ccr: 0.04, env: 1.80, smk: 0, ba: 1, lbl: 'Blue Shell + Yellow Glow Core' },
        { u: 0.91, hex: '#38bdf8', op: 0.44, r: 0.06, cc: 0.95, ccr: 0.04, env: 1.80, smk: 0, ba: 1, lbl: 'Blue Shell + Yellow Glow Core' },
        { u: 1.00, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, smk: 0, ba: 0, lbl: 'Pure Glossy Red Finale' }
      ];
      return lerpStops(stops, u);
    }

    // Default 'showcase':
    //   0.00-0.24: Pure Glossy Red (struts swinging 3D angles & wrapping!)
    //   0.24-0.42: Bright Emerald & Sapphire
    //   0.42-0.66: 50% Neutral-Density Smoky Sunglasses Glass (Finger-Jointed Wood visible inside!)
    //   0.66-0.86: Blue Fresnel X-Ray Shell + Glowing Yellow/Amber Epoxy Core!
    //   0.86-1.00: Mirror Obsidian Black -> Pure Glossy Red Loop
    const rEnd = featureRedFirst ? 0.22 : 0.08;
    const stops = [
      { u: 0.00, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, smk: 0, ba: 0, lbl: 'Pure Glossy Red · 3D Angle Swing' },
      { u: rEnd, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, smk: 0, ba: 0, lbl: 'Pure Glossy Red · Back-Hugging Hub' },
      { u: 0.30, hex: '#0ca44c', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, smk: 0, ba: 0, lbl: 'Vivid Emerald Green' },
      { u: 0.38, hex: '#1368e0', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, smk: 0, ba: 0, lbl: 'Glossy Sapphire Blue' },
      { u: 0.45, hex: '#07090e', op: 0.50, r: 0.035, cc: 1.0, ccr: 0.02, env: 1.75, smk: 1, ba: 0, lbl: '50% Smoky Glass + Finger-Joints' },
      { u: 0.64, hex: '#07090e', op: 0.50, r: 0.035, cc: 1.0, ccr: 0.02, env: 1.75, smk: 1, ba: 0, lbl: '50% Neutral-Density Sunglasses Tint' },
      { u: 0.69, hex: '#38bdf8', op: 0.44, r: 0.06, cc: 0.95, ccr: 0.04, env: 1.80, smk: 0, ba: 1, lbl: 'Blue X-Ray + Yellow Epoxy Glow' },
      { u: 0.85, hex: '#38bdf8', op: 0.44, r: 0.06, cc: 0.95, ccr: 0.04, env: 1.80, smk: 0, ba: 1, lbl: 'Blue X-Ray + Yellow Epoxy Glow' },
      { u: 0.91, hex: '#0b0d12', op: 1.00, r: 0.09, cc: 0.82, ccr: 0.06, env: 1.15, smk: 0, ba: 0, lbl: 'Mirror Obsidian Black' },
      { u: 0.97, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, smk: 0, ba: 0, lbl: 'Pure Glossy Red Finale' },
      { u: 1.00, hex: '#c4121f', op: 1.00, r: 0.14, cc: 0.65, ccr: 0.09, env: 1.05, smk: 0, ba: 0, lbl: 'Pure Glossy Red Finale' }
    ];
    return lerpStops(stops, u);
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
      makeElement('option', { value: 'draft', selected: cfg.resolution <= 72 }, '⚡ Fast Draft Preview (~20s total · 18fps · 720p)'),
      makeElement('option', { value: 'hd', selected: cfg.resolution > 72 && cfg.resolution <= 120 }, '🎬 Smooth HD (~1.5–2.5m total · 30fps · 1080p)'),
      makeElement('option', { value: 'cinema', selected: cfg.resolution > 120 }, '💎 Master Cinema (~4–6m total · 30/60fps · 1440p)')
    ]);

    const movieLenSel = makeElement('select', { style: selStyle }, [
      makeElement('option', { value: '10', selected: cfg.chapterSec <= 13 }, '⚡ 60s Quick Story (10s / chapter)'),
      makeElement('option', { value: '20', selected: cfg.chapterSec > 13 && cfg.chapterSec <= 22 }, '🎬 120s Full Showcase (20s / chapter — 2× Rich)'),
      makeElement('option', { value: '26', selected: cfg.chapterSec > 22 }, '💎 156s Extended Director Cut (26s / chapter)')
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
          chapterSec: Math.min(8, Math.round(chSec * 0.4)),
          fps: 18,
          resolution: 64,
          smoothLevel: 'standard',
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
        fps: 30,
        resolution: 108,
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
    }, '⚡ Render Fast Draft Movie (~20s for All 6 Chapters)');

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
    }, '🎬 Render Full Quality 6-Chapter Movie');

    const durInput = makeElement('input', {
      type: 'number', min: '2', max: '120', step: '1', value: String(cfg.chapterSec || 20),
      style: { width: '56px', background: '#161b22', color: '#7dd3fc', border: '1px solid #30363d', borderRadius: '6px', padding: '4px 6px', fontSize: '11px', textAlign: 'center' }
    });
    const fpsSel = makeElement('select', { style: Object.assign({}, selStyle, { maxWidth: '82px' }) }, [
      makeElement('option', { value: '18', selected: cfg.fps === 18 }, '18 fps'),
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
      makeElement('option', { value: 'full', selected: (cfg.motionMode || 'full') === 'full' }, '🌀 Full (Angle Swing + Twist + Resize)'),
      makeElement('option', { value: 'twist', selected: cfg.motionMode === 'twist' }, '🔄 Axial Twist Only'),
      makeElement('option', { value: 'resize', selected: cfg.motionMode === 'resize' }, '📐 Resize Only'),
      makeElement('option', { value: 'swing', selected: cfg.motionMode === 'swing' }, '🧭 3D Swing Only')
    ]);
    const colorSel = makeElement('select', { style: selStyle }, [
      makeElement('option', { value: 'showcase', selected: (cfg.colorMode || 'showcase') === 'showcase' }, '🎬 Full Showcase (Red · 50% Smoky+Fingers · Blue/Yellow Glow)'),
      makeElement('option', { value: 'red-black-glass', selected: cfg.colorMode === 'red-black-glass' }, '🔴→🖤→🪟 Red → Black → Smoky + Blue/Yellow'),
      makeElement('option', { value: 'ruby', selected: cfg.colorMode === 'ruby' }, '🔴 Pure Glossy Red Only'),
      makeElement('option', { value: 'smoked-glass', selected: cfg.colorMode === 'smoked-glass' }, '🕶️ 50% Neutral-Density Smoky Glass Only'),
      makeElement('option', { value: 'cycle', selected: cfg.colorMode === 'cycle' }, '🍬 Vivid Color Cycle')
    ]);
    const cleanCb = makeElement('input', { type: 'checkbox', checked: !!cfg.cleanVideo });

    const readAdvOpts = () => {
      this.lastConfig = Object.assign({}, this.lastConfig, {
        chapterSec: Math.max(2, Math.min(120, parseFloat(durInput.value) || 20)),
        fps: parseInt(fpsSel.value, 10) || 30,
        resolution: parseInt(resSel.value, 10) || 108,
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
      style: { fontSize: '11px', color: '#94a3b8', lineHeight: '1.45', padding: '8px 10px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }
    }, '💡 Click ⚡ Render Fast Draft Movie (~20s) to preview the full 6-chapter story, then click 💎 Upgrade Draft → HD right inside the Theater Player!');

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
      title: '🎥 NodeShells Video Maker',
      contentElement: body,
      size: [540, 580],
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
    const waitD = ch.waitDist || 0.11;
    const cutD = ch.cutCenterDist || 0.036;
    const sweepAmp = Math.min(0.022, (ch.halfCross || 0.014) * 0.65);

    const pos = ch.centroidWorld.clone().addScaledVector(ch.cutNormal, 0.0012);
    if (localPhase < 0.68) {
      const pU = this._smoother(localPhase / 0.68);
      const dist = waitD * 0.82 + (cutD - waitD * 0.82) * Math.sin(pU * Math.PI * 0.52);
      const tanOff = (-1 + 2 * pU) * sweepAmp;
      pos.addScaledVector(pDir, dist).addScaledVector(sTan, tanOff);
    } else {
      const rU = this._smoother((localPhase - 0.68) / 0.32);
      const dist = cutD + (waitD * 0.72 - cutD) * rU;
      pos.addScaledVector(pDir, dist).addScaledVector(sTan, sweepAmp * (1 - rU * 0.5));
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
    const fps = Math.max(12, Math.min(60, opts.fps || 30));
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
    this._showProgress(`${batchTag}${shotDef.label}`, `Preparing ${shotDef.shortLabel} (${chapterSec}s · ${renderCount}f @ ${fps}fps)…`, 'Staging geometry & Venice Sunset HDR…', 0);
    await new Promise(r => setTimeout(r, 16));

    const renderedFrames = [];
    const tStart = performance.now();

    let dowelPack = null;
    let fixedCutMap = null;
    let fixedStubPack = null;
    let sawPack = null;
    let injectPack = null;
    let treePack = null;
    let structSpherePack = null;
    let sculptWrapSession = null;
    let sculptWrapMesh = null;
    let sculptWrapMat = null;
    let smokyGlassMat = null;
    let amberBluePair = null;
    const staticCache = new Map();

    const studioRig = typeof CinemaFX !== 'undefined'
      ? CinemaFX.installCinemaLightRig(THREE, scene, heroPos, { intensityScale: 0.25 })
      : { update() {}, dispose() {} };

    try {
      if (shotId === 'ch0-dowel-to-truss') {
        const treeModel = typeof CinemaProps !== 'undefined'
          ? CinemaProps.createChristmasTreeModel()
          : SculptureGenerator.generateSpiralHorn({ bays: 4, height: 1.48, orbit: 0.08, tubeR: 0.40, taper: 0.72, turns: 0.52, twistDeg: 118, capStyle: 'finial' });
        treeModel.computeGeometry();

        const treeRes = Math.min(64, Math.max(42, Math.round(resolution * 0.58)));
        const treeBuilt = TrussRenderer.buildGroup(THREE, treeModel, {
          cutEnabled: true, tightenGaps: true, bluntTips: true,
          showShell: true, showEpoxy: false, showStruts: false,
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

        const tLiftY = treeBuilt.userData.groundOffsetY || 0;
        treeBuilt.updateMatrixWorld(true);
        const tCenter = new THREE.Vector3();
        const tSize = new THREE.Vector3();
        const tBox = new THREE.Box3().setFromObject(treeBuilt);
        tBox.getCenter(tCenter); tBox.getSize(tSize);

        const strutMorphs = [];
        for (const s of treeModel.struts) {
          const pA = treeModel.nodes[s.a], pB = treeModel.nodes[s.b];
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
          sm.position.set(xf.pos.x, xf.pos.y + tLiftY, xf.pos.z);
          sm.quaternion.copy(xf.quat);
          sm.castShadow = true;
          treeBuilt.add(sm);
          strutMorphs.push({ mesh: sm, geo: mGeo, mat: mMat, dPos, dNrm, bPos, bNrm });
        }

        const cBallMat = makeGlossMat('#c4121f');
        const cBallGeo = new THREE.SphereGeometry(0.0165, 22, 16);
        const cBalls = [];
        for (let ni = 0; ni < treeModel.nodes.length; ni++) {
          if ((treeModel.nodeStruts[ni]?.length || 0) < 2) continue;
          const n = treeModel.nodes[ni];
          const bm = new THREE.Mesh(cBallGeo, cBallMat);
          bm.position.set(n.x, n.y + tLiftY, n.z);
          bm.castShadow = true;
          treeBuilt.add(bm);
          cBalls.push(bm);
        }

        const sculptedShells = [];
        const hubMat = makeGlossMat('#c4121f');
        if (treeBuilt.userData.shellsGroup) {
          treeBuilt.userData.shellsGroup.traverse((o) => {
            if (o.isMesh && o.name.startsWith('NodeShell_')) {
              o.material = hubMat;
              o.visible = false;
              sculptedShells.push(o);
            }
          });
        }
        const tHero = this._pickBestUnderbellyHero(treeModel);
        const thN = treeModel.nodes[tHero.heroIdx] || treeModel.nodes[0];
        const tHeroPos = new THREE.Vector3(thN.x, thN.y + tLiftY, thN.z);

        scene.add(treeBuilt);
        dowelPack = { treeBuilt, tCenter, tSize, tHeroPos, strutMorphs, cBalls, cBallGeo, cBallMat, sculptedShells, hubMat };
      }

      if (shotId === 'ch1-sculpt-morph' && typeof ShrinkWrapMorph !== 'undefined') {
        const sculptSubdiv = resolution >= 164 ? 6 : (resolution <= 76 ? 4 : 5);
        const sculptP = { x: 0, y: 0.48, z: 0 };
        sculptWrapSession = ShrinkWrapMorph.createSession(THREE, sculptP, 0.055, sculptSubdiv);
        sculptWrapMat = makeGlossMat('#c4121f');
        sculptWrapMesh = new THREE.Mesh(sculptWrapSession.geo, sculptWrapMat);
        sculptWrapMesh.renderOrder = 6;
        shellsGroup.add(sculptWrapMesh);

        if (typeof CinemaFX !== 'undefined') {
          smokyGlassMat = CinemaFX.createSmokySunglassesMaterial(THREE, { opacity: 0.50 });
          amberBluePair = CinemaFX.createAmberBlueGlowPair(THREE, { shellOpacity: 0.44, epoxyOpacity: 0.96 });
        }
      }

      if (shotId === 'ch2-saw-cuts') {
        fixedCutMap = this._buildFreshCutMap(ns.model, 'sphere-morph', 0.0, false);
        const bladeR = 0.068;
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
            const pf = CinemaProps.computeCutPlungeFrame(THREE, ch, bladeR, 0.011, underbellyDir);
            chunks.push({
              mesh: cMesh,
              basePos: xf.pos.clone(),
              baseQuat: xf.quat.clone(),
              outDir: oDirVec,
              centroidWorld: pf.faceCenter.clone().add(new THREE.Vector3(0, liftY, 0)),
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
        const sawBlade = typeof CinemaProps !== 'undefined' ? CinemaProps.buildSawBlade(THREE, bladeR) : null;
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
        this._showProgress(`${batchTag}${shotDef.label}`, 'Sculpting 16-Node Twisted Christmas Tree…', 'Matching Finale Transition Seamlessly…', 5);
        await new Promise(r => setTimeout(r, 12));

        const treeModel = (ns.model.mode === 'spiral' && ns.model.nodes.length >= 12)
          ? ns.model
          : (typeof CinemaProps !== 'undefined' ? CinemaProps.createChristmasTreeModel() : ns.model);
        treeModel.computeGeometry();

        const treeRes = Math.min(84, Math.max(46, Math.round(resolution * 0.72)));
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
        const thIdx = (ns.model === treeModel) ? heroIdx : tHero.heroIdx;
        const thNode = treeModel.nodes[thIdx] || treeModel.nodes[0];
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
              nodeShellEntries.push({ mesh: cm, mat, baseHex, isHero: sr.nodeIdx === thIdx, idx: k });
            }
          }
        }

        scene.add(treeBuilt);
        treePack = {
          treeBuilt, treeCenter, tSize, treeHeroPos,
          treeHeroDir: (ns.model === treeModel ? underbellyDir : tHero.underbellyDir),
          nodeShellEntries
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
          ? `${avgPer.toFixed(2)}s / frame  •  ETA ${this._formatEta(etaSec)}  •  ${sculptWrapSession ? `${sculptWrapSession.vCount}v liquid wrap` : `${resolution}³`}  •  ${outW}×${outH}`
          : `Rendering silky fixed-topology morph…`;

        let captionLbl = shotDef.shortLabel;
        const frameTempObjs = [];
        const frameTempMats = [];
        const frameTempGeos = [];
        let camPose = null;

        if (shotId === 'ch0-dowel-to-truss' && dowelPack) {
          const maxDim = Math.max(dowelPack.tSize.x, dowelPack.tSize.y, dowelPack.tSize.z, 1.1);
          const wideDist = maxDim * 1.58;
          const zoomIn = this._seg(u, 0.72, 0.99);
          const az = -0.35 + u * Math.PI * 1.5;
          const dir = new THREE.Vector3(Math.sin(az), 0.18 + 0.08 * Math.sin(u * Math.PI), Math.cos(az)).normalize();
          const tgt = dowelPack.tCenter.clone().lerp(dowelPack.tHeroPos, zoomIn * 0.70);
          camPose = {
            target: tgt,
            pos: tgt.clone().addScaledVector(dir, wideDist * (1.04 - 0.58 * zoomIn))
          };

          const lumberBlend = this._seg(u, 0.42, 0.80);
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

          const showSculpted = u > 0.58;
          const ballFade = 1.0 - this._seg(u, 0.60, 0.84);
          const hubFade = this._seg(u, 0.58, 0.86);
          for (const bm of dowelPack.cBalls) {
            bm.visible = ballFade > 0.02;
            bm.scale.setScalar(0.96 + 0.36 * lumberBlend);
          }
          dowelPack.cBallMat.opacity = ballFade;
          dowelPack.cBallMat.transparent = ballFade < 0.99;

          for (const sh of dowelPack.sculptedShells) sh.visible = showSculpted;
          dowelPack.hubMat.opacity = hubFade;
          dowelPack.hubMat.transparent = hubFade < 0.99;

          captionLbl = u < 0.42 ? 'Distant Dowels & Compact Balls (<2×)' : (u < 0.82 ? 'Dowels → Mixed Dimensional Lumber' : 'Sculpted Back-Hugging Hubs');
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
          const ev = this._buildEvolvingSculptJoint(THREE, u, motionMode);
          const jModel = ev.model;
          const jP = jModel.nodes[0];
          const jHeroPos = new THREE.Vector3(jP.x, jP.y + liftY, jP.z);

          camPose = this._evalOrbitCamera(THREE, jHeroPos, ev.viewDir, u, orbitMode, 0.30);
          studioRig.update(jHeroPos, u * Math.PI * 2.0);

          const look = this._evalShowcaseLook(THREE, u, colorMode, featureRedFirst);
          const smk = look.smokedFactor || 0;
          const ba = look.blueAmberFactor || 0;
          const isTranslucentPhase = smk > 0.35 || ba > 0.35;

          // Expressive Sphere -> Sculpted -> Half-Sphere -> Sculpted exploration!
          let hubMorphVal = 0.0;
          if (sphereWrap) {
            const isSeamlessLoop = orbitMode === 'orbit360' || orbitMode === 'orbit720';
            if (u < 0.16) hubMorphVal = 1.0 - this._smoother(u / 0.16);
            else if (u >= 0.24 && u <= 0.44) hubMorphVal = 0.58 * this._bell(u, 0.24, 0.44);
            else if (isSeamlessLoop && u > 0.90) hubMorphVal = this._smoother((u - 0.90) / 0.10);
          }

          // Dramatic thickness swell (1.6mm -> 13.5mm) & sleeve telescope (26mm -> 82mm)
          let epoxyMmNow = baseEpoxyMm;
          let wallMmNow = 1.8;
          if (thicknessPulse) {
            const thickWave = 0.5 - 0.5 * Math.cos(u * Math.PI * 4.0);
            epoxyMmNow = 1.6 + 11.9 * thickWave;
            wallMmNow = 1.2 + 1.4 * thickWave;
            if (smk > 0.4) epoxyMmNow = Math.min(epoxyMmNow, 3.6);
          }

          let sleeveMmNow = baseSleeveMm;
          if (sleevePulse) {
            const sWave = 0.5 - 0.5 * Math.cos(u * Math.PI * 4.0 + 0.7);
            sleeveMmNow = 26 + 56 * sWave;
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
            hubBackTuck: 0.68,
            hubSpherePad: 0.002,
            wallThickness: wallMmNow / 1000,
            epoxyJacket: epoxyMmNow / 1000
          });
          const cutMap = new Map();
          for (const item of (cutRes.items || [])) cutMap.set(item.strut.id, item);

          if (isTranslucentPhase && typeof CinemaProps !== 'undefined' && CinemaProps.buildFingerJointGroup) {
            const fjGrp = CinemaProps.buildFingerJointGroup(THREE, jModel, {
              nodeIdx: 0,
              stubLen: 0.24,
              woodPreset: ns.state.woodPreset || 'walnut',
              woodLightness: 1.34
            });
            strutsGroup.add(fjGrp);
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
              strutsGroup.add(sMesh);
              frameTempObjs.push(sMesh);
              frameTempMats.push(sMat);
              frameTempGeos.push(sGeo);
            }
          }

          const flareMax = epoxyMmNow < 3.0 ? 0.42 : 0.64;
          const flareWave = Math.max(0.16, Math.min(flareMax, baseFlare + 0.14 * Math.sin(u * Math.PI * 4)));
          const blendR = Math.max(0.012, baseBlendMm / 1000);

          if (sculptWrapSession && sculptWrapMat) {
            const desc = ShellGenerator._buildNodeSleeves(jModel, 0, {
              wallThickness: wallMmNow / 1000,
              epoxyJacket: epoxyMmNow / 1000,
              hubFlare: flareWave,
              sleeveLen: sleeveMmNow / 1000,
              sleeveCollar: 0.003,
              blendR,
              hubMode: sphereWrap ? 'sphere-morph' : 'shell-first',
              hubMorph: hubMorphVal,
              smoothContinuous: true,
              cutItemsById: cutMap
            });
            if (i === 0 && hubMorphVal > 0.9) {
              ShrinkWrapMorph.resetToSphere(sculptWrapSession, jP, desc.hubSphereR || 0.055);
            }
            const evalFn = (x, y, z) => ShellGenerator._evalOuterSDF(x, y, z, desc, blendR);
            ShrinkWrapMorph.step(sculptWrapSession, evalFn, {
              steps: i === 0 ? 16 : 6,
              finalProj: 1,
              maxStep: 0.0026,
              tangWeight: 0.36,
              updateGeo: true
            });

            if (smk > 0.45 && smokyGlassMat) {
              sculptWrapMesh.material = smokyGlassMat;
            } else if (ba > 0.45 && amberBluePair) {
              sculptWrapMesh.material = amberBluePair.shellMat;
              const epGlowGeo = sculptWrapSession.geo.clone();
              const ePos = epGlowGeo.getAttribute('position').array;
              const eNrm = epGlowGeo.getAttribute('normal').array;
              for (let k = 0; k < ePos.length; k += 3) {
                ePos[k] -= eNrm[k] * 0.0026;
                ePos[k + 1] -= eNrm[k + 1] * 0.0026;
                ePos[k + 2] -= eNrm[k + 2] * 0.0026;
              }
              epGlowGeo.getAttribute('position').needsUpdate = true;
              const epGlowMesh = new THREE.Mesh(epGlowGeo, amberBluePair.epoxyMat);
              epGlowMesh.renderOrder = 3;
              shellsGroup.add(epGlowMesh);
              frameTempObjs.push(epGlowMesh);
              frameTempGeos.push(epGlowGeo);
            } else {
              sculptWrapMesh.material = sculptWrapMat;
              sculptWrapMat.color.copy(look.color);
              sculptWrapMat.opacity = look.opacity;
              sculptWrapMat.transparent = look.opacity < 0.99;
              sculptWrapMat.depthWrite = look.opacity >= 0.95;
              sculptWrapMat.roughness = look.roughness;
              sculptWrapMat.clearcoat = look.clearcoat;
              sculptWrapMat.clearcoatRoughness = look.clearcoatRoughness;
              sculptWrapMat.envMapIntensity = look.envMapIntensity;
            }
            sculptWrapMesh.visible = true;
          }

          captionLbl = hubMorphVal > 0.12
            ? `Sphere → Hub Wrap (${Math.round(hubMorphVal * 100)}%)`
            : (look.label || 'Pure Glossy Red');
          if (thicknessPulse) captionLbl += ` • ${epoxyMmNow.toFixed(1)}mm / Sleeve ${Math.round(sleeveMmNow)}mm`;

          this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
          await new Promise(r => setTimeout(r, 2));

          camera.position.copy(camPose.pos);
          controls.target.copy(camPose.target);
          camera.lookAt(camPose.target);
          camera.updateMatrixWorld(true);
          renderer.render(scene, camera);
          bctx.clearRect(0, 0, outW, outH);
          bctx.drawImage(glCanvas, 0, 0, outW, outH);

        } else if (shotId === 'ch2-saw-cuts' && sawPack) {
          const isolateOthers = u < 0.82;
          const returnU = this._seg(u, 0.82, 0.97);
          const othersExplode = 0.095 * (1.0 - returnU);

          const focusTip = sawPack.focusEntry
            ? heroPos.clone().addScaledVector(sawPack.focusEntry.outDir, 0.025)
            : heroPos.clone();
          const steadyDir = (sawPack.zoomDir || underbellyDir).clone().normalize();
          camPose = {
            target: focusTip.clone().lerp(heroPos, returnU),
            pos: focusTip.clone().lerp(heroPos, returnU).addScaledVector(steadyDir, 0.30 + 0.09 * returnU)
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
          const cutWinStart = 0.06, cutWinEnd = 0.80;
          const cutSlot = (cutWinEnd - cutWinStart) / focusCount;
          let activeIdx = -1, activeCutPhase = 0;

          for (let k = 0; k < focusChunks.length; k++) {
            const ch = focusChunks[k];
            const cStart = cutWinStart + k * cutSlot;
            const cEnd = cStart + cutSlot;
            const sliceAt = cStart + cutSlot * (k > 0 ? 0.68 : 0.64);

            if (u < sliceAt) {
              ch.mesh.position.copy(ch.basePos);
              ch.mesh.quaternion.copy(ch.baseQuat);
              ch.mesh.visible = true;
            } else {
              const dtDrop = (u - sliceAt) * 4.4;
              ch.mesh.position.copy(ch.basePos)
                .addScaledVector(ch.cutNormal, Math.min(0.060, dtDrop * 0.052))
                .add(new THREE.Vector3(0, -0.5 * 0.34 * dtDrop * dtDrop, 0));
              const qSpin = new THREE.Quaternion().setFromAxisAngle(ch.sweepDir, dtDrop * 2.1);
              ch.mesh.quaternion.copy(ch.baseQuat).premultiply(qSpin);
              ch.mesh.visible = dtDrop < 1.8;
            }
            if (u >= cStart && u < cEnd) { activeIdx = k; activeCutPhase = (u - cStart) / cutSlot; }
          }

          for (const ch of sawPack.bgChunks) ch.mesh.visible = false;

          if (sawPack.sawBlade) {
            if (activeIdx >= 0 && u < 0.81) {
              sawPack.sawBlade.visible = true;
              const curCh = focusChunks[activeIdx];
              if (activeIdx > 0 && activeCutPhase < 0.24) {
                // Smooth open-air parabolic arc around the free beam tip — NEVER crosses through solid wood!
                const prevExit = this._evalSawCutPose(THREE, focusChunks[activeIdx - 1], 1.0);
                const nextEntry = this._evalSawCutPose(THREE, curCh, 0.0);
                const trU = this._smoother(activeCutPhase / 0.24);
                const arc = Math.sin(trU * Math.PI);
                const clearRad = prevExit.pos.clone().add(nextEntry.pos).multiplyScalar(0.5).sub(heroPos);
                if (clearRad.lengthSq() < 1e-4) clearRad.set(0, 1, 0);
                clearRad.normalize();
                sawPack.sawBlade.position.lerpVectors(prevExit.pos, nextEntry.pos, trU)
                  .addScaledVector(clearRad, arc * 0.065)
                  .addScaledVector(curCh.outDir, -arc * 0.055);
                sawPack.sawBlade.quaternion.copy(prevExit.quat).slerp(nextEntry.quat, trU);
                captionLbl = 'Saw Arcs Through Open Air to Next Cut';
              } else {
                const cutPhase = activeIdx > 0 ? (activeCutPhase - 0.24) / 0.76 : activeCutPhase;
                const pose = this._evalSawCutPose(THREE, curCh, this._clamp01(cutPhase));
                sawPack.sawBlade.position.copy(pose.pos);
                sawPack.sawBlade.quaternion.copy(pose.quat);
                captionLbl = '68mm Blade Sweeps All the Way Through';
              }
              if (sawPack.sawBlade.userData.spinGrp) sawPack.sawBlade.userData.spinGrp.rotation.z = u * 110.0;
            } else {
              sawPack.sawBlade.visible = false;
              captionLbl = u < 0.08 ? 'Raw Square Board Isolated' : 'Mitered Tips Nest Together';
            }
          }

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
          await new Promise(r => setTimeout(r, 2));

          camera.position.copy(camPose.pos);
          controls.target.copy(camPose.target);
          camera.lookAt(camPose.target);
          camera.updateMatrixWorld(true);
          renderer.render(scene, camera);
          bctx.clearRect(0, 0, outW, outH);
          bctx.drawImage(glCanvas, 0, 0, outW, outH);

        } else if (shotId === 'ch4-dryfit-inject' && injectPack) {
          camPose = this._evalOrbitCamera(THREE, heroPos, underbellyDir, u, orbitMode === 'locked' ? 'locked' : 'arc180', closeDist * 1.24);
          const closeU = this._seg(u, 0.02, 0.22);
          const sep = 0.060 * (1.0 - closeU);
          const slideInU = this._seg(u, 0.23, 0.43);
          const stubExplode = 0.072 * (1.0 - slideInU);

          if (fixedStubPack) {
            for (let si = 0; si < fixedStubPack.stubs.length; si++) {
              const st = fixedStubPack.stubs[si];
              st.mesh.position.copy(st.basePos).addScaledVector(st.outDir, stubExplode);
              const gl = fixedStubPack.guides[si];
              if (gl) {
                if (stubExplode > 0.004) {
                  const pa = gl.geo.getAttribute('position');
                  pa.setXYZ(0, gl.origin.x, gl.origin.y, gl.origin.z);
                  pa.setXYZ(1, gl.origin.x + gl.outDir.x * stubExplode, gl.origin.y + gl.outDir.y * stubExplode, gl.origin.z + gl.outDir.z * stubExplode);
                  pa.needsUpdate = true;
                  gl.line.computeLineDistances();
                  gl.line.visible = true;
                } else {
                  gl.line.visible = false;
                }
              }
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

          const showGun = u >= 0.44 && u < 0.86;
          const injectP = this._seg(u, 0.46, 0.82);
          const cureP = this._seg(u, 0.82, 0.96);

          if (injectPack.demoPort) injectPack.demoPort.group.visible = showGun;
          if (injectPack.injector) {
            injectPack.injector.group.visible = showGun;
            if (showGun && injectPack.demoPort) {
              const approach = this._seg(u, 0.44, 0.50);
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
          if (injectPack.fillMesh) injectPack.fillMesh.visible = u >= 0.45 && cureP < 0.95;
          if (injectPack.clearMesh) injectPack.clearMesh.visible = !showHalves && cureP < 0.84;
          if (injectPack.curedMesh) {
            injectPack.curedMesh.visible = cureP > 0.04;
            injectPack.curedMat.opacity = cureP;
            injectPack.curedMat.transparent = cureP < 0.99;
            injectPack.curedMat.depthWrite = cureP >= 0.95;
          }

          captionLbl = u < 0.23
            ? '1. Two Clamshell Halves Snap Shut'
            : (u < 0.45 ? '2. Wood Beams Slide Into Sockets' : (u < 0.82 ? '3. Motorized 2K Epoxy Injection' : '4. Pure Glossy Red Cure'));
          this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
          await new Promise(r => setTimeout(r, 2));

          camera.position.copy(camPose.pos);
          controls.target.copy(camPose.target);
          camera.lookAt(camPose.target);
          camera.updateMatrixWorld(true);
          renderer.render(scene, camera);
          bctx.clearRect(0, 0, outW, outH);
          bctx.drawImage(glCanvas, 0, 0, outW, outH);

        } else if (shotId === 'ch5-xray-cutaway') {
          // Return cleanly to `underbellyDir` at u=1.0 so ch5 -> ch6 Tree Finale is 100% seamless!
          const arcWave = Math.sin(u * Math.PI);
          const azOff = (arcWave * 0.85) * (u < 0.5 ? -1 : 1);
          const camDirNow = underbellyDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), azOff).normalize();
          const distNow = closeDist * (1.04 + 0.06 * arcWave);
          camPose = {
            target: heroPos.clone(),
            pos: heroPos.clone().addScaledVector(camDirNow, distNow),
            camDir: camDirNow
          };
          const sh = getStaticShell('tight_xray', 'sphere-morph', 0.0, true);

          const wireWave = this._bell(u, 0.02, 0.48);
          const cutFrac = this._bell(u, 0.34, 0.90) * 0.64;
          const clipPlanes = [];
          if (cutFrac > 0.005) {
            const livePlaneN = camPose.camDir.clone().multiplyScalar(-1).normalize();
            const worldDepth = heroPos.dot(livePlaneN);
            const sliceOff = 0.075 * (1 - 2 * cutFrac);
            clipPlanes.push(new THREE.Plane(livePlaneN, -(worldDepth - sliceOff)));
          }

          const sCol = new THREE.Color('#0284c7').lerp(new THREE.Color('#c4121f'), this._seg(u, 0.72, 0.95));
          const shellOp = 0.46 + this._seg(u, 0.72, 0.95) * 0.54;
          const shellMat = makeGlossMat(sCol, {
            opacity: shellOp,
            isCutaway: clipPlanes.length > 0,
            clippingPlanes: clipPlanes
          });
          const epoxyMat = new MatPhys({
            color: new THREE.Color('#fbbf24'), emissive: new THREE.Color('#d97706'), emissiveIntensity: 0.65,
            roughness: 0.14, clearcoat: 0.85, envMapIntensity: 1.0,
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

          captionLbl = cutFrac > 0.04 ? `3D Section Cutaway (${Math.round(cutFrac * 100)}%)` : 'Blue X-Ray Glass + Yellow Epoxy Glow';
          this._showProgress(`${batchTag}${shotDef.label}`, `Frame ${i + 1} / ${renderCount}  •  ${captionLbl}`, subLine, (i / renderCount) * 100);
          await new Promise(r => setTimeout(r, 2));

          camera.position.copy(camPose.pos);
          controls.target.copy(camPose.target);
          camera.lookAt(camPose.target);
          camera.updateMatrixWorld(true);
          renderer.render(scene, camera);
          bctx.clearRect(0, 0, outW, outH);
          bctx.drawImage(glCanvas, 0, 0, outW, outH);

        } else if (shotId === 'ch6-christmas-tree' && treePack) {
          // Seamless start matching ch5 ending pose (`treeHeroPos`, `treeHeroDir`, `closeDist * 1.04`) and red color,
          // then smoothly ignite multi-color hubs & pull back to reveal the whole tree!
          const pullU = this._smoother(this._clamp01((u - 0.05) / 0.60));
          const colorMix = this._seg(u, 0.08, 0.42);
          for (const ne of treePack.nodeShellEntries) {
            const redC = new THREE.Color('#c4121f');
            const jewelC = new THREE.Color(ne.baseHex);
            ne.mat.color.copy(redC).lerp(jewelC, colorMix);
          }

          const treeDim = Math.max(treePack.tSize.x, treePack.tSize.y, treePack.tSize.z, 1.2);
          const wideTreeDist = treeDim * 1.48;
          const startDist = closeDist * 1.04;
          const dist = startDist * Math.pow(wideTreeDist / startDist, pullU);

          const startTgt = treePack.treeHeroPos;
          const endTgt = treePack.treeCenter.clone().add(new THREE.Vector3(0, 0.04, 0));
          const target = startTgt.clone().lerp(endTgt, Math.pow(pullU, 0.78));

          const orbitAz = Math.max(0, u - 0.06) * Math.PI * 1.45;
          const startDir = treePack.treeHeroDir.clone().normalize();
          const baseAz = Math.atan2(startDir.x, startDir.z);
          const endDir = new THREE.Vector3(Math.sin(baseAz + orbitAz), 0.16 + 0.06 * Math.sin(u * Math.PI), Math.cos(baseAz + orbitAz)).normalize();
          const camDir = startDir.clone().lerp(endDir, Math.pow(pullU, 0.45)).normalize();
          const pos = target.clone().addScaledVector(camDir, dist);
          if (pos.y < 0.08) pos.y = 0.08;
          camPose = { pos, target, camDir };

          captionLbl = u < 0.42 ? 'Pulling Back Across Twisted Structure' : 'Glossy Helical Tree · Venice Sunset';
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
        dowelPack.cBallGeo?.dispose(); dowelPack.cBallMat?.dispose(); dowelPack.hubMat?.dispose();
        if (dowelPack.treeBuilt) { scene.remove(dowelPack.treeBuilt); TrussRenderer.disposeGroup(dowelPack.treeBuilt); }
      }
      if (sculptWrapMesh) { sculptWrapMesh.parent?.remove(sculptWrapMesh); sculptWrapMesh = null; }
      if (sculptWrapSession) { sculptWrapSession.geo?.dispose(); sculptWrapSession = null; }
      if (sculptWrapMat) { sculptWrapMat.dispose(); sculptWrapMat = null; }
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

  _buildEvolvingSculptJoint(THREE, u, motionMode = 'full') {
    const P = { id: 0, x: 0, y: 0.48, z: 0 };
    const armLen = 0.44;

    const baseDirs = [
      new THREE.Vector3( 0.74, -0.34,  0.58).normalize(),
      new THREE.Vector3(-0.76, -0.28,  0.58).normalize(),
      new THREE.Vector3( 0.14,  0.70,  0.70).normalize(),
      new THREE.Vector3(-0.18,  0.56, -0.81).normalize()
    ];

    const swingDirsA = [
      new THREE.Vector3( 0.90,  0.12,  0.42).normalize(),
      new THREE.Vector3(-0.52, -0.66,  0.54).normalize(),
      new THREE.Vector3(-0.38,  0.64,  0.67).normalize(),
      new THREE.Vector3( 0.32,  0.44, -0.84).normalize()
    ];

    const swingDirsB = [
      new THREE.Vector3( 0.56, -0.58,  0.59).normalize(),
      new THREE.Vector3(-0.88,  0.18,  0.44).normalize(),
      new THREE.Vector3( 0.44,  0.68,  0.59).normalize(),
      new THREE.Vector3(-0.28,  0.34, -0.90).normalize()
    ];

    const doTwist = motionMode === 'full' || motionMode === 'twist';
    const doResize = motionMode === 'full' || motionMode === 'resize';
    const doSwing = motionMode === 'full' || motionMode === 'swing';

    // Two distinct smooth 3D angle-bend waves across the clip (starting immediately at u=0.02!)
    const swingA = doSwing ? this._bell(u, 0.02, 0.48) : 0;
    const swingB = doSwing ? this._bell(u, 0.46, 0.96) : 0;
    const rollWave = doTwist ? this._seg(u, 0.02, 0.96) : 0;
    const sizeWave = doResize ? this._bell(u, 0.06, 0.92) : 0;
    const sizeWaveB = doResize ? this._bell(u, 0.16, 0.96) : 0;

    const lerp = (a, b, t) => a + (b - a) * t;
    const curDirs = baseDirs.map((d0, idx) => {
      const v = d0.clone()
        .lerp(swingDirsA[idx], swingA * 0.95)
        .lerp(swingDirsB[idx], swingB * 0.85);
      return v.normalize();
    });

    const rolls = [
      0.20 + rollWave * Math.PI * 2.0,
      0.65 - rollWave * Math.PI * 2.0,
      0.10 + rollWave * Math.PI * 2.0,
      0.85 - rollWave * Math.PI * 2.0
    ];

    const widths = [
      lerp(0.036, 0.015, sizeWave),
      lerp(0.018, 0.042, sizeWave),
      lerp(0.008, 0.028, sizeWaveB),
      lerp(0.020, 0.036, sizeWaveB)
    ];
    const heights = [
      lerp(0.036, 0.056, sizeWave),
      lerp(0.058, 0.024, sizeWave),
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
    return { model, viewDir, rollWave, sizeWave, swingWave: Math.max(swingA, swingB) };
  }
}

globalThis.MorphCaptureStudio = MorphCaptureStudio;
if (typeof module !== 'undefined' && module.exports) module.exports = MorphCaptureStudio;