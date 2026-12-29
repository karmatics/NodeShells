/**
 * WoodMaterial3D — 3D object-space procedural wood shader ported from Piano3D KeyboardCase3D.
 * Produces continuous face grain along local Z, slanted scarf grain on compound bevel cuts,
 * and darker rough cross-cut end grain with zero UV seams and live lightness adjustment.
 */
class WoodMaterial3D {
  static PRESETS = {
    walnut: {
      label: 'Classic Walnut',
      lightColor: '#6d3512',
      darkColor: '#3a1e0d',
      poreColor: '#2d150a',
      ringScale: 10.75,
      ringSharpness: 0.41,
      warp: 0.14,
      grainContrast: 0.72,
      poreAmount: 0.82,
      endDarken: 0.48,
      endRough: 0.92,
      baseRough: 0.32,
      clearcoat: 0.55,
      clearcoatRoughness: 0.34,
      defaultLightness: 1.15
    },
    oak: {
      label: 'Warm Oak',
      lightColor: '#a67642',
      darkColor: '#6b4520',
      poreColor: '#4c2f14',
      ringScale: 11.5,
      ringSharpness: 0.36,
      warp: 0.16,
      grainContrast: 0.65,
      poreAmount: 0.76,
      endDarken: 0.40,
      endRough: 0.90,
      baseRough: 0.38,
      clearcoat: 0.35,
      clearcoatRoughness: 0.42,
      defaultLightness: 1.05
    },
    pine: {
      label: 'Shop Pine / Fir',
      lightColor: '#d9b583',
      darkColor: '#a97b46',
      poreColor: '#8d6234',
      ringScale: 9.2,
      ringSharpness: 0.32,
      warp: 0.12,
      grainContrast: 0.58,
      poreAmount: 0.42,
      endDarken: 0.32,
      endRough: 0.88,
      baseRough: 0.52,
      clearcoat: 0.14,
      clearcoatRoughness: 0.55,
      defaultLightness: 1.0
    },
    mixed: {
      label: 'Mixed Lumber (Per Profile)',
      lightColor: '#7a4018',
      darkColor: '#42220f',
      poreColor: '#31180b',
      ringScale: 10.5,
      ringSharpness: 0.40,
      warp: 0.14,
      grainContrast: 0.68,
      poreAmount: 0.72,
      endDarken: 0.44,
      endRough: 0.90,
      baseRough: 0.38,
      clearcoat: 0.38,
      clearcoatRoughness: 0.40,
      defaultLightness: 1.1
    }
  };

  static PROFILE_TONES = {
    '2x2':  { lightColor: '#6d3512', darkColor: '#3a1e0d', poreColor: '#2b1409', lightnessMul: 0.96 }, // Walnut
    '1x3':  { lightColor: '#b3814a', darkColor: '#754d24', poreColor: '#563618', lightnessMul: 1.04 }, // Oak
    '1x2':  { lightColor: '#955a2c', darkColor: '#5c3416', poreColor: '#43240e', lightnessMul: 1.00 }, // Cherry/Cedar
    'lath': { lightColor: '#d8b684', darkColor: '#a87d4a', poreColor: '#896134', lightnessMul: 1.06 }  // Birch/Pine
  };

  /**
   * Creates a 3D procedural wood material whose grain runs along `grainAxis` ('z' for local struts).
   */
  static create(THREE, opts = {}) {
    const presetKey = opts.preset || 'walnut';
    const base = WoodMaterial3D.PRESETS[presetKey] || WoodMaterial3D.PRESETS.walnut;
    const p = Object.assign({}, base);

    let profileLightMul = 1.0;
    if (presetKey === 'mixed' && opts.profileId && WoodMaterial3D.PROFILE_TONES[opts.profileId]) {
      const tone = WoodMaterial3D.PROFILE_TONES[opts.profileId];
      p.lightColor = tone.lightColor;
      p.darkColor = tone.darkColor;
      p.poreColor = tone.poreColor;
      profileLightMul = tone.lightnessMul || 1.0;
    }

    const grainAxis = opts.grainAxis || 'z';
    const scaleRef = opts.scaleRef !== undefined ? opts.scaleRef : 0.12;
    const boardSeed = opts.boardSeed || [0, 0, 0];
    const lightness = (opts.lightness !== undefined ? opts.lightness : base.defaultLightness) * profileLightMul;
    const xray = !!opts.xray;
    const tintCut = !!opts.tintCut;

    const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const matOpts = {
      name: opts.name || `Wood3D_${presetKey}_${grainAxis}`,
      color: 0xffffff,
      roughness: Number(p.baseRough),
      metalness: 0.02,
      envMapIntensity: 1.15,
      transparent: xray,
      opacity: xray ? (tintCut ? 0.65 : 0.42) : 1.0,
      depthWrite: !xray,
      side: xray ? THREE.DoubleSide : THREE.FrontSide
    };
    if (THREE.MeshPhysicalMaterial) {
      matOpts.clearcoat = xray ? 0.15 : Number(p.clearcoat);
      matOpts.clearcoatRoughness = Number(p.clearcoatRoughness);
    }
    const mat = new MatClass(matOpts);

    const axisVec = grainAxis === 'z'
      ? new THREE.Vector3(0, 0, 1)
      : (grainAxis === 'y' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0));

