/**
 * NodeShells — System for fabricating using 3-d printer and saw and dimensional lumber and epoxy
 * Installed Kits: docs, 3d, view3d, materials3d, accudraw, color-picker
 */

class NodeShells {

  constructor() {
          this.env = null;
          this.meta = null;
          this.rootElement = null;
          this.activeView = 'stage';
          this.controlsDialog = null;
          this.inspector = null;
          this.reader = null;
          this.demo = null;
          this.morphStudio = null;
          this._cleanupFns = [];
          this.app = null;
          this.rootGroup = null;
          this._gridHelper = null;
          this._view3d = null;
          this._accuDraw = null;
          this._modeBar = null;
          this._quickBar = null;
          this._quickBody = null;
          this._quickCollapsed = false;
          this._quickModeBtns = {};
          this._quickRefs = {};
          this._ctrlRefs = {};
          this._lastActiveDisplayMode = 'full';
          this._renderTimer = null;
          this._presetBtns = {};
          this._breatheActive = false;
          this._breatheRaf = null;
          this._breatheStart = 0;
          this._exportNodeSel = null;

          this.model = null;
          this.lastCutStats = null;
          this.lastShellStats = null;
          this._ultraBakedShells = null;
          this._isBaking = false;
          this._cleanShotActive = false;
          this._restoreUiPill = null;
          // Balanced Middle-Ground defaults: lush organic curves, zero wood poke-through, modest sleeves!
          this.state = {
            mode: 'spiral',
            exportNodeIdx: 0,
            nodeCount: 5,
            strutCount: 5,
            archBays: 4,
            archSpanMm: 1240,
            archHeightMm: 620,
            archDepthMm: 360,
            archRibMm: 200,
            archTaper: 0.35,
            archK: 1.5,
            spiralBays: 4,
            spiralHeightMm: 1450,
            spiralOrbitMm: 340,
            spiralTubeMm: 315,
            spiralTaper: 0.52,
            spiralTurns: 0.56,
            spiralTwistDeg: 96,
            spiralCap: 'open',
            lotusPetals: 5,
            lotusHeightMm: 800,
            lotusBaseMm: 340,
            lotusWaistMm: 190,
            lotusCanopyMm: 560,
            lotusWaveMm: 65,
            lotusTwistDeg: 32,
            profiles: ['2x2', '1x3', '1x2', 'lath'],
            randomRoll: true,
            cutEnabled: true,
            angleMode: 'arbitrary',
            maxCutsPolicy: 'auto',
            tightenGaps: true,
            bluntTips: true,
            bluntMinAngleDeg: 82,
            bluntChamferMm: 7,
            bluntPasses: 3,
            gapMm: 1.0,
            showStruts: true,
            showShell: true,
            showEpoxy: true,
            displayMode: 'full',
            hubMode: 'shell-first',
            hubMorph: 0.0,
            hubSpherePadMm: 2,
            hubBackTuck: 0.72,
            hubBackStop: true,
            visualPreset: 'gem',
            backdrop: 'obsidian',
            shellShading: 'gem',
            woodShading: 'wood',
            shellWire: false,
            epoxyWire: false,
            woodWire: false,
            wireColor: '#38bdf8',
            wireOpacity: 0.58,
            showNormals: false,
            zebraFreq: 16,
            showGrid: true,
            turntable: false,
            shellFinish: 'gem',
            shellColor: '#d91636',
            epoxyColor: '#d97706',
            shellOpacity: 1.0,
            epoxyOpacity: 1.0,
            gemGlow: 0.62,
            shellResolution: 64,
            wallThicknessMm: 1.8,
            epoxyJacketMm: 7.5,
            hubFlare: 0.38,
            sleeveLenMm: 48,
            sleeveCollarMm: 2.5,
            blendRMm: 13,
            showVents: false,
            shellCutaway: 0,
            clipCubeEnabled: true,
            cubeHalfMm: 165,
            cubeOpacity: 0.65,
            explodeMm: 0,
            woodPreset: 'walnut',
            woodLightness: 1.25,
            showEdges: false,
            highlightCuts: false,
            showGhostUncut: false,
            xray: false,
            showNodes: false,
            showWireframe: false,
            marginMm: 4,
            selectedStrutId: null,
            seed: 42071
          };
        }

  async run(env) {
    if (this.rootElement) this.destroy();
    if (typeof DomBasics !== 'undefined' && DomBasics.run) DomBasics.run();
    this.env = env || { container: document.getElementById('app-container') || document.body };
    this.meta = this.env.meta || { name: 'NodeShells' };
    const parent = this.env.container;
    parent.innerHTML = '';

    this._stageBtn = makeElement('button', { className: 'app-btn active', onclick: () => this.switchView('stage') }, '✨ Stage');
    this._demoTopBtn = makeElement('button', {
      className: 'app-btn',
      title: 'Run live interactive talk-over demo',
      style: { borderColor: '#f59e0b', background: '#451a03', color: '#fde68a' },
      onclick: () => this.startDemo()
    }, '🎬 Demo');
    this._morphTopBtn = makeElement('button', {
      className: 'app-btn',
      title: 'Open Video Maker — render a Fast Draft Movie (~15s), upgrade to HD, replay, or save .webm!',
      style: { borderColor: '#c084fc', background: '#3b0764', color: '#f5d0fe' },
      onclick: () => this.morphStudio && this.morphStudio.openConfigDialog()
    }, '🎥 Video');
    this._shellTopBtn = makeElement('button', {
      className: 'app-btn active',
      onclick: () => {
        const turningOn = this.state.displayMode === 'off' || !this.state.showShell;
        if (turningOn) this.setDisplayMode(this._lastActiveDisplayMode || 'full');
        else this.setDisplayMode('off');
      }
    }, '💎 Shell: ON');
    this._bakeTopBtn = makeElement('button', {
      className: 'app-btn',
      title: 'Bake Ultra-Smooth 140³ shells (Key B)',
      style: { borderColor: '#6e40c9', background: '#2e1065', color: '#e9d5ff' },
      onclick: () => this.bakeUltraSmoothShells(140)
    }, '✨ Smooth');
    this._cutTopBtn = makeElement('button', {
      className: 'app-btn active',
      onclick: () => {
        this.state.cutEnabled = !this.state.cutEnabled;
        this._cutTopBtn.classList.toggle('active', this.state.cutEnabled);
        this._cutTopBtn.textContent = this.state.cutEnabled ? '🪚 Cut: ON' : '🪵 Uncut';
        if (this._cutCb) this._cutCb.checked = this.state.cutEnabled;
        this.renderModel({ fitCamera: false });
      }
    }, '🪚 Cut: ON');
    const shotBtn = makeElement('button', { className: 'app-btn', title: 'Hide UI & grid for clean screenshots (Esc to restore)', onclick: () => this.toggleCleanShot() }, '📸 Shot');
    const tplBtn = makeElement('button', { className: 'app-btn', onclick: () => this.openCutTemplates() }, '📐 SVG');
    const stlBtn = makeElement('button', { className: 'app-btn', onclick: () => this.exportShellSTL(0) }, '⬇️ STL');
    const randBtn = makeElement('button', { className: 'app-btn', onclick: () => this.randomize() }, '🎲 Rand');
    const inspBtn = makeElement('button', { className: 'app-btn', onclick: () => this.inspector && this.inspector.open() }, '🔧 Tweak');
    const ctrlBtn = makeElement('button', { className: 'app-btn', onclick: () => this._openControlsDialog() }, '🎛️ Controls');
    this._docsBtn = makeElement('button', { className: 'app-btn', onclick: () => this.switchView('docs') }, '📖 Docs');

    this._topBar = makeElement('div', { className: 'app-topbar' }, [
      makeElement('div', { className: 'app-brand' }, ['NodeShells', makeElement('span', { className: 'app-badge' }, '💎 Studio')]),
      makeElement('div', { className: 'app-nav' }, [this._demoTopBtn, this._morphTopBtn, this._stageBtn, this._shellTopBtn, this._bakeTopBtn, this._cutTopBtn, shotBtn, tplBtn, stlBtn, randBtn, inspBtn, ctrlBtn, this._docsBtn])
    ]);

    this._stagePane = makeElement('div', { className: 'app-pane' });
    this._docsPane = makeElement('div', { className: 'app-pane app-pane-docs' });
    this._motionPill = makeElement('button', {
      className: 'ns-motion-pill',
      title: 'Click (or grab view / Esc) to stop camera motion',
      onclick: () => this._view3d?.flickWobble?.stop({ bake: true })
    }, '');
    this._restoreUiPill = makeElement('button', {
      style: {
        position: 'fixed', top: '12px', right: '14px', zIndex: '999999', display: 'none',
        padding: '6px 12px', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.22)',
        background: 'rgba(13,17,23,0.72)', color: '#e6edf3', cursor: 'pointer', fontSize: '12px',
        fontWeight: '600', backdropFilter: 'blur(6px)'
      },
      onclick: () => this.toggleCleanShot(false)
    }, '↩ Show UI (Esc)');

    const quickBar = this._buildQuickSettingsBar();
    const modeBar = this._buildVisualModeBar();
    const stageChildren = [this._stagePane, this._docsPane, this._motionPill];
    if (quickBar) stageChildren.push(quickBar);
    if (modeBar) stageChildren.push(modeBar);

    this.rootElement = makeElement('div', { className: 'app-shell' }, [
      this._topBar,
      makeElement('div', { className: 'app-stage' }, stageChildren),
      this._restoreUiPill
    ]);
    parent.appendChild(this.rootElement);

