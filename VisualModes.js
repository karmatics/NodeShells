/**
 * VisualModes — Studio presentation presets, custom CAD/inspection shaders
 * (Zebra curvature bands, Sculptural Clay, Surface Normals, Blueprint, X-Ray Ghost),
 * zero-Z-fight triangle wireframe overlays, analytical normal-vector hedgehog arrows,
 * and backdrop themes for NodeShells.
 */
class VisualModes {

  static PRESETS = {
        candy: {
          id: 'candy',
          label: '🍬 Candy',
          title: 'Non-glowy double-layer gloss: translucent mirror-clearcoat candy glaze over glossy inner epoxy core',
          backdrop: 'obsidian',
          shellShading: 'candy-dual',
          woodShading: 'wood',
          shellWire: false,
          epoxyWire: false,
          woodWire: false,
          showEdges: false,
          showShell: true,
          showEpoxy: true,
          showStruts: true,
          shellOpacity: 0.56,
          epoxyOpacity: 1.0,
          xray: false,
          showNormals: false,
          showGrid: true,
          explodeMm: 0
        },
        gem: {
          id: 'gem',
          label: '💎 Gem',
          title: 'Glowing ruby gem shells over warm walnut timber',
          backdrop: 'obsidian',
          shellShading: 'gem',
          woodShading: 'wood',
          shellWire: false,
          epoxyWire: false,
          woodWire: false,
          showEdges: false,
          showShell: true,
          showEpoxy: false,
          showStruts: true,
          shellOpacity: 0.88,
          epoxyOpacity: 0.85,
          xray: false,
          showNormals: false,
          showGrid: true,
          explodeMm: 0
        },
        amberblue: {
          id: 'amberblue',
          label: '💠 Glow X-Ray',
          title: 'Translucent cyan-blue shell glowing over warm amber-yellow epoxy core',
          backdrop: 'obsidian',
          shellShading: 'xray-glass',
          woodShading: 'wood',
          shellWire: false,
          epoxyWire: false,
          woodWire: false,
          showEdges: false,
          showShell: true,
          showEpoxy: true,
          showStruts: true,
          shellOpacity: 0.42,
          epoxyOpacity: 0.96,
          xray: false,
          showNormals: false,
          showGrid: true,
          explodeMm: 0
        },
        blueprint: {
          id: 'blueprint',
          label: '📐 Blueprint',
          title: 'Engineering blueprint with crisp crease lines and shell triangle mesh',
          backdrop: 'blueprint',
          shellShading: 'blueprint',
          woodShading: 'blueprint',
          shellWire: true,
          epoxyWire: false,
          woodWire: false,
          wireColor: '#7dd3fc',
          wireOpacity: 0.52,
          showEdges: true,
          showShell: true,
          showEpoxy: false,
          showStruts: true,
          shellOpacity: 0.42,
          xray: false,
          showNormals: false,
          showGrid: true,
          explodeMm: 0
        },
        wireframe: {
          id: 'wireframe',
          label: '🕸️ Wire',
          title: 'Pure triangle wireframe showing shells, hollow epoxy sockets & wood facets',
          backdrop: 'obsidian',
          shellShading: 'ghost',
          woodShading: 'ghost',
          shellWire: true,
          epoxyWire: true,
          woodWire: true,
          wireColor: '#38bdf8',
          wireOpacity: 0.78,
          showEdges: true,
          showShell: true,
          showEpoxy: true,
          showStruts: true,
          shellOpacity: 0.14,
          epoxyOpacity: 0.18,
          xray: true,
          showNormals: false,
          showGrid: true,
          explodeMm: 0
        },
        clay: {
          id: 'clay',
          label: '🏺 Clay',
          title: 'Sculptural matte porcelain/terracotta maquette on bright gallery backdrop',
          backdrop: 'gallery',
          shellShading: 'clay-terracotta',
          woodShading: 'clay-plaster',
          shellWire: false,
          epoxyWire: false,
          woodWire: false,
          showEdges: false,
          showShell: true,
          showEpoxy: false,
          showStruts: true,
          shellOpacity: 1.0,
          xray: false,
          showNormals: false,
          showGrid: false,
          explodeMm: 0
        },
        exploded: {
          id: 'exploded',
          label: '💥 Explode',
          title: 'Exploded assembly view exposing hollow rectangular epoxy cavities',
          backdrop: 'obsidian',
          shellShading: 'candy-dual',
          woodShading: 'wood',
          shellWire: false,
          epoxyWire: false,
          woodWire: false,
          showEdges: true,
          showShell: true,
          showEpoxy: true,
          showStruts: true,
          shellOpacity: 0.44,
          epoxyOpacity: 0.96,
          xray: false,
          showNormals: false,
          showGrid: true,
          explodeMm: 52
        }
      };
  static BACKDROPS = {
    obsidian: {
      label: 'Obsidian Studio',
      bgHex: 0x090d14,
      cssBg: 'radial-gradient(circle at 50% 24%, #182235 0%, #070a10 78%)',
      gridMain: 0x00d8e6,
      gridSub: 0x1e293b
    },
    charcoal: {
      label: 'Charcoal Stage',
      bgHex: 0x181c24,
      cssBg: 'radial-gradient(circle at 50% 25%, #272d38 0%, #11141a 80%)',
      gridMain: 0x64748b,
      gridSub: 0x2a3140
    },
    blueprint: {
      label: 'CAD Blueprint',
      bgHex: 0x0b2545,
      cssBg: 'radial-gradient(circle at 50% 35%, #134074 0%, #081a30 85%)',
      gridMain: 0x7dd3fc,
      gridSub: 0x1d4e89
    },
    gallery: {
      label: 'Gallery White',
      bgHex: 0xe6e8ec,
      cssBg: 'radial-gradient(circle at 50% 20%, #f8f9fb 0%, #d8dce3 88%)',
      gridMain: 0x94a3b8,
      gridSub: 0xcbd5e1
    }
  };