    // Per-board subtle natural tone variation (+/- 7%)
    const seedTone = 0.93 + (((Math.sin(boardSeed[0] * 12.9898 + boardSeed[1] * 78.233) * 43758.5453) % 1 + 1) % 1) * 0.14;

    const uniforms = {
      uWoodAxis: { value: axisVec },
      uWoodInvScale: { value: 1.0 / Math.max(0.01, scaleRef) },
      uWoodOffset: { value: new THREE.Vector3(boardSeed[0] || 0, boardSeed[1] || 0, boardSeed[2] || 0) },
      uWoodLight: { value: new THREE.Color(p.lightColor) },
      uWoodDark: { value: new THREE.Color(p.darkColor) },
      uWoodPoreColor: { value: new THREE.Color(p.poreColor) },
      uWoodRingScale: { value: Number(p.ringScale) },
      uWoodRingSharpness: { value: Number(p.ringSharpness) },
      uWoodWarp: { value: Number(p.warp) },
      uWoodContrast: { value: Number(p.grainContrast) },
      uWoodPoreAmount: { value: Number(p.poreAmount) },
      uWoodEndDarken: { value: Number(p.endDarken) },
      uWoodEndRough: { value: Number(p.endRough) },
      uWoodBaseRough: { value: Number(p.baseRough) },
      uWoodLightness: { value: Number(lightness) * seedTone },
      uWoodCutTint: { value: tintCut ? 0.42 : 0.0 }
    };

    mat.userData.woodUniforms = uniforms;
    mat.userData.woodSeedTone = seedTone;
    mat.userData.profileLightMul = profileLightMul;

