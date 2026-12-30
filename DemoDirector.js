/**
 * DemoDirector — Real-time 7-Beat Pitch Showcase with Silky 60fps Cooperative Camera:
 *   1. Toy Dowels     : True 60fps 3-dowel Ball-and-Stick Toy Joint -> morphs dowels into lumber,
 *                       rotates 3D joint angles, twists axial rolls & scales profiles inside a Candy-Gel sphere.
 *   2. CNC Saw Cuts   : Beams back out 135mm (NO cover!) -> zoom onto ONE tip -> 2-inch spinning
 *                       carbide saw slowly shapes each compound miter -> beams push back together & fit!
 *   3. Liquid Morph   : Enclosing candy sphere melts 100% -> 50% -> 0% into sculpted wood-hug sleeves.
 *   4. Two Halves     : Two 3D-printed clamshell halves glide in from opposite sides and snap shut around wood.
 *   5. X-Ray & Mesh   : Blue Fresnel X-Ray glass over glowing epoxy core, followed by CAD wireframe.
 *   6. Inject & Cure  : Clear formwork + 2K Epoxy Injector Gun fills amber wood-dust resin -> gem cure.
 *   7. 🎄 Xmas Tree   : Silky pull-back from hero joint revealing the glowing twisted helical Christmas Tree!
 */
class DemoDirector {

  static BEATS = [
      {
        id: 'bare', label: '1. Bare Tree', start: 0.0, end: 5.5,
        title: 'Raw Lumber Space-Frame — No Connectors Yet',
        sub: 'Crisp dimensional walnut lumber & slender craft sticks arranged as a twisted helical tree.',
        badges: ['Dimensional Lumber', 'Twisted Space-Frame']
      },
      {
        id: 'saw', label: '2. Saw Cuts', start: 5.5, end: 14.5,
        title: 'CNC Saw Shaping & Precision Miter Fit',
        sub: 'One raw square board isolated -> plunge saw shapes each miter -> beams nest cleanly!',
        badges: ['Isolated Tip Shaping', 'Zero Shaft Collision', 'Puzzle-Piece Fit']
      },
      {
        id: 'morph', label: '3. Sculpt & Gloss', start: 14.5, end: 22.0,
        title: 'Sculpted Double-Layer Candy + Epoxy Hub',
        sub: 'Translucent mirror-gloss outer shell over a glossy amber epoxy core — tailored around heavy boards & slender sticks.',
        badges: ['Double-Layer Gloss', 'Zero-Glow Physical Depth', 'Tailored Sleeves']
      },
      {
        id: 'halves', label: '4. Two Halves', start: 22.0, end: 28.0,
        title: 'Two 3D-Printed Clamshell Halves Snap Shut',
        sub: 'Two thin-walled shell halves glide around the mitered timber, locking it in a self-aligning 3D jig.',
        badges: ['2-Piece Clamshell', 'Self-Aligning Jig']
      },
      {
        id: 'xray', label: '5. X-Ray/Wire', start: 28.0, end: 33.5,
        title: 'Blue Fresnel X-Ray Glass + CAD Wireframe',
        sub: 'Inspecting the internal structural resin jacket and clean multi-layer surface topology.',
        badges: ['Fresnel X-Ray', 'CAD Wireframe']
      },
      {
        id: 'inject', label: '6. Inject/Cure', start: 33.5, end: 41.0,
        title: '2K Epoxy + Wood Dust → Double-Layer Gloss Cure',
        sub: 'Motorized injector pumps amber resin from the nozzle around every beam, curing beneath the clear shell.',
        badges: ['2K Epoxy Injector', 'Clear Formwork → Gloss']
      },
      {
        id: 'tree', label: '7. 🎄 Tree Finale', start: 41.0, end: 51.0,
        title: '🎄 NodeShells — Twisted Helical Tree Finale!',
        sub: 'Pulling gracefully back from the joint to reveal every sculpted double-gloss hub across the tree!',
        badges: ['16 Sculpted Hubs', 'Double-Layer Candy Glass', 'Space = Pause']
      }
    ];
  static TOTAL_DUR = 51.0;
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

      this._toyGroup = null;
      this._toySphereMesh = null;
      this._toySphereMat = null;
      this._toyArms = [];

      this._sawGroup = null;
      this._sawBlade = null;
      this._sawBeamEntries = [];
      this._sawFocusEntry = null;
      this._sawBgChunks = [];
      this._sawZoomDir = null;
      this._sawTipFocusPos = null;

      this._clamshellGroup = null;
      this._clamshellA = null;
      this._clamshellB = null;
      this._clamshellPlaneA = null;
      this._clamshellPlaneB = null;
      this._clamshellSplitN = null;
      this._clamshellMatA = null;
      this._clamshellMatB = null;