  static applyBackdrop(threeApp, gridHelper, backdropId, showGrid = true) {
    if (!threeApp || !threeApp.scene) return;
    const THREE = threeApp.THREE;
    const cfg = VisualModes.BACKDROPS[backdropId] || VisualModes.BACKDROPS.obsidian;
    threeApp.scene.background = new THREE.Color(cfg.bgHex);
    if (threeApp.scene.fog) {
      threeApp.scene.fog.color.setHex(cfg.bgHex);
    }
    if (gridHelper) {
      gridHelper.visible = !!showGrid;
      if (gridHelper.material) {
        // Recreate colors cleanly on GridHelper vertex color buffer if present
        const colAttr = gridHelper.geometry && gridHelper.geometry.getAttribute('color');
        if (colAttr) {
          const cMain = new THREE.Color(cfg.gridMain);
          const cSub = new THREE.Color(cfg.gridSub);
          const count = colAttr.count;
          for (let i = 0; i < count; i += 2) {
            // Center lines in Three.js GridHelper sit near mid-index
            const isCenter = Math.abs(i - count * 0.5) < 4 || Math.abs(i - count * 0.25) < 2 || Math.abs(i - count * 0.75) < 2;
            const c = isCenter ? cMain : cSub;
            colAttr.setXYZ(i, c.r, c.g, c.b);
            colAttr.setXYZ(i + 1, c.r, c.g, c.b);
          }
          colAttr.needsUpdate = true;
        }
      }
    }
  }