    const presetKeys = Object.keys(typeof VisualModes !== 'undefined' ? VisualModes.PRESETS : {});
    const onKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape' && this._cleanShotActive) { this.toggleCleanShot(false); return; }
      if (e.key === 'Escape' && this.demo && this.demo.active) { this.demo.stop(); return; }
      const k = e.key.toLowerCase();
      if (k >= '1' && k <= '8' && presetKeys[parseInt(k, 10) - 1]) { this.applyVisualPreset(presetKeys[parseInt(k, 10) - 1]); return; }
      if (k === 'b') this.bakeUltraSmoothShells(140);
      else if (k === 'w') { this.state.shellWire = !this.state.shellWire; this._syncModeBarHighlight(); this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells }); }
      else if (k === 'n') { this.state.showNormals = !this.state.showNormals; this._syncModeBarHighlight(); this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells }); }
      else if (k === 's') { this.state.turntable = !this.state.turntable; if (this.app?.controls) { this.app.controls.autoRotate = this.state.turntable; this.app.controls.autoRotateSpeed = 1.5; } this._syncModeBarHighlight(); }
      else if (k === 'g') { this.state.showGrid = !this.state.showGrid; if (this._gridHelper) this._gridHelper.visible = this.state.showGrid && !this._cleanShotActive; }
      else if (k === 'r') this.applyCameraShot('hero');
    };
    window.addEventListener('keydown', onKey);
    this._cleanupFns.push(() => window.removeEventListener('keydown', onKey));

    if (typeof StrutInspector !== 'undefined') this.inspector = new StrutInspector(this);
    if (typeof DemoDirector !== 'undefined') this.demo = new DemoDirector(this);
    if (typeof MorphCaptureStudio !== 'undefined') this.morphStudio = new MorphCaptureStudio(this);

    await this._init3D();
    this._syncBakeButtons();
    this._syncQuickControls();
    if (!this.env.hideUi) {
      this._openControlsDialog();
      if (this.inspector) this.inspector.open(0);
    }
    globalThis._activeNodeShells = this;
    return this;
  }
  async _init3D() {
        if (typeof ThreeDKit !== 'undefined') {
          this.app = await ThreeDKit.mountInto(this._stagePane, {
            cameraPos: { x: 0.46, y: 0.40, z: 0.56 }
          });
          if (this.app.renderer) this.app.renderer.localClippingEnabled = true;

          this._gridHelper = new this.app.THREE.GridHelper(3, 30, 0x00f2fe, 0x21262d);
          this._gridHelper.position.y = -0.002;
          this.app.scene.add(this._gridHelper);

          if (typeof View3DKit !== 'undefined') {
            this._view3d = await View3DKit.attach(this.app, {
              onMotionChange: (st) => {
                if (!this._motionPill) return;
                if (st.mode === 'wobble') {
                  this._motionPill.textContent = `🌀 Wobble ${st.wobbleAmpDeg}° · Grab to stop`;
                  this._motionPill.style.display = 'block';
                } else if (st.mode === 'spin') {
                  this._motionPill.textContent = `↻ Spinning · Grab to stop`;
                  this._motionPill.style.display = 'block';
                } else {
                  this._motionPill.style.display = 'none';
                }
              }
            });
          }
          this._attachStrutPicker();
          this.generateNewModel({ fitCamera: true });
        }
      }

  _attachStrutPicker() {
      const domEl = this.app && this.app.renderer && this.app.renderer.domElement;
      if (!domEl) return;
      let downPt = null;
      const onDown = (e) => { if (e.button === 0) downPt = { x: e.clientX, y: e.clientY }; };
      const onUp = (e) => {
        if (!downPt || e.button !== 0 || !this.rootGroup) return;
        const moved = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y);
        downPt = null;
        if (moved > 5) return;

        const THREE = this.app.THREE;
        const rect = domEl.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const rc = new THREE.Raycaster();
        rc.setFromCamera(ndc, this.app.camera);
        const meshes = this.rootGroup.userData.strutMeshes || [];
        const hits = rc.intersectObjects(meshes, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.strutId;
          if (hitId !== undefined && this.inspector) {
            this.inspector.select(hitId, true);
          }
        }
      };

      // Double-click ANY shell or strut to lock the camera orbit pivot dead-center onto that node!
      const onDblClick = (e) => {
        if (!this.rootGroup || !this.app?.controls || !this.model) return;
        const THREE = this.app.THREE;
        const rect = domEl.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const rc = new THREE.Raycaster();
        rc.setFromCamera(ndc, this.app.camera);

        const candidates = [...(this.rootGroup.userData.strutMeshes || [])];
        const shellsGroup = this.rootGroup.userData.shellsGroup;
        if (shellsGroup) {
          shellsGroup.traverse((o) => {
            if (o.isMesh && o.visible && o.name.startsWith('NodeShell_')) candidates.push(o);
          });
        }
        const hits = rc.intersectObjects(candidates, false);
        if (!hits.length) return;

        const hitPt = hits[0].point;
        const liftY = this.rootGroup.userData?.groundOffsetY || 0;
        let bestNode = -1, bestDist = Infinity;
        for (let i = 0; i < this.model.nodes.length; i++) {
          if ((this.model.nodeStruts[i]?.length || 0) < 2) continue;
          const n = this.model.nodes[i];
          const d = Math.hypot(n.x - hitPt.x, (n.y + liftY) - hitPt.y, n.z - hitPt.z);
          if (d < bestDist) { bestDist = d; bestNode = i; }
        }
        if (bestNode >= 0) {
          this.focusNode(bestNode);
        } else {
          this.app.controls.target.copy(hitPt);
          this.app.controls.update();
        }
      };

      domEl.addEventListener('pointerdown', onDown);
      domEl.addEventListener('pointerup', onUp);
      domEl.addEventListener('dblclick', onDblClick);
      this._cleanupFns.push(() => {
        domEl.removeEventListener('pointerdown', onDown);
        domEl.removeEventListener('pointerup', onUp);
        domEl.removeEventListener('dblclick', onDblClick);
      });
    }
  randomize() {
    this.state.seed = Math.floor(Math.random() * 1e9);
    this.state.selectedStrutId = 0;
    this.generateNewModel({ fitCamera: true });
  }

  openCutTemplates() {
    if (typeof CutTemplateSheet !== 'undefined') {
      if (!this.state.cutEnabled) {
        this.state.cutEnabled = true;
        this.renderModel({ fitCamera: false });
      }
      return CutTemplateSheet.openDialog(this);
    }
    return null;
  }

  exportShellSTL(nodeIdx = 0) {
        if (!this.model || typeof ShellGenerator === 'undefined') return null;
        const baked = this._ultraBakedShells && this._ultraBakedShells.get(nodeIdx);
        if (baked && baked.shellGeo) {
          const fname = `NodeShell_N${nodeIdx}_${baked.resolution}res_seed${this.state.seed}.stl`;
          const bytes = ShellGenerator.downloadSTL(baked.shellGeo, fname);
          return { filename: fname, bytes, metrics: baked.metrics };
        }
        const cutMap = this.rootGroup?.userData?.cutItemsById || null;
        const hiRes = ShellGenerator.generateNodeShell(this.app.THREE, this.model, nodeIdx, {
          wallThickness: this.state.wallThicknessMm / 1000,
          epoxyJacket: this.state.epoxyJacketMm / 1000,
          hubFlare: this.state.hubFlare,
          sleeveLen: this.state.sleeveLenMm / 1000,
          sleeveCollar: this.state.sleeveCollarMm / 1000,
          blendR: this.state.blendRMm / 1000,
          hubMode: this.state.hubMode,
          hubBackTuck: this.state.hubBackTuck,
          hubSpherePad: this.state.hubSpherePadMm / 1000,
          resolution: 104,
          cutItemsById: cutMap
        });
        if (!hiRes || !hiRes.shellGeo) return null;
        const fname = `NodeShell_N${nodeIdx}_seed${this.state.seed}.stl`;
        const bytes = ShellGenerator.downloadSTL(hiRes.shellGeo, fname);
        hiRes.shellGeo.dispose();
        if (hiRes.epoxyGeo) hiRes.epoxyGeo.dispose();
        return { filename: fname, bytes, metrics: hiRes.metrics };
      }

  generateNewModel(opts = {}) {
        if (!this.app || typeof TrussModel === 'undefined') return null;
        const activeProfiles = this.state.profiles.length ? this.state.profiles : ['1x2'];
        const genOpts = {
          seed: this.state.seed,
          profiles: activeProfiles,
          randomRoll: this.state.randomRoll,
          margin: this.state.marginMm / 1000
        };

        if (this.state.mode === 'single') {
          this.model = TrussModel.generateSingleJoint({
            ...genOpts,
            strutCount: this.state.strutCount,
            armLen: Math.max(0.55, (this.state.cubeHalfMm / 1000) * 2.4)
          });
        } else if (this.state.mode === 'arch' && typeof ArchGenerator !== 'undefined') {
          this.model = ArchGenerator.generateCatenaryArch({
            ...genOpts,
            bays: this.state.archBays,
            span: this.state.archSpanMm / 1000,
            height: this.state.archHeightMm / 1000,
            depth: this.state.archDepthMm / 1000,
            ribHeight: this.state.archRibMm / 1000,
            taper: this.state.archTaper,
            k: this.state.archK
          });
        } else if (this.state.mode === 'spiral' && typeof SculptureGenerator !== 'undefined') {
          this.model = SculptureGenerator.generateSpiralHorn({
            ...genOpts,
            bays: this.state.spiralBays,
            height: this.state.spiralHeightMm / 1000,
            orbit: this.state.spiralOrbitMm / 1000,
            tubeR: this.state.spiralTubeMm / 1000,
            taper: this.state.spiralTaper,
            turns: this.state.spiralTurns,
            twistDeg: this.state.spiralTwistDeg,
            capStyle: this.state.spiralCap || 'open'
          });
        } else if (this.state.mode === 'lotus' && typeof SculptureGenerator !== 'undefined') {
          this.model = SculptureGenerator.generateLotusCanopy({
            ...genOpts,
            petals: this.state.lotusPetals,
            height: this.state.lotusHeightMm / 1000,
            baseR: this.state.lotusBaseMm / 1000,
            waistR: this.state.lotusWaistMm / 1000,
            canopyR: this.state.lotusCanopyMm / 1000,
            wave: this.state.lotusWaveMm / 1000,
            twistDeg: this.state.lotusTwistDeg
          });
        } else {
          this.model = TrussModel.generateTetrahedralTruss({ ...genOpts, nodeCount: this.state.nodeCount });
        }

        const res = this.renderModel(opts);
        if (this.inspector) this.inspector.refresh();
        return res;
      }

  renderModel(opts = {}) {
          if (!this.app || !this.model || typeof TrussRenderer === 'undefined') return null;
          if (!opts.keepBaked) {
            this._ultraBakedShells = null;
            this._syncBakeButtons();
          }

          this.model.margin = this.state.marginMm / 1000;
          this.model.computeGeometry();

          if (this.rootGroup) {
            this.app.scene.remove(this.rootGroup);
            if (!opts.keepBaked) TrussRenderer.disposeGroup(this.rootGroup);
            this.rootGroup = null;
          }

          const useCube = this.state.clipCubeEnabled && this.state.mode === 'single';
          const clipCube = useCube ? {
            center: { x: this.model.nodes[0].x, y: this.model.nodes[0].y, z: this.model.nodes[0].z },
            halfSize: this.state.cubeHalfMm / 1000
          } : null;

          if (typeof VisualModes !== 'undefined') {
            VisualModes.applyBackdrop(this.app, this._gridHelper, this.state.backdrop, this.state.showGrid && !this._cleanShotActive);
          }
          if (this.app.controls) {
            this.app.controls.autoRotate = !!this.state.turntable;
            this.app.controls.autoRotateSpeed = 1.5;
          }

          // Honor user's chosen resolution directly (removed the silent 48³ downgrade cap!)
          const interactiveRes = this.state.shellResolution || 64;
          const effectiveDisplayMode = this.state.displayMode || (this.state.showShell ? 'full' : 'off');

          this.rootGroup = TrussRenderer.buildGroup(this.app.THREE, this.model, {
            xray: this.state.xray,
            showNodes: this.state.showNodes,
            showWireframe: this.state.showWireframe,
            showEdges: this.state.showEdges,
            showStruts: this.state.showStruts,
            cutEnabled: this.state.cutEnabled,
            angleMode: this.state.angleMode,
            maxCutsPolicy: this.state.maxCutsPolicy,
            tightenGaps: this.state.tightenGaps,
            bluntTips: this.state.bluntTips,
            bluntMinAngleDeg: this.state.bluntMinAngleDeg,
            bluntChamferMm: this.state.bluntChamferMm,
            bluntPasses: this.state.bluntPasses,
            gap: this.state.gapMm / 1000,
            displayMode: effectiveDisplayMode,
            hubMode: this.state.hubMode,
            hubMorph: this.state.hubMorph,
            hubSpherePad: this.state.hubSpherePadMm / 1000,
            hubBackTuck: this.state.hubBackTuck,
            hubBackStop: this.state.hubBackStop,
            showShell: this.state.showShell && effectiveDisplayMode !== 'off',
            showEpoxy: this.state.showEpoxy,
            shellShading: this.state.shellShading,
            woodShading: this.state.woodShading,
            shellWire: this.state.shellWire,
            epoxyWire: this.state.epoxyWire,
            woodWire: this.state.woodWire,
            wireColor: this.state.wireColor,
            wireOpacity: this.state.wireOpacity,
            showNormals: this.state.showNormals,
            zebraFreq: this.state.zebraFreq,
            shellFinish: this.state.shellFinish,
            shellColor: this.state.shellColor,
            epoxyColor: this.state.epoxyColor,
            shellOpacity: this.state.shellOpacity,
            epoxyOpacity: this.state.epoxyOpacity,
            gemGlow: this.state.gemGlow,
            shellResolution: interactiveRes,
            precomputedShells: this._ultraBakedShells,
            wallThickness: this.state.wallThicknessMm / 1000,
            epoxyJacket: this.state.epoxyJacketMm / 1000,
            hubFlare: this.state.hubFlare,
            sleeveLen: this.state.sleeveLenMm / 1000,
            sleeveCollar: this.state.sleeveCollarMm / 1000,
            blendR: this.state.blendRMm / 1000,
            showVents: this.state.showVents,
            shellCutaway: this.state.shellCutaway,
            clipCube,
            cubeOpacity: this.state.cubeOpacity,
            explodeDist: this.state.explodeMm / 1000,
            selectedStrutId: this.state.selectedStrutId,
            woodPreset: this.state.woodPreset,
            woodLightness: this.state.woodLightness,
            highlightCuts: this.state.highlightCuts,
            showGhostUncut: this.state.showGhostUncut
          });
          this.lastCutStats = this.rootGroup.userData.cutStats || null;
          this._curExplodeMm = this.state.explodeMm || 0;

          const shells = this.rootGroup.userData.shellResults || [];
          if (shells.length) {
            const sumPlastic = shells.reduce((a, s) => a + (s.metrics.plasticCm3 || 0), 0);
            const sumEpoxy = shells.reduce((a, s) => a + (s.metrics.epoxyMl || 0), 0);
            const sumWood = shells.reduce((a, s) => a + (s.metrics.woodInNodeCm3 || 0), 0);
            const maxBallMm = shells.reduce((m, s) => Math.max(m, s.metrics.ballRMm || 0), 0);
            const extSleeves = shells.reduce((a, s) => a + (s.metrics.extendedSleeveCount || 0), 0);
            this.lastShellStats = {
              shellCount: shells.length,
              displayMode: effectiveDisplayMode,
              hubMode: shells[0].metrics.hubMode || this.state.hubMode,
              resolution: shells[0].metrics.resolution,
              rHubMm: shells[0].metrics.rHubMm,
              rArcMm: shells[0].metrics.rArcMm,
              hubSphereRMm: shells[0].metrics.hubSphereRMm,
              ballRMm: maxBallMm,
              woodMaxRMm: shells[0].metrics.woodMaxRMm,
              extendedSleeveCount: extSleeves,
              plasticCm3: +sumPlastic.toFixed(1),
              epoxyMl: +sumEpoxy.toFixed(1),
              avgEpoxyPerNodeMl: +(sumEpoxy / shells.length).toFixed(1),
              woodInNodeCm3: +sumWood.toFixed(1),
              plasticPct: (sumPlastic + sumEpoxy) > 0 ? +((sumPlastic / (sumPlastic + sumEpoxy)) * 100).toFixed(1) : 0,
              allManifold: shells.every(s => s.metrics.manifold),
              totalTris: shells.reduce((a, s) => a + (s.metrics.shellTris || 0), 0)
            };
          } else {
            this.lastShellStats = null;
          }

          this.app.scene.add(this.rootGroup);
          if (opts.fitCamera && this._view3d && typeof this._view3d.flyTo === 'function') {
            this._view3d.flyTo(this.rootGroup);
          }
          this._refreshControlsStatus();
          return { summary: this.model.getSummary(), cutStats: this.lastCutStats, shellStats: this.lastShellStats };
        }
  rebuildTruss(opts = {}) { return this.generateNewModel(opts); }

  focusNode(nodeId) {
      if (!this.rootGroup || !this.app) return;
      const THREE = this.app.THREE;
      const liftY = this.rootGroup.userData?.groundOffsetY || 0;
      // Prefer TRUE visual center of the sculpted NodeShell so orbiting pivots dead-on around it!
      const sh = (this.rootGroup.userData?.shellResults || []).find(s => s.nodeIdx === nodeId);
      let targetCenter = null;
      if (sh?.shellGeo) {
        sh.shellGeo.computeBoundingBox();
        const c = new THREE.Vector3();
        sh.shellGeo.boundingBox.getCenter(c);
        targetCenter = new THREE.Vector3(c.x, c.y + liftY, c.z);
      } else {
        const n = this.model?.nodes?.[nodeId];
        if (n) targetCenter = new THREE.Vector3(n.x, n.y + liftY, n.z);
      }
      if (!targetCenter) return;

      if (this._view3d) {
        const focusProxy = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22));
        focusProxy.position.copy(targetCenter);
        focusProxy.updateMatrixWorld(true);
        this._view3d.flyTo(focusProxy);
      } else if (this.app.controls) {
        this.app.controls.target.copy(targetCenter);
        this.app.controls.update();
      }
    }
  buildInto(THREE, parentObj, opts = {}) {
    const model = TrussModel.generateSingleJoint({
      seed: opts.seed || 42071,
      strutCount: opts.strutCount || 5,
      profiles: opts.profiles || ['2x2', '1x3', '1x2']
    });
    const grp = TrussRenderer.buildGroup(THREE, model, {
      showNodes: false,
      showEdges: false,
      cutEnabled: true,
      tightenGaps: true,
      showShell: true,
      showEpoxy: true,
      clipCube: { center: model.nodes[0], halfSize: 0.165 },
      cubeOpacity: 0.45,
      woodPreset: opts.woodPreset || 'walnut',
      woodLightness: opts.woodLightness || 1.25
    });
    if (opts.scale !== undefined) grp.scale.setScalar(opts.scale);
    if (parentObj) parentObj.add(grp);
    return grp;
  }

  static getAssetSpec() {
    return { id: 'nodeshells', name: 'NodeShells', category: 'exhibits', attachment: 'floor', seatable: true, defaultScale: 1.0 };
  }

  _refreshControlsStatus() {
          if (!this.model) return;
          const info = this.model.getSummary();
          if (this._statusEl) {
            let txt = `${info.junctionNodes} joint${info.junctionNodes === 1 ? '' : 's'} • ${info.strutCount} struts • ${info.maxValence}w`;
            if (this.lastCutStats) {
              const bTxt = this.lastCutStats.totalBluntCuts ? ` (+${this.lastCutStats.totalBluntCuts} blunt)` : '';
              txt += `\nCuts: ${this.lastCutStats.totalCutFaces}${bTxt} • ${this.lastCutStats.woodRetainedPct}% kept`;
            }
            if (this.lastShellStats) {
              const ss = this.lastShellStats;
              if (ss.displayMode === 'ball') {
                txt += `\nBall Mode: max R=${ss.ballRMm}mm (wood max ${ss.woodMaxRMm}mm)`;
              } else if (ss.displayMode === 'shell-first-fast') {
                const ext = ss.extendedSleeveCount ? ` • ${ss.extendedSleeveCount} clamped to cut` : '';
                txt += `\nFast Shell-First: R_hub=${ss.rHubMm}mm${ext}`;
              } else {
                const mTag = ss.allManifold ? '✓ Manifold' : '⚠ Check';
                const ext = ss.extendedSleeveCount ? ` • ${ss.extendedSleeveCount} cut-hug` : '';
                txt += `\nHub: ${ss.hubMode} (${ss.resolution}³) • ${ss.plasticCm3} cm³ • ${mTag}${ext}`;
                txt += `\nEpoxy: ${ss.epoxyMl} mL total (${ss.avgEpoxyPerNodeMl} mL/node)`;
              }
            } else if (this.state.displayMode === 'off') {
              txt += `\nShells: OFF (fast geometry view)`;
            }
            if (typeof VisualModes !== 'undefined' && this.rootGroup) {
              const topo = VisualModes.computeMeshTopology(this.rootGroup);
              txt += `\nMesh: ${topo.shellTris.toLocaleString()} shell tris`;
              if (topo.epoxyOuterTris || topo.epoxyInnerTris) {
                txt += ` | ${topo.epoxyOuterTris.toLocaleString()}+${topo.epoxyInnerTris.toLocaleString()} epoxy`;
              }
              txt += `\nWood: ${topo.woodTris.toLocaleString()} exact tris`;
            }
            this._statusEl.textContent = txt;
          }

          const junctionIds = this.model.nodes
            .map((n, i) => ({ i, val: this.model.nodeStruts[i].length }))
            .filter(x => x.val >= 2);

          if (this._exportNodeSel) {
            const cur = this.state.exportNodeIdx || 0;
            const valid = junctionIds.some(j => j.i === cur);
            const selIdx = valid ? cur : (junctionIds[0]?.i || 0);
            this.state.exportNodeIdx = selIdx;
            this._exportNodeSel.innerHTML = '';
            for (const j of junctionIds) {
              this._exportNodeSel.appendChild(makeElement('option', { value: String(j.i), selected: j.i === selIdx }, `N${j.i} (${j.val}w)`));
            }
          }

          if (this._nodeBtnRow) {
            this._nodeBtnRow.innerHTML = '';
            for (const j of junctionIds) {
              this._nodeBtnRow.appendChild(makeElement('button', {
                style: {
                  padding: '3px 7px', borderRadius: '5px', border: '1px solid #30363d',
                  background: '#161b22', color: '#7dd3fc', cursor: 'pointer', fontSize: '11px', fontFamily: 'monospace'
                },
                onclick: () => {
                  this.state.exportNodeIdx = j.i;
                  if (this._exportNodeSel) this._exportNodeSel.value = String(j.i);
                  this.focusNode(j.i);
                }
              }, `N${j.i}(${j.val}w)`));
            }
            this._nodeBtnRow.appendChild(makeElement('button', {
              style: {
                padding: '3px 7px', borderRadius: '5px', border: '1px solid #30363d',
                background: '#161b22', color: '#c9d1d9', cursor: 'pointer', fontSize: '11px'
              },
              onclick: () => { if (this._view3d && this.rootGroup) this._view3d.flyTo(this.rootGroup); }
            }, 'Fit All'));
          }
        }

  _openControlsDialog() {
          if (this.controlsDialog && this.controlsDialog.element && this.controlsDialog.element.isConnected) {
            this.controlsDialog.bringToFront();
            return;
          }
          this._ctrlRefs = {};

          const rowStyle = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '7px', fontSize: '11px', width: '100%' };
          const selStyle = { background: '#161b22', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '5px', padding: '3px 6px', fontSize: '11px', flex: '1', minWidth: '0' };
          const secLabel = (txt) => makeElement('div', { style: { fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#8b949e', marginTop: '4px' } }, txt);

          const syncModeRows = () => {
            const m = this.state.mode;
            countRow.style.display = (m === 'single' || m === 'truss') ? 'flex' : 'none';
            archPanel.style.display = m === 'arch' ? 'flex' : 'none';
            spiralPanel.style.display = m === 'spiral' ? 'flex' : 'none';
            lotusPanel.style.display = m === 'lotus' ? 'flex' : 'none';
            if (m === 'single' || m === 'truss') {
              countLabel.textContent = m === 'single' ? 'Struts:' : 'Joints:';
              countSlider.min = m === 'single' ? '3' : '4';
              countSlider.max = m === 'single' ? '8' : '9';
              countSlider.value = String(m === 'single' ? this.state.strutCount : this.state.nodeCount);
              countVal.textContent = countSlider.value;
            }
          };

          const randBtn = makeElement('button', {
            style: { padding: '7px 10px', borderRadius: '7px', border: '1px solid #38bdf8', background: '#0c4a6e', color: '#e0f2fe', cursor: 'pointer', fontWeight: '700', fontSize: '12px' },
            onclick: () => this.randomize()
          }, '🎲 Randomize Lumber / Truss');

          const modeSelect = makeElement('select', {
            style: selStyle,
            onchange: (e) => {
              this.state.mode = e.target.value;
              syncModeRows();
              this.generateNewModel({ fitCamera: true });
            }
          }, [
            makeElement('option', { value: 'spiral', selected: this.state.mode === 'spiral' }, '🌀 Spiral Horn (Organic Helix)'),
            makeElement('option', { value: 'lotus', selected: this.state.mode === 'lotus' }, '🪷 Lotus Canopy (Hyperboloid)'),
            makeElement('option', { value: 'arch', selected: this.state.mode === 'arch' }, '🌉 Catenary Arch (Parametric)'),
            makeElement('option', { value: 'single', selected: this.state.mode === 'single' }, 'Single Joint (Spatial Cube)'),
            makeElement('option', { value: 'truss', selected: this.state.mode === 'truss' }, 'Multi-Joint Tetra Truss')
          ]);

          const countLabel = makeElement('span', {}, this.state.mode === 'single' ? 'Struts:' : 'Joints:');
          const countVal = makeElement('code', { style: { color: '#7ee787', minWidth: '20px', textAlign: 'right' } }, String(this.state.mode === 'single' ? this.state.strutCount : this.state.nodeCount));
          const countSlider = makeElement('input', {
            type: 'range',
            min: this.state.mode === 'single' ? '3' : '4',
            max: this.state.mode === 'single' ? '8' : '9',
            value: String(this.state.mode === 'single' ? this.state.strutCount : this.state.nodeCount),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              const v = parseInt(e.target.value, 10);
              countVal.textContent = String(v);
              if (this.state.mode === 'single') this.state.strutCount = v;
              else this.state.nodeCount = v;
              this.generateNewModel({ fitCamera: false });
            }
          });
          const countRow = makeElement('div', { style: rowStyle }, [countLabel, countSlider, countVal]);

          const makeParamSlider = (label, key, min, max, step, fmt, accent = '#38bdf8') => {
            const valEl = makeElement('code', { style: { color: accent, minWidth: '46px', textAlign: 'right' } }, fmt(this.state[key]));
            const sl = makeElement('input', {
              type: 'range', min: String(min), max: String(max), step: String(step), value: String(this.state[key]),
              style: { flex: '1', minWidth: '0' },
              oninput: (e) => {
                const v = parseFloat(e.target.value);
                this.state[key] = v;
                valEl.textContent = fmt(v);
                this.generateNewModel({ fitCamera: false });
              }
            });
            return makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '58px' } }, label), sl, valEl]);
          };

          const panelBox = (borderCol, bgCol, children) => makeElement('div', {
            style: { display: 'flex', flexDirection: 'column', gap: '4px', padding: '6px 8px', borderRadius: '6px', border: `1px solid ${borderCol}`, background: bgCol }
          }, children);

          const archPanel = panelBox('rgba(56,189,248,0.28)', 'rgba(12,74,110,0.18)', [
            secLabel('Catenary Arch Geometry'),
            makeParamSlider('Bays:', 'archBays', 2, 7, 1, v => `${Math.round(v)}`, '#38bdf8'),
            makeParamSlider('Span:', 'archSpanMm', 700, 2600, 20, v => `${Math.round(v)}mm`, '#38bdf8'),
            makeParamSlider('Height:', 'archHeightMm', 300, 1400, 20, v => `${Math.round(v)}mm`, '#38bdf8'),
            makeParamSlider('Depth:', 'archDepthMm', 200, 900, 10, v => `${Math.round(v)}mm`, '#38bdf8'),
            makeParamSlider('Rib:', 'archRibMm', 100, 420, 10, v => `${Math.round(v)}mm`, '#38bdf8'),
            makeParamSlider('Taper:', 'archTaper', 0, 0.65, 0.02, v => `${Math.round(v * 100)}%`, '#38bdf8'),
            makeParamSlider('Curve k:', 'archK', 0.1, 3.0, 0.1, v => v.toFixed(1), '#38bdf8')
          ]);

          const spiralCapSel = makeElement('select', {
            style: selStyle,
            onchange: (e) => {
              this.state.spiralCap = e.target.value;
              this.generateNewModel({ fitCamera: false });
            }
          }, [
            makeElement('option', { value: 'open', selected: (this.state.spiralCap || 'open') === 'open' }, 'Open Twisted Crown'),
            makeElement('option', { value: 'finial', selected: this.state.spiralCap === 'finial' }, 'Finial Pyramid Tip')
          ]);

          const spiralPanel = panelBox('rgba(244,114,182,0.32)', 'rgba(131,24,67,0.18)', [
            secLabel('Spiral Horn Geometry'),
            makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '58px' } }, 'Top Cap:'), spiralCapSel]),
            makeParamSlider('Bays:', 'spiralBays', 3, 7, 1, v => `${Math.round(v)}`, '#f9a8d4'),
            makeParamSlider('Height:', 'spiralHeightMm', 600, 2400, 20, v => `${Math.round(v)}mm`, '#f9a8d4'),
            makeParamSlider('Orbit:', 'spiralOrbitMm', 0, 800, 10, v => `${Math.round(v)}mm`, '#f9a8d4'),
            makeParamSlider('Tube R:', 'spiralTubeMm', 120, 520, 10, v => `${Math.round(v)}mm`, '#f9a8d4'),
            makeParamSlider('Taper:', 'spiralTaper', 0, 0.70, 0.02, v => `${Math.round(v * 100)}%`, '#f9a8d4'),
            makeParamSlider('Turns:', 'spiralTurns', 0, 1.35, 0.05, v => v.toFixed(2), '#f9a8d4'),
            makeParamSlider('Twist:', 'spiralTwistDeg', -240, 240, 5, v => `${Math.round(v)}°`, '#f9a8d4')
          ]);

          const lotusPanel = panelBox('rgba(251,191,36,0.30)', 'rgba(120,53,15,0.18)', [
            secLabel('Lotus Hyperboloid Geometry'),
            makeParamSlider('Petals:', 'lotusPetals', 4, 8, 1, v => `${Math.round(v)}`, '#fde68a'),
            makeParamSlider('Height:', 'lotusHeightMm', 450, 1800, 20, v => `${Math.round(v)}mm`, '#fde68a'),
            makeParamSlider('Base R:', 'lotusBaseMm', 200, 800, 10, v => `${Math.round(v)}mm`, '#fde68a'),
            makeParamSlider('Waist R:', 'lotusWaistMm', 120, 550, 10, v => `${Math.round(v)}mm`, '#fde68a'),
            makeParamSlider('Canopy:', 'lotusCanopyMm', 300, 1100, 10, v => `${Math.round(v)}mm`, '#fde68a'),
            makeParamSlider('Wave:', 'lotusWaveMm', 0, 240, 5, v => `${Math.round(v)}mm`, '#fde68a'),
            makeParamSlider('Twist:', 'lotusTwistDeg', -80, 80, 2, v => `${Math.round(v)}°`, '#fde68a')
          ]);

          syncModeRows();

          const backdropSelect = makeElement('select', {
            style: selStyle,
            onchange: (e) => {
              this.state.backdrop = e.target.value;
              if (typeof VisualModes !== 'undefined') VisualModes.applyBackdrop(this.app, this._gridHelper, this.state.backdrop, this.state.showGrid);
            }
          }, Object.entries(VisualModes.BACKDROPS).map(([k, v]) =>
            makeElement('option', { value: k, selected: this.state.backdrop === k }, v.label)
          ));

          const shadingSelect = makeElement('select', {
            style: selStyle,
            onchange: (e) => {
              this.state.shellShading = e.target.value;
              this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
            }
          }, [
            makeElement('option', { value: 'gem', selected: this.state.shellShading === 'gem' }, '💎 Glowing Gem Resin'),
            makeElement('option', { value: 'xray-glass', selected: this.state.shellShading === 'xray-glass' }, '💠 Blue Glow X-Ray Glass'),
            makeElement('option', { value: 'blueprint', selected: this.state.shellShading === 'blueprint' }, '📐 Blueprint Translucent'),
            makeElement('option', { value: 'clay-terracotta', selected: this.state.shellShading === 'clay-terracotta' }, '🏺 Sculptural Terracotta Clay'),
            makeElement('option', { value: 'ghost', selected: this.state.shellShading === 'ghost' }, '👻 Ghost Dark Fill'),
            makeElement('option', { value: 'gloss', selected: this.state.shellShading === 'gloss' }, '🎨 Glossy Solid Polymer'),
            makeElement('option', { value: 'frosted', selected: this.state.shellShading === 'frosted' }, '🧊 Frosted PETG')
          ]);

          const makeVisCb = (label, key, color = '#7dd3fc') => {
            const cb = makeElement('input', {
              type: 'checkbox', checked: !!this.state[key],
              onchange: (e) => {
                this.state[key] = e.target.checked;
                if (key === 'turntable' && this.app && this.app.controls) {
                  this.app.controls.autoRotate = this.state.turntable;
                  this.app.controls.autoRotateSpeed = 1.5;
                  this._syncModeBarHighlight();
                  return;
                }
                if (key === 'showGrid' && this._gridHelper) {
                  this._gridHelper.visible = this.state.showGrid && !this._cleanShotActive;
                  return;
                }
                this._syncModeBarHighlight();
                this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
              }
            });
            return makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '600', color, cursor: 'pointer' } }, [cb, label]);
          };

          const wireOpVal = makeElement('code', { style: { color: '#7dd3fc', minWidth: '38px', textAlign: 'right' } }, `${Math.round(this.state.wireOpacity * 100)}%`);
          const wireOpSlider = makeElement('input', {
            type: 'range', min: '0.08', max: '1', step: '0.04', value: String(this.state.wireOpacity),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.wireOpacity = parseFloat(e.target.value);
              wireOpVal.textContent = `${Math.round(this.state.wireOpacity * 100)}%`;
              this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
            }
          });

          const wireSwatches = ['#38bdf8', '#ffffff', '#fde047', '#f472b6', '#111827'].map(hex => makeElement('div', {
            title: `Wire color ${hex}`,
            style: { width: '14px', height: '14px', borderRadius: '50%', background: hex, border: '1px solid rgba(255,255,255,0.45)', cursor: 'pointer' },
            onclick: () => {
              this.state.wireColor = hex;
              this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
            }
          }));

          const strutsCb = makeElement('input', {
            type: 'checkbox', checked: this.state.showStruts,
            onchange: (e) => {
              this.state.showStruts = e.target.checked;
              this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
            }
          });

          const shellCb = makeElement('input', {
            type: 'checkbox', checked: this.state.showShell,
            onchange: (e) => {
              if (e.target.checked) this.setDisplayMode(this._lastActiveDisplayMode || 'full');
              else this.setDisplayMode('off');
            }
          });
          this._shellCb = shellCb;

          const epoxyCb = makeElement('input', {
            type: 'checkbox', checked: this.state.showEpoxy,
            onchange: (e) => { this.state.showEpoxy = e.target.checked; this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells }); }
          });

          const displayModeSelect = makeElement('select', {
            style: selStyle,
            onchange: (e) => this.setDisplayMode(e.target.value)
          }, [
            makeElement('option', { value: 'full', selected: this.state.displayMode === 'full' }, '💎 Full SDF Shells (Printable)'),
            makeElement('option', { value: 'shell-first-fast', selected: this.state.displayMode === 'shell-first-fast' }, '⚡ Shell-First Simple (Instant)'),
            makeElement('option', { value: 'ball', selected: this.state.displayMode === 'ball' }, '⚪ Simple Ball + Center Cuts'),
            makeElement('option', { value: 'off', selected: this.state.displayMode === 'off' }, '🚫 Shells Off (Fastest)')
          ]);
          this._ctrlRefs.displaySel = displayModeSelect;

          const hubModeSelect = makeElement('select', {
            style: selStyle,
            onchange: (e) => {
              this.state.hubMode = e.target.value;
              this._syncQuickControls();
              this.renderModel({ fitCamera: false });
            }
          }, [
            makeElement('option', { value: 'shell-first', selected: this.state.hubMode === 'shell-first' }, '🫧 Shell-First Tight Wrap (Default)'),
            makeElement('option', { value: 'wood-wrap', selected: this.state.hubMode === 'wood-wrap' }, '✨ Exact Cut Wood-Wrap'),
            makeElement('option', { value: 'sphere-morph', selected: this.state.hubMode === 'sphere-morph' }, '🌀 Sphere Morph (Tight ↔ Sphere)'),
            makeElement('option', { value: 'sphere', selected: this.state.hubMode === 'sphere' }, '🔮 Full Gem Sphere (Lush)'),
            makeElement('option', { value: 'rounded-core', selected: this.state.hubMode === 'rounded-core' }, '🌿 Rounded Ends Blend'),
            makeElement('option', { value: 'tight-dome', selected: this.state.hubMode === 'tight-dome' }, '🛡️ Tight Hugging Dome')
          ]);
          this._ctrlRefs.hubSel = hubModeSelect;

          const hubBackStopCb = makeElement('input', {
            type: 'checkbox', checked: this.state.hubBackStop,
            onchange: (e) => { this.state.hubBackStop = e.target.checked; this.renderModel({ fitCamera: false }); }
          });

          const backTuckVal = makeElement('code', { style: { color: '#38bdf8', minWidth: '38px', textAlign: 'right' } }, `${Math.round(this.state.hubBackTuck * 100)}%`);
          const backTuckSlider = makeElement('input', {
            type: 'range', min: '0', max: '1', step: '0.02', value: String(this.state.hubBackTuck),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.hubBackTuck = parseFloat(e.target.value);
              backTuckVal.textContent = `${Math.round(this.state.hubBackTuck * 100)}%`;
              this._scheduleRender({ fitCamera: false });
            }
          });

          const hubPadVal = makeElement('code', { style: { color: '#38bdf8', minWidth: '38px', textAlign: 'right' } }, `${this.state.hubSpherePadMm}mm`);
          const hubPadSlider = makeElement('input', {
            type: 'range', min: '0', max: '20', step: '1', value: String(this.state.hubSpherePadMm),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.hubSpherePadMm = parseInt(e.target.value, 10);
              hubPadVal.textContent = `${this.state.hubSpherePadMm}mm`;
              this._scheduleRender({ fitCamera: false });
            }
          });

          const shellPresets = ['#d91636', '#e67e22', '#10b981', '#2563eb', '#9333ea', '#06b6d4', '#cbd5e1'];
          const shellSwatchBtn = makeElement('div', {
            title: 'Click for custom Color Picker wheel',
            style: { width: '22px', height: '16px', borderRadius: '4px', background: this.state.shellColor, border: '1px solid #fff', cursor: 'pointer', flexShrink: '0' },
            onclick: () => {
              if (typeof ColorPicker !== 'undefined') {
                const cp = new ColorPicker();
                cp.openSmartPicker(shellSwatchBtn, this.state.shellColor, (col) => {
                  this.state.shellColor = col;
                  shellSwatchBtn.style.background = col;
                  TrussRenderer.updateShellStyle(this.rootGroup, { shellColor: col });
                });
              }
            }
          });
          const presetDots = shellPresets.map(hex => makeElement('div', {
            title: hex,
            style: { width: '14px', height: '14px', borderRadius: '50%', background: hex, border: '1px solid rgba(255,255,255,0.4)', cursor: 'pointer' },
            onclick: () => {
              this.state.shellColor = hex;
              shellSwatchBtn.style.background = hex;
              TrussRenderer.updateShellStyle(this.rootGroup, { shellColor: hex });
            }
          }));
          const colorRow = makeElement('div', { style: { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px' } }, [
            makeElement('span', {}, 'Gem Color:'),
            shellSwatchBtn,
            ...presetDots
          ]);

          const gemGlowVal = makeElement('code', { style: { color: '#f472b6', minWidth: '38px', textAlign: 'right' } }, `${Math.round(this.state.gemGlow * 100)}%`);
          const gemGlowSlider = makeElement('input', {
            type: 'range', min: '0', max: '1.5', step: '0.05', value: String(this.state.gemGlow),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.gemGlow = parseFloat(e.target.value);
              gemGlowVal.textContent = `${Math.round(this.state.gemGlow * 100)}%`;
              TrussRenderer.updateShellStyle(this.rootGroup, { gemGlow: this.state.gemGlow });
            }
          });

          const shellOpVal = makeElement('code', { style: { color: '#e0f2fe', minWidth: '38px', textAlign: 'right' } }, `${Math.round(this.state.shellOpacity * 100)}%`);
          const shellOpSlider = makeElement('input', {
            type: 'range', min: '0', max: '1', step: '0.02', value: String(this.state.shellOpacity),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.shellOpacity = parseFloat(e.target.value);
              shellOpVal.textContent = `${Math.round(this.state.shellOpacity * 100)}%`;
              TrussRenderer.updateShellStyle(this.rootGroup, { shellOpacity: this.state.shellOpacity });
            }
          });

          const epoxyOpVal = makeElement('code', { style: { color: '#fbbf24', minWidth: '38px', textAlign: 'right' } }, `${Math.round(this.state.epoxyOpacity * 100)}%`);
          const epoxyOpSlider = makeElement('input', {
            type: 'range', min: '0', max: '1', step: '0.02', value: String(this.state.epoxyOpacity),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.epoxyOpacity = parseFloat(e.target.value);
              epoxyOpVal.textContent = `${Math.round(this.state.epoxyOpacity * 100)}%`;
              TrussRenderer.updateShellStyle(this.rootGroup, { epoxyOpacity: this.state.epoxyOpacity });
            }
          });

          const resSelect = makeElement('select', {
            style: selStyle,
            onchange: (e) => {
              this.state.shellResolution = parseInt(e.target.value, 10);
              this.renderModel({ fitCamera: false });
            }
          }, [
            makeElement('option', { value: '44', selected: this.state.shellResolution === 44 }, 'Draft (44³ • Fast)'),
            makeElement('option', { value: '52', selected: this.state.shellResolution === 52 }, 'Balanced (52³ • Multi)'),
            makeElement('option', { value: '68', selected: this.state.shellResolution === 68 }, 'Fine (68³ • Smooth)'),
            makeElement('option', { value: '100', selected: this.state.shellResolution === 100 }, 'High (100³ • Crisp)')
          ]);

          this._bakeBtn = makeElement('button', {
            style: { padding: '6px 8px', borderRadius: '6px', border: '1px solid #a855f7', background: '#3b0764', color: '#f3e8ff', cursor: 'pointer', fontWeight: '700', fontSize: '11px' },
            onclick: () => this.bakeUltraSmoothShells(140)
          }, '✨ Bake Ultra Smooth (140³ / 96³)');

          const makeSyncedSlider = (label, key, min, max, step, fmt, color, onAfter = null) => {
            const valEl = makeElement('code', { style: { color, minWidth: '42px', textAlign: 'right' } }, fmt(this.state[key]));
            const sl = makeElement('input', {
              type: 'range', min: String(min), max: String(max), step: String(step), value: String(this.state[key]),
              style: { flex: '1', minWidth: '0' },
              oninput: (e) => {
                const v = parseFloat(e.target.value);
                this.state[key] = v;
                valEl.textContent = fmt(v);
                if (onAfter) onAfter(v);
                this._syncQuickControls();
                this._scheduleRender({ fitCamera: false });
              }
            });
            this._ctrlRefs[key] = { sl, valEl, fmt };
            return makeElement('div', { style: rowStyle }, [makeElement('span', {}, label), sl, valEl]);
          };

          const morphRow = makeSyncedSlider('Sphere Morph:', 'hubMorph', 0, 1, 0.02, v => `${Math.round(v * 100)}%`, '#c084fc', () => {
            this.state.hubMode = 'sphere-morph';
          });
          const epoxySpaceRow = makeSyncedSlider('Epoxy Space:', 'epoxyJacketMm', 0.6, 14.0, 0.2, v => `${v.toFixed(1)}mm`, '#fbbf24');
          const flareRow = makeSyncedSlider('Hub Flare:', 'hubFlare', 0, 0.80, 0.02, v => `${Math.round(v * 100)}%`, '#fbbf24');
          const wallRow = makeSyncedSlider('Shell Wall:', 'wallThicknessMm', 0.6, 4.0, 0.1, v => `${v.toFixed(1)}mm`, '#e0f2fe');
          const sleeveRow = makeSyncedSlider('Sleeves:', 'sleeveLenMm', 4, 90, 2, v => `${Math.round(v)}mm`, '#e0f2fe');
          const collarRow = makeSyncedSlider('Cut Collar:', 'sleeveCollarMm', 0, 15, 0.5, v => `${v.toFixed(1)}mm`, '#7ee787');

          const blendVal = makeElement('code', { style: { color: '#e0f2fe', minWidth: '40px', textAlign: 'right' } }, `${this.state.blendRMm}mm`);
          const blendSlider = makeElement('input', {
            type: 'range', min: '2', max: '32', step: '1', value: String(this.state.blendRMm),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.blendRMm = parseInt(e.target.value, 10);
              blendVal.textContent = `${this.state.blendRMm}mm`;
              this._scheduleRender({ fitCamera: false });
            }
          });

          const cutAwayVal = makeElement('code', { style: { color: '#fbbf24', minWidth: '38px', textAlign: 'right' } }, `${Math.round(this.state.shellCutaway * 100)}%`);
          const cutAwaySlider = makeElement('input', {
            type: 'range', min: '0', max: '1', step: '0.02', value: String(this.state.shellCutaway),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.shellCutaway = parseFloat(e.target.value);
              cutAwayVal.textContent = `${Math.round(this.state.shellCutaway * 100)}%`;
              this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
            }
          });

          const exportRow = makeElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' } }, [
            makeElement('button', {
              style: { padding: '6px 6px', borderRadius: '6px', border: '1px solid #3fb950', background: '#0d2818', color: '#7ee787', cursor: 'pointer', fontWeight: '700', fontSize: '11px' },
              onclick: () => this.exportShellSTL(0)
            }, '⬇️ Export STL'),
            makeElement('button', {
              style: { padding: '6px 6px', borderRadius: '6px', border: '1px solid #f59e0b', background: '#451a03', color: '#fde68a', cursor: 'pointer', fontWeight: '700', fontSize: '11px' },
              onclick: () => this.openCutTemplates()
            }, '📐 1:1 Cut SVG')
          ]);

          const explodeVal = makeElement('code', { style: { color: '#fbbf24', minWidth: '40px', textAlign: 'right' } }, `${this.state.explodeMm}mm`);
          const explodeSlider = makeElement('input', {
            type: 'range', min: '0', max: '90', step: '1', value: String(this.state.explodeMm),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.explodeMm = parseInt(e.target.value, 10);
              explodeVal.textContent = `${this.state.explodeMm}mm`;
              this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
            }
          });

          const cutCb = makeElement('input', {
            type: 'checkbox', checked: this.state.cutEnabled,
            onchange: (e) => {
              this.state.cutEnabled = e.target.checked;
              if (this._cutTopBtn) {
                this._cutTopBtn.classList.toggle('active', this.state.cutEnabled);
                this._cutTopBtn.textContent = this.state.cutEnabled ? '🪚 Cut: ON' : '🪵 Uncut';
              }
              this.renderModel({ fitCamera: false });
              if (this.inspector) this.inspector._updateReadout();
            }
          });
          this._cutCb = cutCb;

          const tightenCb = makeElement('input', {
            type: 'checkbox', checked: this.state.tightenGaps,
            onchange: (e) => { this.state.tightenGaps = e.target.checked; this.renderModel({ fitCamera: false }); if (this.inspector) this.inspector._updateReadout(); }
          });

          const bluntCb = makeElement('input', {
            type: 'checkbox', checked: this.state.bluntTips,
            onchange: (e) => { this.state.bluntTips = e.target.checked; this.renderModel({ fitCamera: false }); if (this.inspector) this.inspector._updateReadout(); }
          });

          const bluntAngVal = makeElement('code', { style: { color: '#fbbf24', minWidth: '38px', textAlign: 'right' } }, `${this.state.bluntMinAngleDeg}°`);
          const bluntAngSlider = makeElement('input', {
            type: 'range', min: '45', max: '105', step: '1', value: String(this.state.bluntMinAngleDeg),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.bluntMinAngleDeg = parseInt(e.target.value, 10);
              bluntAngVal.textContent = `${this.state.bluntMinAngleDeg}°`;
              this._scheduleRender({ fitCamera: false });
              if (this.inspector) this.inspector._updateReadout();
            }
          });

          const bluntDepthVal = makeElement('code', { style: { color: '#fbbf24', minWidth: '40px', textAlign: 'right' } }, `${this.state.bluntChamferMm}mm`);
          const bluntDepthSlider = makeElement('input', {
            type: 'range', min: '1', max: '18', step: '1', value: String(this.state.bluntChamferMm),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.bluntChamferMm = parseInt(e.target.value, 10);
              bluntDepthVal.textContent = `${this.state.bluntChamferMm}mm`;
              this._scheduleRender({ fitCamera: false });
              if (this.inspector) this.inspector._updateReadout();
            }
          });

          const bluntPassVal = makeElement('code', { style: { color: '#fbbf24', minWidth: '28px', textAlign: 'right' } }, String(this.state.bluntPasses));
          const bluntPassSlider = makeElement('input', {
            type: 'range', min: '1', max: '5', step: '1', value: String(this.state.bluntPasses),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.bluntPasses = parseInt(e.target.value, 10);
              bluntPassVal.textContent = String(this.state.bluntPasses);
              this._scheduleRender({ fitCamera: false });
              if (this.inspector) this.inspector._updateReadout();
            }
          });

          const gapVal = makeElement('code', { style: { color: '#7ee787', minWidth: '42px', textAlign: 'right' } }, `${this.state.gapMm.toFixed(1)}mm`);
          const gapSlider = makeElement('input', {
            type: 'range', min: '0', max: '6', step: '0.2', value: String(this.state.gapMm),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.gapMm = parseFloat(e.target.value);
              gapVal.textContent = `${this.state.gapMm.toFixed(1)}mm`;
              this._scheduleRender({ fitCamera: false });
              if (this.inspector) this.inspector._updateReadout();
            }
          });

          const woodSelect = makeElement('select', {
            style: selStyle,
            onchange: (e) => {
              this.state.woodPreset = e.target.value;
              const defL = WoodMaterial3D.PRESETS[this.state.woodPreset]?.defaultLightness || 1.15;
              this.state.woodLightness = defL;
              lightSlider.value = String(defL);
              lightVal.textContent = `${Math.round(defL * 100)}%`;
              this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
            }
          }, Object.entries(WoodMaterial3D.PRESETS).map(([k, v]) =>
            makeElement('option', { value: k, selected: this.state.woodPreset === k }, v.label)
          ));

          const lightVal = makeElement('code', { style: { color: '#fbbf24', minWidth: '38px', textAlign: 'right' } }, `${Math.round(this.state.woodLightness * 100)}%`);
          const lightSlider = makeElement('input', {
            type: 'range', min: '0.45', max: '2.20', step: '0.05', value: String(this.state.woodLightness),
            style: { flex: '1', minWidth: '0' },
            oninput: (e) => {
              this.state.woodLightness = parseFloat(e.target.value);
              lightVal.textContent = `${Math.round(this.state.woodLightness * 100)}%`;
              if (typeof WoodMaterial3D !== 'undefined' && this.rootGroup) {
                WoodMaterial3D.updateLightness(this.rootGroup, this.state.woodLightness);
              }
            }
          });

          const makeToggle = (label, key, regen = false) => {
            const cb = makeElement('input', {
              type: 'checkbox', checked: !!this.state[key],
              onchange: (e) => {
                this.state[key] = e.target.checked;
                if (regen) this.generateNewModel({ fitCamera: false });
                else this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
              }
            });
            return makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', cursor: 'pointer' } }, [cb, label]);
          };

          const togglesRow = makeElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 8px' } }, [
            makeToggle('CAD Edges', 'showEdges'),
            makeToggle('Tint Cut Faces', 'highlightCuts'),
            makeToggle('Ghost Waste', 'showGhostUncut'),
            makeToggle('X-Ray Wood', 'xray'),
            makeToggle('Axis Skeleton', 'showWireframe'),
            makeToggle('Random Roll', 'randomRoll', true)
          ]);

          this._nodeBtnRow = makeElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } });
          this._statusEl = makeElement('div', { style: { fontFamily: 'monospace', fontSize: '11px', color: '#7ee787', whiteSpace: 'pre-line', background: 'rgba(0,0,0,0.35)', padding: '6px 8px', borderRadius: '6px', border: '1px solid #21262d' } }, 'Ready');

          const inner = makeElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '5px', overflowX: 'hidden' } }, [
            randBtn,
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Mode:'), modeSelect]),
            countRow,
            spiralPanel,
            lotusPanel,
            archPanel,
            secLabel('Studio Presentation & Mesh X-Ray'),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Backdrop:'), backdropSelect]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Shell Shader:'), shadingSelect]),
            makeElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 8px' } }, [
              makeVisCb('△ Shell Tris', 'shellWire', '#38bdf8'),
              makeVisCb('△ Epoxy Tris', 'epoxyWire', '#fbbf24'),
              makeVisCb('△ Wood Tris', 'woodWire', '#4ade80'),
              makeVisCb('Floor Grid', 'showGrid', '#cbd5e1'),
              makeVisCb('↻ Turntable', 'turntable', '#fde047')
            ]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Wire Op:'), wireOpSlider, wireOpVal]),
            makeElement('div', { style: { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px' } }, [makeElement('span', {}, 'Wire Color:'), ...wireSwatches]),
            secLabel('Layer Visibility & Color'),
            makeElement('div', { style: { display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' } }, [
              makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '600', color: '#e6edf3', cursor: 'pointer' } }, [strutsCb, 'Struts']),
              makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '600', color: '#fb7185', cursor: 'pointer' } }, [shellCb, 'Shell']),
              makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '600', color: '#fbbf24', cursor: 'pointer' } }, [epoxyCb, 'Epoxy'])
            ]),
            colorRow,
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Gem Glow:'), gemGlowSlider, gemGlowVal]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Shell Op:'), shellOpSlider, shellOpVal]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Epoxy Op:'), epoxyOpSlider, epoxyOpVal]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Quality:'), resSelect]),
            this._bakeBtn,
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Explode:'), explodeSlider, explodeVal]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Cutaway:'), cutAwaySlider, cutAwayVal]),
            exportRow,
            secLabel('Hub Geometry & Bondline'),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'View Mode:'), displayModeSelect]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Hub Shape:'), hubModeSelect]),
            morphRow,
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Back Tuck:'), backTuckSlider, backTuckVal]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Hub Pad:'), hubPadSlider, hubPadVal]),
            makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontWeight: '600', color: '#7ee787', cursor: 'pointer' } }, [hubBackStopCb, 'Trim Wood Inside Hub']),
            epoxySpaceRow,
            flareRow,
            wallRow,
            sleeveRow,
            collarRow,
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Fillet:'), blendSlider, blendVal]),
            secLabel('Planar End-Cutting & Tip Blunting'),
            makeElement('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } }, [
              makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '600', color: '#7ee787', cursor: 'pointer' } }, [cutCb, 'Saw Cuts']),
              makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '600', color: '#38bdf8', cursor: 'pointer' } }, [tightenCb, 'Tighten Gaps']),
              makeElement('label', { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '600', color: '#fbbf24', cursor: 'pointer' } }, [bluntCb, 'Blunt Tips'])
            ]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Min Angle:'), bluntAngSlider, bluntAngVal]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Chamfer:'), bluntDepthSlider, bluntDepthVal]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Passes:'), bluntPassSlider, bluntPassVal]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Gap:'), gapSlider, gapVal]),
            secLabel('Wood & View Toggles'),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Wood:'), woodSelect]),
            makeElement('div', { style: rowStyle }, [makeElement('span', {}, 'Light:'), lightSlider, lightVal]),
            togglesRow,
            this._nodeBtnRow,
            this._statusEl
          ]);

          const contentWrap = makeElement('div', {}, [inner]);
          this.controlsDialog = UITools.makeDialog({
            env: this.env,
            title: 'NodeShells Studio Controls',
            contentElement: contentWrap,
            size: [364, 780],
            position: [14, 48],
            onClose: () => { this.controlsDialog = null; }
          });

          this._syncQuickControls();
          this._refreshControlsStatus();
        }

  async switchView(viewName) {
    this.activeView = viewName;
    const isDocs = viewName === 'docs';
    if (this._stageBtn) this._stageBtn.classList.toggle('active', !isDocs);
    if (this._docsBtn) this._docsBtn.classList.toggle('active', isDocs);
    this._stagePane.style.display = isDocs ? 'none' : 'block';
    this._docsPane.style.display = isDocs ? 'block' : 'none';
    if (this.controlsDialog && this.controlsDialog.element) this.controlsDialog.element.style.display = isDocs ? 'none' : 'flex';
    if (this.inspector && this.inspector.dialog && this.inspector.dialog.element) {
      this.inspector.dialog.element.style.display = isDocs ? 'none' : 'flex';
    }
    if (this.app) this.app.isPaused = isDocs;
    if (typeof NodeShellsDocEmbedComponent !== 'undefined') {
      NodeShellsDocEmbedComponent.setAllPaused(!isDocs);
    }
    if (isDocs) {
      this._docsPane.classList.add('theme-dark');
      document.body.classList.add('theme-dark');
    } else {
      document.body.classList.remove('theme-dark');
    }
    if (isDocs && !this.reader) {
      if (typeof LunoLoader !== 'undefined' && LunoLoader.ensureDocsLoaded) await LunoLoader.ensureDocsLoaded();
      if (typeof NodeShellsDocs !== 'undefined' && NodeShellsDocs.hydrateHtmlTemplates) {
        await NodeShellsDocs.hydrateHtmlTemplates();
      }
      if (typeof DocumentReader !== 'undefined' && typeof NodeShellsDocs !== 'undefined') {
        const pages = NodeShellsDocs.getPagesConfig
          ? NodeShellsDocs.getPagesConfig()
          : [{ id: 'overview', title: '0. 📖 NodeShells', docClass: () => globalThis.NodeShellsDocs }];

        this.reader = new DocumentReader({
          container: this._docsPane,
          embedded: true,
          defaultTheme: 'dark',
          brandTitle: 'NodeShells Docs',
          brandIcon: '📖',
          dossierId: 'NodeShells',
          pages
        });
        await this.reader.init();

        // Inject 1-click Chapter Strip right below the embedded reader nav bar
        if (!this._docsChapterStrip && this.reader.progressTrack) {
          const strip = makeElement('div', { className: 'ns-docs-chapter-strip' });
          const pills = {};
          const syncPills = () => {
            const cur = this.reader?.currentPageId;
            for (const [id, btn] of Object.entries(pills)) {
              btn.classList.toggle('active', id === cur);
            }
          };
          pages.forEach((p) => {
            const b = makeElement('button', {
              className: 'ns-docs-ch-pill',
              onclick: () => {
                this.reader.switchPage(p.id, false);
                this._docsPane.scrollTo({ top: 0, behavior: 'smooth' });
                syncPills();
              }
            }, p.title);
            pills[p.id] = b;
            strip.appendChild(b);
          });
          this._docsChapterStrip = strip;
          this._syncDocChapterPills = syncPills;
          const origSwitch = this.reader.switchPage.bind(this.reader);
          this.reader.switchPage = (pageId, updateUrl = true) => {
            origSwitch(pageId, updateUrl);
            syncPills();
          };
          this.reader.progressTrack.insertAdjacentElement('afterend', strip);
          syncPills();
        }
      }
    }
  }
  getLunoAppInfo() {
    return {
      name: 'NodeShells',
      activeView: this.activeView,
      has3D: true,
      mode: this.state.mode,
      summary: this.model ? this.model.getSummary() : null,
      cutStats: this.lastCutStats,
      shellStats: this.lastShellStats,
      kits: ['docs', '3d', 'view3d', 'materials3d', 'accudraw', 'color-picker']
    };
  }

  destroy() {
          if (this.morphStudio) { try { this.morphStudio.destroy(); } catch (e) {} this.morphStudio = null; }
          if (this.demo) { try { this.demo.stop(); } catch (e) {} this.demo = null; }
          if (this._renderTimer) { clearTimeout(this._renderTimer); this._renderTimer = null; }
          if (this._camRaf) { cancelAnimationFrame(this._camRaf); this._camRaf = null; }
          if (this._explodeRaf) { cancelAnimationFrame(this._explodeRaf); this._explodeRaf = null; }
          if (this._breatheRaf) { cancelAnimationFrame(this._breatheRaf); this._breatheRaf = null; }
          this._breatheActive = false;
          for (const fn of this._cleanupFns.splice(0)) { try { fn(); } catch (e) {} }
          if (this.controlsDialog) { try { this.controlsDialog.close(); } catch (e) {} this.controlsDialog = null; }
          if (this.inspector) { try { this.inspector.close(); } catch (e) {} this.inspector = null; }
          if (this.reader && this.reader.destroy) { try { this.reader.destroy(); } catch (e) {} this.reader = null; }
          if (this._view3d && this._view3d.destroy) { try { this._view3d.destroy(); } catch (e) {} this._view3d = null; }
          if (this._accuDraw && this._accuDraw.destroy) { try { this._accuDraw.destroy(); } catch (e) {} this._accuDraw = null; }
          if (this.rootGroup && typeof TrussRenderer !== 'undefined') { TrussRenderer.disposeGroup(this.rootGroup); this.rootGroup = null; }
          if (this.app && this.app.destroy) { try { this.app.destroy(); } catch (e) {} this.app = null; }
          if (this.rootElement && this.rootElement.parentElement) this.rootElement.parentElement.removeChild(this.rootElement);
          this.rootElement = null;
        }
  async bakeUltraSmoothShells(targetRes = 140) {
          if (!this.model || !this.app || this._isBaking || typeof ShellGenerator === 'undefined') return null;
          this._isBaking = true;
          const t0 = performance.now();

          if (this.state.displayMode === 'shell-first-fast') {
            this.state.hubMode = 'shell-first';
            this.state.displayMode = 'full';
            this.state.showShell = true;
            this._lastActiveDisplayMode = 'full';
            this._syncQuickControls();
          } else if (this.state.displayMode === 'off' || this.state.displayMode === 'ball') {
            this.state.displayMode = 'full';
            this.state.showShell = true;
            this._lastActiveDisplayMode = 'full';
            this._syncQuickControls();
          }

          if (this.state.cutEnabled && (!this.rootGroup?.userData?.cutItemsById || this.rootGroup.userData.cutItemsById.size === 0)) {
            this.renderModel({ fitCamera: false });
          }

          const junctionNodes = [];
          for (let ni = 0; ni < this.model.nodes.length; ni++) {
            if (this.model.nodeStruts[ni] && this.model.nodeStruts[ni].length >= 2) junctionNodes.push(ni);
          }

          const effRes = (junctionNodes.length > 10 && targetRes > 96) ? 96 : targetRes;

          const cutMap = this.rootGroup?.userData?.cutItemsById || null;
          const baked = new Map();
          this._syncBakeButtons(`⏳ 0/${junctionNodes.length}`, true);

          for (let k = 0; k < junctionNodes.length; k++) {
            const ni = junctionNodes[k];
            this._syncBakeButtons(`⏳ ${k + 1}/${junctionNodes.length}`, true);
            await new Promise(r => setTimeout(r, 16));
            const sh = ShellGenerator.generateNodeShell(this.app.THREE, this.model, ni, {
              wallThickness: this.state.wallThicknessMm / 1000,
              epoxyJacket: this.state.epoxyJacketMm / 1000,
              hubFlare: this.state.hubFlare,
              sleeveLen: this.state.sleeveLenMm / 1000,
              sleeveCollar: this.state.sleeveCollarMm / 1000,
              blendR: this.state.blendRMm / 1000,
              hubMode: this.state.hubMode,
              hubMorph: this.state.hubMorph,
              hubBackTuck: this.state.hubBackTuck,
              hubSpherePad: this.state.hubSpherePadMm / 1000,
              resolution: effRes,
              cutItemsById: this.state.cutEnabled ? cutMap : null
            });
            if (sh) baked.set(ni, sh);
          }

          this._ultraBakedShells = baked;
          this._isBaking = false;
          const elapsedMs = +(performance.now() - t0).toFixed(0);
          this._syncBakeButtons(`✨ ${effRes}³`, false);
          if (this._bakeBtn) this._bakeBtn.textContent = `✨ Baked ${effRes}³ (${elapsedMs}ms) — Re-Bake`;
          const res = this.renderModel({ fitCamera: false, keepBaked: true });
          return { elapsedMs, targetRes: effRes, shellStats: res?.shellStats };
        }
  toggleCleanShot(force = null) {
        this._cleanShotActive = force !== null ? !!force : !this._cleanShotActive;
        const hide = this._cleanShotActive;
        if (this._topBar) this._topBar.style.display = hide ? 'none' : 'flex';
        if (this._quickBar) this._quickBar.style.display = hide ? 'none' : 'flex';
        if (this._modeBar) this._modeBar.style.display = hide ? 'none' : 'flex';
        if (this._restoreUiPill) this._restoreUiPill.style.display = hide ? 'block' : 'none';
        if (this.controlsDialog && this.controlsDialog.element) {
          this.controlsDialog.element.style.display = hide ? 'none' : 'flex';
        }
        if (this.inspector && this.inspector.dialog && this.inspector.dialog.element) {
          this.inspector.dialog.element.style.display = hide ? 'none' : 'flex';
        }
        if (this._gridHelper) this._gridHelper.visible = !hide && this.state.showGrid;
        if (hide && this.state.selectedStrutId !== null) {
          this.state.selectedStrutId = null;
          this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
        }
      }
  applyVisualPreset(presetId) {
      if (typeof VisualModes === 'undefined') return null;
      const p = VisualModes.PRESETS[presetId];
      if (!p) return null;

      const prevExplode = this.state.explodeMm || 0;
      const nextExplode = p.explodeMm !== undefined ? p.explodeMm : 0;

      this.state.visualPreset = p.id;
      this.state.backdrop = p.backdrop;
      this.state.shellShading = p.shellShading;
      this.state.woodShading = p.woodShading;
      this.state.shellWire = !!p.shellWire;
      this.state.epoxyWire = !!p.epoxyWire;
      this.state.woodWire = !!p.woodWire;
      if (p.wireColor) this.state.wireColor = p.wireColor;
      if (p.wireOpacity !== undefined) this.state.wireOpacity = p.wireOpacity;
      this.state.showEdges = !!p.showEdges;
      this.state.showShell = !!p.showShell;
      this.state.showEpoxy = !!p.showEpoxy;
      this.state.showStruts = !!p.showStruts;
      if (p.shellOpacity !== undefined) this.state.shellOpacity = p.shellOpacity;
      if (p.epoxyOpacity !== undefined) this.state.epoxyOpacity = p.epoxyOpacity;
      this.state.xray = !!p.xray;
      this.state.showNormals = !!p.showNormals;
      this.state.showGrid = p.showGrid !== false;
      this.state.explodeMm = prevExplode;

      if (this._shellTopBtn) {
        this._shellTopBtn.classList.toggle('active', this.state.showShell);
        this._shellTopBtn.textContent = this.state.showShell ? '💎 Shell: ON' : '💎 Shell: OFF';
      }
      this._syncModeBarHighlight();
      this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
      if (Math.abs(nextExplode - prevExplode) > 0.5) {
        this._animateExplodeTo(nextExplode, 380);
      } else {
        this.state.explodeMm = nextExplode;
        this._curExplodeMm = nextExplode;
      }
      return p;
    }
  _syncModeBarHighlight() {
      if (!this._presetBtns) return;
      for (const [id, btn] of Object.entries(this._presetBtns)) {
        const active = this.state.visualPreset === id;
        btn.style.background = active ? 'rgba(0, 216, 230, 0.22)' : 'transparent';
        btn.style.borderColor = active ? 'rgba(0, 242, 254, 0.75)' : 'transparent';
        btn.style.color = active ? '#e0faff' : '#cbd5e1';
      }
      if (this._spinPillBtn) {
        this._spinPillBtn.style.background = this.state.turntable ? 'rgba(250, 204, 21, 0.20)' : 'transparent';
        this._spinPillBtn.style.color = this.state.turntable ? '#fde047' : '#cbd5e1';
      }
      if (this._wirePillBtn) {
        this._wirePillBtn.style.background = this.state.shellWire ? 'rgba(56, 189, 248, 0.22)' : 'transparent';
        this._wirePillBtn.style.color = this.state.shellWire ? '#7dd3fc' : '#cbd5e1';
      }
      if (this._normPillBtn) {
        this._normPillBtn.style.background = this.state.showNormals ? 'rgba(244, 114, 182, 0.22)' : 'transparent';
        this._normPillBtn.style.color = this.state.showNormals ? '#f9a8d4' : '#cbd5e1';
      }
    }

  _buildVisualModeBar() {
        if (typeof VisualModes === 'undefined') return null;
        this._presetBtns = {};

        const pillBtnStyle = {
          padding: '5px 8px', borderRadius: '999px', border: '1px solid transparent',
          background: 'transparent', color: '#cbd5e1', fontSize: '11px', fontWeight: '600',
          cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.14s ease'
        };

        const presetButtons = Object.values(VisualModes.PRESETS).map((p, idx) => {
          const btn = makeElement('button', {
            title: `${p.title} (Key ${idx + 1})`,
            style: Object.assign({}, pillBtnStyle),
            onclick: () => this.applyVisualPreset(p.id)
          }, p.label);
          this._presetBtns[p.id] = btn;
          return btn;
        });

        const mkSep = () => makeElement('div', { style: { width: '1px', height: '18px', background: 'rgba(255,255,255,0.16)', margin: '0 2px', flexShrink: '0' } });

        this._wirePillBtn = makeElement('button', {
          title: 'Toggle Shell Triangle Wireframe (W)',
          style: Object.assign({}, pillBtnStyle),
          onclick: () => {
            this.state.shellWire = !this.state.shellWire;
            this._syncModeBarHighlight();
            this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
          }
        }, '△ Mesh');

        this._normPillBtn = makeElement('button', {
          title: 'Toggle 3D Analytical Normal Arrows (N)',
          style: Object.assign({}, pillBtnStyle),
          onclick: () => {
            this.state.showNormals = !this.state.showNormals;
            this._syncModeBarHighlight();
            this.renderModel({ fitCamera: false, keepBaked: !!this._ultraBakedShells });
          }
        }, '↗ Norm');

        this._breathePillBtn = makeElement('button', {
          title: 'Toggle Smooth Explode Breathing Loop',
          style: Object.assign({}, pillBtnStyle),
          onclick: () => this.toggleBreathe()
        }, '💨 Breathe');

        this._spinPillBtn = makeElement('button', {
          title: 'Toggle Turntable Auto-Rotate (S)',
          style: Object.assign({}, pillBtnStyle),
          onclick: () => {
            this.state.turntable = !this.state.turntable;
            if (this.app && this.app.controls) {
              this.app.controls.autoRotate = this.state.turntable;
              this.app.controls.autoRotateSpeed = 1.5;
            }
            this._syncModeBarHighlight();
          }
        }, '↻ Spin');

        this._bakePillBtn = makeElement('button', {
          title: 'Bake Ultra-Smooth Shells (Key B) — stays cached across modes & explode!',
          style: Object.assign({}, pillBtnStyle, {
            background: 'rgba(168, 85, 247, 0.16)',
            border: '1px solid rgba(192, 132, 252, 0.45)',
            color: '#e9d5ff'
          }),
          onclick: () => this.bakeUltraSmoothShells(140)
        }, '✨ Smooth');

        const camBtns = [
          ['hero', 'Hero', 'Hero angle (R)'],
          ['hub', 'Hub', 'Close-up on top joint hub'],
          ['top', 'Top', 'Top plan view'],
          ['low', 'Low', 'Low dramatic hero angle']
        ].map(([id, label, title]) => makeElement('button', {
          title,
          style: Object.assign({}, pillBtnStyle, { color: '#94a3b8', padding: '5px 7px' }),
          onclick: () => this.applyCameraShot(id)
        }, label));

        const bar = makeElement('div', {
          style: {
            position: 'absolute', bottom: '12px', left: '50%', transform: 'translateX(-50%)',
            zIndex: '18', display: 'flex', alignItems: 'center', gap: '2px',
            padding: '4px 6px', borderRadius: '999px',
            background: 'rgba(13, 17, 23, 0.78)', border: '1px solid rgba(255, 255, 255, 0.16)',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.48)', backdropFilter: 'blur(10px)',
            maxWidth: 'calc(100% - 20px)', overflowX: 'auto'
          }
        }, [...presetButtons, mkSep(), this._bakePillBtn, this._breathePillBtn, this._wirePillBtn, this._normPillBtn, this._spinPillBtn, mkSep(), ...camBtns]);

        this._modeBar = bar;
        this._syncModeBarHighlight();
        this._syncBakeButtons();
        return bar;
      }

  _syncBakeButtons(labelText = null, disabled = false) {
        const isBaked = !!(this._ultraBakedShells && this._ultraBakedShells.size > 0);
        const barTxt = labelText || (isBaked ? '✨ 140³' : '✨ Smooth');
        const dlgTxt = labelText || (isBaked ? '✨ Baked 140³ — Re-Bake' : '✨ Bake Ultra Smooth (140³)');
        for (const btn of [this._bakeTopBtn, this._quickSmoothBtn]) {
          if (!btn) continue;
          btn.disabled = disabled;
          btn.textContent = barTxt;
          btn.style.borderColor = isBaked ? '#c084fc' : '#6e40c9';
          btn.style.background = isBaked ? '#4c1d95' : '#2e1065';
          btn.style.color = isBaked ? '#f5d0fe' : '#e9d5ff';
        }
        if (this._bakePillBtn) {
          this._bakePillBtn.disabled = disabled;
          this._bakePillBtn.textContent = barTxt;
          this._bakePillBtn.style.background = isBaked ? 'rgba(168, 85, 247, 0.34)' : 'rgba(168, 85, 247, 0.16)';
          this._bakePillBtn.style.borderColor = isBaked ? 'rgba(216, 180, 254, 0.85)' : 'rgba(192, 132, 252, 0.45)';
          this._bakePillBtn.style.color = isBaked ? '#fae8ff' : '#e9d5ff';
        }
        if (this._bakeBtn) {
          this._bakeBtn.disabled = disabled;
          this._bakeBtn.textContent = dlgTxt;
        }
      }
  applyCameraShot(shotId = 'hero') {
      if (!this.app || !this.app.camera || !this.app.controls || !this.rootGroup) return false;
      const THREE = this.app.THREE;
      if (this._camRaf) { cancelAnimationFrame(this._camRaf); this._camRaf = null; }

      this.rootGroup.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(this.rootGroup);
      if (!isFinite(box.min.x)) return false;

      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 0.25);

      let target = center.clone();
      let offset = new THREE.Vector3(maxDim * 0.95, maxDim * 0.68, maxDim * 1.15);

      if (shotId === 'hub') {
        const nodeMeshes = this.rootGroup.userData.nodeMeshes || [];
        let bestPos = null;
        for (const nm of nodeMeshes) {
          if (!nm.userData || !nm.userData.isJunction) continue;
          const wp = new THREE.Vector3();
          nm.getWorldPosition(wp);
          if (!bestPos || wp.y > bestPos.y) bestPos = wp;
        }
        target = bestPos || center.clone();
        offset.set(0.16, 0.11, 0.20);
      } else if (shotId === 'top') {
        offset.set(0.01, maxDim * 1.55, 0.08);
      } else if (shotId === 'low') {
        target.y = Math.max(0.04, center.y * 0.78);
        offset.set(maxDim * 1.05, Math.max(0.06, size.y * 0.14), maxDim * 0.95);
      }

      const endPos = target.clone().add(offset);
      const startPos = this.app.camera.position.clone();
      const startTgt = this.app.controls.target.clone();
      const t0 = performance.now();
      const dur = 520;

      const cancel = () => { if (this._camRaf) { cancelAnimationFrame(this._camRaf); this._camRaf = null; } };
      const dom = this.app.renderer && this.app.renderer.domElement;
      if (dom) {
        dom.addEventListener('pointerdown', cancel, { once: true });
        dom.addEventListener('wheel', cancel, { once: true, passive: true });
      }

      const tick = (now) => {
        const u = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - u, 3);
        this.app.camera.position.lerpVectors(startPos, endPos, e);
        this.app.controls.target.lerpVectors(startTgt, target, e);
        this.app.controls.update();
        if (u < 1) this._camRaf = requestAnimationFrame(tick);
        else this._camRaf = null;
      };
      this._camRaf = requestAnimationFrame(tick);
      return true;
    }

  _animateExplodeTo(targetMm, durationMs = 360) {
      if (this._explodeRaf) { cancelAnimationFrame(this._explodeRaf); this._explodeRaf = null; }
      const startMm = this._curExplodeMm !== undefined ? this._curExplodeMm : (this.state.explodeMm || 0);
      this.state.explodeMm = targetMm;
      if (Math.abs(targetMm - startMm) < 0.5 || typeof TrussRenderer === 'undefined' || !this.rootGroup) {
        this._curExplodeMm = targetMm;
        if (this.rootGroup && TrussRenderer.updateExplode) TrussRenderer.updateExplode(this.rootGroup, targetMm / 1000);
        return;
      }
      const t0 = performance.now();
      const tick = (now) => {
        const u = Math.min(1, (now - t0) / durationMs);
        const e = 1 - Math.pow(1 - u, 3);
        const cur = startMm + (targetMm - startMm) * e;
        this._curExplodeMm = cur;
        TrussRenderer.updateExplode(this.rootGroup, cur / 1000);
        if (u < 1) this._explodeRaf = requestAnimationFrame(tick);
        else this._explodeRaf = null;
      };
      this._explodeRaf = requestAnimationFrame(tick);
    }

  toggleBreathe(force = null) {
        this._breatheActive = force !== null ? !!force : !this._breatheActive;
        if (this._breathePillBtn) {
          this._breathePillBtn.style.background = this._breatheActive ? 'rgba(251, 191, 36, 0.22)' : 'transparent';
          this._breathePillBtn.style.color = this._breatheActive ? '#fde68a' : '#cbd5e1';
        }
        if (this._breatheRaf) { cancelAnimationFrame(this._breatheRaf); this._breatheRaf = null; }
        if (!this._breatheActive) {
          this._animateExplodeTo(0, 320);
          return false;
        }
        this._breatheStart = performance.now();
        const periodMs = 4600;
        const maxMm = 56;
        const tick = (now) => {
          if (!this._breatheActive) return;
          const p = ((now - this._breatheStart) % periodMs) / periodMs;
          // Dwell briefly at assembled (0) and exploded (maxMm) for super clean visual storytelling
          let wave = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
          wave = Math.max(0, Math.min(1, (wave - 0.12) / 0.76));
          const eased = wave * wave * (3 - 2 * wave);
          const curMm = eased * maxMm;
          this._curExplodeMm = curMm;
          if (this.rootGroup && typeof TrussRenderer !== 'undefined') {
            TrussRenderer.updateExplode(this.rootGroup, curMm / 1000);
          }
          this._breatheRaf = requestAnimationFrame(tick);
        };
        this._breatheRaf = requestAnimationFrame(tick);
        return true;
      }

  setDisplayMode(mode) {
        const valid = ['off', 'ball', 'shell-first-fast', 'full'];
        const next = valid.includes(mode) ? mode : 'full';
        if (next !== 'off') this._lastActiveDisplayMode = next;
        this.state.displayMode = next;
        this.state.showShell = next !== 'off';
        if (next === 'shell-first-fast') {
          this.state.hubMode = 'shell-first';
        }
        if (this._shellTopBtn) {
          this._shellTopBtn.classList.toggle('active', this.state.showShell);
          const labelMap = {
            off: '💎 Shell: OFF',
            ball: '⚪ Ball',
            'shell-first-fast': '⚡ Fast',
            full: '💎 Shell: ON'
          };
          this._shellTopBtn.textContent = labelMap[next] || '💎 Shell: ON';
        }
        this._syncQuickControls();
        return this.renderModel({ fitCamera: false, keepBaked: next === 'full' && !!this._ultraBakedShells });
      }

  _scheduleRender(opts = {}) {
        if (this._renderTimer) { clearTimeout(this._renderTimer); this._renderTimer = null; }
        const junctionCount = this.model?.nodeStruts ? this.model.nodeStruts.filter(l => l && l.length >= 2).length : 1;
        const isHeavy = this.state.displayMode === 'full' && junctionCount > 5;
        if (!isHeavy) {
          this.renderModel(opts);
          return;
        }
        this._renderTimer = setTimeout(() => {
          this._renderTimer = null;
          this.renderModel(opts);
        }, 75);
      }

  _buildQuickSettingsBar() {
        this._quickModeBtns = {};
        this._quickRefs = {};

        const modeDefs = [
          ['off', 'Off', 'Turn shells off completely (fastest)'],
          ['ball', '⚪ Ball', 'Boards cut at center line + exact covering sphere (fast, editable)'],
          ['shell-first-fast', '⚡ Fast', 'Instant rounded-semicircle sleeve envelopes (zero SDF)'],
          ['full', '💎 Full', 'Full smooth blended Surface Nets SDF shell']
        ];

        const modePills = modeDefs.map(([id, label, title]) => {
          const btn = makeElement('button', {
            className: 'ns-qpill',
            title,
            onclick: () => this.setDisplayMode(id)
          }, label);
          this._quickModeBtns[id] = btn;
          return btn;
        });

        const modeGroup = makeElement('div', { className: 'ns-qseg' }, modePills);

        const hubSel = makeElement('select', {
          className: 'ns-qselect',
          title: 'Outer hub algorithm (used in Full SDF mode)',
          onchange: (e) => {
            this.state.hubMode = e.target.value;
            if (this.state.displayMode === 'off' || this.state.displayMode === 'ball') {
              this.state.displayMode = 'full';
              this.state.showShell = true;
              this._lastActiveDisplayMode = 'full';
            } else if (this.state.displayMode === 'shell-first-fast' && e.target.value !== 'shell-first') {
              this.state.displayMode = 'full';
              this.state.showShell = true;
              this._lastActiveDisplayMode = 'full';
            }
            this._syncQuickControls();
            this.renderModel({ fitCamera: false });
          }
        }, [
          makeElement('option', { value: 'sphere' }, 'Sphere'),
          makeElement('option', { value: 'sphere-morph' }, 'Sphere Morph'),
          makeElement('option', { value: 'wood-wrap' }, 'Wood-Wrap'),
          makeElement('option', { value: 'shell-first' }, 'Shell-First'),
          makeElement('option', { value: 'rounded-core' }, 'Rounded'),
          makeElement('option', { value: 'tight-dome' }, 'Dome')
        ]);
        this._quickRefs.hubSel = hubSel;

        const makeQSlider = (key, label, min, max, step, fmt, title, accent = '#38bdf8', onAfter = null) => {
          const valEl = makeElement('span', { className: 'ns-qval', style: { color: accent } }, fmt(this.state[key]));
          const sl = makeElement('input', {
            type: 'range', className: 'ns-qslider', title,
            min: String(min), max: String(max), step: String(step), value: String(this.state[key]),
            oninput: (e) => {
              const v = parseFloat(e.target.value);
              this.state[key] = v;
              valEl.textContent = fmt(v);
              if (onAfter) onAfter(v);
              this._syncQuickControls();
              this._scheduleRender({ fitCamera: false });
            }
          });
          this._quickRefs[key] = { sl, valEl, fmt };
          return makeElement('div', { className: 'ns-qfield', title }, [
            makeElement('span', { className: 'ns-qlabel' }, label),
            sl,
            valEl
          ]);
        };

        const morphField = makeQSlider(
          'hubMorph', 'Morph', 0, 1, 0.02, v => `${Math.round(v * 100)}%`,
          'Morph: 0% Tight Wood -> 50% Blended Sphere -> 100% Pure Sphere',
          '#c084fc',
          () => {
            this.state.hubMode = 'sphere-morph';
            if (this.state.displayMode !== 'full') {
              this.state.displayMode = 'full';
              this.state.showShell = true;
              this._lastActiveDisplayMode = 'full';
            }
          }
        );
        const epoxyField = makeQSlider('epoxyJacketMm', 'Epoxy', 0.6, 14.0, 0.2, v => `${v.toFixed(1)}mm`, 'Epoxy thickness between wood and shell wall', '#fbbf24');
        const wallField = makeQSlider('wallThicknessMm', 'Wall', 0.6, 4.0, 0.1, v => `${v.toFixed(1)}mm`, '3D-printed shell wall / edge thickness', '#7dd3fc');
        const flareField = makeQSlider('hubFlare', 'Taper', 0, 0.80, 0.02, v => `${Math.round(v * 100)}%`, 'Taper / flare toward sleeve mouth', '#f9a8d4');
        const sleeveField = makeQSlider('sleeveLenMm', 'Sleeve', 4, 90, 2, v => `${Math.round(v)}mm`, 'Target sleeve length (clamped to cover cuts + collar)', '#7ee787');
        const collarField = makeQSlider('sleeveCollarMm', 'Collar', 0, 15, 0.5, v => `${v.toFixed(1)}mm`, 'Minimum collar past the end of each saw cut (0mm = flush with cut end)', '#a7f3d0');

        const smoothBtn = makeElement('button', {
          className: 'ns-qpill ns-qpill-smooth',
          title: 'Bake Ultra-Smooth 140³ SDF shells (switches Fast -> Full Shell-First automatically)',
          onclick: () => this.bakeUltraSmoothShells(140)
        }, '✨ Smooth');
        this._quickSmoothBtn = smoothBtn;

        const collapseBtn = makeElement('button', {
          className: 'ns-qtoggle',
          title: 'Collapse / expand Quick Settings Bar',
          onclick: () => {
            this._quickCollapsed = !this._quickCollapsed;
            this._quickBody.style.display = this._quickCollapsed ? 'none' : 'flex';
            collapseBtn.textContent = this._quickCollapsed ? '⚡ Quick ▾' : '▴';
          }
        }, '▴');

        const mkSep = () => makeElement('div', { className: 'ns-qsep' });

        this._quickBody = makeElement('div', { className: 'ns-qbody' }, [
          modeGroup,
          mkSep(),
          hubSel,
          morphField,
          mkSep(),
          epoxyField,
          wallField,
          flareField,
          sleeveField,
          collarField,
          mkSep(),
          smoothBtn
        ]);

        this._quickBar = makeElement('div', { className: 'ns-quickbar' }, [
          this._quickBody,
          collapseBtn
        ]);

        this._syncQuickControls();
        return this._quickBar;
      }

  _syncQuickControls() {
        const dm = this.state.displayMode || (this.state.showShell ? 'full' : 'off');
        if (this._quickModeBtns) {
          for (const [id, btn] of Object.entries(this._quickModeBtns)) {
            btn.classList.toggle('active', dm === id);
          }
        }
        if (this._quickRefs.hubSel) this._quickRefs.hubSel.value = this.state.hubMode;
        if (this._ctrlRefs.hubSel) this._ctrlRefs.hubSel.value = this.state.hubMode;
        if (this._ctrlRefs.displaySel) this._ctrlRefs.displaySel.value = dm;
        if (this._shellCb) this._shellCb.checked = this.state.showShell;

        for (const key of ['hubMorph', 'epoxyJacketMm', 'wallThicknessMm', 'hubFlare', 'sleeveLenMm', 'sleeveCollarMm']) {
          const val = this.state[key];
          const qr = this._quickRefs[key];
          if (qr) {
            if (String(qr.sl.value) !== String(val)) qr.sl.value = String(val);
            qr.valEl.textContent = qr.fmt(val);
          }
          const cr = this._ctrlRefs[key];
          if (cr) {
            if (String(cr.sl.value) !== String(val)) cr.sl.value = String(val);
            cr.valEl.textContent = cr.fmt(val);
          }
        }
      }
  startDemo(opts = {}) {
        if (!this.demo && typeof DemoDirector !== 'undefined') this.demo = new DemoDirector(this);
        if (this.demo) return this.demo.start(opts);
        return null;
      }
}

globalThis.NodeShells = NodeShells;
if (typeof module !== 'undefined' && module.exports) module.exports = NodeShells;