      this._simpleBallsGroup = null;
      this._ballShellMat = null;
      this._heroBallMat = null;
      this._heroBallMesh = null;
      this._otherShellEntries = [];
      this._treePlasmaEntries = [];
      this._treeLights = [];
      this._heroStubMeshes = [];
      this._heroGuideLines = [];
      this._morphFrames = [];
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
    return Math.max(0.0085, (this.owner.state.epoxyJacketMm || 7.5) / 1000);
  }

  _buildToyJointRig() {
      const ns = this.owner;
      const THREE = ns.app.THREE;
      const grp = ns.rootGroup;
      if (!grp || typeof CinemaProps === 'undefined') return;

      const anchor = this._heroSphereCenter || this._heroPos;
      this._toyGroup = new THREE.Group();
      this._toyGroup.name = 'DemoToyJointRig';
      this._toyGroup.position.copy(anchor);
      this._toyGroup.visible = false;
      grp.add(this._toyGroup);

      this._toySphereMat = typeof CinemaFX !== 'undefined'
        ? CinemaFX.createCandyGelMaterial(THREE, { color: '#e11d48', opacity: 0.86, glow: 0.80 })
        : TrussRenderer._makeShellMaterial(THREE, { shellFinish: 'gem', shellColor: '#e11d48', shellOpacity: 0.86 });
      this._toySphereMesh = new THREE.Mesh(new THREE.SphereGeometry(0.023, 56, 40), this._toySphereMat);
      this._toySphereMesh.renderOrder = 6;
      this._toySphereMesh.raycast = () => {};
      this._toyGroup.add(this._toySphereMesh);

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
      const targetSpecs = [
        { w: 0.038, h: 0.038, prof: '2x2', rollMax: 1.35 },
        { w: 0.019, h: 0.058, prof: '1x3', rollMax: -1.65 },
        { w: 0.008, h: 0.022, prof: 'lath', rollMax: 2.20 }
      ];

      const armLen = 0.28;
      const zAxis = new THREE.Vector3(0, 0, 1);
      const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      this._toyArms = [];

      for (let k = 0; k < 3; k++) {
        const spec = targetSpecs[k];
        const aimGrp = new THREE.Group();
        const rollGrp = new THREE.Group();
        aimGrp.add(rollGrp);
        this._toyGroup.add(aimGrp);

        const seed = [((k * 1.73 + 0.41) % 7.3), ((k * 2.39 + 0.83) % 5.9), ((k * 0.97 + 0.27) % 6.1)];
      const mat = typeof WoodMaterial3D !== 'undefined'
        ? WoodMaterial3D.create(THREE, { preset: ns.state.woodPreset || 'walnut', profileId: spec.prof, grainAxis: 'z', scaleRef: 0.12, boardSeed: seed, lightness: ns.state.woodLightness || 1.25 })
        : new THREE.MeshStandardMaterial({ color: 0xa67642, roughness: 0.62 });

      // True 60fps continuous vertex-blended dowel <-> board geometry (ZERO popping, ZERO rings!)
      const dowelGeo = CinemaProps.buildSuperellipseStrutGeo(THREE, { w: 0.018, h: 0.018, totalLength: armLen }, 1.0, 0.0, armLen);
      const boardGeo = CinemaProps.buildSuperellipseStrutGeo(THREE, { w: spec.w, h: spec.h, totalLength: armLen }, 0.0, 0.0, armLen);
      const dPos = new Float32Array(dowelGeo.getAttribute('position').array);
      const dNrm = new Float32Array(dowelGeo.getAttribute('normal').array);
      const bPos = new Float32Array(boardGeo.getAttribute('position').array);
      const bNrm = new Float32Array(boardGeo.getAttribute('normal').array);
      const morphGeo = dowelGeo.clone();
      boardGeo.dispose();
      dowelGeo.dispose();

      const armMesh = new THREE.Mesh(morphGeo, mat);
      armMesh.castShadow = true; armMesh.raycast = () => {};
      rollGrp.add(armMesh);
      const steps = [armMesh];
      const collar = null;
      const collarMat = null;
      aimGrp.quaternion.setFromUnitVectors(zAxis, baseDirs[k]);
        this._toyArms.push({
          aimGrp, rollGrp, steps, mat, collar, collarMat,
          baseDir: baseDirs[k], swingDir: swingDirs[k],
          rollMax: spec.rollMax, zAxis, morphGeo, dPos, dNrm, bPos, bNrm
        });
      }
    }
  /**
   * Builds Beat 2 (CNC Saw Shaping — PURE WOOD, ZERO COVER):
   *   - Beams back out cleanly 135mm into open space
   *   - Picks ONE front-facing beam with >=2 miter cuts for zoomed-in 2-inch saw shaping
   */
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

      const mkWood = () => (typeof WoodMaterial3D !== 'undefined'
        ? WoodMaterial3D.create(THREE, { preset: ns.state.woodPreset || 'walnut', profileId: s.profileId, grainAxis: 'z', scaleRef: 0.12, boardSeed: seed, lightness: ns.state.woodLightness || 1.25 })
        : new THREE.MeshStandardMaterial({ color: 0xa67642, roughness: 0.62 }));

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

        const pf = typeof CinemaProps.computeCutPlungeFrame === 'function'
          ? CinemaProps.computeCutPlungeFrame(THREE, ch, 0.056, 0.011, this._bellyDir)
          : { faceCenter: new THREE.Vector3(ch.centroid.x, ch.centroid.y, ch.centroid.z), normal: nVec, plungeDir: tang, cutCenterDist: 0.032, waitDist: 0.095 };
        chunks.push({
          mesh: cMesh,
          basePos: basePos.clone(),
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
      const hp = this._heroTightCenter || this._heroPos;
      this._sawTipFocusPos = hp.clone().addScaledVector(fDir, DemoDirector.SAW_EXPLODE_M);
      const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), fDir);
      if (side.lengthSq() < 0.02) side.set(1, 0, 0);
      side.normalize();
      const bDir = this._bellyDir || new THREE.Vector3(0.4, -0.25, 0.88).normalize();
      if (side.dot(bDir) < 0) side.negate();
      this._sawZoomDir = bDir.clone().lerp(side, 0.45).normalize();
    }

    // Small 2-inch (52mm diameter) CNC Carbide Saw Blade + Spindle
    this._sawBlade = CinemaProps.buildSawBlade(THREE, 0.056);
    this._sawBlade.visible = false;
    this._sawGroup.add(this._sawBlade);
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
      ? CinemaFX.createCandyGelMaterial(THREE, { color: hex, opacity: 0.72, glow: 0.80, isCutaway: true, clippingPlanes: [plane] })
      : TrussRenderer._makeShellMaterial(THREE, { shellFinish: 'gem', shellColor: hex, shellOpacity: 0.72, isCutaway: true, clippingPlanes: [plane] }));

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
        const steps = 40;
        this._morphFrames = [];
        const morphEpoxy = this._getMorphEpoxy();
        const P = ns.model.nodes[heroIdx] || ns.model.nodes[0];
        const boxHalf = Math.max(0.115, ((ns.state.sleeveLenMm + 28) / 1000) + 0.042);
        const fixedBounds = {
          minX: P.x - boxHalf, maxX: P.x + boxHalf,
          minY: P.y - boxHalf, maxY: P.y + boxHalf,
          minZ: P.z - boxHalf, maxZ: P.z + boxHalf
        };

        const makeGlossRed = () => (
          typeof CinemaFX !== 'undefined' && CinemaFX.createRichGlossMaterial
            ? CinemaFX.createRichGlossMaterial(THREE, { color: '#c4121f' })
            : new (THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial)({
                color: 0xc4121f, roughness: 0.14, metalness: 0.0,
                clearcoat: 0.65, clearcoatRoughness: 0.09, envMapIntensity: 1.05
              })
        );
        const sharedMorphMat = makeGlossRed();

        for (let i = 0; i < steps; i++) {
          if (this._cancelRequested) break;
          const u = steps > 1 ? i / (steps - 1) : 0;
          // 0.00 -> 0.62: Concept Sphere (1.0) shrink-wraps smoothly into Wood-Hugging Sleeves (0.0)
          // 0.62 -> 1.00: Sleeves gently breathe & flare outward before settling
          const m = u < 0.62 ? (1.0 - this._smoother(u / 0.62)) : 0.0;
          const sleeveWave = u > 0.50 ? Math.sin(((u - 0.50) / 0.50) * Math.PI) : 0.0;

          if (i % 4 === 0 || i === steps - 1) {
            this._showLoader(`Sculpting Sphere → Hub Morph ${i + 1} / ${steps}…`);
            await new Promise(r => setTimeout(r, 0));
          }

          const sh = ShellGenerator.generateNodeShell(THREE, ns.model, heroIdx, {
            wallThickness: ns.state.wallThicknessMm / 1000,
            epoxyJacket: morphEpoxy,
            hubFlare: Math.min(0.72, ns.state.hubFlare + sleeveWave * 0.24),
            sleeveLen: (ns.state.sleeveLenMm + sleeveWave * 20) / 1000,
            sleeveCollar: ns.state.sleeveCollarMm / 1000,
            blendR: (Math.max(13, ns.state.blendRMm) + sleeveWave * 4) / 1000,
            hubMode: 'sphere-morph',
            hubMorph: m,
            smoothContinuous: false,
            hubBackTuck: ns.state.hubBackTuck,
            hubSpherePad: ns.state.hubSpherePadMm / 1000,
            fixedBounds,
            resolution: 62,
            smoothPasses: 14,
            smoothNormalPasses: 4,
            skipEpoxy: true,
            cutItemsById: ns.state.cutEnabled ? cutMap : null
          });
          if (!sh || !sh.shellGeo) continue;

          const mesh = new THREE.Mesh(sh.shellGeo, sharedMorphMat);
          mesh.renderOrder = 6; mesh.visible = false; mesh.raycast = () => {};
          shellsGroup.add(mesh);

          this._morphFrames.push({
            m, u, mesh, epMesh: null, geo: sh.shellGeo, epGeo: null,
            mat: i === 0 ? sharedMorphMat : null, epMat: null, epInnerMat: null,
            useHeroMesh: false
          });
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

      if (this._toyGroup) {
        this._toyGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this._toyGroup.parent?.remove(this._toyGroup);
        this._toyGroup = null;
      }
      this._toySphereMesh = null; this._toySphereMat = null; this._toyArms = [];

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
      for (const f of this._morphFrames) {
        if (f.mesh) f.mesh.parent?.remove(f.mesh);
        if (f.epMesh) f.epMesh.parent?.remove(f.epMesh);
        f.geo?.dispose(); f.epGeo?.dispose();
        f.mat?.dispose(); f.epMat?.dispose(); f.epInnerMat?.dispose();
      }
      this._morphFrames = [];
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

      const recCb = makeElement('input', {
        type: 'checkbox', checked: !!this.recordMode,
        onchange: (e) => { this.recordMode = !!e.target.checked; this._inlineCaptureDone = false; }
      });
      const recQSel = makeElement('select', {
        className: 'ns-qselect', style: { padding: '2px 5px', fontSize: '10px' },
        onchange: (e) => { this.recordQuality = e.target.value; }
      }, [
        makeElement('option', { value: 'fast', selected: this.recordQuality === 'fast' }, '24f·72³'),
        makeElement('option', { value: 'hd', selected: this.recordQuality === 'hd' }, '36f·96³'),
        makeElement('option', { value: 'ultra', selected: this.recordQuality === 'ultra' }, '48f·112³')
      ]);
      const recWrap = makeElement('label', {
        title: 'Pause right at Beat 3 (Morph) to capture high-res SDF shape/color/texture frames, count down 5-4-3-2-1, then resume seamlessly!',
        style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '700', color: '#fca5a5', cursor: 'pointer', padding: '3px 7px', borderRadius: '7px', border: '1px solid rgba(248,113,113,0.45)', background: 'rgba(127,29,29,0.28)' }
      }, [recCb, '⏺ Record', recQSel]);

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
        title: 'Render processor-intensive HD SDF morph/rotation/texture video (.webm / .webp) for editing!',
        style: { borderColor: '#f472b6', background: '#500724', color: '#fbcfe8' },
        onclick: () => { this.stop(); this.owner.morphStudio?.openConfigDialog(); }
      }, '🎞️ HD Video Studio');

      const treeBtn = makeElement('button', { className: 'ns-demo-btn', onclick: () => this.switchDemoStructure('tree') }, '🎄 Tree');
      const archBtn = makeElement('button', { className: 'ns-demo-btn', onclick: () => this.switchDemoStructure('arch') }, '🌉 Arch');
      const exitBtn = makeElement('button', { className: 'ns-demo-btn ns-demo-btn-exit', onclick: () => this.stop() }, '✕ Studio');
      const mkSep = () => makeElement('div', { className: 'ns-qsep' });

      const dock = makeElement('div', { className: 'ns-demo-dock' }, [
        makeElement('div', { className: 'ns-demo-row' }, [this._playBtn, ...beatPills, mkSep(), recWrap, movieBtn, treeBtn, archBtn, exitBtn]),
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
      if (opts.recordMode !== undefined) this.recordMode = !!opts.recordMode;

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
        this._showLoader('Staging Toy Dowel → CNC Saw → Clamshell → Tree Demo…');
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
        const wideDist = this._structMaxDim * 1.48;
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
      if (beatId === 'bare' || beatId === 'morph') this._inlineCaptureDone = false;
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

        if (this.playing && beat.id === 'morph' && this.recordMode && !this._inlineCaptureDone && !this._inCaptureOrCountdown && localU >= 0.04) {
          this._runInlineRecordCaptureAndCountdown();
          return;
        }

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
        const useInlineFrames = this.recordMode && this._inlineMorphFrames.length > 0;

        if (this._hdMorphCanvas) {
          if (isMorph && useInlineFrames && this.playing && !this._holdCamManual && !this._isDragging && !this._userCustomizedCam) {
            const frames = this._inlineMorphFrames;
            const idx = Math.min(frames.length - 1, Math.round(localU * (frames.length - 1)));
            const img = frames[idx];
            const w = this._inlineMorphW || 1280, h = this._inlineMorphH || 720;
            if (this._hdMorphCanvas.width !== w || this._hdMorphCanvas.height !== h) {
              this._hdMorphCanvas.width = w; this._hdMorphCanvas.height = h;
            }
            const ctx = this._hdMorphCanvas.getContext('2d');
            ctx.clearRect(0, 0, w, h);
            if (img) ctx.drawImage(img, 0, 0, w, h);
            this._hdMorphCanvas.style.opacity = String(Math.min(this._smooth(localU / 0.06), this._smooth((1 - localU) / 0.08)));
            this._hdMorphCanvas.style.display = 'block';
          } else {
            this._hdMorphCanvas.style.display = 'none';
          }
        }

        if (this._toyGroup) this._toyGroup.visible = false;

        let sawZoomBlend = 0.0;
        if (this._sawGroup) {
          this._sawGroup.visible = isSaw;
          if (!isSaw && this._sawBlade) this._sawBlade.visible = false;
          if (isSaw) {
            const isolateOthers = localU < 0.80;
            const returnU = this._seg(localU, 0.80, 0.96);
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
            const cutWinStart = 0.08, cutWinEnd = 0.78;
            const cutSlot = (cutWinEnd - cutWinStart) / focusCount;
            let activeCut = null, activeCutPhase = 0;

            for (let k = 0; k < focusChunks.length; k++) {
              const ch = focusChunks[k];
              const cStart = cutWinStart + k * cutSlot;
              const cEnd = cStart + cutSlot;
              const sliceAt = cStart + cutSlot * 0.60;

              if (localU < sliceAt) {
                ch.mesh.position.copy(ch.basePos);
                ch.mesh.quaternion.copy(ch.baseQuat);
                ch.mesh.visible = true;
              } else {
                const dtDrop = (localU - sliceAt) * 4.2;
                ch.mesh.position.copy(ch.basePos)
                  .addScaledVector(ch.cutNormal, Math.min(0.055, dtDrop * 0.048))
                  .add(new THREE.Vector3(0, -0.5 * 0.32 * dtDrop * dtDrop, 0));
                const qSpin = new THREE.Quaternion().setFromAxisAngle(ch.sweepDir, dtDrop * 1.9);
                ch.mesh.quaternion.copy(ch.baseQuat).premultiply(qSpin);
                ch.mesh.visible = dtDrop < 1.8;
              }
              if (localU >= cStart && localU < cEnd) { activeCut = ch; activeCutPhase = (localU - cStart) / cutSlot; }
            }

            for (const ch of this._sawBgChunks) ch.mesh.visible = false;

            if (this._sawBlade) {
              if (activeCut && localU < 0.79) {
                this._sawBlade.visible = true;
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
                this._sawBlade.position.copy(activeCut.centroidWorld)
                  .addScaledVector(pDir, distOff)
                  .addScaledVector(activeCut.cutNormal, 0.0012);
                this._sawBlade.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), activeCut.cutNormal);
                if (this._sawBlade.userData.spinGrp) this._sawBlade.userData.spinGrp.rotation.z = t * 28.0;
              } else {
                this._sawBlade.visible = false;
              }
            }

            if (this._subEl) {
              if (localU < 0.10) this._subEl.textContent = 'Isolating ONE raw square-ended board for clean precision shaping…';
              else if (localU < 0.79) this._subEl.textContent = 'Plunge saw slices cleanly from the outside edge — shaft stays completely clear of the wood!';
              else this._subEl.textContent = 'Other newly mitered beams slide back in and nest together like puzzle pieces!';
            }
          }
        }

        // Beat 3 (Sphere -> Sculpt & Smoked-Glass Reveal): 40-frame locked-bounds SDF melt + 60fps shader & orbit!
        let activeMorphIdx = -1;
        let morphShowsLiveHero = false;
        if (isMorph && !useInlineFrames && this._morphFrames.length > 0) {
          const frameU = this._clamp01((localU - 0.06) / 0.90);
          activeMorphIdx = Math.min(this._morphFrames.length - 1, Math.round(frameU * (this._morphFrames.length - 1)));
          if (this._morphFrames[activeMorphIdx]?.useHeroMesh) morphShowsLiveHero = true;

          const sharedMat = this._morphFrames[0]?.mat;
          if (sharedMat) {
            // Smooth 60fps shader transition: Pure Candy Red -> Dark Smoked Glass (see mitered wood inside!) -> Mirror Red
            const glassIn = this._seg(localU, 0.50, 0.64);
            const glassOut = this._seg(localU, 0.84, 0.96);
            const glassAmt = glassIn * (1.0 - glassOut);
            const redCol = new THREE.Color('#c4121f');
            const smokeCol = new THREE.Color('#161b24');
            sharedMat.color.copy(redCol).lerp(smokeCol, glassAmt);
            const op = 1.0 - glassAmt * 0.70;
            sharedMat.opacity = op;
            sharedMat.transparent = op < 0.99;
            sharedMat.depthWrite = op >= 0.95;
            sharedMat.roughness = 0.14 - glassAmt * 0.09;
            sharedMat.clearcoat = 0.68 + glassAmt * 0.30;
            sharedMat.clearcoatRoughness = 0.09 - glassAmt * 0.055;
            sharedMat.envMapIntensity = 1.05 + glassAmt * 0.42;
          }
        }
        for (let i = 0; i < this._morphFrames.length; i++) {
          const f = this._morphFrames[i];
          const showThis = isMorph && !useInlineFrames && (i === activeMorphIdx);
          if (f.mesh) f.mesh.visible = showThis && !!layers.shell;
          if (f.epMesh) f.epMesh.visible = false;
        }

        if (isMorph && this._titleEl && this._subEl) {
          if (localU < 0.50) {
            this._titleEl.textContent = 'Sphere → Sculpted Wood-Hugging Form-Shell';
            this._subEl.textContent = 'Enclosing concept sphere shrink-wraps & telescopes into sleeves tailored to heavy boards & thin sticks.';
          } else if (localU < 0.86) {
            this._titleEl.textContent = 'Smoked Reflective Glass Reveal';
            this._subEl.textContent = '60fps smoked-glass sweep reveals the compound-mitered walnut timber nested cleanly inside!';
          } else {
            this._titleEl.textContent = 'Mirror-Gloss Structural Hub Ready for Split-Jig';
            this._subEl.textContent = 'Cured candy-red polymer profile hugs every beam angle with smooth stress-relieved fillets.';
          }
        }

        if (this._clamshellGroup) {
          this._clamshellGroup.visible = isHalves && !!layers.shell;
          if (isHalves && this._clamshellA && this._clamshellB && this._clamshellSplitN) {
            const closeU = this._seg(localU, 0.10, 0.78);
            const sep = 0.055 * (1.0 - closeU);
            const hp = this._heroTightCenter || this._heroPos;
            const liftY = grp.userData?.groundOffsetY || 0;

            this._clamshellA.position.set(0, liftY, 0).addScaledVector(this._clamshellSplitN, -sep);
            this._clamshellB.position.set(0, liftY, 0).addScaledVector(this._clamshellSplitN, +sep);

            const seamA = hp.clone().addScaledVector(this._clamshellSplitN, -sep);
            const seamB = hp.clone().addScaledVector(this._clamshellSplitN, +sep);
            this._clamshellPlaneA.setFromNormalAndCoplanarPoint(this._clamshellSplitN.clone().negate(), seamA);
            this._clamshellPlaneB.setFromNormalAndCoplanarPoint(this._clamshellSplitN.clone(), seamB);

            if (this._subEl) {
              this._subEl.textContent = sep > 0.005
                ? 'Two thin-walled 3D-printed shell halves gliding over the fitted compound-mitered wood…'
                : 'Halves snapped shut! Hollow interior sockets hold every beam in exact alignment for epoxy.';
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
          if ((isTree && layers.others) || (isBare && localU > 0.60 && layers.shell)) {
            entry.obj.visible = layers.shell;
            entry.obj.material = entry.mat;
            const bareFade = isBare ? this._seg(localU, 0.60, 0.94) : 1.0;
            const twinkle = 0.72 + 0.28 * Math.sin(t * 4.5 + entry.idx * 1.1);
            const lit = this._clamp01((treeIgnite * 1.35 - entry.hNorm * 0.35)) * twinkle;
            const cShift = (entry.idx * 0.17 + localU * 0.42) % 1;
            const jCol = typeof CinemaFX !== 'undefined' ? CinemaFX.sampleCandyColor(THREE, cShift) : new THREE.Color(entry.baseHex);
            if (typeof CinemaFX !== 'undefined') {
              CinemaFX.updateCandyGelMaterial(entry.mat, {
                color: isBare ? '#c4121f' : (entry.isFinial ? '#f94d16' : jCol),
                opacity: (isBare ? 0.68 * bareFade : (0.72 - treeNixie * 0.26)),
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
            if (o.name.startsWith('NodeShell_')) {
              const isHero = (o.name === `NodeShell_${hero}` || o.name.startsWith(`NodeShell_${hero}_`));
              if (isHero) {
                o.material = activeHeroMat;
                if (isBare || isSaw || isHalves || isFillSub) o.visible = false;
                else if (isMorph) o.visible = !useInlineFrames && layers.shell && morphShowsLiveHero;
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

        const useHeroStubs = (isMorph || isHalves || isXray || isInject) && this._heroStubMeshes.length > 0;
        for (const m of (grp.userData.strutMeshes || [])) m.visible = (isBare || isTree) && !!layers.wood;
        for (let i = 0; i < this._heroStubMeshes.length; i++) {
          const st = this._heroStubMeshes[i];
          st.mesh.visible = useHeroStubs && !!layers.wood;
          st.mesh.position.copy(st.basePos);
          if (st.wire) st.wire.visible = showWoodWire && st.mesh.visible;
          if (this._heroGuideLines[i]) this._heroGuideLines[i].line.visible = false;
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
          const wideDist = this._structMaxDim * 1.48;
          const driftX = Math.sin(t * 0.32) * 0.014;
          const driftY = Math.sin(t * 0.22) * 0.008;

          const desiredPos = new THREE.Vector3();
          const desiredTgt = hp.clone();

          if (isMorph && useInlineFrames && this._inlineMorphCamPos && this._inlineMorphCamTgt) {
            ns.app.camera.position.copy(this._inlineMorphCamPos);
            ns.app.controls.target.copy(this._inlineMorphCamTgt);
            ns.app.controls.update();
            return;
          } else if (isSaw) {
            const focusTip = this._sawFocusEntry ? hp.clone().addScaledVector(this._sawFocusEntry.outDir, 0.025) : hp;
            const steadyDir = (this._sawZoomDir || this._bellyDir).clone().normalize();
            desiredTgt.copy(focusTip).lerp(hp, 1.0 - sawZoomBlend);
            desiredPos.copy(desiredTgt).addScaledVector(steadyDir, 0.29 + 0.09 * (1.0 - sawZoomBlend));
          } else if (isBare) {
            const ang = Math.sin(t * 0.28) * 0.22;
            const viewDir = this._frontDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang).normalize();
            desiredTgt.copy(sc);
            desiredPos.copy(sc).addScaledVector(viewDir, wideDist * 0.98);
          } else if (isMorph) {
            const orbitAng = (localU - 0.16) * 1.15;
            const morphDir = this._bellyDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), orbitAng).normalize();
            const distBreath = homeDist * (1.06 - 0.09 * Math.sin(localU * Math.PI));
            desiredPos.copy(hp).addScaledVector(morphDir, distBreath)
              .addScaledVector(this._homeUp, Math.sin(localU * Math.PI * 2) * 0.012);
          } else if (isHalves) {
            const halfDir = this._bellyDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.14 * Math.sin(localU * Math.PI)).normalize();
            desiredPos.copy(hp).addScaledVector(halfDir, homeDist * 1.18)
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

  async _runInlineRecordCaptureAndCountdown() {
      if (this._inCaptureOrCountdown || this._inlineCaptureDone) return;
      this._inCaptureOrCountdown = true;
      const ns = this.owner;
      const THREE = ns.app.THREE;
      const renderer = ns.app.renderer;
      const scene = ns.app.scene;
      const camera = ns.app.camera;
      const controls = ns.app.controls;
      const glCanvas = renderer.domElement;
      const grp = ns.rootGroup;
      const shellsGroup = grp?.userData?.shellsGroup;
      if (!shellsGroup || typeof ShellGenerator === 'undefined') {
        this._inlineCaptureDone = true; this._inCaptureOrCountdown = false; return;
      }

      const qMap = {
        fast:  { frames: 28, res: 72,  sp: 14, sn: 4 },
        hd:    { frames: 48, res: 108, sp: 20, sn: 5 },
        ultra: { frames: 64, res: 140, sp: 28, sn: 7 }
      };
      const q = qMap[this.recordQuality] || qMap.hd;

      const hp = this._heroTightCenter || this._heroPos;
      const homeDist = this._getCloseHeroDist(1.0);
      const lockPos = this._userCustomizedCam
        ? camera.position.clone()
        : hp.clone().addScaledVector(this._bellyDir, homeDist);
      const lockTgt = this._userCustomizedCam ? controls.target.clone() : hp.clone();
      camera.position.copy(lockPos);
      controls.target.copy(lockTgt);
      camera.lookAt(lockTgt);
      camera.updateMatrixWorld(true);
      this._inlineMorphCamPos = lockPos.clone();
      this._inlineMorphCamTgt = lockTgt.clone();

      if (this._toyGroup) this._toyGroup.visible = false;
      if (this._sawGroup) this._sawGroup.visible = false;
      if (this._clamshellGroup) this._clamshellGroup.visible = false;
      for (const m of (grp.userData.strutMeshes || [])) m.visible = false;
      for (const st of this._heroStubMeshes) { st.mesh.visible = true; st.mesh.position.copy(st.basePos); }
      shellsGroup.traverse((o) => {
        if (o.isMesh && (o.name.startsWith('NodeShell_') || o.name.startsWith('EpoxyCore_'))) o.visible = false;
      });
      const prevGrid = ns._gridHelper ? ns._gridHelper.visible : false;
      if (ns._gridHelper) ns._gridHelper.visible = false;

      const capMat = (typeof CinemaFX !== 'undefined' && CinemaFX.createRichGlossMaterial)
        ? CinemaFX.createRichGlossMaterial(THREE, { color: '#c4121f' })
        : new (THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial)({
            color: 0xc4121f, roughness: 0.14, metalness: 0.0,
            clearcoat: 0.65, clearcoatRoughness: 0.09, envMapIntensity: 1.05
          });

      let skipNow = false;
      const titleEl = makeElement('div', { className: 'ns-rec-slate-title' }, '⏸ PAUSE YOUR SCREEN RECORDING');
      const txtEl = makeElement('div', { className: 'ns-demo-loader-txt' }, `Capturing pure glossy red morph (0 / ${q.frames} @ ${q.res}³)…`);
      const subEl = makeElement('div', { className: 'ns-demo-loader-sub' }, `Snip out this slate in your editor — ${q.sp} Taubin + ${q.sn} normal smoothing passes reflecting Venice Sunset!`);
      const barFill = makeElement('div', { className: 'ns-demo-prog-fill', style: { width: '0%' } });
      const thumbImg = makeElement('img', {
        style: { display: 'none', width: '100%', maxHeight: '165px', objectFit: 'contain', borderRadius: '8px', marginTop: '10px', border: '1px solid rgba(255,255,255,0.18)', background: '#070a10' }
      });
      const actionBtn = makeElement('button', {
        className: 'ns-demo-btn ns-demo-btn-exit', style: { marginTop: '12px' },
        onclick: () => { skipNow = true; }
      }, '✕ Skip Capture');

      this._recSlateEl = makeElement('div', { className: 'ns-rec-slate' }, [
        makeElement('div', { className: 'ns-rec-slate-card' }, [
          titleEl, txtEl, makeElement('div', { className: 'ns-demo-prog', style: { marginTop: '10px' } }, [barFill]),
          subEl, thumbImg, actionBtn
        ])
      ]);
      this.owner.rootElement.appendChild(this._recSlateEl);
      await new Promise(r => setTimeout(r, 1200));

      this._inlineMorphFrames = [];
      const outW = Math.min(1280, glCanvas.width);
      const outH = Math.round(glCanvas.height * (outW / Math.max(1, glCanvas.width)));
      this._inlineMorphW = outW; this._inlineMorphH = outH;
      const blitCanvas = document.createElement('canvas');
      blitCanvas.width = outW; blitCanvas.height = outH;
      const bctx = blitCanvas.getContext('2d');
      const cutMap = grp.userData.cutItemsById || null;
      const morphEpoxy = this._getMorphEpoxy();

      try {
        for (let i = 0; i < q.frames; i++) {
          if (skipNow || !this.active) break;
          const u = q.frames > 1 ? (i / (q.frames - 1)) : 0;
          const m = u < 0.55 ? (1.0 - this._smoother(u / 0.55)) : 0.0;
          const sleeveGrow = u > 0.50 ? Math.sin(((u - 0.50) / 0.50) * Math.PI) : 0;

          txtEl.textContent = `Capturing frame ${i + 1} / ${q.frames}  •  ${Math.round(m * 100)}% Sphere (${q.res}³ · ${q.sp}p)`;
          barFill.style.width = `${Math.round(((i + 1) / q.frames) * 100)}%`;
          await new Promise(r => setTimeout(r, 8));

          const sh = ShellGenerator.generateNodeShell(THREE, ns.model, this._heroNodeIdx, {
            wallThickness: ns.state.wallThicknessMm / 1000,
            epoxyJacket: morphEpoxy,
            hubFlare: Math.min(0.74, ns.state.hubFlare + sleeveGrow * 0.30),
            sleeveLen: (ns.state.sleeveLenMm + sleeveGrow * 22) / 1000,
            sleeveCollar: ns.state.sleeveCollarMm / 1000,
            blendR: (Math.max(14, ns.state.blendRMm) + sleeveGrow * 6) / 1000,
            hubMode: 'sphere-morph',
            hubMorph: m,
            smoothContinuous: true,
            hubBackTuck: ns.state.hubBackTuck,
            hubSpherePad: ns.state.hubSpherePadMm / 1000,
            resolution: q.res,
            smoothPasses: q.sp,
            smoothNormalPasses: q.sn,
            skipEpoxy: true,
            cutItemsById: ns.state.cutEnabled ? cutMap : null
          });
          if (!sh || !sh.shellGeo) continue;

          const mesh = new THREE.Mesh(sh.shellGeo, capMat);
          shellsGroup.add(mesh);
          renderer.render(scene, camera);

          bctx.clearRect(0, 0, outW, outH);
          bctx.drawImage(glCanvas, 0, 0, outW, outH);
          const url = blitCanvas.toDataURL('image/webp', 0.96);
          const img = new Image(); img.src = url;
          await new Promise((res) => { img.onload = res; img.onerror = res; });
          this._inlineMorphFrames.push(img);
          thumbImg.src = url; thumbImg.style.display = 'block';

          shellsGroup.remove(mesh);
          sh.shellGeo.dispose();
        }
      } catch (err) {
        console.error('Inline morph capture failed:', err);
      } finally {
        capMat.dispose();
        if (ns._gridHelper) ns._gridHelper.visible = prevGrid;
      }

      if (this._inlineMorphFrames.length > 0 && this.active && !skipNow) {
        let startEarly = false;
        actionBtn.textContent = '▶ Resume Right Now';
        actionBtn.className = 'ns-demo-btn ns-demo-btn-play';
        actionBtn.onclick = () => { startEarly = true; };
        titleEl.textContent = '▶ RESUME YOUR SCREEN RECORDING';
        barFill.style.width = '100%';
        for (let sec = 5; sec >= 1; sec--) {
          if (startEarly || !this.active) break;
          txtEl.textContent = `Continuing seamlessly in ${sec}…`;
          subEl.textContent = `${this._inlineMorphFrames.length} pixel-aligned ${q.res}³ HD frames ready!`;
          await new Promise(r => setTimeout(r, 1000));
        }
      }

      this._recSlateEl?.parentElement?.removeChild(this._recSlateEl);
      this._recSlateEl = null;
      this._inlineCaptureDone = true;
      this._inCaptureOrCountdown = false;
      this._lastTs = performance.now();
    }
}

globalThis.DemoDirector = DemoDirector;
if (typeof module !== 'undefined' && module.exports) module.exports = DemoDirector;