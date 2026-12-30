/**
 * NodeShellsDocComponents — Interactive embedded 3D CAD stages (joint-centered orbit,
 * Voronoi-clipped interlocking finger joints with independent Fingers / Epoxy / Glass Shell layers)
 * & Video/Media Hub for DocumentReader `type: 'component'` blocks.
 */

class NodeShellsDocEmbedComponent {
  static _instances = new Set();

  static setAllPaused(paused) {
    for (const inst of NodeShellsDocEmbedComponent._instances) {
      if (inst && inst.app) inst.app.isPaused = !!paused;
    }
  }

  static _buildFingerJointGroup(THREE, model, opts = {}) {
    const grp = new THREE.Group();
    grp.name = 'DocFingerJointStruts';
    if (typeof StrutCutter === 'undefined') return grp;

    const stubLen = 0.24;

    for (const s of model.struts) {
      const nodePt = model.nodes[s.a];
      const uOut = s.dir;
      const seed = [((s.id * 1.73 + 0.41) % 7.3), ((s.id * 2.39 + 0.83) % 5.9), ((s.id * 0.97 + 0.27) % 6.1)];
      const mat = typeof WoodMaterial3D !== 'undefined'
        ? WoodMaterial3D.create(THREE, {
            preset: opts.woodPreset || 'walnut',
            profileId: s.profileId,
            grainAxis: 'z',
            scaleRef: 0.12,
            boardSeed: seed,
            lightness: opts.woodLightness || 1.34
          })
        : new THREE.MeshStandardMaterial({ color: 0xa67642, roughness: 0.62 });

      const strutGrp = new THREE.Group();
      const xf = TrussRenderer._strutTransform(THREE, s, null);
      strutGrp.position.copy(xf.pos);
      strutGrp.quaternion.copy(xf.quat);

      const eDir = new THREE.Vector3(uOut.x, uOut.y, uOut.z).normalize();
      strutGrp.userData = {
        strutId: s.id,
        basePos: xf.pos.clone(),
        explodeDir: eDir
      };

      const planesA = StrutCutter.computeEndCutPlanes(model, s, 'a', {
        gap: 0.0014,
        angleMode: 'arbitrary',
        maxCutsPolicy: 'unlimited',
        tightenGaps: true,
        hubMode: 'shell-first',
        hubBackStop: true,
        hubBackTuck: 0.55,
        hubSpherePad: 0.002
      });

      const uncutBox = StrutCutter.createStrutBoxPolyhedron(s);
      const farOff = (nodePt.x * uOut.x + nodePt.y * uOut.y + nodePt.z * uOut.z) + stubLen;
      const baseStub = StrutCutter.clipPolyhedron(uncutBox, uOut, farOff, { isCut: false, tag: 'stubCap' });

      // Apply Voronoi miter cuts first so we know exact furthest & recessed tip extents
      let miteredStub = baseStub;
      for (const vp of planesA) {
        miteredStub = StrutCutter.clipPolyhedron(miteredStub, vp.normal, vp.offset, { isCut: true, tag: 'cutA' });
      }

      let minZ = Infinity, maxCutZ = -Infinity;
      for (const f of miteredStub) {
        for (const v of (f.verts || [])) {
          const lz = (v.x - nodePt.x) * uOut.x + (v.y - nodePt.y) * uOut.y + (v.z - nodePt.z) * uOut.z;
          if (lz < minZ) minZ = lz;
          if (f.isCut && lz > maxCutZ) maxCutZ = lz;
        }
      }
      if (!isFinite(minZ)) minZ = 0;
      if (!isFinite(maxCutZ)) maxCutZ = minZ + 0.014;

      // Flat-bottomed saw slot root sits cleanly behind the mitered tip; kerf grooves sit behind the slots
      const zSlotBottom = Math.max(minZ + 0.018, maxCutZ + 0.012);
      const zFingerBase = zSlotBottom + 0.001;
      const shaftBackN = { x: -uOut.x, y: -uOut.y, z: -uOut.z };
      const nDotBack = nodePt.x * shaftBackN.x + nodePt.y * shaftBackN.y + nodePt.z * shaftBackN.z;
      const nDotFwd = nodePt.x * uOut.x + nodePt.y * uOut.y + nodePt.z * uOut.z;

      // Two shallow, realistic 2.2mm circumferential saw-kerf lock grooves behind the finger comb
      const k1Start = zFingerBase + 0.009;
      const k2Start = zFingerBase + 0.021;
      const shaftSegs = [
        [zFingerBase, k1Start],
        [k1Start + 0.0022, k2Start],
        [k2Start + 0.0022, stubLen]
      ];
      for (const [z0, z1] of shaftSegs) {
        let segPoly = StrutCutter.clipPolyhedron(baseStub, shaftBackN, nDotBack - z0, { isCut: true, tag: 'kerfWall' });
        segPoly = StrutCutter.clipPolyhedron(segPoly, uOut, nDotFwd + z1, { isCut: true, tag: 'kerfWall' });
        if (segPoly && segPoly.length >= 4) {
          const sGeo = StrutCutter.polyhedronToBufferGeometry(THREE, segPoly, s);
          const sMesh = new THREE.Mesh(sGeo, mat);
          sMesh.castShadow = true;
          strutGrp.add(sMesh);
        }
      }

      // Subtle recessed neck inside the two shallow kerf grooves (84% cross-section = crisp 2mm groove depth)
      const neckStrut = Object.assign({}, s, {
        w: s.w * 0.84,
        h: s.h * 0.84,
        startPt: { x: nodePt.x + uOut.x * (k1Start - 0.001), y: nodePt.y + uOut.y * (k1Start - 0.001), z: nodePt.z + uOut.z * (k1Start - 0.001) },
        endPt:   { x: nodePt.x + uOut.x * (k2Start + 0.003), y: nodePt.y + uOut.y * (k2Start + 0.003), z: nodePt.z + uOut.z * (k2Start + 0.003) }
      });
      const neckGeo = StrutCutter.polyhedronToBufferGeometry(THREE, StrutCutter.createStrutBoxPolyhedron(neckStrut), s);
      const neckMesh = new THREE.Mesh(neckGeo, mat);
      neckMesh.castShadow = true;
      strutGrp.add(neckMesh);

      // Saw-cuttable parallel finger comb: protruding teeth keep exact Voronoi miter (ZERO collision!),
      // while alternating slots stop at a crisp flat saw-cut plane `zSlotBottom`
      const sliceWide = s.w >= s.h;
      const spanAxis = sliceWide ? s.frame.ux : s.frame.uy;
      const spanDim = sliceWide ? s.w : s.h;
      const fingerCount = spanDim < 0.025 ? 3 : 5;
      const slotKerf = Math.min(0.0018, spanDim / (fingerCount * 4.0));
      const slicePitch = spanDim / fingerCount;
      const toothThick = Math.max(0.0020, slicePitch - slotKerf);
      const phase = s.id % 2;

      const slabPosN = spanAxis;
      const slabNegN = { x: -spanAxis.x, y: -spanAxis.y, z: -spanAxis.z };
      const nDotSpan = nodePt.x * spanAxis.x + nodePt.y * spanAxis.y + nodePt.z * spanAxis.z;

      for (let fi = 0; fi < fingerCount; fi++) {
        const isProtrudingTooth = ((fi + phase) % 2) === 0;
        const centerOffset = -spanDim * 0.5 + (fi + 0.5) * slicePitch;
        const halfT = toothThick * 0.5;

        let fPoly = StrutCutter.clipPolyhedron(miteredStub, slabPosN, nDotSpan + centerOffset + halfT, { isCut: true, tag: 'fingerSide' });
        fPoly = StrutCutter.clipPolyhedron(fPoly, slabNegN, -(nDotSpan + centerOffset - halfT), { isCut: true, tag: 'fingerSide' });
        fPoly = StrutCutter.clipPolyhedron(fPoly, uOut, nDotFwd + zFingerBase + 0.0005, { isCut: false, tag: 'fingerJoin' });

        if (!isProtrudingTooth) {
          // Flat saw-blade slot bottom perpendicular to the board axis
          fPoly = StrutCutter.clipPolyhedron(fPoly, shaftBackN, nDotBack - zSlotBottom, { isCut: true, tag: 'cutA' });
        }

        if (fPoly && fPoly.length >= 4 && StrutCutter.computePolyhedronVolume(fPoly) > 1e-9) {
          const fGeo = StrutCutter.polyhedronToBufferGeometry(THREE, fPoly, s);
          const fMesh = new THREE.Mesh(fGeo, mat);
          fMesh.castShadow = true;
          strutGrp.add(fMesh);
        }
      }

      grp.add(strutGrp);
    }
    return grp;
  }
  /**
   * Builds a crystal-clear or smoky polished-glass shell material that ALWAYS keeps
   * internal finger joints and wood grain sharply legible in WebGL without milky blurring.
   */
  static _makeClearGlassShellMat(THREE, smoky = false, cutaway = false) {
    const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const mat = new MatCls({
      color: new THREE.Color(smoky ? '#18202c' : '#d9f2ff'),
      roughness: 0.035,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.54,
      reflectivity: 1.0,
      envMapIntensity: 2.1,
      transparent: true,
      opacity: smoky ? 0.34 : 0.16,
      depthWrite: false,
      side: cutaway ? THREE.DoubleSide : THREE.FrontSide
    });
    mat.customProgramCacheKey = () => `nodeshells-doc-clear-glass-${smoky ? 'smoky' : 'clear'}`;
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <dithering_fragment>', `
          vec3 gV = normalize(vViewPosition);
          vec3 gN = normalize(normal);
          float ndv = abs(dot(gN, gV));
          float fres = pow(1.0 - ndv, 2.6);
          vec3 edgeTint = ${smoky ? 'vec3(0.45, 0.62, 0.80)' : 'vec3(0.86, 0.97, 1.0)'};
          gl_FragColor.rgb += edgeTint * fres * 0.72;
          gl_FragColor.a = clamp(${smoky ? '0.20' : '0.07'} + fres * ${smoky ? '0.52' : '0.46'}, 0.05, 0.74);
          #include <dithering_fragment>
        `);
    };
    return mat;
  }

  static async render(container, opts = {}) {
    if (!container) return;
    const preset = opts.preset || 'hero-morph';
    const isHero = preset === 'hero-morph';
    const isGlassFinger = preset === 'glass-finger';
    const isSpaceFrame = !isHero && !isGlassFinger;
    container.innerHTML = '';

    const card = makeElement('div', {
      style: {
        width: '100%',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1.5px solid var(--dr-border-strong, #334155)',
        background: '#090d14',
        boxShadow: 'var(--dr-shadow-md)',
        fontFamily: 'var(--dr-font-sans, system-ui, sans-serif)'
      }
    });

    const header = makeElement('div', {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        padding: '10px 14px',
        background: 'rgba(15, 23, 42, 0.94)',
        borderBottom: '1px solid rgba(255,255,255,0.1)'
      }
    });

    const labelText = isGlassFinger
      ? '🪟 Live 3D Lab: Interlocking Finger-Joints, Epoxy Core & Clear Glass Reveal'
      : (isHero ? '🧪 Live 3D Lab: Sphere → Sculpted Hub & Material Reveal' : '📐 Live 3D Lab: Non-Rectilinear Space Frames & Cutaway');

    const titleEl = makeElement('div', {
      style: { fontSize: '12px', fontWeight: '800', color: '#7dd3fc', letterSpacing: '0.03em' }
    }, labelText);

    const statusEl = makeElement('span', {
      style: { fontSize: '11px', fontFamily: 'var(--dr-font-mono, monospace)', color: '#94a3b8' }
    }, 'Mounting 3D viewport…');

    header.append(titleEl, statusEl);

    const viewport = makeElement('div', {
      style: { width: '100%', height: '410px', position: 'relative', background: '#070a10' }
    });

    const controlsBar = makeElement('div', {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '8px',
        padding: '9px 14px',
        background: 'rgba(13, 17, 23, 0.96)',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        fontSize: '11px',
        color: '#e2e8f0'
      }
    });

    card.append(header, viewport, controlsBar);
    container.appendChild(card);

    const inst = {
      app: null,
      view3d: null,
      group: null,
      fingerGroup: null,
      glassMat: null,
      epoxyGlassMat: null,
      model: null,
      disposed: false,
      resizeObs: null,
      revealRaf: null,
      revealT0: performance.now(),
      state: {
        mode: isSpaceFrame ? 'spiral' : 'single',
        focusTarget: isSpaceFrame ? 'frame' : 'hub', // 'frame' | 'hub'
        heroNodeIdx: 0,
        hubMorph: isHero ? 0.35 : 0.0,
        hubMode: isHero ? 'sphere-morph' : 'shell-first',
        revealLayer: isGlassFinger ? 'fingers-only' : 'all-candy', // 'fingers-only' | 'fingers-epoxy' | 'clear-glass' | 'smoky-glass' | 'all-candy' | 'xray-glass' | 'clay-terracotta'
        autoReveal: isGlassFinger,
        fingerTeeth: isGlassFinger,
        explodeMm: 0,
        cutaway: 0,
        wire: false,
        spin: true
      }
    };
    NodeShellsDocEmbedComponent._instances.add(inst);

    const disposeInst = () => {
      if (inst.disposed) return;
      inst.disposed = true;
      NodeShellsDocEmbedComponent._instances.delete(inst);
      if (inst.revealRaf) { cancelAnimationFrame(inst.revealRaf); inst.revealRaf = null; }
      if (inst.resizeObs) { try { inst.resizeObs.disconnect(); } catch (e) {} inst.resizeObs = null; }
      if (inst.view3d && inst.view3d.destroy) { try { inst.view3d.destroy(); } catch (e) {} inst.view3d = null; }
      if (inst.fingerGroup && typeof TrussRenderer !== 'undefined') { try { TrussRenderer.disposeGroup(inst.fingerGroup); } catch (e) {} inst.fingerGroup = null; }
      if (inst.glassMat) { try { inst.glassMat.dispose(); } catch (e) {} inst.glassMat = null; }
      if (inst.epoxyGlassMat) { try { inst.epoxyGlassMat.dispose(); } catch (e) {} inst.epoxyGlassMat = null; }
      if (inst.group && typeof TrussRenderer !== 'undefined') { try { TrussRenderer.disposeGroup(inst.group); } catch (e) {} inst.group = null; }
      if (inst.app && inst.app.destroy) { try { inst.app.destroy(); } catch (e) {} inst.app = null; }
    };

    if (globalThis._activeDocumentReader) {
      globalThis._activeDocumentReader._pageCleanups = globalThis._activeDocumentReader._pageCleanups || [];
      globalThis._activeDocumentReader._pageCleanups.push(disposeInst);
    }

    if (typeof ThreeDKit === 'undefined' || typeof TrussModel === 'undefined' || typeof TrussRenderer === 'undefined') {
      statusEl.textContent = '3D modules not loaded';
      return;
    }

    try {
      inst.app = await ThreeDKit.mountInto(viewport, {
        cameraPos: { x: 0.25, y: 0.25, z: 0.25 }
      });
      if (inst.disposed) { disposeInst(); return; }
      if (inst.app.renderer) inst.app.renderer.localClippingEnabled = true;

      if (typeof View3DKit !== 'undefined') {
        inst.view3d = await View3DKit.attach(inst.app);
      }

      const buildModel = () => {
        if (inst.state.mode === 'arch' && typeof ArchGenerator !== 'undefined') {
          return ArchGenerator.generateCatenaryArch({ seed: 42071, bays: 3 });
        }
        if (inst.state.mode === 'spiral' && typeof SculptureGenerator !== 'undefined') {
          return SculptureGenerator.generateSpiralHorn({ seed: 42071, bays: 3, height: 1.15, orbit: 0.24, tubeR: 0.27 });
        }
        if (inst.state.mode === 'lotus' && typeof SculptureGenerator !== 'undefined') {
          return SculptureGenerator.generateLotusCanopy({ seed: 42071, petals: 4, height: 0.72 });
        }
        return TrussModel.generateSingleJoint({
          seed: 42071,
          strutCount: 4,
          profiles: ['2x2', '1x3', '1x2', 'lath'],
          armLen: 0.34
        });
      };

      const pickUpperFrontNode = (m) => {
        let best = 0, bestScore = -Infinity;
        for (let i = 0; i < m.nodes.length; i++) {
          if ((m.nodeStruts[i]?.length || 0) < 3) continue;
          const n = m.nodes[i];
          const sc = n.y * 1.4 + n.z * 0.6;
          if (sc > bestScore) { bestScore = sc; best = i; }
        }
        return best;
      };

      /**
       * Synchronously centers `controls.target` and camera distance on EITHER the hero joint hub
       * OR the full structure bounding sphere (accounting for both vertical & horizontal FOV!).
       */
      const centerCameraNow = () => {
        if (!inst.app?.camera || !inst.app?.controls || !inst.group) return;
        const THREE = inst.app.THREE;
        inst.group.updateMatrixWorld(true);
        if (inst.fingerGroup) inst.fingerGroup.updateMatrixWorld(true);

        const liftY = inst.group.userData?.groundOffsetY || 0;
        const cam = inst.app.camera;
        const ctrl = inst.app.controls;
        const w = Math.max(100, viewport.clientWidth || 640);
        const h = Math.max(100, viewport.clientHeight || 410);
        cam.aspect = w / h;
        cam.near = 0.005;
        cam.updateProjectionMatrix();

        const vFov = (cam.fov * Math.PI) / 180;
        const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * cam.aspect);
        const minHalfTan = Math.tan(Math.min(vFov, hFov) * 0.5);

        let pivot = new THREE.Vector3(0, 0.3, 0);
        let dist = 0.25;
        let dir = new THREE.Vector3(0.42, 0.22, 0.88).normalize();

        if (inst.state.focusTarget === 'hub' || inst.state.mode === 'single') {
          const ni = inst.state.mode === 'single' ? 0 : pickUpperFrontNode(inst.model);
          inst.state.heroNodeIdx = ni;
          const n = inst.model.nodes[ni] || inst.model.nodes[0];
          const sh = (inst.group.userData?.shellResults || []).find(s => s.nodeIdx === ni);
          if (sh?.shellGeo) {
            sh.shellGeo.computeBoundingBox();
            const c = new THREE.Vector3();
            sh.shellGeo.boundingBox.getCenter(c);
            pivot.set(c.x, c.y + liftY, c.z);
          } else {
            pivot.set(n.x, n.y + liftY, n.z);
          }
          // Pick a camera direction perpendicular to the struts so we see the hub clearly
          const inc = inst.model.nodeStruts[ni] || [];
          const dirs = inc.map(e => new THREE.Vector3(e.outDir.x, e.outDir.y, e.outDir.z).normalize());
          let bestDir = dir.clone(), bestMinAng = -1;
          for (let ai = 0; ai < 18; ai++) {
            const az = (ai / 18) * Math.PI * 2;
            const cand = new THREE.Vector3(Math.cos(az) * 0.96, 0.26, Math.sin(az) * 0.96).normalize();
            let minA = Infinity;
            for (const d of dirs) minA = Math.min(minA, Math.acos(Math.max(-1, Math.min(1, cand.dot(d)))));
            if (minA > bestMinAng) { bestMinAng = minA; bestDir = cand; }
          }
          dir = bestDir;
          const targetRadius = isGlassFinger ? 0.088 : 0.095;
          dist = Math.max(0.20, Math.min(0.28, (targetRadius / minHalfTan) * 1.15));
        } else {
          // Fit the full space frame from its visible struts & shells bounding box
          const box = new THREE.Box3();
          const sg = inst.group.userData?.strutsGroup;
          const shg = inst.group.userData?.shellsGroup;
          if (sg) box.expandByObject(sg);
          if (shg) box.expandByObject(shg);
          if (!isFinite(box.min.x)) box.setFromObject(inst.group);
          const sphere = new THREE.Sphere();
          box.getBoundingSphere(sphere);
          pivot.copy(sphere.center);
          const rad = Math.max(0.22, sphere.radius);
          dist = (rad / minHalfTan) * 1.18;
          dir = new THREE.Vector3(0.45, 0.28, 0.85).normalize();
        }

        const prevDamp = ctrl.enableDamping;
        ctrl.enableDamping = false;
        ctrl.target.copy(pivot);
        cam.position.copy(pivot).addScaledVector(dir, dist);
        cam.lookAt(pivot);
        ctrl.update();
        ctrl.enableDamping = prevDamp;
      };

      const applyFingerExplode = (mm) => {
        if (!inst.fingerGroup) return;
        const d = mm / 1000;
        for (const ch of inst.fingerGroup.children) {
          const ud = ch.userData;
          if (!ud || !ud.basePos || !ud.explodeDir) continue;
          ch.position.set(
            ud.basePos.x + ud.explodeDir.x * d,
            ud.basePos.y + ud.explodeDir.y * d,
            ud.basePos.z + ud.explodeDir.z * d
          );
        }
      };

      const applyLayerVisibility = () => {
        if (!inst.group) return;
        const rl = inst.state.revealLayer;
        const shellsGroup = inst.group.userData?.shellsGroup;
        if (!shellsGroup) return;
        const showShell = rl !== 'fingers-only' && rl !== 'fingers-epoxy';
        const showEpoxy = rl === 'fingers-epoxy' || rl === 'all-candy' || rl === 'xray-glass';
        shellsGroup.traverse((o) => {
          if (!o.isMesh) return;
          if (o.name.startsWith('NodeShell_')) o.visible = showShell;
          else if (o.name.startsWith('EpoxyCore_')) o.visible = showEpoxy;
        });
      };

      const rebuild = (fitCamera = false) => {
        if (inst.disposed || !inst.app) return;
        if (!inst.model) inst.model = buildModel();
        if (inst.fingerGroup) {
          inst.app.scene.remove(inst.fingerGroup);
          TrussRenderer.disposeGroup(inst.fingerGroup);
          inst.fingerGroup = null;
        }
        if (inst.glassMat) { inst.glassMat.dispose(); inst.glassMat = null; }
        if (inst.epoxyGlassMat) { inst.epoxyGlassMat.dispose(); inst.epoxyGlassMat = null; }
        if (inst.group) {
          inst.app.scene.remove(inst.group);
          TrussRenderer.disposeGroup(inst.group);
          inst.group = null;
        }

        const st = inst.state;
        const rl = st.revealLayer;
        const isClearGlass = rl === 'clear-glass';
        const isSmoky = rl === 'smoky-glass';
        const isGlassShell = isClearGlass || isSmoky;
        const isXray = rl === 'xray-glass';
        const isClay = rl === 'clay-terracotta';

        inst.group = TrussRenderer.buildGroup(inst.app.THREE, inst.model, {
          cutEnabled: true,
          tightenGaps: true,
          bluntTips: true,
          showShell: true,
          showEpoxy: true,
          showStruts: !st.fingerTeeth,
          displayMode: 'full',
          hubMode: st.hubMode,
          hubMorph: st.hubMorph,
          wallThickness: isGlassShell ? 0.0011 : 0.0018,
          epoxyJacket: isGlassShell ? 0.0042 : 0.0075,
          shellShading: isClay ? 'clay-terracotta' : (isXray ? 'xray-glass' : (isGlassShell ? 'gem' : 'candy-dual')),
          shellColor: '#d91636',
          shellOpacity: isXray ? 0.44 : (isClay ? 1.0 : 0.62),
          epoxyColor: '#e08a1e',
          epoxyOpacity: rl === 'fingers-epoxy' ? 0.42 : 0.94,
          shellWire: st.wire,
          shellResolution: isSpaceFrame ? 44 : 54,
          shellCutaway: st.cutaway,
          explodeDist: st.explodeMm / 1000,
          woodPreset: 'walnut',
          woodLightness: 1.30
        });

        if (isGlassShell) {
          inst.glassMat = NodeShellsDocEmbedComponent._makeClearGlassShellMat(inst.app.THREE, isSmoky, st.cutaway > 0.01);
          const shellsGroup = inst.group.userData?.shellsGroup;
          if (shellsGroup) {
            shellsGroup.traverse((o) => {
              if (o.isMesh && o.name.startsWith('NodeShell_')) o.material = inst.glassMat;
            });
          }
        } else if (rl === 'fingers-epoxy') {
          inst.epoxyGlassMat = new (inst.app.THREE.MeshPhysicalMaterial || inst.app.THREE.MeshStandardMaterial)({
            color: 0xe69524,
            roughness: 0.08,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.42,
            depthWrite: false
          });
          const shellsGroup = inst.group.userData?.shellsGroup;
          if (shellsGroup) {
            shellsGroup.traverse((o) => {
              if (o.isMesh && o.name.startsWith('EpoxyCore_')) o.material = inst.epoxyGlassMat;
            });
          }
        }

        if (st.fingerTeeth && st.mode === 'single') {
          inst.fingerGroup = NodeShellsDocEmbedComponent._buildFingerJointGroup(inst.app.THREE, inst.model, {
            woodPreset: 'walnut',
            woodLightness: 1.36
          });
          inst.fingerGroup.position.y = inst.group.userData?.groundOffsetY || 0;
          applyFingerExplode(st.explodeMm);
          inst.app.scene.add(inst.fingerGroup);
        }

        inst.app.scene.add(inst.group);
        applyLayerVisibility();

        if (inst.app.controls) {
          inst.app.controls.autoRotate = st.spin;
          inst.app.controls.autoRotateSpeed = 1.35;
        }
        if (fitCamera) centerCameraNow();

        const shCount = (inst.group.userData.shellResults || []).length;
        const layerTags = {
          'fingers-only': 'Bare Wood Fingers (No Epoxy/Shell)',
          'fingers-epoxy': 'Wood Fingers + Translucent Epoxy Core',
          'clear-glass': 'Wood Fingers + Thin Clear Glass Shell',
          'smoky-glass': 'Wood Fingers + Smoky Glass Shell',
          'all-candy': 'Double-Layer Candy + Epoxy',
          'xray-glass': 'Blue X-Ray + Epoxy Core',
          'clay-terracotta': 'Clay Maquette'
        };
        statusEl.textContent = `${layerTags[rl] || rl} • ${shCount} hub${shCount === 1 ? '' : 's'} • Drag to orbit`;
      };

      const mkBtn = (label, onClick, active = false) => makeElement('button', {
        style: {
          padding: '4px 8px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '11px',
          border: active ? '1px solid #38bdf8' : '1px solid #30363d',
          background: active ? '#0c4a6e' : '#161b22',
          color: active ? '#e0f2fe' : '#cbd5e1'
        },
        onclick: onClick
      }, label);

      const mkSlider = (lbl, min, max, step, val, fmt, onChange) => {
        const valEl = makeElement('code', { style: { color: '#7dd3fc', minWidth: '36px' } }, fmt(val));
        const sl = makeElement('input', {
          type: 'range', min: String(min), max: String(max), step: String(step), value: String(val),
          style: { width: '70px', accentColor: '#38bdf8', cursor: 'pointer' },
          oninput: (e) => {
            const v = parseFloat(e.target.value);
            valEl.textContent = fmt(v);
            onChange(v);
          }
        });
        return { wrap: makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '5px' } }, [lbl, sl, valEl]), sl, valEl };
      };

      let explodeCtrl = null;
      const layerBtns = {};
      const syncLayerButtons = () => {
        for (const [k, btn] of Object.entries(layerBtns)) {
          const on = inst.state.revealLayer === k;
          btn.style.borderColor = on ? '#38bdf8' : '#30363d';
          btn.style.background = on ? '#0c4a6e' : '#161b22';
          btn.style.color = on ? '#e0f2fe' : '#cbd5e1';
        }
      };

      const stopAutoReveal = () => {
        if (inst.state.autoReveal) {
          inst.state.autoReveal = false;
          if (autoRevealBtn) {
            autoRevealBtn.style.borderColor = '#30363d';
            autoRevealBtn.style.background = '#161b22';
            autoRevealBtn.style.color = '#cbd5e1';
            autoRevealBtn.textContent = '▶ Auto-Reveal';
          }
        }
      };

      let autoRevealBtn = null;

      if (isGlassFinger) {
        const revealDefs = [
          ['fingers-only', '🪵 Fingers Only'],
          ['fingers-epoxy', '🍯 + Epoxy Core'],
          ['clear-glass', '🪟 + Clear Glass'],
          ['smoky-glass', '🕶️ Smoky Glass'],
          ['all-candy', '🍬 Candy']
        ];
        for (const [id, lbl] of revealDefs) {
          const b = mkBtn(lbl, () => {
            stopAutoReveal();
            inst.state.revealLayer = id;
            rebuild(false);
            syncLayerButtons();
          }, inst.state.revealLayer === id);
          layerBtns[id] = b;
          controlsBar.appendChild(b);
        }

        autoRevealBtn = mkBtn('⏸ Auto-Reveal', () => {
          inst.state.autoReveal = !inst.state.autoReveal;
          if (inst.state.autoReveal) {
            inst.revealT0 = performance.now();
            autoRevealBtn.textContent = '⏸ Auto-Reveal';
            autoRevealBtn.style.borderColor = '#f59e0b';
            autoRevealBtn.style.background = '#451a03';
            autoRevealBtn.style.color = '#fde68a';
          } else {
            autoRevealBtn.textContent = '▶ Auto-Reveal';
            autoRevealBtn.style.borderColor = '#30363d';
            autoRevealBtn.style.background = '#161b22';
            autoRevealBtn.style.color = '#cbd5e1';
          }
        }, true);
        autoRevealBtn.style.borderColor = '#f59e0b';
        autoRevealBtn.style.background = '#451a03';
        autoRevealBtn.style.color = '#fde68a';
        controlsBar.appendChild(autoRevealBtn);
      } else if (isHero) {
        const morphCtrl = mkSlider('Morph:', 0, 1, 0.05, inst.state.hubMorph, v => `${Math.round(v * 100)}%`, (v) => {
          inst.state.hubMode = 'sphere-morph';
          inst.state.hubMorph = v;
          rebuild(false);
        });
        controlsBar.appendChild(morphCtrl.wrap);

        const lookSel = makeElement('select', {
          style: { background: '#161b22', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '6px', padding: '3px 7px', fontSize: '11px' },
          onchange: (e) => { inst.state.revealLayer = e.target.value; rebuild(false); }
        }, [
          makeElement('option', { value: 'all-candy', selected: true }, '🍬 Candy + Epoxy Core'),
          makeElement('option', { value: 'clear-glass' }, '🪟 Clear Glass Shell'),
          makeElement('option', { value: 'smoky-glass' }, '🕶️ Smoky Glass'),
          makeElement('option', { value: 'xray-glass' }, '💠 Blue X-Ray'),
          makeElement('option', { value: 'fingers-only' }, '🪵 Wood Only (No Shell)'),
          makeElement('option', { value: 'clay-terracotta' }, '🏺 Clay Maquette')
        ]);
        controlsBar.appendChild(lookSel);
      } else {
        const modeSel = makeElement('select', {
          style: { background: '#161b22', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '6px', padding: '3px 7px', fontSize: '11px' },
          onchange: (e) => { inst.state.mode = e.target.value; inst.model = null; rebuild(true); }
        }, [
          makeElement('option', { value: 'spiral', selected: true }, '🌀 Spiral Horn'),
          makeElement('option', { value: 'arch' }, '🌉 Catenary Arch'),
          makeElement('option', { value: 'lotus' }, '🪷 Lotus Canopy')
        ]);
        controlsBar.appendChild(modeSel);

        const focusBtn = mkBtn('🔍 Focus: Frame', () => {
          inst.state.focusTarget = inst.state.focusTarget === 'frame' ? 'hub' : 'frame';
          focusBtn.textContent = inst.state.focusTarget === 'hub' ? '🔍 Focus: Hub' : '🔍 Focus: Frame';
          centerCameraNow();
        });
        controlsBar.appendChild(focusBtn);

        const cutCtrl = mkSlider('Cutaway:', 0, 1, 0.05, 0, v => `${Math.round(v * 100)}%`, (v) => {
          inst.state.cutaway = v;
          rebuild(false);
        });
        controlsBar.appendChild(cutCtrl.wrap);
      }

      explodeCtrl = mkSlider('Explode:', 0, 75, 5, 0, v => `${Math.round(v)}mm`, (v) => {
        stopAutoReveal();
        inst.state.explodeMm = v;
        if (inst.group) TrussRenderer.updateExplode(inst.group, v / 1000);
        applyFingerExplode(v);
      });
      controlsBar.appendChild(explodeCtrl.wrap);

      const centerBtn = mkBtn('🎯 Center', () => centerCameraNow());
      const wireBtn = mkBtn('△ Mesh', () => {
        inst.state.wire = !inst.state.wire;
        wireBtn.style.borderColor = inst.state.wire ? '#38bdf8' : '#30363d';
        wireBtn.style.background = inst.state.wire ? '#0c4a6e' : '#161b22';
        rebuild(false);
      });
      const spinBtn = mkBtn('↻ Spin', () => {
        inst.state.spin = !inst.state.spin;
        if (inst.app?.controls) inst.app.controls.autoRotate = inst.state.spin;
        spinBtn.style.borderColor = inst.state.spin ? '#38bdf8' : '#30363d';
        spinBtn.style.background = inst.state.spin ? '#0c4a6e' : '#161b22';
      }, true);

      const stageBtn = mkBtn('✨ Full Stage', () => {
        const ns = globalThis._activeNodeShells;
        if (ns && typeof ns.switchView === 'function') ns.switchView('stage');
      });
      stageBtn.style.borderColor = '#3fb950';
      stageBtn.style.background = '#0d2818';
      stageBtn.style.color = '#7ee787';

      controlsBar.append(centerBtn, wireBtn, spinBtn, stageBtn);

      if (typeof ResizeObserver !== 'undefined') {
        inst.resizeObs = new ResizeObserver(() => {
          if (!inst.app?.renderer || !inst.app?.camera || inst.disposed) return;
          const w = viewport.clientWidth, h = viewport.clientHeight;
          if (w > 10 && h > 10) {
            inst.app.camera.aspect = w / h;
            inst.app.camera.updateProjectionMatrix();
            inst.app.renderer.setSize(w, h);
          }
        });
        inst.resizeObs.observe(viewport);
      }

      rebuild(true);
      // One deferred recenter after layout/ResizeObserver settles guarantees dead-center initial framing
      setTimeout(() => { if (!inst.disposed) centerCameraNow(); }, 90);

      if (isGlassFinger) {
        let lastPhaseLayer = inst.state.revealLayer;
        const tickReveal = (now) => {
          if (inst.disposed) return;
          if (inst.state.autoReveal && inst.app && !inst.app.isPaused) {
            const period = 10500;
            const u = ((now - inst.revealT0) % period) / period;
            let wantLayer = 'fingers-only';
            let wantExplode = 0;

            if (u < 0.36) {
              // Phase 1: Wood fingers pull out & interlock cleanly with NO epoxy/shell covering them
              wantLayer = 'fingers-only';
              const p = u / 0.36;
              wantExplode = Math.sin(p * Math.PI) * 32;
            } else if (u < 0.68) {
              // Phase 2: Translucent amber epoxy fills between the interlocking fingers (outer shell hidden)
              wantLayer = 'fingers-epoxy';
              wantExplode = 0;
            } else {
              // Phase 3: Ultra-thin clear glass shell wraps the joint
              wantLayer = 'clear-glass';
              wantExplode = 0;
            }

            if (wantLayer !== lastPhaseLayer) {
              lastPhaseLayer = wantLayer;
              inst.state.revealLayer = wantLayer;
              rebuild(false);
              syncLayerButtons();
            }
            if (Math.abs(wantExplode - inst.state.explodeMm) > 0.2) {
              inst.state.explodeMm = wantExplode;
              if (explodeCtrl) {
                explodeCtrl.sl.value = String(Math.round(wantExplode));
                explodeCtrl.valEl.textContent = `${Math.round(wantExplode)}mm`;
              }
              if (inst.group) TrussRenderer.updateExplode(inst.group, wantExplode / 1000);
              applyFingerExplode(wantExplode);
            }
          }
          inst.revealRaf = requestAnimationFrame(tickReveal);
        };
        inst.revealRaf = requestAnimationFrame(tickReveal);
      }
    } catch (err) {
      statusEl.textContent = `3D preview error: ${err.message}`;
    }
  }
}

class NodeShellsMediaComponent {
  static async render(container) {
    if (!container) return;
    container.innerHTML = '';

    const wrap = makeElement('div', {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        width: '100%',
        fontFamily: 'var(--dr-font-sans, system-ui, sans-serif)'
      }
    });
    container.appendChild(wrap);

    const cinemaCard = makeElement('div', {
      style: {
        borderRadius: '12px',
        border: '1px solid var(--dr-border)',
        background: 'var(--dr-card-bg)',
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }
    });

    const cTitle = makeElement('div', { style: { fontSize: '0.95rem', fontWeight: '800', color: 'var(--dr-accent)' } }, '🎞️ Morph Studio Cached Reels, Stage Snapshots & Video Hub');
    const cStatus = makeElement('div', { style: { fontSize: '0.8rem', color: 'var(--dr-muted)' } }, 'Checking browser CinemaDiskCache for rendered chapters…');
    const cBtns = makeElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } });
    const playerBox = makeElement('div', {
      style: {
        width: '100%',
        minHeight: '220px',
        borderRadius: '8px',
        background: '#070a10',
        border: '1px dashed var(--dr-border-strong)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        position: 'relative',
        padding: '12px',
        textAlign: 'center',
        color: '#94a3b8',
        fontSize: '0.85rem'
      }
    }, 'Drop an exported .webm / .mp4 / .png here, snap a live 3D Stage still, or click a cached Morph Studio chapter.');

    let rafId = null;
    let activeUrl = null;
    const stopLoop = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (activeUrl) { try { URL.revokeObjectURL(activeUrl); } catch (e) {} activeUrl = null; }
    };

    if (globalThis._activeDocumentReader) {
      globalThis._activeDocumentReader._pageCleanups = globalThis._activeDocumentReader._pageCleanups || [];
      globalThis._activeDocumentReader._pageCleanups.push(stopLoop);
    }

    const playClipFrames = (clip) => {
      stopLoop();
      if (!clip || !clip.frames || !clip.frames.length) return;
      playerBox.innerHTML = '';
      const canvas = makeElement('canvas', {
        width: clip.width || 1280,
        height: clip.height || 720,
        style: { width: '100%', maxHeight: '420px', objectFit: 'contain', borderRadius: '6px' }
      });
      playerBox.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      let idx = 0;
      let lastTs = performance.now();
      const fps = clip.fps || 24;
      const tick = (now) => {
        if (!canvas.isConnected) return;
        const dt = (now - lastTs) / 1000;
        if (dt >= 1 / fps) {
          lastTs = now;
          const f = clip.frames[idx];
          if (f && f.img) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(f.img, 0, 0, canvas.width, canvas.height);
          }
          idx = (idx + 1) % clip.frames.length;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    const loadMediaFile = (file) => {
      if (!file) return;
      stopLoop();
      activeUrl = URL.createObjectURL(file);
      playerBox.innerHTML = '';
      if (file.type.startsWith('video/')) {
        playerBox.appendChild(makeElement('video', {
          src: activeUrl, controls: true, autoplay: true, loop: true, playsinline: true,
          style: { width: '100%', maxHeight: '440px', borderRadius: '6px', background: '#000' }
        }));
      } else if (file.type.startsWith('image/')) {
        playerBox.appendChild(makeElement('img', {
          src: activeUrl, alt: file.name,
          style: { maxWidth: '100%', maxHeight: '440px', borderRadius: '6px', objectFit: 'contain' }
        }));
      }
    };

    playerBox.addEventListener('dragover', (e) => { e.preventDefault(); playerBox.style.borderColor = '#38bdf8'; });
    playerBox.addEventListener('dragleave', () => { playerBox.style.borderColor = 'var(--dr-border-strong)'; });
    playerBox.addEventListener('drop', (e) => {
      e.preventDefault();
      playerBox.style.borderColor = 'var(--dr-border-strong)';
      if (e.dataTransfer?.files?.[0]) loadMediaFile(e.dataTransfer.files[0]);
    });

    const fileInput = makeElement('input', {
      type: 'file', accept: 'video/*,image/*', style: { display: 'none' },
      onchange: (e) => { if (e.target.files?.[0]) loadMediaFile(e.target.files[0]); }
    });
    const pickFileBtn = makeElement('button', {
      className: 'dr-nav-btn',
      onclick: () => fileInput.click()
    }, '📂 Load .webm / .mp4 / Image');

    const snapStageBtn = makeElement('button', {
      className: 'dr-nav-btn',
      title: 'Render & capture the main NodeShells 3D Stage into this showcase',
      onclick: () => {
        const ns = globalThis._activeNodeShells;
        if (!ns?.app?.renderer || !ns?.app?.scene || !ns?.app?.camera) return;
        stopLoop();
        ns.app.renderer.render(ns.app.scene, ns.app.camera);
        const dataUrl = ns.app.renderer.domElement.toDataURL('image/png');
        playerBox.innerHTML = '';
        const img = makeElement('img', {
          src: dataUrl, alt: 'Live 3D Stage Snapshot',
          style: { maxWidth: '100%', maxHeight: '440px', borderRadius: '6px', objectFit: 'contain', cursor: 'zoom-in' },
          onclick: () => globalThis._activeDocumentReader?.showLightbox?.(dataUrl, 'NodeShells Live 3D Stage Still')
        });
        playerBox.appendChild(img);
      }
    }, '📸 Snap Stage Still');

    const ytInput = makeElement('input', {
      type: 'text', placeholder: 'Paste YouTube URL or video ID to preview inline…',
      style: {
        flex: '1', minWidth: '200px', background: 'var(--dr-code-bg)', color: 'var(--dr-text)',
        border: '1px solid var(--dr-border)', borderRadius: '6px', padding: '5px 9px', fontSize: '0.8rem'
      }
    });
    const ytBtn = makeElement('button', {
      className: 'dr-nav-btn primary',
      onclick: () => {
        const raw = ytInput.value.trim();
        if (!raw) return;
        const m = raw.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
        const vidId = m ? m[1] : (raw.length === 11 ? raw : null);
        if (!vidId) return;
        stopLoop();
        playerBox.innerHTML = '';
        const wrap16 = makeElement('div', { style: { position: 'relative', width: '100%', paddingTop: '56.25%' } });
        wrap16.appendChild(makeElement('iframe', {
          src: `https://www.youtube-nocookie.com/embed/${vidId}?autoplay=1&rel=0`,
          style: { position: 'absolute', inset: '0', width: '100%', height: '100%', border: 'none', borderRadius: '6px' },
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
          allowFullscreen: 'true'
        }));
        playerBox.appendChild(wrap16);
      }
    }, '▶ Load YouTube');

    const openMorphBtn = makeElement('button', {
      className: 'dr-nav-btn',
      onclick: () => {
        const ns = globalThis._activeNodeShells;
        if (ns?.morphStudio) ns.morphStudio.openConfigDialog();
      }
    }, '🎬 Open Morph Studio');

    const toolsRow = makeElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' } }, [
      fileInput, pickFileBtn, snapStageBtn, openMorphBtn, ytInput, ytBtn
    ]);

    cinemaCard.append(cTitle, cStatus, cBtns, playerBox, toolsRow);
    wrap.appendChild(cinemaCard);

    if (typeof CinemaDiskCache !== 'undefined') {
      try {
        const dc = new CinemaDiskCache();
        const clips = await dc.loadAllFromDB();
        if (clips && clips.length) {
          cStatus.textContent = `${clips.length} cached Morph Studio chapter(s) found in browser storage — click to play:`;
          clips.forEach((clip, idx) => {
            const btn = makeElement('button', {
              className: 'dr-nav-btn',
              onclick: () => playClipFrames(clip)
            }, `▶ ${clip.label || clip.shotId} (${clip.frames.length}f)`);
            cBtns.appendChild(btn);
            if (idx === 0) playClipFrames(clip);
          });
        } else {
          cStatus.textContent = 'No cached Morph Studio reels yet — snap a Stage still, drop a .webm/.mp4, or render in 🎞️ Morph Studio.';
        }
      } catch (e) {
        cStatus.textContent = 'Drop any exported .webm / .mp4 / image below or paste a YouTube link.';
      }
    }

    const spaProj = globalThis._lunoSpaHostContext?.activeProject || null;
    const pngPath = spaProj ? `../${spaProj}/5771b19d-4837-4825-8363-2f7823e5dca8.png` : './5771b19d-4837-4825-8363-2f7823e5dca8.png';
    const figCard = makeElement('div', {
      style: {
        borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--dr-border)',
        background: 'var(--dr-card-bg)', cursor: 'zoom-in'
      },
      onclick: () => {
        if (globalThis._activeDocumentReader?.showLightbox) {
          globalThis._activeDocumentReader.showLightbox(pngPath, 'NodeShells Concept Render');
        }
      }
    }, [
      makeElement('img', {
        src: pngPath, alt: 'NodeShells Concept Render', loading: 'lazy',
        style: { width: '100%', maxHeight: '380px', objectFit: 'contain', display: 'block', background: '#070a10' },
        onerror: (e) => { e.target.parentElement.style.display = 'none'; }
      }),
      makeElement('div', { style: { padding: '10px 14px', fontSize: '0.82rem', color: 'var(--dr-text-subtle)' } },
        'Captured NodeShells Artwork (click to zoom) — drop additional stills into NodeShells/images/ to showcase them across chapters.'
      )
    ]);
    wrap.appendChild(figCard);
  }
}

globalThis.NodeShellsDocEmbedComponent = NodeShellsDocEmbedComponent;
globalThis.NodeShellsMediaComponent = NodeShellsMediaComponent;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { NodeShellsDocEmbedComponent, NodeShellsMediaComponent };
}