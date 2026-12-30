/**
 * DemoDirector — Real-time 7-Beat Pitch Showcase (96s) with Silky 60fps Cooperative Camera:
 *   1. Dowel & Ball   : Distant wide orbit in 18mm Dowels + Compact 32mm Balls (< 2x dowel diam)
 *                       morphing smoothly into mixed rectangular lumber & sculpted NodeShell hubs.
 *   2. Continuous Saw : Single 68mm blade sweeps ALL the way through each cut (arbor clear!),
 *                       wedge falls away, then the SAME saw glides smoothly in 3D to the next cut.
 *   3. Morph & Glass  : 60fps ShrinkWrap morph + 50% Smoky Sunglasses Glass revealing Finger-Joint
 *                       wood inside + Blue Fresnel Shell over Glowing Amber-Yellow Epoxy Core!
 *   4. Two Halves     : Clamshell halves snap shut in empty space FIRST -> wood slides into sockets.
 *   5. X-Ray & Wire   : Blue Fresnel X-Ray glass + CAD wireframe topology inspection.
 *   6. Inject & Cure  : Clear formwork + 2K Epoxy Injector Gun fills amber resin -> glossy cure.
 *   7. 🎄 Xmas Tree   : Pull-back from hero joint revealing the glowing twisted helical tree!
 */
class DemoDirector {
  static BEATS = [
    {
      id: 'bare', label: '1. Dowel → Tree', start: 0.0, end: 16.0,
      title: 'Dowel & Compact Ball → Mixed Lumber Space-Frame',
      sub: 'Starting from 18mm dowels & compact 32mm balls, morphing into rectangular walnut boards & sculpted hubs.',
      badges: ['Ball <= 2× Dowel', 'Dowel → Lumber Morph']
    },
    {
      id: 'saw', label: '2. Saw Cuts', start: 16.0, end: 34.0,
      title: 'Continuous CNC Saw Sweep & Precision Miter Fit',
      sub: '68mm blade slices all the way through each cut -> wedge drops -> saw glides to next cut without teleporting.',
      badges: ['Full-Through Cut', 'Continuous Saw Motion', 'Arbor Clear']
    },
    {
      id: 'morph', label: '3. Morph & Glass', start: 34.0, end: 60.0,
      title: 'ShrinkWrap Morph · Finger-Joints · Smoky & Blue-Amber Glass',
      sub: '60fps sphere-to-hub morph -> 50% neutral-density smoky glass over finger-joints -> blue shell + yellow glow!',
      badges: ['60fps ShrinkWrap', 'Finger-Joints Inside', '50% Smoky + Blue/Amber']
    },
    {
      id: 'halves', label: '4. Two Halves', start: 60.0, end: 71.0,
      title: 'Two Printed Halves Snap Shut → Wood Slides Into Sockets',
      sub: 'Shell halves lock shut in empty space first, then mitered timber slides along each axis into the jig.',
      badges: ['Halves First', 'Zero Collision', 'Self-Aligning Jig']
    },
    {
      id: 'xray', label: '5. X-Ray/Wire', start: 71.0, end: 80.0,
      title: 'Blue Fresnel X-Ray Glass + CAD Wireframe',
      sub: 'Inspecting the internal structural resin jacket and clean multi-layer surface topology.',
      badges: ['Fresnel X-Ray', 'CAD Wireframe']
    },
    {
      id: 'inject', label: '6. Inject/Cure', start: 80.0, end: 89.0,
      title: '2K Epoxy + Wood Dust → Glossy Cure',
      sub: 'Motorized injector pumps amber resin around every beam and kerf groove beneath the clear formwork.',
      badges: ['2K Epoxy Injector', 'Clear Formwork → Gloss']
    },
    {
      id: 'tree', label: '7. 🎄 Tree Finale', start: 89.0, end: 96.0,
      title: '🎄 NodeShells — Twisted Helical Tree Finale!',
      sub: 'Pulling gracefully back from the joint to reveal every glowing sculpted hub across the tree!',
      badges: ['16 Sculpted Hubs', 'Twisted Helical Frame', 'Space = Pause']
    }
  ];

  static TOTAL_DUR = 96.0;
  static SAW_EXPLODE_M = 0.135;

  constructor(owner) {
    this.owner = owner;
    this.active = false;
    this.playing = false;
    this.elapsed = 0;
    this._raf = null;
    this._lastTs = 0;
    this._lastBeatId = null;
    this._cancelRequested = false;

    this.recordMode = false;
    this.recordQuality = 'hd';
    this._inlineCaptureDone = false;
    this._inCaptureOrCountdown = false;
    this._inlineMorphFrames = [];
    this._inlineMorphW = 0;
    this._inlineMorphH = 0;
    this._inlineMorphCamPos = null;
    this._inlineMorphCamTgt = null;
    this._hdMorphCanvas = null;
    this._recSlateEl = null;

    this._heroNodeIdx = 0;
    this._heroPos = null;
    this._heroSphereCenter = null;
    this._heroTightCenter = null;
    this._heroSphereR = 0.045;
    this._structCenter = null;
    this._structMaxDim = 1.0;
    this._heroRadius = 0.082;
    this._frontDir = null;
    this._bellyDir = null;
    this._homeRight = null;
    this._homeUp = null;
    this._savedState = null;
    this._savedModel = null;
    this._savedCamNear = null;
    this._savedDamping = null;

    this._holdCamManual = false;
    this._isDragging = false;
    this._userWheelUntil = 0;
    this._userCustomizedCam = false;
    this._beatGlide = null;
    this._finaleFromPos = null;
    this._finaleFromTgt = null;
    this._autoWobbleStarted = false;
    this.overrides = {};

    this._dowelMorphGroup = null;
    this._dowelStrutItems = [];
    this._compactBalls = [];
    this._compactBallMat = null;

    this._sawGroup = null;
    this._sawBlade = null;
    this._sawBeamEntries = [];
    this._sawFocusEntry = null;
    this._sawBgChunks = [];
    this._sawZoomDir = null;

    this._clamshellGroup = null;
    this._clamshellA = null;
    this._clamshellB = null;
    this._clamshellPlaneA = null;
    this._clamshellPlaneB = null;
    this._clamshellSplitN = null;
    this._clamshellMatA = null;
    this._clamshellMatB = null;

    this._morphLiveMesh = null;
    this._morphLiveGeo = null;
    this._morphLiveMat = null;
    this._morphKeyframes = [];
    this._morphSmokyMat = null;
    this._morphAmberBluePair = null;
    this._morphEpoxyPreviewMesh = null;
    this._fingerGroup = null;

    this._otherShellEntries = [];
    this._treePlasmaEntries = [];
    this._treeLights = [];
    this._heroStubMeshes = [];
    this._heroGuideLines = [];
    this._showcaseMats = {};
    this._heroWireMesh = null;
    this._epoxyWireMesh = null;
    this._clearShellMesh = null;
    this._risingEpoxyMesh = null;
    this._fillUniforms = null;
    this._fillBounds = { minD: -0.004, maxD: 0.16 };
    this._demoPort = null;
    this._injector = null;
    this._portAnchor = null;
    this._portDir = null;
    this._cleanupInputs = [];

    this._hud = null;
    this._loaderEl = null;
    this._loaderTxt = null;
    this._titleEl = null;
    this._subEl = null;
    this._badgesEl = null;
    this._progEl = null;
    this._stateDot = null;
    this._bigPauseBtn = null;
    this._replayBtn = null;
    this._camChip = null;
    this._playBtn = null;
    this._holdBtn = null;
    this._recenterBtn = null;
    this._beatBtns = {};
    this._layerBtns = {};
    this._wobbleBtn = null;
    this._spinBtn = null;
  }

  _clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  _smooth(v) { const u = this._clamp01(v); return u * u * (3 - 2 * u); }
  _smoother(v) { const u = this._clamp01(v); return u * u * u * (u * (u * 6 - 15) + 10); }
  _seg(u, a, b) { return this._smoother((u - a) / Math.max(1e-5, b - a)); }

  _getCloseHeroDist(scaleMul = 1.0) {
    const fovRad = ((this.owner.app?.camera?.fov || 50) * Math.PI) / 180;
    const hR = Math.max(0.058, Math.min(0.095, this._heroRadius));
    const dist = (hR / Math.tan(fovRad * 0.5)) * 1.42 * scaleMul;
    return Math.max(0.24, Math.min(0.32, dist));
  }

  _pickHeroFrontNode() {
    const model = this.owner.model;
    const THREE = this.owner.app.THREE;
    const grp = this.owner.rootGroup;
    const liftY = grp?.userData?.groundOffsetY || 0;
    const shList = grp?.userData?.shellResults || [];

    if (!model || !model.nodes.length) {
      return {
        heroIdx: 0, heroPos: new THREE.Vector3(), heroSphereCenter: new THREE.Vector3(),
        structCenter: new THREE.Vector3(),
        frontDir: new THREE.Vector3(0.32, 0.16, 0.93).normalize(),
        bellyDir: new THREE.Vector3(0.42, -0.26, 0.87).normalize()
      };
    }

    const sc = new THREE.Vector3();
    let minY = Infinity, maxY = -Infinity;
    for (const n of model.nodes) {
      const wy = n.y + liftY;
      sc.add(new THREE.Vector3(n.x, wy, n.z));
      if (wy < minY) minY = wy;
      if (wy > maxY) maxY = wy;
    }
    sc.divideScalar(model.nodes.length);
    const heightSpan = Math.max(0.2, maxY - minY);

    let best = null;
    let bestScore = -Infinity;

    for (let i = 0; i < model.nodes.length; i++) {
      const inc = model.nodeStruts[i] || [];
      if (inc.length < 3) continue;
      const n = model.nodes[i];
      const sphereCenter = new THREE.Vector3(n.x, n.y + liftY, n.z);
      const relH = (sphereCenter.y - minY) / heightSpan;
      if (model.mode !== 'single' && sphereCenter.y < 0.22 && maxY > 0.45) continue;

      const rad = new THREE.Vector3(sphereCenter.x - sc.x, 0, sphereCenter.z - sc.z);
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

      let bestDirForNode = null;
      let bestDirScore = -Infinity;
      for (const yVal of [-0.36, -0.25, -0.14]) {
        const horizR = Math.sqrt(Math.max(0.01, 1 - yVal * yVal));
        for (let ai = 0; ai < 16; ai++) {
          const az = (ai / 16) * Math.PI * 2;
          const cand = new THREE.Vector3(Math.cos(az) * horizR, yVal, Math.sin(az) * horizR).normalize();
          if (sphereCenter.y + cand.y * 0.28 < 0.06) continue;

          let minAng = Infinity;
          for (const d of dirs) {
            const ang = Math.acos(Math.max(-1, Math.min(1, cand.dot(d))));
            if (ang < minAng) minAng = ang;
          }
          if (minAng < 0.36) continue;
          const outDot = cand.dot(radDir);
          if (model.mode !== 'single' && outDot < -0.18) continue;

          const dScore = cand.dot(avgDir) * 2.5
            + (1.0 - Math.abs(yVal - (-0.24)) * 2.2) * 0.9
            + Math.min(minAng, 0.85) * 1.4
            + (model.mode === 'single' ? 0.5 : Math.min(0.8, outDot + 0.35) * 1.25);
          if (dScore > bestDirScore) { bestDirScore = dScore; bestDirForNode = cand; }
        }
      }
      if (!bestDirForNode) continue;

      const heightScore = model.mode === 'single' ? 1.0 : (1.2 - Math.abs(relH - 0.56) * 1.8);
      const mixBonus = (hasSlender && hasHeavy) ? 1.35 : (hasSlender ? 0.55 : 0);
      const totalScore = bestDirScore + radLen * 1.8 + coneLen * 1.1 + heightScore + mixBonus + Math.min(inc.length, 6) * 0.45;

      if (totalScore > bestScore) {
        bestScore = totalScore;
        const sh = shList.find(s => s.nodeIdx === i);
        const visualCenter = sphereCenter.clone();
        if (sh?.shellGeo) {
          sh.shellGeo.computeBoundingBox();
          const c = new THREE.Vector3();
          sh.shellGeo.boundingBox.getCenter(c);
          visualCenter.set(c.x, c.y + liftY, c.z);
        }
        const horizBelly = new THREE.Vector3(bestDirForNode.x, 0, bestDirForNode.z);
        const wideHoriz = horizBelly.lengthSq() > 0.04
          ? horizBelly.normalize().lerp(radDir, 0.25).normalize()
          : radDir.clone();
        const frontDir = new THREE.Vector3(wideHoriz.x, 0.16, wideHoriz.z).normalize();

        best = {
          heroIdx: i, heroPos: visualCenter, heroSphereCenter: sphereCenter,
          structCenter: sc, frontDir, bellyDir: bestDirForNode
        };
      }
    }

    if (best) return best;
    const n0 = model.nodes[0];
    const p0 = new THREE.Vector3(n0.x, n0.y + liftY, n0.z);
    return {
      heroIdx: 0, heroPos: p0.clone(), heroSphereCenter: p0.clone(), structCenter: sc,
      frontDir: new THREE.Vector3(0.30, 0.16, 0.94).normalize(),
      bellyDir: new THREE.Vector3(0.42, -0.25, 0.87).normalize()
    };
  }

  _buildCameraBasis(dir) {
    const THREE = this.owner.app.THREE;
    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(worldUp, dir);
    if (right.lengthSq() < 0.02) right.set(1, 0, 0);
    right.normalize();
    this._homeRight = right;
    this._homeUp = new THREE.Vector3().crossVectors(dir, right).normalize();
  }

  _getMorphEpoxy() {
    return Math.max(0.0065, (this.owner.state.epoxyJacketMm || 7.5) / 1000);
  }

