/**
 * TrussRenderer — Builds a grounded Three.js Group from a TrussModel.
 * Features 3D procedural walnut wood, Spatial Bounding Cube, per-strut Explode,
 * thin-walled 3D-printed Node Form-Shells, translucent Ruby Epoxy Resin Fill,
 * and a live local clipping cutaway plane for inspecting inside the shell.
 */
class TrussRenderer {
  static _strutTransform(THREE, s, explodeVec = null) {
    const mid = new THREE.Vector3(
      (s.startPt.x + s.endPt.x) * 0.5,
      (s.startPt.y + s.endPt.y) * 0.5,
      (s.startPt.z + s.endPt.z) * 0.5
    );
    if (explodeVec) mid.add(explodeVec);
    const vx = new THREE.Vector3(s.frame.ux.x, s.frame.ux.y, s.frame.ux.z);
    const vy = new THREE.Vector3(s.frame.uy.x, s.frame.uy.y, s.frame.uy.z);
    const vz = new THREE.Vector3(s.frame.uz.x, s.frame.uz.y, s.frame.uz.z);
    const basis = new THREE.Matrix4().makeBasis(vx, vy, vz);
    const quat = new THREE.Quaternion().setFromRotationMatrix(basis);
    return { pos: mid, quat };
  }

  static _buildSpatialCube(THREE, clipCube, opacity = 0.55) {
    const grp = new THREE.Group();
    grp.name = 'SpatialCubeGroup';
    if (!clipCube || opacity <= 0.01) return grp;

    const c = clipCube.center;
    const r = clipCube.halfSize;
    const size = r * 2;
    grp.position.set(c.x, c.y, c.z);

    const boxGeo = new THREE.BoxGeometry(size, size, size);
    const edgeLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(boxGeo),
      new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: Math.min(0.95, 0.72 * opacity)
      })
    );
    grp.add(edgeLines);

    const glassMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.032 * opacity,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const glassMesh = new THREE.Mesh(boxGeo, glassMat);
    glassMesh.raycast = () => {};
    grp.add(glassMesh);

    const gridPts = [];
    const divs = 4;
    for (let i = 1; i < divs; i++) {
      const t = -r + (size * i) / divs;
      for (const sx of [-r, r]) {
        gridPts.push(sx, t, -r, sx, t, r);
        gridPts.push(sx, -r, t, sx, r, t);
      }
      for (const sy of [-r, r]) {
        gridPts.push(t, sy, -r, t, sy, r);
        gridPts.push(-r, sy, t, r, sy, t);
      }
      for (const sz of [-r, r]) {
        gridPts.push(t, -r, sz, t, r, sz);
        gridPts.push(-r, t, sz, r, t, sz);
      }
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
    grp.add(new THREE.LineSegments(
      gridGeo,
      new THREE.LineBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.16 * opacity
      })
    ));

    const axLen = r * 0.20;
    const makeAxis = (dx, dy, dz, col) => {
      const g = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-dx, -dy, -dz),
        new THREE.Vector3(dx, dy, dz)
      ]);
      return new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.4 * opacity }));
    };
    grp.add(makeAxis(axLen, 0, 0, 0xf87171));
    grp.add(makeAxis(0, axLen, 0, 0x4ade80));
    grp.add(makeAxis(0, 0, axLen, 0x60a5fa));

    return grp;
  }

  static _buildCubeCrossSectionRings(THREE, faces, opacity = 0.55) {
    const pts = [];
    for (const f of faces) {
      if (f.tag !== 'cubeClip' || !f.verts || f.verts.length < 3) continue;
      const n = f.normal;
      const eps = 0.0004;
      for (let i = 0; i < f.verts.length; i++) {
        const a = f.verts[i];
        const b = f.verts[(i + 1) % f.verts.length];
        pts.push(
          a.x + n.x * eps, a.y + n.y * eps, a.z + n.z * eps,
          b.x + n.x * eps, b.y + n.y * eps, b.z + n.z * eps
        );
      }
    }
    if (!pts.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: Math.min(0.95, 0.85 * opacity)
    }));
  }

  static buildGroup(THREE, model, opts = {}) {
          const group = new THREE.Group();
          group.name = 'NodeShellsRoot';
          group.userData.isRoomPropRoot = true;

          const xray = !!opts.xray;
          const showNodes = !!opts.showNodes;
          const showWireframe = !!opts.showWireframe;
          const showEdges = !!opts.showEdges;
          const showStruts = opts.showStruts !== false;
          const displayMode = opts.displayMode || 'full'; // 'off' | 'ball' | 'shell-first-fast' | 'full'
          const isBallMode = displayMode === 'ball';
          const isFastShellFirst = displayMode === 'shell-first-fast';
          const isShellsOff = displayMode === 'off';
          const cutEnabled = !!opts.cutEnabled && !isBallMode;
          const highlightCuts = !!opts.highlightCuts;
          const showGhostUncut = !!opts.showGhostUncut && cutEnabled;
          const woodPreset = opts.woodPreset || 'walnut';
          const woodLightness = opts.woodLightness !== undefined ? opts.woodLightness : 1.25;
          const clipCube = opts.clipCube || null;
          const cubeOpacity = opts.cubeOpacity !== undefined ? opts.cubeOpacity : 0.6;
          const globalExplode = opts.explodeDist || 0;
          const selectedStrutId = opts.selectedStrutId !== undefined ? opts.selectedStrutId : null;

          const shellShading = opts.shellShading || opts.shellFinish || 'gem';
          const woodShading = opts.woodShading || 'wood';
          const shellWire = !!opts.shellWire;
          const epoxyWire = !!opts.epoxyWire;
          const woodWire = !!opts.woodWire;
          const wireColor = opts.wireColor || '#38bdf8';
          const wireOpacity = opts.wireOpacity !== undefined ? opts.wireOpacity : 0.58;
          const showNormals = !!opts.showNormals;
          const zebraFreq = opts.zebraFreq !== undefined ? opts.zebraFreq : 16;

          const hubMode = opts.hubMode || 'sphere';
          const hubMorph = opts.hubMorph !== undefined ? opts.hubMorph : 0.5;
          const hubSpherePad = opts.hubSpherePad !== undefined ? opts.hubSpherePad : 0.002;
          const hubBackTuck = opts.hubBackTuck !== undefined ? opts.hubBackTuck : 0.72;
          const hubBackStop = opts.hubBackStop !== false;
          const wallThickness = opts.wallThickness !== undefined ? opts.wallThickness : 0.0016;
          const epoxyJacket = opts.epoxyJacket !== undefined ? opts.epoxyJacket : 0.014;
          const sleeveCollar = opts.sleeveCollar !== undefined ? opts.sleeveCollar : 0.003;

          const bluntTips = opts.bluntTips !== false;
          const bluntMinAngleDeg = opts.bluntMinAngleDeg !== undefined ? opts.bluntMinAngleDeg : 82;
          const bluntChamferMm = opts.bluntChamferMm !== undefined ? opts.bluntChamferMm : 7;
          const bluntPasses = opts.bluntPasses !== undefined ? opts.bluntPasses : 3;

          const showShell = !!opts.showShell && !isShellsOff;
          const showEpoxy = !!opts.showEpoxy && !isShellsOff && !isBallMode && !isFastShellFirst;
          const shellFinish = opts.shellFinish || 'gem';
          const shellColor = opts.shellColor || '#d91636';
          const epoxyColor = opts.epoxyColor || '#d97706';
          const shellOpacity = opts.shellOpacity !== undefined ? opts.shellOpacity : 1.0;
          const epoxyOpacity = opts.epoxyOpacity !== undefined ? opts.epoxyOpacity : 1.0;
          const gemGlow = opts.gemGlow !== undefined ? opts.gemGlow : 0.62;
          const shellCutaway = opts.shellCutaway !== undefined ? opts.shellCutaway : 0;
          const shellResolution = opts.shellResolution || (model.mode === 'single' ? 68 : 52);
          const precomputedShells = (!isBallMode && !isFastShellFirst && opts.precomputedShells) ? opts.precomputedShells : null;

          const strutsGroup = new THREE.Group();
          strutsGroup.name = 'StrutsGroup';
          strutsGroup.visible = showStruts;
          const shellsGroup = new THREE.Group();
          shellsGroup.name = 'NodeShellsGroup';
          const explodeGuidesGroup = new THREE.Group();
          explodeGuidesGroup.name = 'ExplodeGuidesGroup';
          const ghostGroup = new THREE.Group();
          ghostGroup.name = 'GhostUncutGroup';
          const cubeRingsGroup = new THREE.Group();
          cubeRingsGroup.name = 'CubeRingsGroup';
          const nodesGroup = new THREE.Group();
          nodesGroup.name = 'NodesGroup';
          const wireGroup = new THREE.Group();
          wireGroup.name = 'WireframeGroup';

          const centroid = model.nodes.reduce((acc, n) => ({
            x: acc.x + n.x / model.nodes.length,
            y: acc.y + n.y / model.nodes.length,
            z: acc.z + n.z / model.nodes.length
          }), { x: 0, y: 0, z: 0 });

          const getExplodeDir = (s) => {
            if (model.mode === 'single') {
              return new THREE.Vector3(s.dir.x, s.dir.y, s.dir.z).normalize();
            }
            const pA = model.nodes[s.a], pB = model.nodes[s.b];
            const v = new THREE.Vector3(
              (pA.x + pB.x) * 0.5 - centroid.x,
              (pA.y + pB.y) * 0.5 - centroid.y,
              (pA.z + pB.z) * 0.5 - centroid.z
            );
            return v.lengthSq() < 1e-6
              ? new THREE.Vector3(s.dir.x, s.dir.y, s.dir.z).normalize()
              : v.normalize();
          };

          const woodOverrideMat = (typeof VisualModes !== 'undefined')
            ? VisualModes.makeWoodMaterial(THREE, woodShading)
            : null;

          const makeBoardWoodMat = (s, tintCut = false) => {
            if (woodOverrideMat) return woodOverrideMat;
            const seed = [
              ((s.id * 1.73 + 0.41) % 7.3),
              ((s.id * 2.39 + 0.83) % 5.9),
              ((s.id * 0.97 + 0.27) % 6.1)
            ];
            if (typeof WoodMaterial3D !== 'undefined') {
              const m = WoodMaterial3D.create(THREE, {
                preset: woodPreset, profileId: s.profileId, grainAxis: 'z',
                scaleRef: 0.12, boardSeed: seed, lightness: woodLightness,
                xray, tintCut, name: `StrutWood_${s.id}${tintCut ? '_cut' : ''}`
              });
              if (woodWire) { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; }
              return m;
            }
            return new THREE.MeshStandardMaterial({
              color: tintCut ? 0xff7b54 : s.profile.color, roughness: 0.65,
              transparent: xray, opacity: xray ? 0.42 : 1.0
            });
          };

          const isBp = woodShading === 'blueprint';
          const edgeMat = new THREE.LineBasicMaterial({
            color: isBp ? 0xbae6fd : (xray ? 0x7dd3fc : 0x2b1d12),
            transparent: true, opacity: isBp ? 0.85 : (xray ? 0.65 : 0.48)
          });
          const selectEdgeMat = new THREE.LineBasicMaterial({ color: 0x00f2fe, transparent: true, opacity: 0.95 });
          const ghostEdgeMat = new THREE.LineBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0.34 });
          const guideMat = new THREE.LineDashedMaterial({
            color: 0xfbbf24, dashSize: 0.009, gapSize: 0.005, transparent: true, opacity: 0.72
          });

          let cutStats = null;
          const cutItemsById = new Map();
          const strutMeshes = [];
          const explodeGuideLines = [];

          const addStrutAndGuide = (s, geom, matOrArr, item, customBasePos = null) => {
            const xfBase = TrussRenderer._strutTransform(THREE, s, null);
            if (customBasePos) xfBase.pos.copy(customBasePos);
            const eDir = getExplodeDir(s);
            const strutOff = s.explodeOffset || 0;
            const totalDist = globalExplode + strutOff;

            const pA = model.nodes[s.a], pB = model.nodes[s.b];
            const guideOrigin = model.mode === 'single'
              ? new THREE.Vector3(pA.x, pA.y, pA.z)
              : new THREE.Vector3((pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5, (pA.z + pB.z) * 0.5);
            const gGeo = new THREE.BufferGeometry().setFromPoints([
              guideOrigin.clone(), guideOrigin.clone().addScaledVector(eDir, totalDist)
            ]);
            const gLine = new THREE.Line(gGeo, guideMat);
            gLine.computeLineDistances();
            gLine.visible = Math.abs(totalDist) > 0.002;
            gLine.raycast = () => {};
            explodeGuidesGroup.add(gLine);
            explodeGuideLines.push(gLine);

            const mesh = new THREE.Mesh(geom, matOrArr);
            mesh.name = `Strut_${s.id}_${s.profileId}`;
            mesh.position.copy(xfBase.pos).addScaledVector(eDir, totalDist);
            mesh.quaternion.copy(xfBase.quat);
            mesh.castShadow = !xray && woodShading !== 'ghost';
            mesh.receiveShadow = !xray && woodShading !== 'ghost';

            if (selectedStrutId === s.id) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom, 8), selectEdgeMat));
            else if (showEdges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom, 8), edgeMat));

            if (woodWire && typeof VisualModes !== 'undefined') {
              mesh.add(VisualModes.createWireOverlay(THREE, geom, {
                color: '#4ade80', opacity: Math.min(1, wireOpacity * 0.9), name: `WoodWire_${s.id}`
              }));
            }

            mesh.userData = {
              strutId: s.id, profileId: s.profileId, a: s.a, b: s.b,
              cutsA: item ? item.cutsA : 0, cutsB: item ? item.cutsB : 0,
              basePos: xfBase.pos.clone(), explodeDir: eDir.clone(),
              strutExplodeOffset: strutOff, guideOrigin
            };
            strutsGroup.add(mesh);
            strutMeshes.push(mesh);
            return { xfBase, eDir, totalDist };
          };

          if (isBallMode) {
            for (const s of model.struts) {
              const pA = model.nodes[s.a], pB = model.nodes[s.b];
              const midPt = new THREE.Vector3((pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5, (pA.z + pB.z) * 0.5);
              let geom;
              if (clipCube && typeof StrutCutter !== 'undefined') {
                const centerStrut = Object.assign({}, s, { startPt: pA, endPt: pB });
                const poly = StrutCutter.clipToCube(StrutCutter.createStrutBoxPolyhedron(centerStrut), clipCube);
                geom = StrutCutter.polyhedronToBufferGeometry(THREE, poly, centerStrut);
                addStrutAndGuide(s, geom, makeBoardWoodMat(s, false), null, midPt);
              } else {
                geom = new THREE.BoxGeometry(s.w, s.h, s.centerLength);
                addStrutAndGuide(s, geom, makeBoardWoodMat(s, false), null, midPt);
              }
            }
          } else if (cutEnabled && typeof StrutCutter !== 'undefined') {
            const cutResult = StrutCutter.computeAllCuts(model, {
              gap: opts.gap !== undefined ? opts.gap : 0.0010,
              angleMode: opts.angleMode || 'arbitrary',
              maxCutsPolicy: opts.maxCutsPolicy || 'auto',
              tightenGaps: opts.tightenGaps !== false,
              bluntTips, bluntMinAngleDeg, bluntChamferMm, bluntPasses,
              hubMode: isFastShellFirst ? 'shell-first' : hubMode,
              hubMorph,
              hubBackStop, hubBackTuck, hubSpherePad,
              wallThickness, epoxyJacket, clipCube
            });
            cutStats = cutResult.stats;

            for (const item of cutResult.items) {
              cutItemsById.set(item.strut.id, item);
              const s = item.strut;
              const geom = StrutCutter.polyhedronToBufferGeometry(THREE, item.poly, s);
              const sideMat = makeBoardWoodMat(s, false);
              const cutMat = (highlightCuts && !woodOverrideMat) ? makeBoardWoodMat(s, true) : sideMat;
              const info = addStrutAndGuide(s, geom, (highlightCuts && !woodOverrideMat) ? [sideMat, cutMat] : sideMat, item);

              if (showStruts && clipCube && cubeOpacity > 0.01 && Math.abs(info.totalDist) < 0.001) {
                const ring = TrussRenderer._buildCubeCrossSectionRings(THREE, item.poly, cubeOpacity);
                if (ring) cubeRingsGroup.add(ring);
              }
              if (showStruts && showGhostUncut) {
                let uPoly = StrutCutter.createStrutBoxPolyhedron(s);
                if (clipCube) uPoly = StrutCutter.clipToCube(uPoly, clipCube);
                const uGeo = StrutCutter.polyhedronToBufferGeometry(THREE, uPoly, s);
                const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(uGeo, 8), ghostEdgeMat);
                ghost.position.copy(info.xfBase.pos).addScaledVector(info.eDir, info.totalDist);
                ghost.quaternion.copy(info.xfBase.quat);
                uGeo.dispose();
                ghostGroup.add(ghost);
              }
            }
          } else {
            for (const s of model.struts) {
              let geom, polyForRing = null;
              if (clipCube && typeof StrutCutter !== 'undefined') {
                polyForRing = StrutCutter.clipToCube(StrutCutter.createStrutBoxPolyhedron(s), clipCube);
                geom = StrutCutter.polyhedronToBufferGeometry(THREE, polyForRing, s);
              } else {
                geom = new THREE.BoxGeometry(s.w, s.h, s.totalLength);
              }
              const info = addStrutAndGuide(s, geom, makeBoardWoodMat(s, false), null);
              if (showStruts && polyForRing && cubeOpacity > 0.01 && Math.abs(info.totalDist) < 0.001) {
                const ring = TrussRenderer._buildCubeCrossSectionRings(THREE, polyForRing, cubeOpacity);
                if (ring) cubeRingsGroup.add(ring);
              }
            }
          }

          cubeRingsGroup.visible = Math.abs(globalExplode) < 0.001;

          let liftY = 0;
          if (clipCube) {
            liftY = -(clipCube.center.y - clipCube.halfSize);
          } else {
            strutsGroup.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(strutsGroup);
            if (isFinite(box.min.y)) liftY = -box.min.y;
          }

          const shellResults = [];
          const shellClipPlanes = [];
          let shellCutPlane = null;
          const isCutaway = shellCutaway > 0.005;
          if (isCutaway) {
            const hub = model.nodes[0];
            const maxR = (opts.sleeveLen || 0.084) + 0.04;
            const planeZ = hub.z + maxR * (1 - 2 * shellCutaway);
            shellCutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), planeZ);
            shellClipPlanes.push(shellCutPlane);
          }

          let shellMatRef = null, epoxyMatRef = null, epoxyInnerMatRef = null;

          if ((showShell || showEpoxy) && typeof ShellGenerator !== 'undefined') {
            const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

            if (shellShading === 'candy-dual' && typeof CinemaFX !== 'undefined' && CinemaFX.createDoubleLayerCandyMaterials) {
              const dual = CinemaFX.createDoubleLayerCandyMaterials(THREE, {
                shellColor, shellOpacity, epoxyColor, isCutaway, clippingPlanes: shellClipPlanes
              });
              shellMatRef = dual.shellMat;
              epoxyMatRef = dual.epoxyMat;
              epoxyInnerMatRef = dual.epoxyInnerMat;
              if (epoxyOpacity < 0.99) {
                epoxyMatRef.transparent = true; epoxyMatRef.opacity = epoxyOpacity; epoxyMatRef.depthWrite = epoxyOpacity >= 0.90;
                epoxyInnerMatRef.transparent = true; epoxyInnerMatRef.opacity = Math.min(1, epoxyOpacity * 1.05);
              }
            } else {
              shellMatRef = (typeof VisualModes !== 'undefined')
                ? VisualModes.makeShellMaterial(THREE, shellShading, { shellColor, shellOpacity, isCutaway, clippingPlanes: shellClipPlanes, zebraFreq })
                : null;
              if (!shellMatRef) {
                shellMatRef = TrussRenderer._makeShellMaterial(THREE, { shellFinish, shellColor, shellOpacity, gemGlow, isCutaway, clippingPlanes: shellClipPlanes });
              }

              const epColorObj = new THREE.Color(epoxyColor);
              epoxyMatRef = new MatCls({
                color: epColorObj.clone(), emissive: epColorObj.clone().multiplyScalar(0.22),
                roughness: 0.08, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.06,
                transparent: epoxyOpacity < 0.99, opacity: epoxyOpacity, depthWrite: epoxyOpacity >= 0.90,
                side: isCutaway ? THREE.DoubleSide : THREE.FrontSide, clippingPlanes: shellClipPlanes,
                polygonOffset: epoxyWire, polygonOffsetFactor: 1, polygonOffsetUnits: 1
              });
              const epInnerCol = epColorObj.clone().multiplyScalar(0.58);
              epoxyInnerMatRef = new MatCls({
                color: epInnerCol, emissive: epInnerCol.clone().multiplyScalar(0.10),
                roughness: 0.34, metalness: 0.0, clearcoat: 0.25, clearcoatRoughness: 0.28,
                transparent: epoxyOpacity < 0.99, opacity: Math.min(1, epoxyOpacity * 1.05), depthWrite: epoxyOpacity >= 0.90,
                side: isCutaway ? THREE.DoubleSide : THREE.FrontSide, clippingPlanes: shellClipPlanes,
                polygonOffset: epoxyWire, polygonOffsetFactor: 1, polygonOffsetUnits: 1
              });
            }

            if (shellWire && shellMatRef) { shellMatRef.polygonOffset = true; shellMatRef.polygonOffsetFactor = 1; shellMatRef.polygonOffsetUnits = 1; }
            const ventMat = new THREE.MeshBasicMaterial({ color: 0xfde047, clippingPlanes: shellClipPlanes });

            for (let ni = 0; ni < model.nodes.length; ni++) {
              if (!model.nodeStruts[ni] || model.nodeStruts[ni].length < 2) continue;

              if (isBallMode && typeof ShellGenerator.generateBallHub === 'function') {
                const sh = ShellGenerator.generateBallHub(THREE, model, ni, {
                  wallThickness, epoxyJacket, hubSpherePad
                });
                if (!sh) continue;
                shellResults.push(sh);
                if (showShell && sh.shellGeo) {
                  const shMesh = new THREE.Mesh(sh.shellGeo, shellMatRef);
                  shMesh.name = `NodeShell_${ni}`;
                  shMesh.renderOrder = 4;
                  shMesh.visible = shellOpacity > 0.005;
                  shMesh.raycast = () => {};
                  shellsGroup.add(shMesh);
                  if (shellWire && typeof VisualModes !== 'undefined') {
                    shellsGroup.add(VisualModes.createWireOverlay(THREE, sh.shellGeo, {
                      color: wireColor, opacity: wireOpacity,
                      clippingPlanes: shellClipPlanes, name: `ShellWire_${ni}`, renderOrder: 9
                    }));
                  }
                }
                continue;
              }

              if (isFastShellFirst && typeof ShellGenerator.generateSimpleShellFirstNode === 'function') {
                const sh = ShellGenerator.generateSimpleShellFirstNode(THREE, model, ni, {
                  wallThickness, epoxyJacket, hubFlare: opts.hubFlare, sleeveLen: opts.sleeveLen,
                  sleeveCollar, blendR: opts.blendR, hubBackTuck, hubSpherePad,
                  cutItemsById: cutEnabled ? cutItemsById : null
                });
                if (!sh) continue;
                shellResults.push(sh);
                if (showShell && sh.sleeveGeos && sh.sleeveGeos.length) {
                  for (let si = 0; si < sh.sleeveGeos.length; si++) {
                    const g = sh.sleeveGeos[si];
                    const m = new THREE.Mesh(g, shellMatRef);
                    m.name = `NodeShell_${ni}_${si}`;
                    m.renderOrder = 4;
                    m.visible = shellOpacity > 0.005;
                    m.raycast = () => {};
                    shellsGroup.add(m);
                    if (shellWire && typeof VisualModes !== 'undefined') {
                      shellsGroup.add(VisualModes.createWireOverlay(THREE, g, {
                        color: wireColor, opacity: wireOpacity,
                        clippingPlanes: shellClipPlanes, name: `ShellWire_${ni}_${si}`, renderOrder: 9
                      }));
                    }
                  }
                }
                continue;
              }

              let sh = precomputedShells && precomputedShells.has(ni) ? precomputedShells.get(ni) : null;
              if (!sh) {
                sh = ShellGenerator.generateNodeShell(THREE, model, ni, {
                  wallThickness, epoxyJacket, hubFlare: opts.hubFlare, sleeveLen: opts.sleeveLen,
                  sleeveCollar, blendR: opts.blendR, hubMode, hubMorph, hubBackTuck, hubSpherePad,
                  resolution: shellResolution, cutItemsById: cutEnabled ? cutItemsById : null
                });
              }
              if (!sh) continue;
              shellResults.push(sh);

              if (showEpoxy && sh.epoxyGeo) {
                const epMats = (sh.epoxyGeo.groups && sh.epoxyGeo.groups.length >= 2) ? [epoxyMatRef, epoxyInnerMatRef] : epoxyMatRef;
                const epMesh = new THREE.Mesh(sh.epoxyGeo, epMats);
                epMesh.name = `EpoxyCore_${ni}`;
                epMesh.renderOrder = 2;
                epMesh.visible = epoxyOpacity > 0.005;
                epMesh.raycast = () => {};
                shellsGroup.add(epMesh);
                if (epoxyWire && typeof VisualModes !== 'undefined') {
                  shellsGroup.add(VisualModes.createWireOverlay(THREE, sh.epoxyGeo, {
                    color: '#fbbf24', opacity: Math.min(1, wireOpacity * 0.95),
                    clippingPlanes: shellClipPlanes, name: `EpoxyWire_${ni}`, renderOrder: 7
                  }));
                }
              }

              if (showShell && sh.shellGeo) {
                const shMesh = new THREE.Mesh(sh.shellGeo, shellMatRef);
                shMesh.name = `NodeShell_${ni}`;
                shMesh.renderOrder = 4;
                shMesh.visible = shellOpacity > 0.005;
                shMesh.raycast = () => {};
                shellsGroup.add(shMesh);
                if (shellWire && typeof VisualModes !== 'undefined') {
                  shellsGroup.add(VisualModes.createWireOverlay(THREE, sh.shellGeo, {
                    color: wireColor, opacity: wireOpacity,
                    clippingPlanes: shellClipPlanes, name: `ShellWire_${ni}`, renderOrder: 9
                  }));
                }
                if (showNormals && typeof VisualModes !== 'undefined') {
                  const arrows = VisualModes.createNormalArrows(THREE, sh.shellGeo, {
                    maxArrows: 260, length: 0.009, clippingPlanes: shellClipPlanes, name: `Normals_${ni}`
                  });
                  if (arrows) shellsGroup.add(arrows);
                }
                if (opts.showVents && sh.vents) {
                  const ventGeo = new THREE.TorusGeometry(0.0013, 0.00035, 8, 16);
                  for (const vt of sh.vents) {
                    const vm = new THREE.Mesh(ventGeo, ventMat);
                    vm.position.set(vt.pos.x, vt.pos.y, vt.pos.z);
                    vm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(vt.normal.x, vt.normal.y, vt.normal.z).normalize());
                    vm.renderOrder = 5;
                    vm.visible = shellOpacity > 0.005;
                    vm.raycast = () => {};
                    shellsGroup.add(vm);
                  }
                }
              }
            }
          }

          if (showWireframe) {
            const wireMat = new THREE.LineBasicMaterial({ color: 0x00f2fe });
            for (const s of model.struts) {
              const pA = model.nodes[s.a], pB = model.nodes[s.b];
              wireGroup.add(new THREE.Line(
                new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(pA.x, pA.y, pA.z), new THREE.Vector3(pB.x, pB.y, pB.z)]),
                wireMat
              ));
            }
          }

          const nodeMeshes = [];
          const sphereGeo = new THREE.SphereGeometry(0.011, 16, 12);
          for (let i = 0; i < model.nodes.length; i++) {
            const n = model.nodes[i];
            const valence = model.nodeStruts[i] ? model.nodeStruts[i].length : 0;
            const isJunction = valence >= 2;
            const marker = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({
              color: isJunction ? 0xff4d6d : 0x38bdf8, transparent: true, opacity: isJunction ? 0.85 : 0.5
            }));
            marker.name = `Node_${i}`;
            marker.position.set(n.x, n.y, n.z);
            marker.visible = showNodes && (isJunction || showWireframe);
            marker.userData = { nodeId: i, valence, isJunction };
            nodesGroup.add(marker);
            nodeMeshes.push(marker);
          }

          const spatialCubeGroup = TrussRenderer._buildSpatialCube(THREE, clipCube, cubeOpacity);
          group.add(strutsGroup, shellsGroup, explodeGuidesGroup, ghostGroup, cubeRingsGroup, spatialCubeGroup, nodesGroup, wireGroup);
          for (const cg of [strutsGroup, shellsGroup, explodeGuidesGroup, ghostGroup, cubeRingsGroup, spatialCubeGroup, nodesGroup, wireGroup]) {
            cg.position.y += liftY;
          }

          group.userData.groundOffsetY = liftY;
          group.userData.nodeMeshes = nodeMeshes;
          group.userData.strutMeshes = strutMeshes;
          group.userData.explodeGuideLines = explodeGuideLines;
          group.userData.cubeRingsGroup = cubeRingsGroup;
          group.userData.strutsGroup = strutsGroup;
          group.userData.cutItemsById = cutItemsById;
          group.userData.shellResults = shellResults;
          group.userData.shellCutPlane = shellCutPlane;
          group.userData.shellMat = shellMatRef;
          group.userData.epoxyMat = epoxyMatRef;
          group.userData.epoxyInnerMat = epoxyInnerMatRef;
          group.userData.portMat = null;
          group.userData.shellsGroup = shellsGroup;
          group.userData.model = model;
          group.userData.cutStats = cutStats;
          return group;
        }
  static disposeGroup(group) {
    if (!group) return;
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  static updateShellOpacities(rootGroup, shellOpacity, epoxyOpacity) {
      if (!rootGroup || !rootGroup.userData) return;
      const { shellMat, epoxyMat, portMat, shellsGroup } = rootGroup.userData;
      if (shellMat) {
        shellMat.opacity = shellOpacity;
        shellMat.transparent = shellOpacity < 0.99;
        shellMat.depthWrite = shellOpacity >= 0.98;
        shellMat.needsUpdate = true;
      }
      if (portMat) {
        portMat.opacity = Math.min(1, shellOpacity + 0.28);
        portMat.transparent = shellOpacity < 0.99;
        portMat.needsUpdate = true;
      }
      if (epoxyMat) {
        epoxyMat.opacity = epoxyOpacity;
        epoxyMat.transparent = epoxyOpacity < 0.99;
        epoxyMat.depthWrite = epoxyOpacity >= 0.98;
        epoxyMat.needsUpdate = true;
      }
      if (shellsGroup) {
        shellsGroup.traverse((o) => {
          if (!o.isMesh) return;
          if (o.name.startsWith('EpoxyCore_')) o.visible = epoxyOpacity > 0.005;
          else if (o.name.startsWith('NodeShell_') || o.material === portMat) o.visible = shellOpacity > 0.005;
        });
      }
    }

  static updateShellStyle(rootGroup, opts = {}) {
        if (!rootGroup || !rootGroup.userData) return;
        const { shellMat, epoxyMat, portMat, shellsGroup } = rootGroup.userData;
        if (opts.shellColor && shellMat) {
          shellMat.color.set(opts.shellColor);
          if (shellMat.emissive && shellMat.userData.gemUniforms) {
            shellMat.emissive.set(opts.shellColor);
            shellMat.userData.gemUniforms.uGemColor.value.set(opts.shellColor);
          }
          if (shellMat.userData.glazeUniforms) {
            shellMat.userData.glazeUniforms.uGlazeColor.value.set(opts.shellColor);
          }
          if (portMat) portMat.color.set(opts.shellColor).lerp(new THREE.Color(0xffffff), 0.16);
        }
        if (opts.gemGlow !== undefined && shellMat) {
          if (shellMat.userData.gemUniforms) {
            shellMat.userData.gemUniforms.uGemGlow.value = opts.gemGlow;
            shellMat.emissiveIntensity = 0.22 * opts.gemGlow;
          }
        }
        if (opts.epoxyColor && epoxyMat) {
          epoxyMat.color.set(opts.epoxyColor);
          if (epoxyMat.emissive && epoxyMat.emissiveIntensity > 0) {
            epoxyMat.emissive.set(opts.epoxyColor).multiplyScalar(0.24);
          }
        }
        if (opts.shellOpacity !== undefined && shellMat) {
          const op = opts.shellOpacity;
          shellMat.opacity = op;
          if (shellMat.userData.glazeUniforms) {
            shellMat.userData.glazeUniforms.uBaseAlpha.value = op;
            shellMat.transparent = true;
            shellMat.depthWrite = false;
          } else {
            shellMat.transparent = op < 0.99;
            shellMat.depthWrite = op >= 0.95;
          }
          shellMat.needsUpdate = true;
          if (portMat) {
            portMat.opacity = op;
            portMat.transparent = op < 0.99;
            portMat.depthWrite = op >= 0.95;
            portMat.needsUpdate = true;
          }
        }
        if (opts.epoxyOpacity !== undefined && epoxyMat) {
          const op = opts.epoxyOpacity;
          epoxyMat.opacity = op;
          epoxyMat.transparent = op < 0.99;
          epoxyMat.depthWrite = op >= 0.98;
          epoxyMat.needsUpdate = true;
        }
        if (shellsGroup) {
          shellsGroup.traverse((o) => {
            if (!o.isMesh) return;
            if (o.name.startsWith('EpoxyCore_') && opts.epoxyOpacity !== undefined) {
              o.visible = opts.epoxyOpacity > 0.005;
            } else if ((o.name.startsWith('NodeShell_') || o.material === portMat) && opts.shellOpacity !== undefined) {
              o.visible = opts.shellOpacity > 0.005;
            }
          });
        }
      }

  static _makeShellMaterial(THREE, opts = {}) {
        const finish = opts.shellFinish || 'gem'; // 'candy-dual' | 'gem' | 'gloss' | 'frosted'
        if (finish === 'candy-dual' && typeof CinemaFX !== 'undefined' && CinemaFX.createDoubleLayerCandyMaterials) {
          const pair = CinemaFX.createDoubleLayerCandyMaterials(THREE, {
            shellColor: opts.shellColor || '#d91636',
            shellOpacity: opts.shellOpacity !== undefined ? opts.shellOpacity : 0.56,
            isCutaway: !!opts.isCutaway,
            clippingPlanes: opts.clippingPlanes || []
          });
          pair.epoxyMat.dispose();
          pair.epoxyInnerMat.dispose();
          return pair.shellMat;
        }

        const color = new THREE.Color(opts.shellColor || '#d91636');
        const opacity = opts.shellOpacity !== undefined ? opts.shellOpacity : 0.88;
        const gemGlow = opts.gemGlow !== undefined ? opts.gemGlow : 0.55;
        const isCutaway = !!opts.isCutaway;
        const clipPlanes = opts.clippingPlanes || [];
        const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

        if (finish === 'gem') {
          const mat = new MatCls({
            color: color.clone(),
            emissive: color.clone(),
            emissiveIntensity: 0.20 * gemGlow,
            roughness: 0.045,
            metalness: 0.03,
            clearcoat: 1.0,
            clearcoatRoughness: 0.025,
            ior: 1.56,
            reflectivity: 1.0,
            envMapIntensity: 2.15,
            transparent: opacity < 0.99,
            opacity,
            depthWrite: opacity >= 0.95,
            side: isCutaway ? THREE.DoubleSide : THREE.FrontSide,
            clippingPlanes: clipPlanes
          });

          const gemUniforms = {
            uGemColor: { value: color.clone() },
            uGemGlow: { value: gemGlow }
          };
          mat.userData.gemUniforms = gemUniforms;
          mat.customProgramCacheKey = () => 'nodeshells-gem-v2';
          mat.onBeforeCompile = (shader) => {
            Object.assign(shader.uniforms, gemUniforms);
            shader.fragmentShader = shader.fragmentShader
              .replace('#include <common>', `
                #include <common>
                uniform vec3 uGemColor;
                uniform float uGemGlow;
              `)
              .replace('#include <dithering_fragment>', `
                vec3 gemV = normalize(vViewPosition);
                vec3 gemN = normalize(normal);
                float ndv = abs(dot(gemN, gemV));
                float fresnel = pow(1.0 - ndv, 2.8);
                float coreGlow = pow(ndv, 1.5) * 0.36 * uGemGlow;
                vec3 brightTint = mix(uGemColor, vec3(1.0, 0.97, 0.93), 0.48);
                vec3 rimSpec = vec3(1.0, 0.98, 0.96) * pow(1.0 - ndv, 5.2) * (0.34 * uGemGlow);
                gl_FragColor.rgb += uGemColor * coreGlow + brightTint * fresnel * (0.44 * uGemGlow) + rimSpec;
                gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * (0.68 + 0.56 * uGemColor), fresnel * 0.34);
                #include <dithering_fragment>
              `);
          };
          return mat;
        }

        if (finish === 'frosted') {
          return new MatCls({
            color: color.clone().lerp(new THREE.Color(0xf1f5f9), 0.45),
            roughness: 0.38,
            metalness: 0.02,
            clearcoat: 0.45,
            clearcoatRoughness: 0.32,
            transparent: opacity < 0.99,
            opacity,
            depthWrite: opacity >= 0.98,
            side: isCutaway ? THREE.DoubleSide : THREE.FrontSide,
            clippingPlanes: clipPlanes
          });
        }

        return new MatCls({
          color: color.clone(),
          roughness: 0.16,
          metalness: 0.04,
          clearcoat: 0.95,
          clearcoatRoughness: 0.08,
          transparent: opacity < 0.99,
          opacity,
          depthWrite: opacity >= 0.98,
          side: isCutaway ? THREE.DoubleSide : THREE.FrontSide,
          clippingPlanes: clipPlanes
        });
      }
  static updateExplode(rootGroup, explodeDist = 0) {
      if (!rootGroup || !rootGroup.userData) return false;
      const struts = rootGroup.userData.strutMeshes || [];
      const guideLines = rootGroup.userData.explodeGuideLines || [];
      const cubeRingsGroup = rootGroup.userData.cubeRingsGroup || null;

      let anyExploded = Math.abs(explodeDist) > 0.001;
      for (let i = 0; i < struts.length; i++) {
        const m = struts[i];
        const ud = m.userData;
        if (!ud || !ud.basePos || !ud.explodeDir) continue;
        const d = explodeDist + (ud.strutExplodeOffset || 0);
        if (Math.abs(d) > 0.001) anyExploded = true;
        m.position.set(
          ud.basePos.x + ud.explodeDir.x * d,
          ud.basePos.y + ud.explodeDir.y * d,
          ud.basePos.z + ud.explodeDir.z * d
        );
        const gl = guideLines[i];
        if (gl && gl.geometry) {
          const posAttr = gl.geometry.getAttribute('position');
          if (posAttr && ud.guideOrigin) {
            posAttr.setXYZ(0, ud.guideOrigin.x, ud.guideOrigin.y, ud.guideOrigin.z);
            posAttr.setXYZ(
              1,
              ud.guideOrigin.x + ud.explodeDir.x * d,
              ud.guideOrigin.y + ud.explodeDir.y * d,
              ud.guideOrigin.z + ud.explodeDir.z * d
            );
            posAttr.needsUpdate = true;
            gl.visible = Math.abs(d) > 0.002;
            if (gl.computeLineDistances) gl.computeLineDistances();
          }
        }
      }
      if (cubeRingsGroup) cubeRingsGroup.visible = !anyExploded;
      return anyExploded;
    }
}

globalThis.TrussRenderer = TrussRenderer;
if (typeof module !== 'undefined' && module.exports) module.exports = TrussRenderer;