  static makeShellMaterial(THREE, shading, opts = {}) {
      if (!shading || shading === 'gem' || shading === 'gloss' || shading === 'frosted') return null;
      if (shading === 'candy-dual' && typeof CinemaFX !== 'undefined' && CinemaFX.createDoubleLayerCandyMaterials) {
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

      const opacity = opts.shellOpacity !== undefined ? opts.shellOpacity : 1.0;
      const isCutaway = !!opts.isCutaway;
      const clipPlanes = opts.clippingPlanes || [];
      const zebraFreq = opts.zebraFreq !== undefined ? opts.zebraFreq : 16;
      const side = isCutaway ? THREE.DoubleSide : THREE.FrontSide;
      const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

      if (shading === 'normal') {
        return new THREE.MeshNormalMaterial({
          flatShading: false,
          transparent: opacity < 0.99,
          opacity,
          depthWrite: opacity >= 0.95,
          side,
          clippingPlanes: clipPlanes,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1
        });
      }

      if (shading === 'zebra') {
        const mat = new MatCls({
          color: 0xffffff,
          roughness: 0.08,
          metalness: 0.15,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
          transparent: opacity < 0.99,
          opacity,
          depthWrite: opacity >= 0.95,
          side,
          clippingPlanes: clipPlanes,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1
        });
        const zUniforms = { uZebraFreq: { value: Number(zebraFreq) } };
        mat.userData.zebraUniforms = zUniforms;
        mat.customProgramCacheKey = () => 'nodeshells-zebra-v1';
        mat.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, zUniforms);
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `
              #include <common>
              uniform float uZebraFreq;
            `)
            .replace('#include <dithering_fragment>', `
              vec3 zV = normalize(vViewPosition);
              vec3 zN = normalize(normal);
              vec3 zR = reflect(-zV, zN);
              float phase = (zR.y + zR.x * 0.22 + zR.z * 0.08) * uZebraFreq;
              float sVal = sin(phase);
              float band = smoothstep(-0.14, 0.14, sVal);
              vec3 darkBand = vec3(0.06, 0.08, 0.12);
              vec3 brightBand = vec3(0.98, 0.96, 0.91);
              float fres = pow(1.0 - abs(dot(zN, zV)), 2.8);
              vec3 zCol = mix(darkBand, brightBand, band);
              zCol += vec3(0.30, 0.62, 0.95) * fres * 0.32;
              gl_FragColor.rgb = zCol;
              #include <dithering_fragment>
            `);
        };
        return mat;
      }

      if (shading === 'clay-terracotta') {
        return new MatCls({
          color: 0xc96b4b,
          roughness: 0.78,
          metalness: 0.0,
          clearcoat: 0.06,
          clearcoatRoughness: 0.75,
          transparent: opacity < 0.99,
          opacity,
          depthWrite: opacity >= 0.95,
          side,
          clippingPlanes: clipPlanes,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1
        });
      }

      if (shading === 'blueprint') {
        return new MatCls({
          color: 0x1d4ed8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.18,
          roughness: 0.45,
          metalness: 0.05,
          transparent: true,
          opacity: Math.min(0.92, opacity),
          depthWrite: false,
          side,
          clippingPlanes: clipPlanes,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1
        });
      }

      if (shading === 'xray-glass') {
        const mat = new MatCls({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.15,
          roughness: 0.08,
          metalness: 0.0,
          clearcoat: 0.9,
          transparent: true,
          opacity: Math.min(0.85, opacity),
          depthWrite: false,
          side: THREE.DoubleSide,
          clippingPlanes: clipPlanes
        });
        mat.customProgramCacheKey = () => 'nodeshells-xray-glass-v1';
        mat.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <dithering_fragment>', `
              vec3 xV = normalize(vViewPosition);
              vec3 xN = normalize(normal);
              float ndv = abs(dot(xN, xV));
              float fres = pow(1.0 - ndv, 2.0);
              gl_FragColor.rgb = mix(vec3(0.04, 0.36, 0.56), vec3(0.55, 0.95, 1.0), fres);
              gl_FragColor.a = clamp(0.08 + fres * 0.78, 0.06, 0.92);
              #include <dithering_fragment>
            `);
        };
        return mat;
      }

      if (shading === 'ghost') {
        return new THREE.MeshBasicMaterial({
          color: 0x0b1727,
          transparent: true,
          opacity: Math.min(0.45, opacity),
          depthWrite: false,
          side,
          clippingPlanes: clipPlanes,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1
        });
      }

      return null;
    }
  /**
   * Builds override material for wood struts in non-default visual modes (null = standard WoodMaterial3D).
   */
  static makeWoodMaterial(THREE, shading, opts = {}) {
    if (!shading || shading === 'wood') return null;
    if (shading === 'normal-flat') {
      return new THREE.MeshNormalMaterial({
        flatShading: true,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
    }
    if (shading === 'clay-plaster') {
      const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      return new MatCls({
        color: 0xe6e1d8,
        roughness: 0.86,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
    }
    if (shading === 'blueprint') {
      return new THREE.MeshStandardMaterial({
        color: 0x16325b,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.14,
        roughness: 0.75,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
    }
    if (shading === 'ghost') {
      return new THREE.MeshBasicMaterial({
        color: 0x172554,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });
    }
    return null;
  }

  /**
   * Creates a crisp triangle-mesh wireframe overlay reusing the target mesh's BufferGeometry (zero extra vertex buffers!).
   */
  static createWireOverlay(THREE, geometry, opts = {}) {
    const color = opts.color || '#38bdf8';
    const opacity = opts.opacity !== undefined ? opts.opacity : 0.55;
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      wireframe: true,
      transparent: true,
      opacity,
      depthWrite: false,
      clippingPlanes: opts.clippingPlanes || []
    });
    const m = new THREE.Mesh(geometry, mat);
    m.name = opts.name || 'WireOverlay';
    m.renderOrder = opts.renderOrder !== undefined ? opts.renderOrder : 8;
    m.raycast = () => {};
    return m;
  }

  /**
   * Creates a single batched LineSegments showing sampled analytical normal vectors radiating from a geometry.
   */
  static createNormalArrows(THREE, geometry, opts = {}) {
    const pos = geometry.getAttribute('position');
    const nrm = geometry.getAttribute('normal');
    if (!pos || !nrm) return null;
    const maxArrows = opts.maxArrows || 320;
    const len = opts.length !== undefined ? opts.length : 0.008;
    const stride = Math.max(1, Math.floor(pos.count / maxArrows));
    const pts = [];
    const cols = [];
    const cBase = new THREE.Color(opts.baseColor || 0x00f2fe);
    const cTip = new THREE.Color(opts.tipColor || 0xf472b6);

    for (let i = 0; i < pos.count; i += stride) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      const nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i);
      if (nx * nx + ny * ny + nz * nz < 0.01) continue;
      pts.push(px, py, pz, px + nx * len, py + ny * len, pz + nz * len);
      cols.push(cBase.r, cBase.g, cBase.b, cTip.r, cTip.g, cTip.b);
    }

    if (!pts.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      clippingPlanes: opts.clippingPlanes || []
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.name = opts.name || 'NormalArrows';
    lines.renderOrder = 10;
    lines.raycast = () => {};
    return lines;
  }

  static computeMeshTopology(rootGroup) {
      let shellTris = 0, shellVerts = 0;
      let epoxyOuterTris = 0, epoxyInnerTris = 0;
      let woodTris = 0, woodVerts = 0;

      if (rootGroup && rootGroup.userData) {
        const shells = rootGroup.userData.shellResults || [];
        for (const sh of shells) {
          if (sh.shellGeo) {
            const p = sh.shellGeo.getAttribute('position');
            const idx = sh.shellGeo.getIndex();
            if (idx) { shellTris += idx.count / 3; if (p) shellVerts += p.count; }
            else if (p) { shellVerts += p.count; shellTris += p.count / 3; }
          } else if (sh.sleeveGeos && sh.sleeveGeos.length) {
            for (const g of sh.sleeveGeos) {
              const p = g.getAttribute('position');
              const idx = g.getIndex();
              if (idx) { shellTris += idx.count / 3; if (p) shellVerts += p.count; }
              else if (p) { shellVerts += p.count; shellTris += p.count / 3; }
            }
          }
          if (sh.metrics) {
            epoxyOuterTris += sh.metrics.epoxyOuterTris || 0;
            epoxyInnerTris += sh.metrics.epoxyInnerTris || 0;
          }
        }
        const struts = rootGroup.userData.strutMeshes || [];
        for (const sm of struts) {
          const g = sm.geometry;
          if (!g) continue;
          const idx = g.getIndex();
          const p = g.getAttribute('position');
          if (idx) woodTris += idx.count / 3;
          else if (p) woodTris += p.count / 3;
          if (p) woodVerts += p.count;
        }
      }

      return {
        shellTris: Math.round(shellTris),
        shellVerts: Math.round(shellVerts),
        epoxyOuterTris: Math.round(epoxyOuterTris),
        epoxyInnerTris: Math.round(epoxyInnerTris),
        woodTris: Math.round(woodTris),
        woodVerts: Math.round(woodVerts),
        totalTris: Math.round(shellTris + epoxyOuterTris + epoxyInnerTris + woodTris)
      };
    }
}

globalThis.VisualModes = VisualModes;
if (typeof module !== 'undefined' && module.exports) module.exports = VisualModes;