    mat.customProgramCacheKey = () => 'nodeshells-wood-3d-v1';
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);

      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `
          #include <common>
          varying vec3 vWoodPos;
          varying vec3 vWoodNormal;
        `)
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vWoodPos = position;
          vWoodNormal = normal;
        `);

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          varying vec3 vWoodPos;
          varying vec3 vWoodNormal;
          uniform vec3 uWoodAxis;
          uniform float uWoodInvScale;
          uniform vec3 uWoodOffset;
          uniform vec3 uWoodLight;
          uniform vec3 uWoodDark;
          uniform vec3 uWoodPoreColor;
          uniform float uWoodRingScale;
          uniform float uWoodRingSharpness;
          uniform float uWoodWarp;
          uniform float uWoodContrast;
          uniform float uWoodPoreAmount;
          uniform float uWoodEndDarken;
          uniform float uWoodEndRough;
          uniform float uWoodBaseRough;
          uniform float uWoodLightness;
          uniform float uWoodCutTint;

          float woodHash31(vec3 p) {
            p = fract(p * 0.1031);
            p += dot(p, p.yzx + 33.33);
            return fract((p.x + p.y) * p.z);
          }

          float woodNoise3(vec3 p) {
            vec3 i = floor(p);
            vec3 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float n000 = woodHash31(i + vec3(0.0, 0.0, 0.0));
            float n100 = woodHash31(i + vec3(1.0, 0.0, 0.0));
            float n010 = woodHash31(i + vec3(0.0, 1.0, 0.0));
            float n110 = woodHash31(i + vec3(1.0, 1.0, 0.0));
            float n001 = woodHash31(i + vec3(0.0, 0.0, 1.0));
            float n101 = woodHash31(i + vec3(1.0, 0.0, 1.0));
            float n011 = woodHash31(i + vec3(0.0, 1.0, 1.0));
            float n111 = woodHash31(i + vec3(1.0, 1.0, 1.0));
            float nx00 = mix(n000, n100, f.x);
            float nx10 = mix(n010, n110, f.x);
            float nx01 = mix(n001, n101, f.x);
            float nx11 = mix(n011, n111, f.x);
            float nxy0 = mix(nx00, nx10, f.y);
            float nxy1 = mix(nx01, nx11, f.y);
            return mix(nxy0, nxy1, f.z);
          }

          float woodFbm(vec3 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * woodNoise3(p);
              p = p * 2.03 + vec3(13.7, 7.1, 19.3);
              a *= 0.5;
            }
            return v;
          }
        `)
        .replace('#include <color_fragment>', `
          #include <color_fragment>
          vec3 wn = normalize(vWoodNormal);
          float absDot = abs(dot(wn, normalize(uWoodAxis)));
          float woodEndFactor = smoothstep(0.32, 0.90, absDot);

          vec3 sp = vWoodPos * uWoodInvScale + uWoodOffset;
          vec3 lVec;
          if (uWoodAxis.z > 0.5) {
            lVec = vec3(sp.x, sp.y, sp.z);
          } else if (uWoodAxis.y > 0.5) {
            lVec = vec3(sp.x, sp.z, sp.y);
          } else {
            lVec = vec3(sp.z, sp.y, sp.x);
          }

          vec2 pithOffset = vec2(0.35, -0.45);
          vec2 crossPos = lVec.xy - pithOffset;
          float radialDist = length(crossPos);

          float warpField = (woodFbm(vec3(lVec.xy * 2.2, lVec.z * 0.42)) - 0.5) * uWoodWarp;
          float microIrreg = (woodNoise3(vec3(lVec.xy * 7.5, lVec.z * 1.4)) - 0.5) * 0.055;

          float ringPhase = fract((radialDist + warpField + microIrreg) * uWoodRingScale);
          float sharp = clamp(uWoodRingSharpness, 0.04, 0.75);
          float woodRing = smoothstep(0.0, 0.08, ringPhase) * (1.0 - smoothstep(0.08, 0.08 + sharp, ringPhase));
          float subRing = 0.25 * smoothstep(0.42, 0.55, ringPhase) * (1.0 - smoothstep(0.55, 0.74, ringPhase));
          float ringTone = clamp((woodRing + subRing) * uWoodContrast, 0.0, 1.0);

          float plankShade = 0.88 + 0.24 * woodFbm(vec3(lVec.xy * 1.4, lVec.z * 0.16));

          float facePoreNoise = woodNoise3(vec3(lVec.xy * 75.0, lVec.z * 5.2));
          float facePore = smoothstep(0.70, 0.90, facePoreNoise);
          float endPoreNoise = woodNoise3(vec3(lVec.xy * 95.0, lVec.z * 95.0));
          float endPore = smoothstep(0.64, 0.86, endPoreNoise);

          float rayAngle = atan(crossPos.y, crossPos.x);
          float rays = smoothstep(0.76, 0.95, woodNoise3(vec3(rayAngle * 36.0, radialDist * 6.0, lVec.z * 12.0))) * 0.22;

          float woodPore = mix(facePore, max(endPore, rays), woodEndFactor) * uWoodPoreAmount;

          vec3 woodCol = mix(uWoodLight, uWoodDark, ringTone) * plankShade;
          woodCol = mix(woodCol, uWoodPoreColor, clamp(woodPore, 0.0, 0.92));

          // Warm lightness lift: scales & softly lifts dark walnut into honey/oak/pine tones
          float lMul = max(0.25, uWoodLightness);
          woodCol *= lMul;
          if (lMul > 1.0) {
            float lift = clamp((lMul - 1.0) * 0.16, 0.0, 0.35);
            woodCol = mix(woodCol, vec3(0.95, 0.84, 0.68), lift);
          }

          woodCol *= mix(1.0, 1.0 - uWoodEndDarken, woodEndFactor);
          if (uWoodCutTint > 0.01) {
            woodCol = mix(woodCol, vec3(0.98, 0.48, 0.26), uWoodCutTint);
          }
          diffuseColor.rgb = clamp(woodCol, 0.0, 1.0);
        `)
        .replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          roughnessFactor = clamp(mix(uWoodBaseRough, uWoodEndRough, woodEndFactor) + woodPore * 0.26 + woodRing * 0.05, 0.06, 0.95);
        `);
    };

    return mat;
  }

  /**
   * Live 60fps uniform update across all wood meshes in `rootGroup` (no geometry rebuild).
   */
  static updateLightness(rootGroup, lightness) {
    if (!rootGroup) return;
    rootGroup.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && m.userData && m.userData.woodUniforms) {
          const seedTone = m.userData.woodSeedTone || 1.0;
          const profMul = m.userData.profileLightMul || 1.0;
          m.userData.woodUniforms.uWoodLightness.value = Number(lightness) * seedTone * profMul;
        }
      }
    });
  }
}

globalThis.WoodMaterial3D = WoodMaterial3D;
if (typeof module !== 'undefined' && module.exports) module.exports = WoodMaterial3D;