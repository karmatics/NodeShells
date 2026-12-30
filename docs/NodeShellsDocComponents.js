/**
 * NodeShellsDocComponents — Interactive embedded 3D CAD stages (with `⛶ Expand` pop-out modal!),
 * Open Clamshell Halves Studio Photobooth (`📸 Clean Studio PNG`), and Video/Media Hub
 * for DocumentReader `type: 'component'` blocks inside NodeShells Docs.
 */

class NodeShellsDocEmbedComponent {
  static _instances = new Set();

  static setAllPaused(paused) {
    for (const inst of NodeShellsDocEmbedComponent._instances) {
      if (inst && inst.app) inst.app.isPaused = !!paused;
    }
  }

  static _buildFingerJointGroup(THREE, model, opts = {}) {
    if (typeof CinemaProps !== 'undefined' && typeof CinemaProps.buildFingerJointGroup === 'function') {
      return CinemaProps.buildFingerJointGroup(THREE, model, opts);
    }
    return new THREE.Group();
  }

  static _makeClearGlassShellMat(THREE, smoky = false, cutaway = false) {
    if (smoky && typeof CinemaFX !== 'undefined' && typeof CinemaFX.createSmokySunglassesMaterial === 'function') {
      return CinemaFX.createSmokySunglassesMaterial(THREE, { opacity: 0.50, isCutaway: cutaway });
    }
    const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const mat = new MatCls({
      color: new THREE.Color(smoky ? '#07090e' : '#d9f2ff'),
      roughness: 0.035,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.54,
      reflectivity: 1.0,
      envMapIntensity: 2.1,
      transparent: true,
      opacity: smoky ? 0.50 : 0.16,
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
          vec3 edgeTint = ${smoky ? 'vec3(0.65, 0.78, 0.92)' : 'vec3(0.86, 0.97, 1.0)'};
          gl_FragColor.rgb += edgeTint * fres * 0.65;
          gl_FragColor.a = clamp(${smoky ? '0.42' : '0.07'} + fres * ${smoky ? '0.44' : '0.46'}, 0.05, 0.84);
          #include <dithering_fragment>
        `);
    };
    return mat;
  }

  static openExpandedModal(title, renderFn) {
    if (typeof UITools === 'undefined' || typeof UITools.makeDialog !== 'function') return null;
    NodeShellsDocEmbedComponent.setAllPaused(true);
    const body = makeElement('div', {
      style: { width: '100%', height: '100%', display: 'flex', flexDirection: 'column', minHeight: '0' }
    });
    const w = Math.min(1380, Math.round((window.innerWidth || 1280) * 0.92));
    const h = Math.min(860, Math.round((window.innerHeight || 800) * 0.88));
    const dlg = UITools.makeDialog({
      title: `⛶ ${title}`,
      contentElement: body,
      size: [w, h],
      noPadding: true,
      onClose: () => {
        // Trigger cleanups pushed while modal was open if tracked on body
        if (Array.isArray(body._modalCleanups)) {
          while (body._modalCleanups.length) {
            try { body._modalCleanups.pop()(); } catch (e) {}
          }
        }
        NodeShellsDocEmbedComponent.setAllPaused(false);
      }
    });
    renderFn(body);
    return dlg;
  }

  static async render(container, opts = {}) {
    if (!container) return;
    const preset = opts.preset || 'hero-morph';
    const isHero = preset === 'hero-morph';
    const isGlassFinger = preset === 'glass-finger';
    const isSpaceFrame = !isHero && !isGlassFinger;
    const isExpanded = !!opts._isExpanded;
    container.innerHTML = '';

    const card = makeElement('div', {
      style: {
        width: '100%',
        height: isExpanded ? '100%' : 'auto',
        borderRadius: isExpanded ? '0' : '12px',
        overflow: 'hidden',
        border: isExpanded ? 'none' : '1.5px solid var(--dr-border-strong, #334155)',
        background: '#090d14',
        boxShadow: isExpanded ? 'none' : 'var(--dr-shadow-md)',
        display: 'flex',
        flexDirection: 'column',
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

    const rightHdr = makeElement('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, [statusEl]);
    if (!isExpanded) {
      rightHdr.appendChild(makeElement('button', {
        style: {
          padding: '4px 9px', borderRadius: '6px', cursor: 'pointer', fontWeight: '800', fontSize: '11px',
          border: '1px solid #38bdf8', background: '#0c4a6e', color: '#e0f2fe'
        },
        title: 'Pop out into a large resizable 3D dialog',
        onclick: (e) => {
          e.stopPropagation();
          NodeShellsDocEmbedComponent.openExpandedModal(labelText, (modalBody) => {
            NodeShellsDocEmbedComponent.render(modalBody, Object.assign({}, opts, { _isExpanded: true, _modalHost: modalBody }));
          });
        }
      }, '⛶ Expand'));
    }

    header.append(titleEl, rightHdr);

    const viewport = makeElement('div', {
      style: {
        width: '100%',
        height: isExpanded ? 'auto' : '410px',
        flex: isExpanded ? '1' : '0 0 auto',
        minHeight: isExpanded ? '340px' : '410px',
        position: 'relative',
        background: '#070a10'
      }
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
        focusTarget: isSpaceFrame ? 'frame' : 'hub',
        heroNodeIdx: 0,
        hubMorph: isHero ? 0.35 : 0.0,
        hubMode: isHero ? 'sphere-morph' : 'shell-first',
        revealLayer: isGlassFinger ? 'fingers-only' : 'all-candy',
        autoReveal: isGlassFinger,
        fingerTeeth: isGlassFinger,
        explodeMm: 0,
        cutaway: 0,
        wire: false,
        spin: true
      }
    };
    if (!isExpanded) NodeShellsDocEmbedComponent._instances.add(inst);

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

    if (opts._modalHost) {
      opts._modalHost._modalCleanups = opts._modalHost._modalCleanups || [];
      opts._modalHost._modalCleanups.push(disposeInst);
    } else if (globalThis._activeDocumentReader) {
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
          epoxyColor: '#fbbf24',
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
          'smoky-glass': '50% Neutral-Density Smoky Glass',
          'all-candy': 'Double-Layer Candy + Epoxy',
          'xray-glass': 'Blue X-Ray + Yellow Epoxy Glow',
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

      let autoRevealBtn = null;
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

      if (isGlassFinger) {
        const revealDefs = [
          ['fingers-only', '🪵 Fingers Only'],
          ['fingers-epoxy', '🍯 + Epoxy Core'],
          ['clear-glass', '🪟 + Clear Glass'],
          ['smoky-glass', '🕶️ 50% Smoky'],
          ['xray-glass', '💠 Blue+Yellow'],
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
          makeElement('option', { value: 'smoky-glass' }, '🕶️ 50% Smoky Glass'),
          makeElement('option', { value: 'xray-glass' }, '💠 Blue X-Ray + Yellow'),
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
      setTimeout(() => { if (!inst.disposed) centerCameraNow(); }, 90);

      if (isGlassFinger) {
        let lastPhaseLayer = inst.state.revealLayer;
        const tickReveal = (now) => {
          if (inst.disposed) return;
          if (inst.state.autoReveal && inst.app && !inst.app.isPaused) {
            const period = 12000;
            const u = ((now - inst.revealT0) % period) / period;
            let wantLayer = 'fingers-only';
            let wantExplode = 0;

            if (u < 0.34) {
              wantLayer = 'fingers-only';
              wantExplode = Math.sin((u / 0.34) * Math.PI) * 32;
            } else if (u < 0.62) {
              wantLayer = 'fingers-epoxy';
              wantExplode = 0;
            } else if (u < 0.84) {
              wantLayer = 'smoky-glass';
              wantExplode = 0;
            } else {
              wantLayer = 'xray-glass';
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

class NodeShellsClamshellPhotoComponent {
  static _splitGeoAlongX(THREE, geo, splitX) {
    const posA = geo.getAttribute('position');
    const nrmA = geo.getAttribute('normal');
    if (!posA || !nrmA) return { leftGeo: null, rightGeo: null };

    const leftP = [], leftN = [], rightP = [], rightN = [];
    const pushTri = (pArr, nArr, va, na, vb, nb, vc, nc) => {
      pArr.push(va[0], va[1], va[2], vb[0], vb[1], vb[2], vc[0], vc[1], vc[2]);
      nArr.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
    };
    const lerpV = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const lerpN = (a, b, t) => {
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      const l = Math.hypot(x, y, z) || 1;
      return [x / l, y / l, z / l];
    };

    for (let i = 0; i < posA.count; i += 3) {
      const pts = [
        [posA.getX(i), posA.getY(i), posA.getZ(i)],
        [posA.getX(i + 1), posA.getY(i + 1), posA.getZ(i + 1)],
        [posA.getX(i + 2), posA.getY(i + 2), posA.getZ(i + 2)]
      ];
      const nms = [
        [nrmA.getX(i), nrmA.getY(i), nrmA.getZ(i)],
        [nrmA.getX(i + 1), nrmA.getY(i + 1), nrmA.getZ(i + 1)],
        [nrmA.getX(i + 2), nrmA.getY(i + 2), nrmA.getZ(i + 2)]
      ];
      const d = pts.map(p => p[0] - splitX);
      const isR = d.map(v => v >= 0);
      const cntR = isR[0] + isR[1] + isR[2];
      if (cntR === 0) {
        pushTri(leftP, leftN, pts[0], nms[0], pts[1], nms[1], pts[2], nms[2]);
      } else if (cntR === 3) {
        pushTri(rightP, rightN, pts[0], nms[0], pts[1], nms[1], pts[2], nms[2]);
      } else {
        // Clip polygon cleanly into left (d <= 0) and right (d >= 0)
        const clipSide = (keepRight) => {
          const outP = [], outN = [];
          for (let k = 0; k < 3; k++) {
            const nk = (k + 1) % 3;
            const inK = keepRight ? d[k] >= 0 : d[k] <= 0;
            const inNK = keepRight ? d[nk] >= 0 : d[nk] <= 0;
            if (inK) { outP.push(pts[k]); outN.push(nms[k]); }
            if (inK !== inNK) {
              const t = d[k] / (d[k] - d[nk]);
              outP.push(lerpV(pts[k], pts[nk], t));
              outN.push(lerpN(nms[k], nms[nk], t));
            }
          }
          if (outP.length >= 3) {
            const pArr = keepRight ? rightP : leftP;
            const nArr = keepRight ? rightN : leftN;
            for (let t = 1; t < outP.length - 1; t++) {
              pushTri(pArr, nArr, outP[0], outN[0], outP[t], outN[t], outP[t + 1], outN[t + 1]);
            }
          }
        };
        clipSide(false);
        clipSide(true);
      }
    }

    const mk = (p, n) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.computeBoundingBox();
      return g;
    };
    return { leftGeo: mk(leftP, leftN), rightGeo: mk(rightP, rightN) };
  }

  static async render(container, opts = {}) {
    if (!container) return;
    const isExpanded = !!opts._isExpanded;
    container.innerHTML = '';

    const card = makeElement('div', {
      style: {
        width: '100%',
        height: isExpanded ? '100%' : 'auto',
        borderRadius: isExpanded ? '0' : '12px',
        overflow: 'hidden',
        border: isExpanded ? 'none' : '1.5px solid var(--dr-border-strong, #334155)',
        background: '#0b1019',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--dr-font-sans, system-ui, sans-serif)'
      }
    });

    const header = makeElement('div', {
      style: {
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
        padding: '10px 14px', background: 'rgba(15, 23, 42, 0.94)', borderBottom: '1px solid rgba(255,255,255,0.1)'
      }
    });

    const titleEl = makeElement('div', { style: { fontSize: '12px', fontWeight: '800', color: '#fde68a' } }, '📸 Open Clamshell Halves Studio (For AI Image-Gen Channel Simulation)');
    const rightHdr = makeElement('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } });
    if (!isExpanded) {
      rightHdr.appendChild(makeElement('button', {
        style: { padding: '4px 9px', borderRadius: '6px', cursor: 'pointer', fontWeight: '800', fontSize: '11px', border: '1px solid #38bdf8', background: '#0c4a6e', color: '#e0f2fe' },
        onclick: (e) => {
          e.stopPropagation();
          NodeShellsDocEmbedComponent.openExpandedModal('Open Clamshell Halves Studio', (modalBody) => {
            NodeShellsClamshellPhotoComponent.render(modalBody, { _isExpanded: true, _modalHost: modalBody });
          });
        }
      }, '⛶ Expand'));
    }
    header.append(titleEl, rightHdr);

    const viewport = makeElement('div', {
      style: {
        width: '100%',
        height: isExpanded ? 'auto' : '400px',
        flex: isExpanded ? '1' : '0 0 auto',
        minHeight: isExpanded ? '340px' : '400px',
        position: 'relative',
        background: '#f1f5f9'
      }
    });

    const bar = makeElement('div', {
      style: {
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px',
        padding: '9px 14px', background: 'rgba(13, 17, 23, 0.96)', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '11px'
      }
    });

    card.append(header, viewport, bar);
    container.appendChild(card);

    const inst = { app: null, view3d: null, root: null, disposed: false, resizeObs: null };
    const dispose = () => {
      if (inst.disposed) return;
      inst.disposed = true;
      if (inst.resizeObs) { try { inst.resizeObs.disconnect(); } catch (e) {} }
      if (inst.view3d && inst.view3d.destroy) { try { inst.view3d.destroy(); } catch (e) {} }
      if (inst.root && typeof TrussRenderer !== 'undefined') { try { TrussRenderer.disposeGroup(inst.root); } catch (e) {} }
      if (inst.app && inst.app.destroy) { try { inst.app.destroy(); } catch (e) {} }
    };

    if (opts._modalHost) {
      opts._modalHost._modalCleanups = opts._modalHost._modalCleanups || [];
      opts._modalHost._modalCleanups.push(dispose);
    } else if (globalThis._activeDocumentReader) {
      globalThis._activeDocumentReader._pageCleanups = globalThis._activeDocumentReader._pageCleanups || [];
      globalThis._activeDocumentReader._pageCleanups.push(dispose);
    }

    if (typeof ThreeDKit === 'undefined' || typeof ShellGenerator === 'undefined' || typeof TrussModel === 'undefined') return;

    try {
      inst.app = await ThreeDKit.mountInto(viewport, {
        cameraPos: { x: 0, y: 0.32, z: 0.24 },
        preserveDrawingBuffer: true
      });
      if (inst.disposed) { dispose(); return; }
      if (typeof View3DKit !== 'undefined') inst.view3d = await View3DKit.attach(inst.app);

      const THREE = inst.app.THREE;
      // Clean planar 4-way joint (3 main struts nearly in YZ plane + 1 top strut) so halves lay cleanly flat!
      const P = { id: 0, x: 0, y: 0.25, z: 0 };
      const dirs = [
        new THREE.Vector3(0.06, -0.35, 0.93).normalize(),
        new THREE.Vector3(-0.08, -0.38, -0.92).normalize(),
        new THREE.Vector3(0.18, 0.94, 0.28).normalize(),
        new THREE.Vector3(-0.78, -0.32, 0.54).normalize()
      ];
      const arm = 0.22;
      const nodes = [P, ...dirs.map((d, i) => ({ id: i + 1, x: P.x + d.x * arm, y: P.y + d.y * arm, z: P.z + d.z * arm }))];
      const profs = ['2x2', '1x3', '1x2', 'lath'];
      const struts = dirs.map((_, i) => ({ id: i, a: 0, b: i + 1, profileId: profs[i], roll: 0, customW: null, customH: null, priorityBias: 0 }));
      const model = new TrussModel({ seed: 777, mode: 'single', nodes, struts, margin: 0.003 });

      const cutRes = typeof StrutCutter !== 'undefined' ? StrutCutter.computeAllCuts(model, {
        gap: 0.0014, angleMode: 'arbitrary', maxCutsPolicy: 'unlimited', tightenGaps: true, bluntTips: true, hubMode: 'shell-first'
      }) : { items: [] };
      const cutMap = new Map();
      for (const it of (cutRes.items || [])) cutMap.set(it.strut.id, it);

      const sh = ShellGenerator.generateNodeShell(THREE, model, 0, {
        wallThickness: 0.0020,
        epoxyJacket: 0.0085,
        hubFlare: 0.36,
        sleeveLen: 0.052,
        sleeveCollar: 0.003,
        blendR: 0.012,
        hubMode: 'shell-first',
        resolution: 64,
        skipEpoxy: true,
        cutItemsById: cutMap
      });

      const { leftGeo, rightGeo } = NodeShellsClamshellPhotoComponent._splitGeoAlongX(THREE, sh.shellGeo, P.x);
      sh.shellGeo?.dispose();

      inst.root = new THREE.Group();
      const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const shellMat = new MatPhys({
        color: 0xe11d48, roughness: 0.24, metalness: 0.02, clearcoat: 0.65, clearcoatRoughness: 0.14, side: THREE.DoubleSide
      });
      const ribMat = new MatPhys({
        color: 0xf43f5e, roughness: 0.32, metalness: 0.0, side: THREE.DoubleSide
      });
      const channelHintMat = new MatPhys({
        color: 0xf59e0b, emissive: 0x78350f, emissiveIntensity: 0.18, roughness: 0.15, transparent: true, opacity: 0.35
      });

      const buildHalfAssembly = (geo, isLeft) => {
        const halfRoot = new THREE.Group();
        const pivot = new THREE.Group();
        // Rotate Left Half (+90° around Z) and Right Half (-90° around Z) so both cut interiors face UP (+Y)!
        pivot.rotation.z = isLeft ? Math.PI * 0.5 : -Math.PI * 0.5;
        const inner = new THREE.Group();
        inner.position.set(-P.x, -P.y, -P.z);

        const m = new THREE.Mesh(geo, shellMat);
        m.castShadow = true; m.receiveShadow = true;
        inner.add(m);

        // Add visible internal standoff positioning ribs & channel troughs inside each sleeve!
        for (const s of model.struts) {
          const ribGeo = new THREE.BoxGeometry(s.w * 0.22, 0.0045, 0.003);
          for (const rz of [0.024, 0.042]) {
            const sideSign = isLeft ? -1 : 1;
            const rPos = new THREE.Vector3(
              P.x + s.dir.x * rz + s.frame.ux.x * sideSign * (s.w * 0.42),
              P.y + s.dir.y * rz + s.frame.ux.y * sideSign * (s.w * 0.42),
              P.z + s.dir.z * rz + s.frame.ux.z * sideSign * (s.w * 0.42)
            );
            const rMesh = new THREE.Mesh(ribGeo, ribMat);
            rMesh.position.copy(rPos);
            const basis = new THREE.Matrix4().makeBasis(
              new THREE.Vector3(s.frame.ux.x, s.frame.ux.y, s.frame.ux.z),
              new THREE.Vector3(s.frame.uy.x, s.frame.uy.y, s.frame.uy.z),
              new THREE.Vector3(s.frame.uz.x, s.frame.uz.y, s.frame.uz.z)
            );
            rMesh.quaternion.setFromRotationMatrix(basis);
            inner.add(rMesh);
          }
        }

        // Seated cut sticks group inside this open clamshell half
        const sticksGrp = new THREE.Group();
        if (typeof CinemaProps !== 'undefined' && CinemaProps.buildFingerJointGroup) {
          const fj = CinemaProps.buildFingerJointGroup(THREE, model, { nodeIdx: 0, stubLen: 0.14, woodPreset: 'walnut', woodLightness: 1.32 });
          sticksGrp.add(fj);
        }
        inner.add(sticksGrp);

        // Subtle liquid-channel floor hint disk inside central cavity
        const pool = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), channelHintMat);
        pool.position.set(P.x + (isLeft ? -0.004 : 0.004), P.y, P.z);
        pool.scale.set(0.5, 1.0, 1.0);
        inner.add(pool);

        pivot.add(inner);
        halfRoot.add(pivot);
        halfRoot.position.set(isLeft ? -0.105 : 0.105, 0.055, 0);
        halfRoot.userData.sticksGrp = sticksGrp;
        halfRoot.userData.pool = pool;
        return halfRoot;
      };

      const halfLeft = buildHalfAssembly(leftGeo, true);
      const halfRight = buildHalfAssembly(rightGeo, false);
      inst.root.add(halfLeft, halfRight);
      inst.app.scene.add(inst.root);

      let stickMode = 'split'; // 'empty' | 'split' | 'both'
      let bgMode = 'light';    // 'light' | 'dark'

      const applyStudioState = () => {
        halfLeft.userData.sticksGrp.visible = stickMode === 'split' || stickMode === 'both';
        halfRight.userData.sticksGrp.visible = stickMode === 'both';
        const isLight = bgMode === 'light';
        inst.app.scene.background = new THREE.Color(isLight ? 0xf1f5f9 : 0x090d14);
        if (inst.app.scene.fog) inst.app.scene.fog.color.setHex(isLight ? 0xf1f5f9 : 0x090d14);
      };

      const setCamAngle = (shot) => {
        const ctrl = inst.app.controls;
        const cam = inst.app.camera;
        const tgt = new THREE.Vector3(0, 0.055, 0);
        ctrl.target.copy(tgt);
        if (shot === 'top') cam.position.set(0, 0.44, 0.02);
        else if (shot === 'close') cam.position.set(0.06, 0.19, 0.18);
        else cam.position.set(0.02, 0.28, 0.28);
        cam.lookAt(tgt);
        ctrl.update();
      };

      const mkBtn = (txt, fn) => makeElement('button', {
        style: { padding: '4px 9px', borderRadius: '6px', border: '1px solid #30363d', background: '#161b22', color: '#e2e8f0', cursor: 'pointer', fontSize: '11px', fontWeight: '700' },
        onclick: fn
      }, txt);

      bar.append(
        mkBtn('🫧 Empty Shells', () => { stickMode = 'empty'; applyStudioState(); }),
        mkBtn('🌗 1 With Sticks + 1 Empty', () => { stickMode = 'split'; applyStudioState(); }),
        mkBtn('🪵 Both With Sticks', () => { stickMode = 'both'; applyStudioState(); }),
        mkBtn('📷 3/4 View', () => setCamAngle('threequarter')),
        mkBtn('📐 Top Flat-Lay', () => setCamAngle('top')),
        mkBtn('🔍 Close Cavity', () => setCamAngle('close')),
        mkBtn('🌗 Light / Dark BG', () => { bgMode = bgMode === 'light' ? 'dark' : 'light'; applyStudioState(); }),
        (() => {
          const b = mkBtn('📸 Download Clean Studio PNG', () => {
            const renderer = inst.app.renderer;
            const prevW = renderer.domElement.width, prevH = renderer.domElement.height;
            renderer.setSize(1600, 900, false);
            inst.app.camera.aspect = 1600 / 900;
            inst.app.camera.updateProjectionMatrix();
            renderer.render(inst.app.scene, inst.app.camera);
            const url = renderer.domElement.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = url;
            a.download = `NodeShells_OpenClamshell_${stickMode}_${bgMode}.png`;
            document.body.appendChild(a); a.click();
            setTimeout(() => document.body.removeChild(a), 300);
            const vw = Math.max(100, viewport.clientWidth), vh = Math.max(100, viewport.clientHeight);
            renderer.setSize(vw, vh, false);
            inst.app.camera.aspect = vw / vh;
            inst.app.camera.updateProjectionMatrix();
          });
          b.style.borderColor = '#3fb950'; b.style.background = '#0d2818'; b.style.color = '#7ee787';
          return b;
        })()
      );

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

      applyStudioState();
      setCamAngle('threequarter');
    } catch (e) {
      console.error('ClamshellPhotoComponent error:', e);
    }
  }
}

class NodeShellsMediaComponent {
  static async render(container, opts = {}) {
    if (!container) return;
    const isExpanded = !!opts._isExpanded;
    container.innerHTML = '';

    const wrap = makeElement('div', {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        width: '100%',
        height: isExpanded ? '100%' : 'auto',
        padding: isExpanded ? '14px' : '0',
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
        flex: isExpanded ? '1' : '0 0 auto',
        gap: '10px'
      }
    });

    const hdrRow = makeElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } });
    const cTitle = makeElement('div', { style: { fontSize: '0.95rem', fontWeight: '800', color: 'var(--dr-accent)' } }, '🎞️ Morph Studio Cached Reels, Stage Snapshots & Video Hub');
    hdrRow.appendChild(cTitle);
    if (!isExpanded) {
      hdrRow.appendChild(makeElement('button', {
        className: 'dr-nav-btn',
        style: { borderColor: '#38bdf8', background: '#0c4a6e', color: '#e0f2fe', padding: '4px 10px', fontSize: '11px' },
        onclick: (e) => {
          e.stopPropagation();
          NodeShellsDocEmbedComponent.openExpandedModal('NodeShells Video & Media Player', (modalBody) => {
            NodeShellsMediaComponent.render(modalBody, { _isExpanded: true, _modalHost: modalBody });
          });
        }
      }, '⛶ Expand'));
    }

    const cStatus = makeElement('div', { style: { fontSize: '0.8rem', color: 'var(--dr-muted)' } }, 'Checking browser CinemaDiskCache for rendered chapters…');
    const cBtns = makeElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } });
    const playerBox = makeElement('div', {
      style: {
        width: '100%',
        minHeight: isExpanded ? '340px' : '220px',
        flex: isExpanded ? '1' : '0 0 auto',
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

    if (opts._modalHost) {
      opts._modalHost._modalCleanups = opts._modalHost._modalCleanups || [];
      opts._modalHost._modalCleanups.push(stopLoop);
    } else if (globalThis._activeDocumentReader) {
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
        style: { width: '100%', maxHeight: isExpanded ? '100%' : '420px', objectFit: 'contain', borderRadius: '6px' }
      });
      playerBox.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      let idx = 0;
      let lastTs = performance.now();
      const fps = clip.fps || 30;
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
          style: { width: '100%', maxHeight: isExpanded ? '100%' : '440px', borderRadius: '6px', background: '#000' }
        }));
      } else if (file.type.startsWith('image/')) {
        playerBox.appendChild(makeElement('img', {
          src: activeUrl, alt: file.name,
          style: { maxWidth: '100%', maxHeight: isExpanded ? '100%' : '440px', borderRadius: '6px', objectFit: 'contain' }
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
          style: { maxWidth: '100%', maxHeight: isExpanded ? '100%' : '440px', borderRadius: '6px', objectFit: 'contain', cursor: 'zoom-in' },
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
    }, '🎥 Video Maker');

    const toolsRow = makeElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' } }, [
      fileInput, pickFileBtn, snapStageBtn, openMorphBtn, ytInput, ytBtn
    ]);

    cinemaCard.append(hdrRow, cStatus, cBtns, playerBox, toolsRow);
    wrap.appendChild(cinemaCard);

    if (typeof CinemaDiskCache !== 'undefined') {
      try {
        const dc = new CinemaDiskCache();
        const clips = await dc.loadAllFromDB();
        if (clips && clips.length) {
          cStatus.textContent = `${clips.length} cached Morph Studio chapter(s) found — click to play (or click ⛶ Expand):`;
          clips.forEach((clip, idx) => {
            const btn = makeElement('button', {
              className: 'dr-nav-btn',
              onclick: () => playClipFrames(clip)
            }, `▶ ${clip.label || clip.shotId} (${clip.frames.length}f)`);
            cBtns.appendChild(btn);
            if (idx === 0) playClipFrames(clip);
          });
        } else {
          cStatus.textContent = 'No cached Video Maker reels yet — snap a Stage still, drop a .webm/.mp4, or render in 🎥 Video Maker.';
        }
      } catch (e) {
        cStatus.textContent = 'Drop any exported .webm / .mp4 / image below or paste a YouTube link.';
      }
    }

    if (!isExpanded) {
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
}

globalThis.NodeShellsDocEmbedComponent = NodeShellsDocEmbedComponent;
globalThis.NodeShellsClamshellPhotoComponent = NodeShellsClamshellPhotoComponent;
globalThis.NodeShellsMediaComponent = NodeShellsMediaComponent;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { NodeShellsDocEmbedComponent, NodeShellsClamshellPhotoComponent, NodeShellsMediaComponent };
}