  _buildDowelBallMorphRig() {
    const ns = this.owner;
    const THREE = ns.app.THREE;
    const grp = ns.rootGroup;
    const liftY = grp?.userData?.groundOffsetY || 0;
    if (!grp || typeof CinemaProps === 'undefined') return;

    this._dowelMorphGroup = new THREE.Group();
    this._dowelMorphGroup.name = 'DemoDowelBallGroup';
    this._dowelMorphGroup.visible = false;
    grp.add(this._dowelMorphGroup);

    this._dowelStrutItems = [];
    for (const s of ns.model.struts) {
      const pA = ns.model.nodes[s.a], pB = ns.model.nodes[s.b];
      const midX = (s.startPt.x + s.endPt.x) * 0.5;
      const midY = (s.startPt.y + s.endPt.y) * 0.5;
      const midZ = (s.startPt.z + s.endPt.z) * 0.5;
      const uz = s.frame.uz;
      const zNodeA = (pA.x - midX) * uz.x + (pA.y - midY) * uz.y + (pA.z - midZ) * uz.z;
      const zNodeB = (pB.x - midX) * uz.x + (pB.y - midY) * uz.y + (pB.z - midZ) * uz.z;
      const zLo = Math.min(zNodeA, zNodeB);
      const zHi = Math.max(zNodeA, zNodeB);

      const dowelGeo = CinemaProps.buildSuperellipseStrutGeo(THREE, s, 1.0, zLo, zHi);
      const boardGeo = CinemaProps.buildSuperellipseStrutGeo(THREE, s, 0.0, zLo - 0.004, zHi + 0.004);
      const dPos = new Float32Array(dowelGeo.getAttribute('position').array);
      const dNrm = new Float32Array(dowelGeo.getAttribute('normal').array);
      const bPos = new Float32Array(boardGeo.getAttribute('position').array);
      const bNrm = new Float32Array(boardGeo.getAttribute('normal').array);
      const morphGeo = dowelGeo.clone();
      dowelGeo.dispose();
      boardGeo.dispose();

      const seed = [((s.id * 1.73 + 0.41) % 7.3), ((s.id * 2.39 + 0.83) % 5.9), ((s.id * 0.97 + 0.27) % 6.1)];
      const mat = typeof WoodMaterial3D !== 'undefined'
        ? WoodMaterial3D.create(THREE, { preset: ns.state.woodPreset || 'walnut', profileId: s.profileId, grainAxis: 'z', scaleRef: 0.12, boardSeed: seed, lightness: ns.state.woodLightness || 1.25 })
        : new THREE.MeshStandardMaterial({ color: 0xa67642, roughness: 0.62 });

      const xf = TrussRenderer._strutTransform(THREE, s, null);
      const m = new THREE.Mesh(morphGeo, mat);
      m.position.set(xf.pos.x, xf.pos.y + liftY, xf.pos.z);
      m.quaternion.copy(xf.quat);
      m.castShadow = true; m.raycast = () => {};
      this._dowelMorphGroup.add(m);
      this._dowelStrutItems.push({ mesh: m, geo: morphGeo, mat, dPos, dNrm, bPos, bNrm });
    }

    this._compactBallMat = typeof CinemaFX !== 'undefined' && CinemaFX.createRichGlossMaterial
      ? CinemaFX.createRichGlossMaterial(THREE, { color: '#c4121f' })
      : new THREE.MeshStandardMaterial({ color: 0xc4121f, roughness: 0.18 });
    const ballGeo = new THREE.SphereGeometry(0.0165, 22, 16);
    this._compactBalls = [];
    for (let ni = 0; ni < ns.model.nodes.length; ni++) {
      if ((ns.model.nodeStruts[ni]?.length || 0) < 2) continue;
      const n = ns.model.nodes[ni];
      const bm = new THREE.Mesh(ballGeo, this._compactBallMat);
      bm.position.set(n.x, n.y + liftY, n.z);
      bm.castShadow = true; bm.raycast = () => {};
      this._dowelMorphGroup.add(bm);
      this._compactBalls.push(bm);
    }
  }
  _buildSawCutProps(heroIdx) {
    const ns = this.owner;
    const THREE = ns.app.THREE;
    const grp = ns.rootGroup;
    const liftY = grp?.userData?.groundOffsetY || 0;
    if (!grp || typeof CinemaProps === 'undefined' || typeof StrutCutter === 'undefined') return;

    this._sawGroup = new THREE.Group();
    this._sawGroup.name = 'DemoSawCutGroup';
    this._sawGroup.visible = false;
    grp.add(this._sawGroup);

    const bladeR = 0.068;
    const P = ns.model.nodes[heroIdx];
    const inc = ns.model.nodeStruts[heroIdx] || [];
    const stubLen = 0.22;
    this._sawBeamEntries = [];
    this._sawFocusEntry = null;
    this._sawBgChunks = [];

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
        epoxyJacket: this._getMorphEpoxy()
      });

      const split = CinemaProps.splitStrutWithSawPlanes(s, P, entry.end, stubUncut, planes);
      const xf = TrussRenderer._strutTransform(THREE, s, null);
      const basePos = new THREE.Vector3(xf.pos.x, xf.pos.y + liftY, xf.pos.z);
      const seed = [((s.id * 1.73 + 0.41) % 7.3), ((s.id * 2.39 + 0.83) % 5.9), ((s.id * 0.97 + 0.27) % 6.1)];

      const mkWood = () => (typeof WoodMaterial3D !== 'undefined')
        ? WoodMaterial3D.create(THREE, { preset: ns.state.woodPreset || 'walnut', profileId: s.profileId, grainAxis: 'z', scaleRef: 0.12, boardSeed: seed, lightness: ns.state.woodLightness || 1.25 })
        : new THREE.MeshStandardMaterial({ color: 0xa67642, roughness: 0.62 });

      const keptGeo = StrutCutter.polyhedronToBufferGeometry(THREE, split.keptPoly, s);
      const keptMesh = new THREE.Mesh(keptGeo, mkWood());
      keptMesh.position.copy(basePos);
      keptMesh.quaternion.copy(xf.quat);
      keptMesh.castShadow = true; keptMesh.raycast = () => {};
      this._sawGroup.add(keptMesh);

      const chunks = [];
      for (const ch of split.chunks) {
        const cGeo = StrutCutter.polyhedronToBufferGeometry(THREE, ch.poly, s);
        const cMesh = new THREE.Mesh(cGeo, mkWood());
        cMesh.position.copy(basePos);
        cMesh.quaternion.copy(xf.quat);
        cMesh.castShadow = true; cMesh.raycast = () => {};
        this._sawGroup.add(cMesh);

        const nVec = new THREE.Vector3(ch.normal.x, ch.normal.y, ch.normal.z).normalize();
        const tang = new THREE.Vector3().crossVectors(nVec, new THREE.Vector3(0, 1, 0));
        if (tang.lengthSq() < 0.02) tang.set(1, 0, 0);
        tang.normalize();

        const pf = CinemaProps.computeCutPlungeFrame(THREE, ch, bladeR, 0.011, this._bellyDir);
        chunks.push({
          mesh: cMesh,
          basePos: basePos.clone(),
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

      this._sawBeamEntries.push({ strut: s, outDir: oDirVec, keptMesh, basePos, chunks });
    }

    let bestScore = -Infinity;
    for (const be of this._sawBeamEntries) {
      if (!be.chunks.length) continue;
      const viewDot = this._bellyDir ? Math.abs(be.outDir.dot(this._bellyDir)) : 0.5;
      const score = be.chunks.length * 3.5 + (1.0 - viewDot) * 1.2 + (be.strut.w + be.strut.h) * 8;
      if (score > bestScore) { bestScore = score; this._sawFocusEntry = be; }
    }
    if (!this._sawFocusEntry && this._sawBeamEntries.length) this._sawFocusEntry = this._sawBeamEntries[0];

    for (const be of this._sawBeamEntries) {
      if (be !== this._sawFocusEntry) {
        for (const ch of be.chunks) this._sawBgChunks.push(ch);
      }
    }

    if (this._sawFocusEntry) {
      const fDir = this._sawFocusEntry.outDir;
      const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), fDir);
      if (side.lengthSq() < 0.02) side.set(1, 0, 0);
      side.normalize();
      const bDir = this._bellyDir || new THREE.Vector3(0.4, -0.25, 0.88).normalize();
      if (side.dot(bDir) < 0) side.negate();
      this._sawZoomDir = bDir.clone().lerp(side, 0.45).normalize();
    }

    this._sawBlade = CinemaProps.buildSawBlade(THREE, bladeR);
    this._sawBlade.visible = false;
    this._sawGroup.add(this._sawBlade);
  }

  _evalSawCutPose(THREE, ch, localPhase) {
    const pDir = ch.plungeDir || ch.sweepDir;
    const sTan = ch.sweepTan || ch.sweepDir;
    const waitD = ch.waitDist || 0.115;
    const cutD = ch.cutCenterDist || 0.036;
    const sweepAmp = Math.min(0.022, (ch.halfCross || 0.014) * 0.65);

    const pos = ch.centroidWorld.clone().addScaledVector(ch.cutNormal, 0.0012);
    if (localPhase < 0.68) {
      const pU = this._smoother(localPhase / 0.68);
      const dist = waitD * 0.88 + (cutD - waitD * 0.88) * Math.sin(pU * Math.PI * 0.52);
      const tanOff = (-1 + 2 * pU) * sweepAmp;
      pos.addScaledVector(pDir, dist).addScaledVector(sTan, tanOff);
    } else {
      // Retract WELL CLEAR outside the wood before arcing to next cut!
      const rU = this._smoother((localPhase - 0.68) / 0.32);
      const dist = cutD + (waitD * 0.96 - cutD) * rU;
      pos.addScaledVector(pDir, dist).addScaledVector(sTan, sweepAmp * (1 - rU * 0.4));
    }
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), ch.cutNormal);
    return { pos, quat };
  }
  _buildClamshellHalves(heroIdx) {
    const ns = this.owner;
    const THREE = ns.app.THREE;
    const grp = ns.rootGroup;
    const liftY = grp?.userData?.groundOffsetY || 0;
    const shRes = (grp?.userData?.shellResults || []).find(s => s.nodeIdx === heroIdx);
    if (!grp || !shRes?.shellGeo) return;

    this._clamshellGroup = new THREE.Group();
    this._clamshellGroup.name = 'DemoClamshellHalves';
    this._clamshellGroup.visible = false;
    grp.add(this._clamshellGroup);

    const splitN = (this._homeRight || new THREE.Vector3(1, 0, 0)).clone().normalize();
    this._clamshellSplitN = splitN;
    this._clamshellPlaneA = new THREE.Plane(splitN.clone().negate(), 0);
    this._clamshellPlaneB = new THREE.Plane(splitN.clone(), 0);

    const makeHalfMat = (hex, plane) => (typeof CinemaFX !== 'undefined'
      ? CinemaFX.createCandyGelMaterial(THREE, { color: hex, opacity: 0.74, glow: 0.78, isCutaway: true, clippingPlanes: [plane] })
      : TrussRenderer._makeShellMaterial(THREE, { shellFinish: 'gem', shellColor: hex, shellOpacity: 0.74, isCutaway: true, clippingPlanes: [plane] }));

    this._clamshellMatA = makeHalfMat('#e11d48', this._clamshellPlaneA);
    this._clamshellMatB = makeHalfMat('#be123c', this._clamshellPlaneB);

    this._clamshellA = new THREE.Mesh(shRes.shellGeo, this._clamshellMatA);
    this._clamshellB = new THREE.Mesh(shRes.shellGeo, this._clamshellMatB);
    this._clamshellA.position.y = liftY;
    this._clamshellB.position.y = liftY;
    this._clamshellA.renderOrder = 6;
    this._clamshellB.renderOrder = 6;
    this._clamshellA.raycast = () => {};
    this._clamshellB.raycast = () => {};

    this._clamshellGroup.add(this._clamshellA, this._clamshellB);
  }

  _computeBestPortPlacement(nodeIdx) {
    const THREE = this.owner.app.THREE;
    const model = this.owner.model;
    const safeIdx = (nodeIdx !== undefined && model.nodes[nodeIdx]) ? nodeIdx : 0;
    const P = model.nodes[safeIdx] || { x: 0, y: 0, z: 0 };
    const liftY = this.owner.rootGroup?.userData?.groundOffsetY || 0;
    const inc = model.nodeStruts[safeIdx] || [];
    const dirs = inc.map(e => new THREE.Vector3(e.outDir.x, e.outDir.y, e.outDir.z).normalize());
    const viewDir = this._bellyDir || this._frontDir || new THREE.Vector3(0.3, -0.2, 0.9).normalize();
    const sideRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), viewDir);
    if (sideRight.lengthSq() < 0.02) sideRight.set(1, 0, 0);
    sideRight.normalize();

    let bestDir = sideRight.clone(), bestScore = -Infinity;
    for (let iy = 0; iy < 7; iy++) {
      const el = -0.95 + iy * 0.26;
      for (let ix = 0; ix < 16; ix++) {
        const az = (ix / 16) * Math.PI * 2;
        const cand = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
        let minAng = Infinity;
        for (const d of dirs) minAng = Math.min(minAng, Math.acos(Math.max(-1, Math.min(1, cand.dot(d)))));
        const score = minAng * 1.9 + (1 - Math.abs(cand.dot(viewDir) - 0.16)) * 0.72 + cand.dot(sideRight) * 0.55;
        if (score > bestScore) { bestScore = score; bestDir = cand; }
      }
    }

    const shRes = (this.owner.rootGroup?.userData?.shellResults || []).find(s => s.nodeIdx === safeIdx);
    let rSurf = 0.036;
    if (shRes && typeof shRes.evalOuterFn === 'function') {
      let lo = 0.010, hi = 0.12;
      for (let it = 0; it < 14; it++) {
        const mid = (lo + hi) * 0.5;
        if (shRes.evalOuterFn(P.x + bestDir.x * mid, P.y + bestDir.y * mid, P.z + bestDir.z * mid) < 0) lo = mid;
        else hi = mid;
      }
      rSurf = Math.max(0.016, lo - 0.001);
    }
    const pos = new THREE.Vector3(P.x, P.y + liftY, P.z).addScaledVector(bestDir, rSurf);
    return { pos, dir: bestDir };
  }

  _buildHeroBluntStubs(heroIdx) {
    const ns = this.owner;
    const THREE = ns.app.THREE;
    const grp = ns.rootGroup;
    const strutsGroup = grp?.userData?.strutsGroup;
    if (!strutsGroup || typeof StrutCutter === 'undefined') return;

    const nodePt = ns.model.nodes[heroIdx];
    const inc = ns.model.nodeStruts[heroIdx] || [];
    const cutItemsById = grp.userData.cutItemsById;
    const stubLen = Math.max(0.145, (ns.state.sleeveLenMm / 1000) + 0.068);
    this._heroStubMeshes = [];
    this._heroGuideLines = [];

    const guideMat = new THREE.LineDashedMaterial({ color: 0xfbbf24, dashSize: 0.007, gapSize: 0.0045, transparent: true, opacity: 0.82 });

    for (const entry of inc) {
      const s = entry.strut;
      const outDir = entry.outDir;
      const basePoly = cutItemsById?.get(s.id)?.jointPoly || StrutCutter.createStrutBoxPolyhedron(s);
      const planeOff = (nodePt.x * outDir.x + nodePt.y * outDir.y + nodePt.z * outDir.z) + stubLen;
      const stubPoly = StrutCutter.clipPolyhedron(basePoly, outDir, planeOff, { isCut: false, tag: 'stubCap' });
      if (!stubPoly || stubPoly.length < 4) continue;

      const geo = StrutCutter.polyhedronToBufferGeometry(THREE, stubPoly, s);
      const seed = [((s.id * 1.73 + 0.41) % 7.3), ((s.id * 2.39 + 0.83) % 5.9), ((s.id * 0.97 + 0.27) % 6.1)];
      const mat = (typeof WoodMaterial3D !== 'undefined')
        ? WoodMaterial3D.create(THREE, { preset: ns.state.woodPreset || 'walnut', profileId: s.profileId, grainAxis: 'z', scaleRef: 0.12, boardSeed: seed, lightness: ns.state.woodLightness || 1.25 })
        : new THREE.MeshStandardMaterial({ color: 0xa67642, roughness: 0.62 });

      const xfBase = TrussRenderer._strutTransform(THREE, s, null);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(xfBase.pos);
      mesh.quaternion.copy(xfBase.quat);
      mesh.visible = false;
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.raycast = () => {};

      let wire = null;
      if (typeof VisualModes !== 'undefined') {
        wire = VisualModes.createWireOverlay(THREE, geo, { color: '#4ade80', opacity: 0.78, renderOrder: 12 });
        wire.visible = false;
        mesh.add(wire);
      }

      const oDir = new THREE.Vector3(outDir.x, outDir.y, outDir.z).normalize();
      const gOrigin = new THREE.Vector3(nodePt.x, nodePt.y, nodePt.z);
      const gGeo = new THREE.BufferGeometry().setFromPoints([gOrigin.clone(), gOrigin.clone().addScaledVector(oDir, 0.05)]);
      const guideLine = new THREE.Line(gGeo, guideMat);
      guideLine.visible = false;
      guideLine.raycast = () => {};
      strutsGroup.add(guideLine);
      this._heroGuideLines.push({ line: guideLine, geo: gGeo, mat: guideMat, origin: gOrigin, outDir: oDir });

      strutsGroup.add(mesh);
      this._heroStubMeshes.push({ mesh, geo, mat, wire, basePos: xfBase.pos.clone(), outDir: oDir });
    }
  }

  _buildShowcaseMaterials() {
    const THREE = this.owner.app.THREE;
    this._showcaseMats = { gem: this.owner.rootGroup?.userData?.shellMat || null };
    if (typeof VisualModes === 'undefined') return;
    this._showcaseMats.ghost = VisualModes.makeShellMaterial(THREE, 'ghost', { shellOpacity: 0.20 });
    this._showcaseMats.xray = VisualModes.makeShellMaterial(THREE, 'xray-glass', { shellOpacity: 0.42 });
    const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    this._showcaseMats.amberGlowEpoxy = new MatPhys({
      color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.72,
      roughness: 0.12, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.06
    });
  }

  _setupChristmasTreeLights(heroIdx) {
    this._otherShellEntries = [];
    this._treePlasmaEntries = [];
    this._treeLights = [];

    const ns = this.owner;
    const THREE = ns.app.THREE;
    const grp = ns.rootGroup;
    const shellsGroup = grp?.userData?.shellsGroup;
    if (!shellsGroup) return;

    const palette = typeof CinemaProps !== 'undefined'
      ? CinemaProps.TREE_COLORS
      : ['#e11d48', '#10b981', '#06b6d4', '#f94d16', '#9333ea', '#2563eb'];

    let minNY = Infinity, maxNY = -Infinity;
    for (const n of ns.model.nodes) { if (n.y < minNY) minNY = n.y; if (n.y > maxNY) maxNY = n.y; }
    const lastIdx = ns.model.nodes.length - 1;

    let idxCounter = 0;
    shellsGroup.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name.startsWith('NodeShell_')) {
        const isHero = (o.name === `NodeShell_${heroIdx}` || o.name.startsWith(`NodeShell_${heroIdx}_`));
        const nodeNum = parseInt(o.name.replace('NodeShell_', '').split('_')[0], 10) || 0;
        const nPt = ns.model.nodes[nodeNum] || { y: 0.5 };
        const hNorm = (nPt.y - minNY) / Math.max(0.1, maxNY - minNY);
        const isFinial = nodeNum === lastIdx;
        const baseHex = isFinial ? '#f94d16' : palette[idxCounter % palette.length];
        idxCounter++;

        const cMat = typeof CinemaFX !== 'undefined'
          ? CinemaFX.createCandyGelMaterial(THREE, { color: baseHex, opacity: 0.78, glow: 0.82 })
          : TrussRenderer._makeShellMaterial(THREE, { shellFinish: 'gem', shellColor: baseHex, shellOpacity: 0.78 });

        this._otherShellEntries.push({ obj: o, origMat: o.material, mat: cMat, baseHex, hNorm, isFinial, idx: idxCounter, isHero });
        if (!isHero) o.material = cMat;
      } else if (o.name.startsWith('EpoxyCore_')) {
        const nodeNum = parseInt(o.name.replace('EpoxyCore_', ''), 10) || 0;
        const nPt = ns.model.nodes[nodeNum] || { y: 0.5 };
        const hNorm = (nPt.y - minNY) / Math.max(0.1, maxNY - minNY);
        const isFinial = nodeNum === lastIdx;
        const isHero = nodeNum === heroIdx;
        if (typeof CinemaFX !== 'undefined') {
          const pMat = CinemaFX.createPlasmaFlameMaterial(THREE, { time: nodeNum * 0.6, intensity: 1.25, nixieMix: isFinial ? 1.0 : 0.25 });
          this._treePlasmaEntries.push({ obj: o, origMat: o.material, mat: pMat, hNorm, isFinial, isHero, idx: nodeNum });
        }
      }
    });

    const sc = this._structCenter || new THREE.Vector3(0, 0.7, 0);
    const l1 = new THREE.PointLight(0xe11d48, 0, 2.5, 1.4);
    l1.position.set(sc.x + 0.35, sc.y - 0.18, sc.z + 0.35);
    const l2 = new THREE.PointLight(0x06b6d4, 0, 2.5, 1.4);
    l2.position.set(sc.x - 0.35, sc.y + 0.16, sc.z + 0.32);
    const l3 = new THREE.PointLight(0xff3d00, 0, 2.4, 1.4);
    l3.position.set(sc.x, sc.y + this._structMaxDim * 0.42, sc.z);
    for (const tl of [l1, l2, l3]) ns.app.scene.add(tl);
    this._treeLights = [l1, l2, l3];
  }

  async _bakeHeroMorphSequence(heroIdx) {
    const ns = this.owner;
    const THREE = ns.app.THREE;
    const grp = ns.rootGroup;
    const shellsGroup = grp?.userData?.shellsGroup;
    if (!shellsGroup || typeof ShellGenerator === 'undefined') return;

    const cutMap = grp.userData.cutItemsById || null;
    const morphEpoxy = this._getMorphEpoxy();
    const P = ns.model.nodes[heroIdx] || ns.model.nodes[0];

    const makeGlossRed = () => (
      typeof CinemaFX !== 'undefined' && CinemaFX.createRichGlossMaterial
        ? CinemaFX.createRichGlossMaterial(THREE, { color: '#c4121f' })
        : new (THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial)({
            color: 0xc4121f, roughness: 0.14, metalness: 0.0,
            clearcoat: 0.65, clearcoatRoughness: 0.09, envMapIntensity: 1.05
          })
    );

    if (typeof ShrinkWrapMorph !== 'undefined') {
      const keyCount = 24;
      const initDesc = ShellGenerator._buildNodeSleeves(ns.model, heroIdx, {
        wallThickness: ns.state.wallThicknessMm / 1000,
        epoxyJacket: morphEpoxy,
        hubFlare: ns.state.hubFlare,
        sleeveLen: ns.state.sleeveLenMm / 1000,
        sleeveCollar: ns.state.sleeveCollarMm / 1000,
        blendR: Math.max(13, ns.state.blendRMm) / 1000,
        hubMode: 'sphere-morph',
        hubMorph: 1.0,
        smoothContinuous: true,
        hubBackTuck: ns.state.hubBackTuck,
        hubSpherePad: ns.state.hubSpherePadMm / 1000,
        cutItemsById: ns.state.cutEnabled ? cutMap : null
      });
      const session = ShrinkWrapMorph.createSession(THREE, P, initDesc.hubSphereR || 0.052, 5);
      const mat = makeGlossRed();
      const mesh = new THREE.Mesh(session.geo, mat);
      mesh.renderOrder = 6; mesh.visible = false; mesh.raycast = () => {};
      shellsGroup.add(mesh);

      this._morphLiveMesh = mesh;
      this._morphLiveGeo = session.geo;
      this._morphLiveMat = mat;
      this._morphKeyframes = [];

      // Also build 50% Smoky Sunglasses Glass material, Blue-Shell + Yellow-Glow pair, and Finger-Joints!
      if (typeof CinemaFX !== 'undefined') {
        this._morphSmokyMat = CinemaFX.createSmokySunglassesMaterial(THREE, { opacity: 0.50 });
        this._morphAmberBluePair = CinemaFX.createAmberBlueGlowPair(THREE, { shellOpacity: 0.44, epoxyOpacity: 0.96 });
      }
      const shRes = (grp.userData.shellResults || []).find(s => s.nodeIdx === heroIdx);
      if (shRes?.epoxyGeo && this._morphAmberBluePair) {
        this._morphEpoxyPreviewMesh = new THREE.Mesh(shRes.epoxyGeo, this._morphAmberBluePair.epoxyMat);
        this._morphEpoxyPreviewMesh.renderOrder = 3;
        this._morphEpoxyPreviewMesh.visible = false;
        this._morphEpoxyPreviewMesh.raycast = () => {};
        shellsGroup.add(this._morphEpoxyPreviewMesh);
      }
      if (typeof CinemaProps !== 'undefined' && CinemaProps.buildFingerJointGroup) {
        this._fingerGroup = CinemaProps.buildFingerJointGroup(THREE, ns.model, {
          nodeIdx: heroIdx,
          stubLen: Math.max(0.15, (ns.state.sleeveLenMm / 1000) + 0.07),
          woodPreset: ns.state.woodPreset || 'walnut',
          woodLightness: 1.32
        });
        this._fingerGroup.position.y = grp.userData?.groundOffsetY || 0;
        this._fingerGroup.visible = false;
        grp.add(this._fingerGroup);
      }

      for (let i = 0; i < keyCount; i++) {
        if (this._cancelRequested) break;
        const u = keyCount > 1 ? i / (keyCount - 1) : 0;
        const m = u < 0.62 ? (1.0 - this._smoother(u / 0.62)) : 0.0;
        const sleeveWave = u > 0.50 ? Math.sin(((u - 0.50) / 0.50) * Math.PI) : 0.0;
        const blendR = (Math.max(13, ns.state.blendRMm) + sleeveWave * 4) / 1000;

        if (i % 6 === 0 || i === keyCount - 1) {
          this._showLoader(`Computing Silky Morph Keyframe ${i + 1} / ${keyCount}…`);
          await new Promise(r => setTimeout(r, 0));
        }

        const desc = ShellGenerator._buildNodeSleeves(ns.model, heroIdx, {
          wallThickness: ns.state.wallThicknessMm / 1000,
          epoxyJacket: morphEpoxy,
          hubFlare: Math.min(0.72, ns.state.hubFlare + sleeveWave * 0.24),
          sleeveLen: (ns.state.sleeveLenMm + sleeveWave * 20) / 1000,
          sleeveCollar: ns.state.sleeveCollarMm / 1000,
          blendR,
          hubMode: 'sphere-morph',
          hubMorph: m,
          smoothContinuous: true,
          hubBackTuck: ns.state.hubBackTuck,
          hubSpherePad: ns.state.hubSpherePadMm / 1000,
          cutItemsById: ns.state.cutEnabled ? cutMap : null
        });

        const evalFn = (x, y, z) => ShellGenerator._evalOuterSDF(x, y, z, desc, blendR);
        ShrinkWrapMorph.step(session, evalFn, {
          steps: i === 0 ? 12 : 10,
          finalProj: 1,
          maxStep: 0.0024,
          tangWeight: 0.36,
          updateGeo: false
        });

        this._morphKeyframes.push({
          u,
          pos: new Float32Array(session.pos),
          nrm: new Float32Array(session.nrm)
        });
      }
    }
  }

  _buildZeroZFightFillMeshes(heroIdx, portWorldPos) {
    const ns = this.owner;
    const THREE = ns.app.THREE;
    const grp = ns.rootGroup;
    const shellsGroup = grp.userData.shellsGroup;
    if (!shellsGroup) return;

    const shRes = (grp.userData.shellResults || []).find(s => s.nodeIdx === heroIdx);
    const epGeo = shRes?.epoxyGeo;
    if (!epGeo) return;
    const posAttr = epGeo.getAttribute('position');
    const nrmAttr = epGeo.getAttribute('normal');
    if (!posAttr || !nrmAttr) return;

    const grp0 = (epGeo.groups && epGeo.groups.length > 0) ? epGeo.groups[0] : { start: 0, count: posAttr.count };
    const count = Math.min(grp0.count, posAttr.count - grp0.start);
    if (count < 3) return;

    const liftY = grp.userData.groundOffsetY || 0;
    const epOnlyPos = new Float32Array(count * 3);
    const epOnlyNrm = new Float32Array(count * 3);
    const clearPos = new Float32Array(count * 3);
    const clearNrm = new Float32Array(count * 3);
    const radialGap = Math.max(0.0022, (ns.state.wallThicknessMm / 1000) + 0.0012);

    const pxT = portWorldPos.x, pyT = portWorldPos.y - liftY, pzT = portWorldPos.z;
    let bestD2 = Infinity, ox = pxT, oy = pyT, oz = pzT;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;

    for (let i = 0; i < count; i++) {
      const si = grp0.start + i;
      const px = posAttr.getX(si), py = posAttr.getY(si), pz = posAttr.getZ(si);
      const nx = nrmAttr.getX(si), ny = nrmAttr.getY(si), nz = nrmAttr.getZ(si);
      const i3 = i * 3;
      epOnlyPos[i3] = px; epOnlyPos[i3 + 1] = py; epOnlyPos[i3 + 2] = pz;
      epOnlyNrm[i3] = nx; epOnlyNrm[i3 + 1] = ny; epOnlyNrm[i3 + 2] = nz;
      const cx = px + nx * radialGap, cy = py + ny * radialGap, cz = pz + nz * radialGap;
      clearPos[i3] = cx; clearPos[i3 + 1] = cy; clearPos[i3 + 2] = cz;
      clearNrm[i3] = nx; clearNrm[i3 + 1] = ny; clearNrm[i3 + 2] = nz;
      if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
      if (cz < minZ) minZ = cz; if (cz > maxZ) maxZ = cz;
      const d2 = (px - pxT) * (px - pxT) + (py - pyT) * (py - pyT) + (pz - pzT) * (pz - pzT);
      if (d2 < bestD2) { bestD2 = d2; ox = px; oy = py; oz = pz; }
    }

    const vcx = (minX + maxX) * 0.5, vcy = (minY + maxY) * 0.5, vcz = (minZ + maxZ) * 0.5;
    if (isFinite(vcx)) {
      this._heroTightCenter = new THREE.Vector3(vcx, vcy + liftY, vcz);
      this._heroPos = this._heroTightCenter.clone();
      this._heroRadius = Math.max(0.058, 0.5 * Math.hypot(maxX - minX, maxY - minY, maxZ - minZ));
    }

    const portOriginWorld = new THREE.Vector3(ox, oy + liftY, oz);
    let minD = Infinity, maxD = -Infinity;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const eff = Math.hypot(epOnlyPos[i3] - ox, epOnlyPos[i3 + 1] - oy, epOnlyPos[i3 + 2] - oz) + 0.16 * (epOnlyPos[i3 + 1] - oy);
      if (eff < minD) minD = eff; if (eff > maxD) maxD = eff;
    }
    this._fillBounds = { minD: Math.min(-0.002, minD - 0.002), maxD: Math.max(0.05, maxD + 0.008) };

    const fillGeo = new THREE.BufferGeometry();
    fillGeo.setAttribute('position', new THREE.BufferAttribute(epOnlyPos, 3));
    fillGeo.setAttribute('normal', new THREE.BufferAttribute(epOnlyNrm, 3));
    const fillUniforms = { uPortOrigin: { value: portOriginWorld }, uFillRadius: { value: this._fillBounds.minD } };
    this._fillUniforms = fillUniforms;

    const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const fillMat = new MatPhys({
      color: 0xd98a36, emissive: 0x6b3509, emissiveIntensity: 0.24,
      roughness: 0.18, metalness: 0.0, clearcoat: 0.90, clearcoatRoughness: 0.12, side: THREE.DoubleSide
    });
    fillMat.customProgramCacheKey = () => 'nodeshells-epoxy-radial-v12';
    fillMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, fillUniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vEpWorldPos;`)
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvEpWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          varying vec3 vEpWorldPos;
          uniform vec3 uPortOrigin;
          uniform float uFillRadius;
        `)
        .replace('#include <clipping_planes_fragment>', `
          #include <clipping_planes_fragment>
          vec3 epRel = vEpWorldPos - uPortOrigin;
          float epEffDist = length(epRel) + 0.16 * epRel.y;
          if (epEffDist > uFillRadius) discard;
        `)
        .replace('#include <dithering_fragment>', `
          float frontGap = uFillRadius - epEffDist;
          if (frontGap >= 0.0 && frontGap < 0.0075) {
            float band = 1.0 - frontGap / 0.0075;
            gl_FragColor.rgb += vec3(1.0, 0.78, 0.30) * (band * band * 1.15);
          }
          #include <dithering_fragment>
        `);
    };

    const fillMesh = new THREE.Mesh(fillGeo, fillMat);
    fillMesh.renderOrder = 4; fillMesh.visible = false; fillMesh.raycast = () => {};
    shellsGroup.add(fillMesh); this._risingEpoxyMesh = fillMesh;

    const clearGeo = new THREE.BufferGeometry();
    clearGeo.setAttribute('position', new THREE.BufferAttribute(clearPos, 3));
    clearGeo.setAttribute('normal', new THREE.BufferAttribute(clearNrm, 3));
    const clearMat = new MatPhys({
      color: 0xdff6ff, roughness: 0.05, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.03,
      transparent: true, opacity: 0.24, depthWrite: false, side: THREE.FrontSide
    });
    clearMat.customProgramCacheKey = () => 'nodeshells-clear-plastic-v12';
    clearMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <dithering_fragment>', `
          vec3 cV = normalize(vViewPosition); vec3 cN = normalize(normal);
          float fres = pow(1.0 - abs(dot(cN, cV)), 2.3);
          gl_FragColor.rgb = mix(vec3(0.75, 0.94, 1.0), vec3(1.0, 1.0, 1.0), fres);
          gl_FragColor.a = clamp(0.03 + fres * 0.48, 0.02, 0.52);
          #include <dithering_fragment>
        `);
    };
    const clearMesh = new THREE.Mesh(clearGeo, clearMat);
    clearMesh.renderOrder = 8; clearMesh.visible = false; clearMesh.raycast = () => {};
    shellsGroup.add(clearMesh); this._clearShellMesh = clearMesh;
  }

  _showLoader(msg) {
    if (!this._loaderEl) {
      this._loaderTxt = makeElement('div', { className: 'ns-demo-loader-txt' }, msg);
      const cancelBtn = makeElement('button', {
        className: 'ns-demo-btn ns-demo-btn-exit', style: { marginTop: '14px' },
        onclick: () => { this._cancelRequested = true; this._hideLoader(); this.stop(); }
      }, '✕ Cancel');
      this._loaderEl = makeElement('div', { className: 'ns-demo-loader' }, [
        makeElement('div', { className: 'ns-demo-loader-card' }, [
          makeElement('div', { className: 'ns-demo-loader-title' }, '🎬 Preparing Pitch Demo…'),
          this._loaderTxt,
          makeElement('div', { className: 'ns-demo-loader-sub' }, 'Drag, zoom, or pan anytime — the camera cooperates!'),
          cancelBtn
        ])
      ]);
      this.owner.rootElement.appendChild(this._loaderEl);
    } else if (this._loaderTxt) {
      this._loaderTxt.textContent = msg;
    }
  }

  _hideLoader() {
    this._loaderEl?.parentElement?.removeChild(this._loaderEl);
    this._loaderEl = null; this._loaderTxt = null;
  }

  async _ensureSmoothBakedOnce() {
    const ns = this.owner;
    if (!ns.model || !ns.app || typeof ShellGenerator === 'undefined') return;
    if ((ns.rootGroup?.userData?.shellResults || []).length === 0 || !ns.rootGroup?.userData?.epoxyMat) {
      ns.renderModel({ fitCamera: false });
    }

    const pick = this._pickHeroFrontNode();
    const heroIdx = pick.heroIdx;
    const curRes = (ns.rootGroup?.userData?.shellResults || []).find(s => s.nodeIdx === heroIdx)?.resolution || 0;
    if (curRes >= 88) return;

    this._showLoader('Ultra-smoothing close-up hero hub (88³)…');
    await new Promise(r => setTimeout(r, 8));
    const cutMap = ns.rootGroup?.userData?.cutItemsById || null;
    const hiSh = ShellGenerator.generateNodeShell(ns.app.THREE, ns.model, heroIdx, {
      wallThickness: ns.state.wallThicknessMm / 1000,
      epoxyJacket: ns.state.epoxyJacketMm / 1000,
      hubFlare: ns.state.hubFlare,
      sleeveLen: ns.state.sleeveLenMm / 1000,
      sleeveCollar: ns.state.sleeveCollarMm / 1000,
      blendR: ns.state.blendRMm / 1000,
      hubMode: 'shell-first', hubMorph: 0,
      hubBackTuck: ns.state.hubBackTuck,
      hubSpherePad: ns.state.hubSpherePadMm / 1000,
      resolution: 88,
      cutItemsById: ns.state.cutEnabled ? cutMap : null
    });
    if (!hiSh) return;

    const grp = ns.rootGroup;
    const shellsGroup = grp?.userData?.shellsGroup;
    if (shellsGroup) {
      shellsGroup.traverse((o) => {
        if (!o.isMesh) return;
        if (o.name === `NodeShell_${heroIdx}` && hiSh.shellGeo) {
          o.geometry?.dispose(); o.geometry = hiSh.shellGeo;
        } else if (o.name === `EpoxyCore_${heroIdx}` && hiSh.epoxyGeo) {
          o.geometry?.dispose(); o.geometry = hiSh.epoxyGeo;
        }
      });
    }
    const list = grp?.userData?.shellResults || [];
    const slot = list.findIndex(s => s.nodeIdx === heroIdx);
    if (slot >= 0) list[slot] = hiSh;
    else list.push(hiSh);
  }

  async _buildDemoProps() {
    this._disposeDemoProps();
    const ns = this.owner;
    const THREE = ns.app.THREE;
    const grp = ns.rootGroup;
    if (!grp) return;

    grp.updateMatrixWorld(true);
    const sz = new THREE.Vector3();
    new THREE.Box3().setFromObject(grp).getSize(sz);
    this._structMaxDim = Math.max(sz.x, sz.y, sz.z, 0.55);

    const pick = this._pickHeroFrontNode();
    this._heroNodeIdx = pick.heroIdx;
    this._structCenter = pick.structCenter;
    this._frontDir = pick.frontDir;
    this._bellyDir = pick.bellyDir;
    this._heroSphereCenter = pick.heroSphereCenter.clone();
    this._heroTightCenter = pick.heroPos.clone();
    this._buildCameraBasis(pick.bellyDir);

    const placement = this._computeBestPortPlacement(this._heroNodeIdx);
    this._heroPos = pick.heroPos.clone();
    this._portAnchor = placement.pos;
    this._portDir = placement.dir;

    this._buildShowcaseMaterials();
    this._buildDowelBallMorphRig();
    this._buildSawCutProps(this._heroNodeIdx);
    this._buildClamshellHalves(this._heroNodeIdx);
    this._setupChristmasTreeLights(this._heroNodeIdx);
    this._buildHeroBluntStubs(this._heroNodeIdx);

    const shellsGroup = grp.userData.shellsGroup;
    if (shellsGroup && typeof VisualModes !== 'undefined') {
      const heroShells = [];
      shellsGroup.traverse((o) => {
        if (o.isMesh && (o.name === `NodeShell_${this._heroNodeIdx}` || o.name.startsWith(`NodeShell_${this._heroNodeIdx}_`))) heroShells.push(o);
      });
      if (heroShells.length) {
        const wGrp = new THREE.Group(); wGrp.visible = false;
        for (const hs of heroShells) wGrp.add(VisualModes.createWireOverlay(THREE, hs.geometry, { color: '#38bdf8', opacity: 0.78, renderOrder: 11 }));
        shellsGroup.add(wGrp); this._heroWireMesh = wGrp;
      }
      const heroEpoxy = [];
      shellsGroup.traverse((o) => { if (o.isMesh && o.name === `EpoxyCore_${this._heroNodeIdx}`) heroEpoxy.push(o); });
      if (heroEpoxy.length) {
        const eGrp = new THREE.Group(); eGrp.visible = false;
        for (const he of heroEpoxy) eGrp.add(VisualModes.createWireOverlay(THREE, he.geometry, { color: '#fbbf24', opacity: 0.78, renderOrder: 10 }));
        shellsGroup.add(eGrp); this._epoxyWireMesh = eGrp;
      }
    }

    this._buildZeroZFightFillMeshes(this._heroNodeIdx, placement.pos);
    await this._bakeHeroMorphSequence(this._heroNodeIdx);

    if (typeof EpoxyInjectorGun !== 'undefined') {
      this._demoPort = EpoxyInjectorGun.buildDemoPort(THREE, placement.pos, placement.dir);
      this._demoPort.group.visible = false;
      grp.add(this._demoPort.group);

      this._injector = EpoxyInjectorGun.buildInto(THREE, grp, { scale: 0.84 });
      this._injector.group.visible = false;
      this._injector.group.position.copy(this._demoPort.tipWorld).addScaledVector(placement.dir, 0.08);
      this._injector.group.lookAt(this._demoPort.tipWorld.clone().add(placement.dir));
    }
    this._hideLoader();
  }

  _disposeDemoProps() {
    const ns = this.owner;
    const grp = ns.rootGroup;
    const baseHeroMat = grp?.userData?.shellMat;
    const baseEpoxyMat = grp?.userData?.epoxyMat;

    for (const tl of this._treeLights) ns.app?.scene?.remove(tl);
    this._treeLights = [];

    for (const item of this._otherShellEntries) {
      if (item.obj) item.obj.material = item.origMat;
      item.mat?.dispose();
    }
    this._otherShellEntries = [];

    for (const pe of this._treePlasmaEntries) {
      if (pe.obj) pe.obj.material = pe.origMat;
      pe.mat?.dispose();
    }
    this._treePlasmaEntries = [];

    if (grp?.userData?.shellsGroup) {
      grp.userData.shellsGroup.traverse((o) => {
        if (!o.isMesh) return;
        if (baseHeroMat && (o.name === `NodeShell_${this._heroNodeIdx}` || o.name.startsWith(`NodeShell_${this._heroNodeIdx}_`))) o.material = baseHeroMat;
        if (baseEpoxyMat && o.name === `EpoxyCore_${this._heroNodeIdx}`) o.material = baseEpoxyMat;
      });
    }

    if (this._dowelMorphGroup) {
      this._dowelMorphGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      this._dowelMorphGroup.parent?.remove(this._dowelMorphGroup);
      this._dowelMorphGroup = null;
    }
    this._dowelStrutItems = []; this._compactBalls = []; this._compactBallMat = null;

    if (this._sawBlade) { this._sawBlade.userData.dispose?.(); this._sawBlade = null; }
    if (this._sawGroup) {
      this._sawGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      this._sawGroup.parent?.remove(this._sawGroup);
      this._sawGroup = null;
    }
    this._sawBeamEntries = []; this._sawFocusEntry = null; this._sawBgChunks = [];

    if (this._clamshellGroup) {
      this._clamshellGroup.parent?.remove(this._clamshellGroup);
      this._clamshellGroup = null;
    }
    this._clamshellA = null; this._clamshellB = null;
    this._clamshellMatA?.dispose(); this._clamshellMatA = null;
    this._clamshellMatB?.dispose(); this._clamshellMatB = null;

    if (this._morphLiveMesh) { this._morphLiveMesh.parent?.remove(this._morphLiveMesh); this._morphLiveMesh = null; }
    if (this._morphLiveGeo) { this._morphLiveGeo.dispose(); this._morphLiveGeo = null; }
    if (this._morphLiveMat) { this._morphLiveMat.dispose(); this._morphLiveMat = null; }
    if (this._morphSmokyMat) { this._morphSmokyMat.dispose(); this._morphSmokyMat = null; }
    if (this._morphEpoxyPreviewMesh) { this._morphEpoxyPreviewMesh.parent?.remove(this._morphEpoxyPreviewMesh); this._morphEpoxyPreviewMesh = null; }
    if (this._morphAmberBluePair) {
      this._morphAmberBluePair.shellMat?.dispose();
      this._morphAmberBluePair.epoxyMat?.dispose();
      this._morphAmberBluePair = null;
    }
    if (this._fingerGroup) {
      this._fingerGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      this._fingerGroup.parent?.remove(this._fingerGroup);
      this._fingerGroup = null;
    }
    this._morphKeyframes = [];

    for (const k of Object.keys(this._showcaseMats)) {
      if (k !== 'gem' && this._showcaseMats[k]) { try { this._showcaseMats[k].dispose(); } catch (e) {} }
    }
    this._showcaseMats = {};
    for (const s of this._heroStubMeshes) {
      s.mesh.parent?.remove(s.mesh); s.geo?.dispose(); s.mat?.dispose(); if (s.wire) s.wire.material?.dispose();
    }
    this._heroStubMeshes = [];
    const guideMats = new Set();
    for (const gl of this._heroGuideLines) {
      gl.line.parent?.remove(gl.line); gl.geo?.dispose(); if (gl.mat) guideMats.add(gl.mat);
    }
    guideMats.forEach(m => m.dispose());
    this._heroGuideLines = [];
    for (const m of (grp?.userData?.strutMeshes || [])) { m.visible = true; if (m.userData?.basePos) m.position.copy(m.userData.basePos); }
    if (this._risingEpoxyMesh) {
      this._risingEpoxyMesh.parent?.remove(this._risingEpoxyMesh);
      this._risingEpoxyMesh.geometry?.dispose(); this._risingEpoxyMesh.material?.dispose(); this._risingEpoxyMesh = null;
    }
    if (this._clearShellMesh) {
      this._clearShellMesh.parent?.remove(this._clearShellMesh);
      this._clearShellMesh.geometry?.dispose(); this._clearShellMesh.material?.dispose(); this._clearShellMesh = null;
    }
    this._fillUniforms = null;
    for (const wg of [this._heroWireMesh, this._epoxyWireMesh]) {
      if (wg) { wg.parent?.remove(wg); wg.traverse((o) => { if (o.material) o.material.dispose(); }); }
    }
    this._heroWireMesh = null; this._epoxyWireMesh = null;
    if (this._demoPort) { this._demoPort.dispose(); this._demoPort = null; }
    if (this._injector) { this._injector.dispose(); this._injector = null; }
  }

  _buildHud() {
    if (this._hud) return;
    this._hdMorphCanvas = makeElement('canvas', {
      style: {
        position: 'fixed', inset: '0', width: '100%', height: '100%', objectFit: 'contain',
        background: 'transparent', zIndex: '8990', pointerEvents: 'none', opacity: '0', display: 'none'
      }
    });
    this._stateDot = makeElement('span', { className: 'ns-demo-statepill is-playing' }, '● PLAYING');
    this._titleEl = makeElement('div', { className: 'ns-demo-title' }, 'NodeShells');
    this._subEl = makeElement('div', { className: 'ns-demo-sub' }, 'Ready');
    this._badgesEl = makeElement('div', { className: 'ns-demo-badges' }, []);
    this._progEl = makeElement('div', { className: 'ns-demo-prog-fill' });
    this._camChip = makeElement('div', { className: 'ns-demo-camchip' }, '');

    this._bigPauseBtn = makeElement('button', {
      className: 'ns-big-pause-corner', title: 'Pause / Resume Demo (Spacebar)',
      onclick: () => this.togglePlay()
    }, '⏸ PAUSE');

    this._replayBtn = makeElement('button', {
      className: 'ns-demo-btn ns-demo-btn-play',
      style: { display: 'none', padding: '7px 14px', marginTop: '8px', fontSize: '12px' },
      onclick: () => { this.jumpToBeat('bare'); this.playing = true; this._lastTs = performance.now(); this._syncPauseUI(); }
    }, '↻ Replay Demo');

    const captionCard = makeElement('div', { className: 'ns-demo-caption' }, [
      this._stateDot, this._titleEl, this._subEl, this._badgesEl,
      this._replayBtn,
      makeElement('div', { className: 'ns-demo-prog' }, [this._progEl])
    ]);

    this._playBtn = makeElement('button', { className: 'ns-demo-btn ns-demo-btn-play', onclick: () => this.togglePlay() }, '⏸');
    this._beatBtns = {};
    const beatPills = DemoDirector.BEATS.map(b => {
      const btn = makeElement('button', { className: 'ns-demo-pill', onclick: () => this.jumpToBeat(b.id) }, b.label);
      this._beatBtns[b.id] = btn; return btn;
    });

    this._layerBtns = {};
    const layerPills = [['wood', 'Wood'], ['shell', 'Shell'], ['epoxy', 'Epoxy'], ['wire', 'Wire'], ['others', 'Tree'], ['injector', 'Injector']].map(([k, lbl]) => {
      const btn = makeElement('button', { className: 'ns-demo-toggle', onclick: () => this.toggleLayer(k) }, lbl);
      this._layerBtns[k] = btn; return btn;
    });

    this._recenterBtn = makeElement('button', {
      className: 'ns-demo-btn ns-demo-btn-recenter',
      title: 'Glide smoothly back to the director framing (C)',
      onclick: () => this.recenterCamera()
    }, '🎯 Re-Center');

    this._holdBtn = makeElement('button', {
      className: 'ns-demo-btn',
      title: 'Lock full manual camera across all beat transitions',
      onclick: () => {
        this._holdCamManual = !this._holdCamManual;
        if (!this._holdCamManual) this.recenterCamera();
        this._holdBtn.classList.toggle('active', this._holdCamManual);
        this._syncPauseUI();
      }
    }, '📌 Free Cam');

    this._wobbleBtn = makeElement('button', {
      className: 'ns-demo-btn',
      onclick: () => {
        const fw = this.owner._view3d?.flickWobble; if (!fw) return;
        if (fw.getState().mode === 'wobble') fw.stop({ bake: true });
        else { this._onUserCameraTouched(); fw.startWobble({ radiusDeg: 14, speed: 0.24, dir: 1 }); }
      }
    }, '🌀 Wobble');

    this._spinBtn = makeElement('button', {
      className: 'ns-demo-btn',
      onclick: () => {
        const fw = this.owner._view3d?.flickWobble; if (!fw) return;
        if (fw.getState().mode === 'spin') fw.stop({ bake: true });
        else { this._onUserCameraTouched(); fw.startSpin({ yawPerSec: 0.36, pitchPerSec: 0 }); }
      }
    }, '↻ Spin');

    const movieBtn = makeElement('button', {
      className: 'ns-demo-btn',
      title: 'Open Video Maker (Fast Draft Preview + HD Render)',
      style: { borderColor: '#f472b6', background: '#500724', color: '#fbcfe8' },
      onclick: () => { this.stop(); this.owner.morphStudio?.openConfigDialog(); }
    }, '🎥 Video Maker');

    const treeBtn = makeElement('button', { className: 'ns-demo-btn', onclick: () => this.switchDemoStructure('tree') }, '🎄 Tree');
    const archBtn = makeElement('button', { className: 'ns-demo-btn', onclick: () => this.switchDemoStructure('arch') }, '🌉 Arch');
    const exitBtn = makeElement('button', { className: 'ns-demo-btn ns-demo-btn-exit', onclick: () => this.stop() }, '✕ Studio');
    const mkSep = () => makeElement('div', { className: 'ns-qsep' });

    const dock = makeElement('div', { className: 'ns-demo-dock' }, [
      makeElement('div', { className: 'ns-demo-row' }, [this._playBtn, ...beatPills, mkSep(), movieBtn, treeBtn, archBtn, exitBtn]),
      makeElement('div', { className: 'ns-demo-row ns-demo-row-sub' }, [
        makeElement('span', { className: 'ns-demo-lbl' }, 'Talk-Over:'),
        ...layerPills, mkSep(), this._recenterBtn, this._holdBtn, this._wobbleBtn, this._spinBtn
      ])
    ]);

    this._hud = makeElement('div', { className: 'ns-demo-hud' }, [captionCard, this._bigPauseBtn, this._camChip, dock]);
    this.owner.rootElement.appendChild(this._hdMorphCanvas);
    this.owner.rootElement.appendChild(this._hud);
    this._syncPauseUI();
  }

  _removeHud() {
    this._recSlateEl?.parentElement?.removeChild(this._recSlateEl); this._recSlateEl = null;
    this._hdMorphCanvas?.parentElement?.removeChild(this._hdMorphCanvas); this._hdMorphCanvas = null;
    this._hud?.parentElement?.removeChild(this._hud); this._hud = null;
  }

  _onUserCameraTouched(fromWheel = false) {
    const now = performance.now();
    this._userCustomizedCam = true;
    if (fromWheel) this._userWheelUntil = Math.max(this._userWheelUntil, now + 850);
    this._beatGlide = null;
    if (this._recenterBtn) this._recenterBtn.classList.add('is-needed');
  }

  recenterCamera(durMs = 1050) {
    const ns = this.owner;
    this._userCustomizedCam = false;
    if (this._recenterBtn) this._recenterBtn.classList.remove('is-needed');
    if (ns._view3d?.flickWobble) {
      ns._view3d.flickWobble.stop({ bake: true });
      this._autoWobbleStarted = false;
    }
    if (ns.app?.camera && ns.app?.controls) {
      this._beatGlide = {
        startMs: performance.now(), durMs,
        fromPos: ns.app.camera.position.clone(),
        fromTgt: ns.app.controls.target.clone()
      };
    }
  }

  _bindUserCameraYield() {
    this._unbindUserCameraYield();
    const dom = this.owner.app?.renderer?.domElement;
    if (!dom) return;
    this._isDragging = false;
    const onDown = (e) => { if (dom.contains(e.target) || e.target === dom) { this._isDragging = true; this._onUserCameraTouched(false); } };
    const onMove = () => { if (this._isDragging) this._onUserCameraTouched(false); };
    const onUp = () => { this._isDragging = false; };
    const onWheel = (e) => { if (dom.contains(e.target) || e.target === dom) this._onUserCameraTouched(true); };
    const onKey = (e) => {
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); this.togglePlay(); }
      else if (e.key === 'c' || e.key === 'C') { this.recenterCamera(); }
    };
    window.addEventListener('pointerdown', onDown, { capture: true, passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('wheel', onWheel, { capture: true, passive: true });
    window.addEventListener('keydown', onKey);
    this._cleanupInputs.push(() => {
      this._isDragging = false;
      window.removeEventListener('pointerdown', onDown, { capture: true });
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('keydown', onKey);
    });
  }

  _unbindUserCameraYield() {
    for (const fn of this._cleanupInputs.splice(0)) { try { fn(); } catch (e) {} }
  }

  async start(opts = {}) {
    if (this.active) { this.jumpToBeat(DemoDirector.BEATS[0].id); return; }
    const ns = this.owner;
    if (!ns.model || !ns.app) return;
    this._cancelRequested = false;
    this._inlineCaptureDone = false;
    this._inCaptureOrCountdown = false;

    this._savedModel = ns.model;
    this._savedDamping = ns.app.controls ? ns.app.controls.enableDamping : null;
    this._savedState = {
      displayMode: ns.state.displayMode, showShell: ns.state.showShell, showEpoxy: ns.state.showEpoxy,
      showStruts: ns.state.showStruts, shellOpacity: ns.state.shellOpacity, epoxyOpacity: ns.state.epoxyOpacity,
      shellShading: ns.state.shellShading, xray: ns.state.xray, explodeMm: ns.state.explodeMm,
      showGrid: ns.state.showGrid, mode: ns.state.mode, shellResolution: ns.state.shellResolution
    };

    try {
      if (ns.app.camera) {
        this._savedCamNear = ns.app.camera.near; ns.app.camera.near = 0.006; ns.app.camera.updateProjectionMatrix();
      }
      this._setAppChromeVisible(false);
      this._showLoader('Staging Dowel-to-Tree → Continuous Saw → ShrinkWrap & Glass Demo…');
      await new Promise(r => setTimeout(r, 8));

      ns.state.displayMode = 'full'; ns.state.showShell = true; ns.state.showEpoxy = true;
      ns.state.showStruts = true; ns.state.xray = false; ns.state.shellShading = 'gem';
      ns.state.explodeMm = 0;
      ns.state.shellResolution = 52;

      if ((!opts.modelMode || opts.modelMode === 'tree') && typeof CinemaProps !== 'undefined') {
        ns.model = CinemaProps.createChristmasTreeModel();
        ns._ultraBakedShells = null;
        ns.renderModel({ fitCamera: false });
      } else if (opts.modelMode && opts.modelMode !== ns.state.mode) {
        ns.state.mode = opts.modelMode; ns._ultraBakedShells = null;
        ns.generateNewModel({ fitCamera: false });
      } else if (!ns.rootGroup?.userData?.epoxyMat) {
        ns.renderModel({ fitCamera: false, keepBaked: !!ns._ultraBakedShells });
      }

      await this._ensureSmoothBakedOnce();
      if (this._cancelRequested) { this.stop(); return; }
      await this._buildDemoProps();
      if (this._cancelRequested) { this.stop(); return; }

      this._buildHud();
      this._bindUserCameraYield();

      if (this._structCenter && this._frontDir && ns.app.camera && ns.app.controls) {
        const wideDist = this._structMaxDim * 1.56;
        ns.app.camera.position.copy(this._structCenter).addScaledVector(this._frontDir, wideDist);
        ns.app.controls.target.copy(this._structCenter);
        ns.app.controls.enableDamping = false;
        ns.app.controls.update();
      }

      this.active = true; this.playing = true; this.elapsed = 0; this._lastBeatId = null;
      this._holdCamManual = false; this._userCustomizedCam = false;
      this._beatGlide = null; this._finaleFromPos = null; this._finaleFromTgt = null;
      this._autoWobbleStarted = false; this.overrides = {}; this._lastTs = performance.now();

      if (ns._view3d?.flickWobble) ns._view3d.flickWobble.stop({ bake: true });
      this._applyTime(0);
      this._raf = requestAnimationFrame((ts) => this._tick(ts));
    } catch (err) {
      console.error('DemoDirector.start failed:', err);
      this._hideLoader(); this._setAppChromeVisible(true);
      if (ns.app?.controls && this._savedDamping !== null) ns.app.controls.enableDamping = this._savedDamping;
      if (this._savedModel) { ns.model = this._savedModel; this._savedModel = null; }
      if (this._savedState) { Object.assign(ns.state, this._savedState); this._savedState = null; }
      if (ns.app?.camera && this._savedCamNear !== null) {
        ns.app.camera.near = this._savedCamNear; ns.app.camera.updateProjectionMatrix(); this._savedCamNear = null;
      }
    } finally {
      this._hideLoader();
    }
  }

  async switchDemoStructure(modelMode = 'tree') {
    const ns = this.owner;
    if (!this.active) return this.start({ modelMode });
    this._cancelRequested = false; this.playing = false;
    try {
      this._disposeDemoProps();
      this._showLoader(`Switching to ${modelMode}…`);
      await new Promise(r => setTimeout(r, 8));
      ns.state.displayMode = 'full'; ns.state.showShell = true; ns.state.showEpoxy = true;
      ns._ultraBakedShells = null;
      if (modelMode === 'tree' && typeof CinemaProps !== 'undefined') {
        ns.model = CinemaProps.createChristmasTreeModel();
        ns.renderModel({ fitCamera: false });
      } else {
        ns.state.mode = modelMode;
        ns.generateNewModel({ fitCamera: false });
      }
      await this._ensureSmoothBakedOnce();
      if (this._cancelRequested) { this.stop(); return; }
      await this._buildDemoProps();
      if (this._cancelRequested) { this.stop(); return; }
      this.playing = true; this._syncPauseUI(); this.jumpToBeat('bare');
    } catch (err) {
      console.error('DemoDirector.switchDemoStructure failed:', err);
    } finally {
      this._hideLoader();
    }
  }

  _setAppChromeVisible(visible) {
    const ns = this.owner;
    const disp = visible ? 'flex' : 'none';
    if (ns._topBar) ns._topBar.style.display = disp;
    if (ns._quickBar) ns._quickBar.style.display = disp;
    if (ns._modeBar) ns._modeBar.style.display = disp;
    if (ns.controlsDialog?.element) ns.controlsDialog.element.style.display = disp;
    if (ns.inspector?.dialog?.element) ns.inspector.dialog.element.style.display = disp;
  }

  stop() {
    this._hideLoader();
    if (!this.active) return;
    this.active = false; this.playing = false;
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    this._unbindUserCameraYield();
    this._disposeDemoProps();
    this._removeHud();
    const ns = this.owner;
    if (ns.app?.controls && this._savedDamping !== null) {
      ns.app.controls.enableDamping = this._savedDamping;
      this._savedDamping = null;
    }
    if (ns.app?.camera && this._savedCamNear !== null) {
      ns.app.camera.near = this._savedCamNear; ns.app.camera.updateProjectionMatrix(); this._savedCamNear = null;
    }
    if (ns._view3d?.flickWobble) ns._view3d.flickWobble.stop({ bake: true });
    if (this._savedModel) { ns.model = this._savedModel; this._savedModel = null; }
    if (this._savedState) { Object.assign(ns.state, this._savedState); this._savedState = null; }
    this._setAppChromeVisible(true);
    ns._syncQuickControls(); ns._syncModeBarHighlight();
    ns.renderModel({ fitCamera: false, keepBaked: !!ns._ultraBakedShells });
  }

  _syncPauseUI() {
    const isComplete = this.elapsed >= DemoDirector.TOTAL_DUR - 0.05;
    if (this._playBtn) this._playBtn.textContent = this.playing ? '⏸' : (isComplete ? '↻' : '▶');
    if (this._bigPauseBtn) {
      if (isComplete && !this.playing) {
        this._bigPauseBtn.textContent = '↻ REPLAY DEMO';
        this._bigPauseBtn.classList.remove('is-paused');
        this._bigPauseBtn.classList.add('is-complete');
      } else if (!this.playing) {
        this._bigPauseBtn.textContent = '▶ RESUME';
        this._bigPauseBtn.classList.add('is-paused');
        this._bigPauseBtn.classList.remove('is-complete');
      } else {
        this._bigPauseBtn.textContent = '⏸ PAUSE';
        this._bigPauseBtn.classList.remove('is-paused', 'is-complete');
      }
    }
    if (this._replayBtn) this._replayBtn.style.display = (isComplete && !this.playing) ? 'inline-block' : 'none';
    if (this._stateDot) {
      if (isComplete && !this.playing) {
        this._stateDot.textContent = '🎄 FINALE COMPLETE — Free Camera';
        this._stateDot.className = 'ns-demo-statepill is-complete';
      } else if (!this.playing) {
        this._stateDot.textContent = '⏸ PAUSED — Free Camera';
        this._stateDot.className = 'ns-demo-statepill is-paused';
      } else {
        this._stateDot.textContent = this._holdCamManual ? '● PLAYING (Free Cam Locked)' : '● PLAYING LIVE DEMO';
        this._stateDot.className = 'ns-demo-statepill is-playing';
      }
    }
  }

  togglePlay() {
    const isComplete = this.elapsed >= DemoDirector.TOTAL_DUR - 0.05;
    if (!this.playing && isComplete) {
      this.jumpToBeat('bare');
      this.playing = true;
      this._lastTs = performance.now();
      this._syncPauseUI();
      return;
    }
    this.playing = !this.playing;
    if (this.playing) {
      this._lastTs = performance.now();
    } else if (this.owner._view3d?.flickWobble) {
      this.owner._view3d.flickWobble.stop({ bake: true });
      this._autoWobbleStarted = false;
    }
    this._syncPauseUI();
  }

  jumpToBeat(beatId) {
    const b = DemoDirector.BEATS.find(x => x.id === beatId);
    if (!b) return;
    this.elapsed = b.start + 0.01;
    this._lastBeatId = null; this.overrides = {}; this._autoWobbleStarted = false;
    if (this.owner._view3d?.flickWobble) this.owner._view3d.flickWobble.stop({ bake: true });
    if (!this._holdCamManual) this.recenterCamera(950);
    this._syncPauseUI();
    this._applyTime(this.elapsed);
  }

  toggleLayer(key) {
    this.overrides[key] = !this._effectiveLayers(this.elapsed)[key];
    this._applyTime(this.elapsed);
  }

  _currentBeat(t) {
    for (let i = DemoDirector.BEATS.length - 1; i >= 0; i--) {
      if (t >= DemoDirector.BEATS[i].start) return DemoDirector.BEATS[i];
    }
    return DemoDirector.BEATS[0];
  }

  _effectiveLayers(t) {
    const b = this._currentBeat(t);
    let layers = { wood: true, shell: true, epoxy: false, wire: false, others: false, injector: false };
    if (b.id === 'saw') layers = { wood: true, shell: false, epoxy: false, wire: false, others: false, injector: false };
    else if (b.id === 'xray') layers = { wood: true, shell: true, epoxy: true, wire: true, others: false, injector: false };
    else if (b.id === 'inject') layers = { wood: true, shell: true, epoxy: true, wire: false, others: false, injector: true };
    else if (b.id === 'tree') layers = { wood: true, shell: true, epoxy: true, wire: false, others: true, injector: false };
    return Object.assign({}, layers, this.overrides);
  }

  _tick(ts) {
    if (!this.active) return;
    const dt = Math.min(0.08, Math.max(0.001, (ts - this._lastTs) / 1000));
    this._lastTs = ts;
    if (this.playing && !this._inCaptureOrCountdown) {
      this.elapsed += dt;
      if (this.elapsed >= DemoDirector.TOTAL_DUR) {
        this.elapsed = DemoDirector.TOTAL_DUR;
        this.playing = false;
        this._autoWobbleStarted = false;
        if (this.owner._view3d?.flickWobble) this.owner._view3d.flickWobble.stop({ bake: true });
        this._syncPauseUI();
      }
    }
    if (!this._inCaptureOrCountdown) this._applyTime(this.elapsed);
    this._raf = requestAnimationFrame((n) => this._tick(n));
  }

  _applyTime(t) {
    const ns = this.owner;
    const THREE = ns.app?.THREE;
    const grp = ns.rootGroup;
    if (!THREE || !grp) return;

    const now = performance.now();
    const beat = this._currentBeat(t);
    const localU = this._clamp01((t - beat.start) / Math.max(0.01, beat.end - beat.start));
    const isComplete = t >= DemoDirector.TOTAL_DUR - 0.05 && !this.playing;

    if (beat.id !== this._lastBeatId) {
      const prevBeat = this._lastBeatId;
      this._lastBeatId = beat.id;
      if (this._titleEl) this._titleEl.textContent = beat.title;
      if (this._subEl) this._subEl.textContent = beat.sub;
      if (this._badgesEl) {
        this._badgesEl.innerHTML = '';
        for (const txt of (beat.badges || [])) this._badgesEl.appendChild(makeElement('span', { className: 'ns-demo-badge' }, txt));
      }
      for (const [id, btn] of Object.entries(this._beatBtns)) btn.classList.toggle('active', id === beat.id);

      if (beat.id === 'tree' && ns.app?.camera && ns.app?.controls && !this._holdCamManual) {
        this._finaleFromPos = ns.app.camera.position.clone();
        this._finaleFromTgt = ns.app.controls.target.clone();
        this._userCustomizedCam = false;
        this._beatGlide = null;
        if (this._recenterBtn) this._recenterBtn.classList.remove('is-needed');
      } else if (prevBeat !== null && !this._holdCamManual && !this._userCustomizedCam && ns.app?.camera && ns.app?.controls) {
        this._beatGlide = {
          startMs: now,
          durMs: (beat.id === 'saw' || prevBeat === 'bare') ? 1050 : 760,
          fromPos: ns.app.camera.position.clone(),
          fromTgt: ns.app.controls.target.clone()
        };
      }

      if (this.playing && beat.id === 'tree' && !this._holdCamManual && !this._autoWobbleStarted && ns._view3d?.flickWobble && prevBeat !== null) {
        this._autoWobbleStarted = true;
        ns._view3d.flickWobble.startWobble({ radiusDeg: 7.5, speed: 0.14, dir: 1 });
      } else if (beat.id !== 'tree' && this._autoWobbleStarted && ns._view3d?.flickWobble) {
        this._autoWobbleStarted = false;
        ns._view3d.flickWobble.stop({ bake: true });
      }
    }

    if (this._progEl) this._progEl.style.width = `${(this._clamp01(t / DemoDirector.TOTAL_DUR) * 100).toFixed(1)}%`;

    const layers = this._effectiveLayers(t);
    for (const [k, btn] of Object.entries(this._layerBtns)) btn.classList.toggle('active', !!layers[k]);

    const hero = this._heroNodeIdx;
    const isBare = beat.id === 'bare';
    const isSaw = beat.id === 'saw';
    const isMorph = beat.id === 'morph';
    const isHalves = beat.id === 'halves';
    const isXray = beat.id === 'xray';
    const isInject = beat.id === 'inject';
    const isTree = beat.id === 'tree';

    const lumberBlend = isBare ? this._seg(localU, 0.42, 0.80) : 1.0;
    const showDowelRig = isBare && !!layers.wood;
    if (this._dowelMorphGroup) {
      this._dowelMorphGroup.visible = showDowelRig;
      if (showDowelRig) {
        const invL = 1 - lumberBlend;
        for (const di of this._dowelStrutItems) {
          const pAttr = di.geo.getAttribute('position');
          const nAttr = di.geo.getAttribute('normal');
          const pa = pAttr.array, na = nAttr.array;
          for (let k = 0; k < pa.length; k += 3) {
            pa[k]     = di.dPos[k]     * invL + di.bPos[k]     * lumberBlend;
            pa[k + 1] = di.dPos[k + 1] * invL + di.bPos[k + 1] * lumberBlend;
            pa[k + 2] = di.dPos[k + 2] * invL + di.bPos[k + 2] * lumberBlend;
            let nx = di.dNrm[k]     * invL + di.bNrm[k]     * lumberBlend;
            let ny = di.dNrm[k + 1] * invL + di.bNrm[k + 1] * lumberBlend;
            let nz = di.dNrm[k + 2] * invL + di.bNrm[k + 2] * lumberBlend;
            const nl = Math.hypot(nx, ny, nz) || 1;
            na[k] = nx / nl; na[k + 1] = ny / nl; na[k + 2] = nz / nl;
          }
          pAttr.needsUpdate = true;
          nAttr.needsUpdate = true;
        }
        const ballFade = 1.0 - this._seg(localU, 0.62, 0.88);
        for (const bm of this._compactBalls) {
          bm.visible = ballFade > 0.02 && !!layers.shell;
          bm.scale.setScalar(0.96 + 0.36 * lumberBlend);
        }
        if (this._compactBallMat) {
          this._compactBallMat.opacity = ballFade;
          this._compactBallMat.transparent = ballFade < 0.99;
        }
      }
    }

    let sawZoomBlend = 0.0;
    if (this._sawGroup) {
      this._sawGroup.visible = isSaw;
      if (!isSaw && this._sawBlade) this._sawBlade.visible = false;
      if (isSaw) {
        const isolateOthers = localU < 0.82;
        const returnU = this._seg(localU, 0.82, 0.97);
        const othersExplode = 0.095 * (1.0 - returnU);
        sawZoomBlend = 1.0 - returnU;

        for (const be of this._sawBeamEntries) {
          if (be === this._sawFocusEntry) {
            be.keptMesh.visible = true;
            be.keptMesh.position.copy(be.basePos);
          } else {
            be.keptMesh.visible = !isolateOthers;
            be.keptMesh.position.copy(be.basePos).addScaledVector(be.outDir, othersExplode);
          }
        }

        const focusChunks = this._sawFocusEntry ? this._sawFocusEntry.chunks : [];
        const focusCount = Math.max(1, focusChunks.length);
        const cutWinStart = 0.06, cutWinEnd = 0.80;
        const cutSlot = (cutWinEnd - cutWinStart) / focusCount;
        let activeIdx = -1, activeCutPhase = 0;

        for (let k = 0; k < focusChunks.length; k++) {
          const ch = focusChunks[k];
          const cStart = cutWinStart + k * cutSlot;
          const cEnd = cStart + cutSlot;
          const sliceAt = cStart + cutSlot * (k > 0 ? 0.68 : 0.64);

          if (localU < sliceAt) {
            ch.mesh.position.copy(ch.basePos);
            ch.mesh.quaternion.copy(ch.baseQuat);
            ch.mesh.visible = true;
          } else {
            const dtDrop = (localU - sliceAt) * 4.4;
            ch.mesh.position.copy(ch.basePos)
              .addScaledVector(ch.cutNormal, Math.min(0.060, dtDrop * 0.052))
              .add(new THREE.Vector3(0, -0.5 * 0.34 * dtDrop * dtDrop, 0));
            const qSpin = new THREE.Quaternion().setFromAxisAngle(ch.sweepDir, dtDrop * 2.1);
            ch.mesh.quaternion.copy(ch.baseQuat).premultiply(qSpin);
            ch.mesh.visible = dtDrop < 1.8;
          }
          if (localU >= cStart && localU < cEnd) { activeIdx = k; activeCutPhase = (localU - cStart) / cutSlot; }
        }

        for (const ch of this._sawBgChunks) ch.mesh.visible = false;

        if (this._sawBlade) {
          if (activeIdx >= 0 && localU < 0.81) {
            this._sawBlade.visible = true;
            const curCh = focusChunks[activeIdx];
            if (activeIdx > 0 && activeCutPhase < 0.24) {
              // Smooth open-air parabolic arc around the free beam tip — NEVER crosses through solid wood!
              const prevExit = this._evalSawCutPose(THREE, focusChunks[activeIdx - 1], 1.0);
              const nextEntry = this._evalSawCutPose(THREE, curCh, 0.0);
              const trU = this._smoother(activeCutPhase / 0.24);
              const arc = Math.sin(trU * Math.PI);
              const clearRad = prevExit.pos.clone().add(nextEntry.pos).multiplyScalar(0.5)
                .sub(this._heroTightCenter || this._heroPos);
              if (clearRad.lengthSq() < 1e-4) clearRad.set(0, 1, 0);
              clearRad.normalize();
              this._sawBlade.position.lerpVectors(prevExit.pos, nextEntry.pos, trU)
                .addScaledVector(clearRad, arc * 0.065)
                .addScaledVector(curCh.outDir, -arc * 0.055);
              this._sawBlade.quaternion.copy(prevExit.quat).slerp(nextEntry.quat, trU);
            } else {
              const cutPhase = activeIdx > 0 ? (activeCutPhase - 0.24) / 0.76 : activeCutPhase;
              const pose = this._evalSawCutPose(THREE, curCh, this._clamp01(cutPhase));
              this._sawBlade.position.copy(pose.pos);
              this._sawBlade.quaternion.copy(pose.quat);
            }
            if (this._sawBlade.userData.spinGrp) this._sawBlade.userData.spinGrp.rotation.z = t * 30.0;
          } else {
            this._sawBlade.visible = false;
          }
        }

        if (this._subEl) {
          if (localU < 0.08) this._subEl.textContent = 'Isolating one raw square board for compound-miter shaping…';
          else if (localU < 0.81) this._subEl.textContent = '68mm blade slices cleanly through -> wedge drops -> blade arcs around the tip to the next cut!';
          else this._subEl.textContent = 'Newly mitered beams slide together and nest cleanly like puzzle pieces!';
        }
      }
    }

    const useFingerInMorph = isMorph && localU >= 0.42 && localU <= 0.90;
    const isSmokyPhase = isMorph && localU >= 0.46 && localU < 0.68;
    const isBlueAmberPhase = isMorph && localU >= 0.68 && localU < 0.88;

    if (this._fingerGroup) {
      this._fingerGroup.visible = useFingerInMorph && !!layers.wood;
    }
    if (this._morphEpoxyPreviewMesh) {
      this._morphEpoxyPreviewMesh.visible = isBlueAmberPhase && !!layers.epoxy;
    }

    if (this._morphLiveMesh && this._morphLiveGeo && this._morphKeyframes && this._morphKeyframes.length > 0) {
      const showLiveMorph = isMorph && !!layers.shell;
      this._morphLiveMesh.visible = showLiveMorph;
      if (showLiveMorph) {
        const kfs = this._morphKeyframes;
        const frameU = this._clamp01((localU - 0.03) / 0.42);
        const scaled = frameU * (kfs.length - 1);
        const i0 = Math.min(kfs.length - 1, Math.floor(scaled));
        const i1 = Math.min(kfs.length - 1, i0 + 1);
        const alpha = scaled - i0;
        const p0 = kfs[i0].pos, p1 = kfs[i1].pos;
        const n0 = kfs[i0].nrm, n1 = kfs[i1].nrm;
        const posArr = this._morphLiveGeo.getAttribute('position').array;
        const nrmArr = this._morphLiveGeo.getAttribute('normal').array;
        const invA = 1 - alpha;
        for (let idx = 0; idx < posArr.length; idx += 3) {
          posArr[idx]     = p0[idx]     * invA + p1[idx]     * alpha;
          posArr[idx + 1] = p0[idx + 1] * invA + p1[idx + 1] * alpha;
          posArr[idx + 2] = p0[idx + 2] * invA + p1[idx + 2] * alpha;
          let nx = n0[idx]     * invA + n1[idx]     * alpha;
          let ny = n0[idx + 1] * invA + n1[idx + 1] * alpha;
          let nz = n0[idx + 2] * invA + n1[idx + 2] * alpha;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nrmArr[idx] = nx / nl; nrmArr[idx + 1] = ny / nl; nrmArr[idx + 2] = nz / nl;
        }
        this._morphLiveGeo.getAttribute('position').needsUpdate = true;
        this._morphLiveGeo.getAttribute('normal').needsUpdate = true;

        if (isSmokyPhase && this._morphSmokyMat) {
          this._morphLiveMesh.material = this._morphSmokyMat;
        } else if (isBlueAmberPhase && this._morphAmberBluePair) {
          this._morphLiveMesh.material = this._morphAmberBluePair.shellMat;
        } else if (this._morphLiveMat) {
          this._morphLiveMesh.material = this._morphLiveMat;
          const cCol = typeof CinemaFX !== 'undefined' && localU > 0.28 && localU < 0.46
            ? CinemaFX.sampleCandyColor(THREE, (localU - 0.28) / 0.18)
            : new THREE.Color('#c4121f');
          this._morphLiveMat.color.copy(cCol);
          this._morphLiveMat.opacity = 1.0;
          this._morphLiveMat.transparent = false;
          this._morphLiveMat.depthWrite = true;
        }
      }
    }

    if (isMorph && this._titleEl && this._subEl) {
      if (localU < 0.46) {
        this._titleEl.textContent = 'Sphere → Sculpted Form-Shell';
        this._subEl.textContent = '60fps continuous topology morph wraps smoothly around every timber beam!';
      } else if (isSmokyPhase) {
        this._titleEl.textContent = '50% Neutral-Density Smoky Glass + Finger-Joints Inside';
        this._subEl.textContent = 'Sunglasses-tint transparent epoxy reveals interlocking saw-cut finger teeth & kerfs inside!';
      } else if (isBlueAmberPhase) {
        this._titleEl.textContent = 'Blue Fresnel X-Ray Shell + Glowing Yellow Epoxy Core';
        this._subEl.textContent = 'Translucent cyan-blue shell over warm glowing amber epoxy core & finger-jointed timber.';
      } else {
        this._titleEl.textContent = 'Pure Candy Red Mirror-Gloss Hub';
        this._subEl.textContent = 'Cured polymer sleeve profile ready for 2-piece snap-shell assembly.';
      }
    }

    let halvesExplode = 0;
    if (this._clamshellGroup) {
      this._clamshellGroup.visible = isHalves && !!layers.shell;
      if (isHalves && this._clamshellA && this._clamshellB && this._clamshellSplitN) {
        const closeU = this._seg(localU, 0.04, 0.42);
        const sep = 0.062 * (1.0 - closeU);
        const slideInU = this._seg(localU, 0.44, 0.86);
        halvesExplode = 0.072 * (1.0 - slideInU);

        const hp = this._heroTightCenter || this._heroPos;
        const liftY = grp.userData?.groundOffsetY || 0;

        this._clamshellA.position.set(0, liftY, 0).addScaledVector(this._clamshellSplitN, -sep);
        this._clamshellB.position.set(0, liftY, 0).addScaledVector(this._clamshellSplitN, +sep);

        const seamA = hp.clone().addScaledVector(this._clamshellSplitN, -sep);
        const seamB = hp.clone().addScaledVector(this._clamshellSplitN, +sep);
        this._clamshellPlaneA.setFromNormalAndCoplanarPoint(this._clamshellSplitN.clone().negate(), seamA);
        this._clamshellPlaneB.setFromNormalAndCoplanarPoint(this._clamshellSplitN.clone(), seamB);

        if (this._titleEl && this._subEl) {
          if (localU < 0.43) {
            this._titleEl.textContent = 'Step 1: Two Clamshell Halves Snap Together';
            this._subEl.textContent = 'Shell halves lock shut in empty space first (zero beam interference), forming the 3D jig!';
          } else {
            this._titleEl.textContent = 'Step 2: Wood Beams Slide Into the Sockets';
            this._subEl.textContent = 'Now the mitered lumber slides cleanly along each axis into the locked alignment shell!';
          }
        }
      }
    }

    let activeHeroMat = this._showcaseMats.gem || grp.userData.shellMat;
    let activeEpoxyMat = grp.userData.epoxyMat;
    let showShellWire = false, showEpoxyWire = false, showWoodWire = false, showGlowEpoxy = false;
    if (isXray) {
      if (localU < 0.52) {
        activeHeroMat = this._showcaseMats.xray || activeHeroMat;
        activeEpoxyMat = this._showcaseMats.amberGlowEpoxy || activeEpoxyMat;
        showGlowEpoxy = true;
      } else {
        activeHeroMat = this._showcaseMats.ghost || activeHeroMat;
        activeEpoxyMat = this._showcaseMats.amberGlowEpoxy || activeEpoxyMat;
        showShellWire = true; showEpoxyWire = true; showWoodWire = true; showGlowEpoxy = true;
      }
    }

    const isFillSub = isInject && localU < 0.66;
    const cureFrac = isInject ? this._smoother((localU - 0.66) / 0.26) : 0;
    const fillFrac = isInject ? (isFillSub ? this._smoother((localU - 0.08) / 0.54) : 1.0) : 1.0;

    const treeIgnite = isTree ? this._seg(localU, 0.06, 0.45) : 0;
    const treeNixie = isTree ? this._seg(localU, 0.62, 0.90) : 0;
    for (const entry of this._otherShellEntries) {
      if (!entry.obj) continue;
      if ((isTree && layers.others) || (isBare && localU > 0.64 && layers.shell)) {
        entry.obj.visible = layers.shell;
        entry.obj.material = entry.mat;
        const bareFade = isBare ? this._seg(localU, 0.64, 0.92) : 1.0;
        const twinkle = 0.72 + 0.28 * Math.sin(t * 4.5 + entry.idx * 1.1);
        const lit = this._clamp01((treeIgnite * 1.35 - entry.hNorm * 0.35)) * twinkle;
        const cShift = (entry.idx * 0.17 + localU * 0.42) % 1;
        const jCol = typeof CinemaFX !== 'undefined' ? CinemaFX.sampleCandyColor(THREE, cShift) : new THREE.Color(entry.baseHex);
        if (typeof CinemaFX !== 'undefined') {
          CinemaFX.updateCandyGelMaterial(entry.mat, {
            color: isBare ? '#c4121f' : (entry.isFinial ? '#f94d16' : jCol),
            opacity: (isBare ? 0.86 * bareFade : (0.72 - treeNixie * 0.26)),
            glow: isBare ? 0.38 : (0.35 + 0.45 * lit),
            clearGlass: entry.isFinial ? treeNixie * 0.85 : treeNixie * 0.45
          });
        }
      } else {
        entry.obj.material = entry.origMat;
        if (!entry.isHero) entry.obj.visible = false;
      }
    }

    for (const pe of this._treePlasmaEntries) {
      if (!pe.obj) continue;
      if (isTree && layers.others && layers.epoxy) {
        pe.obj.visible = true;
        pe.obj.material = pe.mat;
        const twinkle = 0.75 + 0.25 * Math.sin(t * 3.8 + pe.idx * 0.9);
        const lit = this._clamp01((treeIgnite * 1.4 - pe.hNorm * 0.4)) * twinkle;
        const ufs = pe.mat.userData.plasmaUniforms;
        if (ufs) {
          ufs.uFlameTime.value = t * 1.8 + pe.idx * 0.5;
          ufs.uFlameIntensity.value = 0.40 + 1.15 * lit;
          ufs.uNixieMix.value = pe.isFinial ? 1.0 : (0.18 + 0.75 * treeNixie);
        }
      } else {
        pe.obj.material = pe.origMat;
        if (!pe.isHero) pe.obj.visible = false;
      }
    }

    if (this._treeLights.length >= 3) {
      const lMul = isTree ? treeIgnite : 0;
      this._treeLights[0].intensity = lMul * (1.8 + 1.0 * Math.sin(t * 3.2));
      this._treeLights[1].intensity = lMul * (1.8 + 1.0 * Math.cos(t * 3.2));
      this._treeLights[2].intensity = lMul * (2.0 + 1.5 * treeNixie);
    }

    const shellsGroup = grp.userData.shellsGroup;
    if (shellsGroup && !isTree) {
      shellsGroup.traverse((o) => {
        if (!o.isMesh) return;
        if (o === this._morphLiveMesh || o === this._morphEpoxyPreviewMesh) return;
        if (o.name.startsWith('NodeShell_')) {
          const isHero = (o.name === `NodeShell_${hero}` || o.name.startsWith(`NodeShell_${hero}_`));
          if (isHero) {
            o.material = activeHeroMat;
            if (isBare || isSaw || isMorph || isHalves || isFillSub) o.visible = false;
            else if (isInject) o.visible = layers.shell && cureFrac > 0.08;
            else o.visible = layers.shell;
          } else {
            o.visible = false;
          }
        } else if (o.name.startsWith('EpoxyCore_')) {
          const isHero = o.name === `EpoxyCore_${hero}`;
          if (isHero) { o.material = activeEpoxyMat; o.visible = isXray ? (showGlowEpoxy && !!layers.epoxy) : false; }
          else o.visible = false;
        }
      });
    }

    if (this._clearShellMesh) {
      this._clearShellMesh.visible = isInject && !!layers.shell && (isFillSub || cureFrac < 0.82);
      if (this._clearShellMesh.material) this._clearShellMesh.material.opacity = isFillSub ? 0.24 : Math.max(0, 0.24 * (1 - cureFrac / 0.82));
    }
    if (this._risingEpoxyMesh) {
      this._risingEpoxyMesh.visible = isInject && !!layers.epoxy && (isFillSub || cureFrac < 0.88);
      if (this._fillUniforms) this._fillUniforms.uFillRadius.value = this._fillBounds.minD + fillFrac * (this._fillBounds.maxD - this._fillBounds.minD);
    }

    const gemMat = this._showcaseMats.gem;
    if (gemMat && !isTree) {
      let targetOp = 0.88;
      if (isInject) targetOp = cureFrac * 0.90;
      gemMat.opacity = layers.shell ? targetOp : 0;
      gemMat.transparent = targetOp < 0.99;
      gemMat.depthWrite = targetOp >= 0.86;
    }

    const useHeroStubs = ((isMorph && !useFingerInMorph) || isHalves || isXray || isInject) && this._heroStubMeshes.length > 0;
    for (const m of (grp.userData.strutMeshes || [])) m.visible = isTree && !!layers.wood;
    for (let i = 0; i < this._heroStubMeshes.length; i++) {
      const st = this._heroStubMeshes[i];
      st.mesh.visible = useHeroStubs && !!layers.wood;
      const expDist = isHalves ? halvesExplode : 0;
      st.mesh.position.copy(st.basePos).addScaledVector(st.outDir, expDist);
      if (st.wire) st.wire.visible = showWoodWire && st.mesh.visible;

      const gl = this._heroGuideLines[i];
      if (gl) {
        if (isHalves && expDist > 0.004 && st.mesh.visible) {
          const pAttr = gl.geo.getAttribute('position');
          pAttr.setXYZ(0, gl.origin.x, gl.origin.y, gl.origin.z);
          pAttr.setXYZ(1, gl.origin.x + gl.outDir.x * expDist, gl.origin.y + gl.outDir.y * expDist, gl.origin.z + gl.outDir.z * expDist);
          pAttr.needsUpdate = true;
          gl.line.computeLineDistances();
          gl.line.visible = true;
        } else {
          gl.line.visible = false;
        }
      }
    }

    if (this._heroWireMesh) this._heroWireMesh.visible = isXray ? (showShellWire && !!layers.shell) : (this.overrides.wire === true);
    if (this._epoxyWireMesh) this._epoxyWireMesh.visible = isXray ? (showEpoxyWire && !!layers.epoxy) : false;

    const showInj = isFillSub && !!layers.injector;
    if (this._demoPort) this._demoPort.group.visible = showInj;
    if (this._injector && this._demoPort && this._portDir) {
      this._injector.group.visible = showInj;
      if (showInj) {
        const approach = this._smoother(localU / 0.12);
        const injectP = this._clamp01((localU - 0.10) / 0.54);
        this._injector.group.position.copy(this._demoPort.tipWorld).addScaledVector(this._portDir, (1 - approach) * 0.085);
        this._injector.group.lookAt(this._demoPort.tipWorld.clone().add(this._portDir));
        this._injector.setInjectProgress(injectP, t);
      }
    }

    const fwMode = ns._view3d?.flickWobble?.getState()?.mode || 'idle';
    const manualSpinOrWobble = (fwMode !== 'idle' && !(this.playing && isTree && this._autoWobbleStarted && fwMode === 'wobble'));
    const userActiveRightNow = this._isDragging || now < this._userWheelUntil || manualSpinOrWobble;
    const cameraYielded = !this.playing || isComplete || this._holdCamManual || userActiveRightNow
      || (this._userCustomizedCam && !isTree && !this._beatGlide);

    if (ns.app.controls) {
      if (cameraYielded) {
        if (this._savedDamping !== null) ns.app.controls.enableDamping = this._savedDamping;
      } else {
        ns.app.controls.enableDamping = false;
      }
    }

    if (this._camChip) {
      if (isComplete && !this.playing) { this._camChip.textContent = '🎄 Finale Complete — Drag/Orbit to Explore!'; this._camChip.style.display = 'block'; }
      else if (!this.playing) { this._camChip.textContent = '⏸ Paused — Free to Explore'; this._camChip.style.display = 'block'; }
      else if (this._holdCamManual) { this._camChip.textContent = '📌 Free Cam Locked'; this._camChip.style.display = 'block'; }
      else if (manualSpinOrWobble) { this._camChip.textContent = fwMode === 'wobble' ? '🌀 Your Wobble' : '↻ Your Spin'; this._camChip.style.display = 'block'; }
      else if (this._isDragging || this._userCustomizedCam) { this._camChip.textContent = '🎮 Your Custom Angle — Click 🎯 Re-Center anytime'; this._camChip.style.display = 'block'; }
      else this._camChip.style.display = 'none';
    }

    if (!cameraYielded && ns.app.camera && ns.app.controls && this._heroPos && this._frontDir && this._bellyDir) {
      const hp = this._heroTightCenter || this._heroPos;
      const sc = this._structCenter || hp;
      const homeDist = this._getCloseHeroDist(1.0);
      const wideDist = this._structMaxDim * 1.56;
      const driftX = Math.sin(t * 0.32) * 0.014;
      const driftY = Math.sin(t * 0.22) * 0.008;

      const desiredPos = new THREE.Vector3();
      const desiredTgt = hp.clone();

      if (isBare) {
        const ang = -0.3 + localU * 1.65;
        const zoomIn = this._seg(localU, 0.78, 0.99);
        const viewDir = this._frontDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang).normalize();
        desiredTgt.copy(sc).lerp(hp, zoomIn * 0.65);
        desiredPos.copy(desiredTgt).addScaledVector(viewDir, wideDist * (1.06 - 0.56 * zoomIn));
      } else if (isSaw) {
        const focusTip = this._sawFocusEntry ? hp.clone().addScaledVector(this._sawFocusEntry.outDir, 0.025) : hp;
        const steadyDir = (this._sawZoomDir || this._bellyDir).clone().normalize();
        desiredTgt.copy(focusTip).lerp(hp, 1.0 - sawZoomBlend);
        desiredPos.copy(desiredTgt).addScaledVector(steadyDir, 0.30 + 0.09 * (1.0 - sawZoomBlend));
      } else if (isMorph) {
        const orbitAng = (localU - 0.14) * 2.2;
        const morphDir = this._bellyDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), orbitAng).normalize();
        const distBreath = homeDist * (1.04 - 0.08 * Math.sin(localU * Math.PI * 2));
        desiredPos.copy(hp).addScaledVector(morphDir, distBreath)
          .addScaledVector(this._homeUp, Math.sin(localU * Math.PI * 2) * 0.014);
      } else if (isHalves) {
        const halfDir = this._bellyDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.16 * Math.sin(localU * Math.PI)).normalize();
        desiredPos.copy(hp).addScaledVector(halfDir, homeDist * 1.32)
          .addScaledVector(this._homeUp, driftY * 0.5);
      } else if (isXray || isInject) {
        const gunShift = isFillSub ? 0.044 : (isInject ? 0.044 * (1 - cureFrac) : 0);
        const distMul = isFillSub ? 1.24 : 1.05;
        desiredPos.copy(hp).addScaledVector(this._bellyDir, homeDist * distMul)
          .addScaledVector(this._homeRight, driftX + gunShift).addScaledVector(this._homeUp, driftY);
      } else {
        const pullU = this._smoother(Math.min(1, localU / 0.56));
        const finAng = localU * Math.PI * 1.15;
        const finDir = this._frontDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), finAng).normalize();
        const endTgt = sc.clone().add(new THREE.Vector3(0, 0.04, 0));
        const endPos = endTgt.clone().addScaledVector(finDir, wideDist * 1.02);
        if (this._finaleFromPos && this._finaleFromTgt && localU < 0.62) {
          this._blendCameraSpherical(THREE, ns.app.camera, ns.app.controls, this._finaleFromPos, this._finaleFromTgt, endPos, endTgt, pullU, sc, Math.max(this._structMaxDim * 0.62, homeDist), true);
          ns.app.controls.update();
          return;
        }
        desiredTgt.copy(endTgt);
        desiredPos.copy(endPos);
      }

      if (this._beatGlide) {
        const blend = (now - this._beatGlide.startMs) / Math.max(200, this._beatGlide.durMs);
        this._blendCameraSpherical(
          THREE, ns.app.camera, ns.app.controls,
          this._beatGlide.fromPos, this._beatGlide.fromTgt,
          desiredPos, desiredTgt,
          Math.min(1, blend),
          isTree ? sc : null,
          isTree ? Math.max(this._structMaxDim * 0.62, homeDist) : 0,
          true
        );
        if (blend >= 1) this._beatGlide = null;
      } else {
        ns.app.camera.position.lerp(desiredPos, 0.065);
        ns.app.controls.target.lerp(desiredTgt, 0.095);
      }
      ns.app.controls.update();
    }

    if (this._wobbleBtn && this._spinBtn && ns._view3d?.flickWobble) {
      const ms = ns._view3d.flickWobble.getState().mode;
      this._wobbleBtn.classList.toggle('active', ms === 'wobble');
      this._spinBtn.classList.toggle('active', ms === 'spin');
    }
  }
  destroy() { this.stop(); }

  _blendCameraSpherical(THREE, camera, controls, fromPos, fromTgt, toPos, toTgt, blend, safeCenter, minSafeR, logRadius = false) {
    const e = this._smoother(blend);
    const curTgt = fromTgt.clone().lerp(toTgt, Math.pow(e, 0.80));
    const vFrom = fromPos.clone().sub(fromTgt);
    const vTo = toPos.clone().sub(toTgt);
    const rFrom = Math.max(0.08, vFrom.length());
    const rTo = Math.max(0.08, vTo.length());
    const dFrom = vFrom.divideScalar(rFrom);
    const dTo = vTo.divideScalar(rTo);

    const dot = Math.max(-1, Math.min(1, dFrom.dot(dTo)));
    const curDir = new THREE.Vector3();
    if (dot > 0.9995) curDir.copy(dTo);
    else if (dot < -0.99) {
      const side = new THREE.Vector3().crossVectors(dFrom, new THREE.Vector3(0, 1, 0));
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      side.normalize();
      curDir.copy(dFrom).applyAxisAngle(side, Math.PI * e).normalize();
    } else {
      const theta = Math.acos(dot);
      const sinT = Math.sin(theta);
      curDir.copy(dFrom).multiplyScalar(Math.sin((1 - e) * theta) / sinT)
        .addScaledVector(dTo, Math.sin(e * theta) / sinT).normalize();
    }

    const curR = logRadius
      ? rFrom * Math.pow(rTo / Math.max(0.05, rFrom), e)
      : (rFrom + (rTo - rFrom) * e);

    const pos = curTgt.clone().addScaledVector(curDir, curR);
    if (safeCenter && minSafeR > 0) {
      const rel = pos.clone().sub(safeCenter);
      if (rel.length() < minSafeR) {
        pos.copy(safeCenter).addScaledVector(rel.lengthSq() > 1e-4 ? rel.normalize() : dTo, minSafeR);
      }
    }
    camera.position.copy(pos);
    controls.target.copy(curTgt);
  }
}

globalThis.DemoDirector = DemoDirector;
if (typeof module !== 'undefined' && module.exports) module.exports = DemoDirector;