/**
 * CinemaFX — Lickable Sugar-Rush / Blown-Glass Candy-Gel Subsurface Shader
 * with Dual Analytical Studio Softbox Specular Ribbons, Frosted PETG, Matte Obsidian,
 * Swirling 3D Plasma Flame Shader, Studio Cinema Light Rig, and Strut-Avoiding
 * Coherent Camera Choreography for NodeShells.
 */
class CinemaFX {
  // Rich, lickable blown-glass / Sugar-Rush jewel colors (no muddy yellow!)
  static CANDY_PALETTE = [
    { id: 'ruby',      label: 'Cherry Ruby',    hex: '#e11d48', glow: 0.86 },
    { id: 'tangerine', label: 'Blood Orange',   hex: '#f94d16', glow: 0.88 },
    { id: 'mint',      label: 'Apple Emerald',  hex: '#10b981', glow: 0.84 },
    { id: 'bondi',     label: 'Bondi Cyan',     hex: '#06b6d4', glow: 0.90 },
    { id: 'cobalt',    label: 'Sapphire Blue',  hex: '#2563eb', glow: 0.86 },
    { id: 'grape',     label: 'Amethyst Grape', hex: '#9333ea', glow: 0.88 }
  ];

  static sampleCandyColor(THREE, t) {
    const pal = CinemaFX.CANDY_PALETTE;
    const u = ((t % 1) + 1) % 1;
    const scaled = u * pal.length;
    const i0 = Math.floor(scaled) % pal.length;
    const i1 = (i0 + 1) % pal.length;
    const f = scaled - Math.floor(scaled);
    const s = f * f * (3 - 2 * f);
    const c0 = new THREE.Color(pal[i0].hex);
    const c1 = new THREE.Color(pal[i1].hex);
    return c0.lerp(c1, s);
  }

  /**
   * Lickable Blown-Glass / Sugar-Rush Candy-Gel material with smooth live morphing between:
   *   - Lickable Candy Gem (matteMix = 0, frostedMix = 0, clearGlass = 0)
   *   - Frosted Translucent PETG (frostedMix = 1)
   *   - Matte Stealth Obsidian (matteMix = 1)
   *   - Crystal-Clear Glass Envelope (clearGlass = 1)
   */
  static createCandyGelMaterial(THREE, opts = {}) {
    const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const col = opts.color ? new THREE.Color(opts.color) : new THREE.Color('#e11d48');
    const opacity = opts.opacity !== undefined ? opts.opacity : 0.82;
    const glow = opts.glow !== undefined ? opts.glow : 0.86;
    const matteMix = opts.matteMix !== undefined ? opts.matteMix : 0.0;
    const frostedMix = opts.frostedMix !== undefined ? opts.frostedMix : 0.0;
    const clearGlass = opts.clearGlass !== undefined ? opts.clearGlass : 0.0;
    const clipPlanes = opts.clippingPlanes || [];

    const effRough = Math.min(0.88, 0.025 + matteMix * 0.72 + frostedMix * 0.34);
    const effCoat = Math.max(0.06, 1.0 - matteMix * 0.90 - frostedMix * 0.52);

    const mat = new MatCls({
      color: col.clone(),
      emissive: col.clone(),
      emissiveIntensity: 0.24 * glow * (1 - matteMix) * (1 - clearGlass) * (1 - frostedMix * 0.45),
      roughness: effRough,
      metalness: 0.02 + matteMix * 0.08,
      clearcoat: effCoat,
      clearcoatRoughness: 0.012 + matteMix * 0.46 + frostedMix * 0.28,
      ior: 1.64,
      reflectivity: 1.0,
      envMapIntensity: 2.55 - matteMix * 1.5 - frostedMix * 0.8,
      transparent: opacity < 0.99 || clearGlass > 0.05,
      opacity,
      depthWrite: opacity >= 0.94 && clearGlass < 0.1,
      side: opts.isCutaway ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clipPlanes
    });

    const uniforms = {
      uCandyColor: { value: col.clone() },
      uCandyGlow: { value: glow },
      uMatteMix: { value: matteMix },
      uFrostedMix: { value: frostedMix },
      uClearGlass: { value: clearGlass }
    };
    mat.userData.candyUniforms = uniforms;
    mat.customProgramCacheKey = () => 'nodeshells-candy-gel-v3';

    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          uniform vec3 uCandyColor;
          uniform float uCandyGlow;
          uniform float uMatteMix;
          uniform float uFrostedMix;
          uniform float uClearGlass;
        `)
        .replace('#include <dithering_fragment>', `
          vec3 cgV = normalize(vViewPosition);
          vec3 cgN = normalize(normal);
          float ndv = abs(dot(cgN, cgV));
          float fres = pow(1.0 - ndv, 2.35);
          float glossMask = (1.0 - clamp(uMatteMix, 0.0, 1.0)) * (1.0 - clamp(uFrostedMix * 0.78, 0.0, 0.85));
          float candyAmt = (1.0 - clamp(uMatteMix, 0.0, 1.0)) * (1.0 - clamp(uClearGlass, 0.0, 1.0));

          // 1. Juicy Beer-Lambert candy subsurface depth (bright syrupy core + rich saturated jewel edge)
          float innerScatter = pow(ndv, 1.15) * 0.50 * uCandyGlow * (1.0 - uFrostedMix * 0.35);
          vec3 syrupyTint = mix(uCandyColor, vec3(1.0, 0.96, 0.95), 0.58);
          vec3 gelRim = syrupyTint * fres * (0.62 * uCandyGlow);

          // 2. Dual Analytical Studio Softbox Specular Ribbons (makes curved sleeves & fillets look wet & lickable!)
          vec3 cgR = reflect(-cgV, cgN);
          vec3 keyLightDir = normalize(vec3(0.45, 0.78, 0.44));
          vec3 rimLightDir = normalize(vec3(-0.68, 0.36, 0.64));
          vec3 underBounceDir = normalize(vec3(0.18, -0.76, 0.62));
          float ribbon1 = smoothstep(0.84, 0.985, dot(cgR, keyLightDir));
          float ribbon2 = smoothstep(0.80, 0.975, dot(cgR, rimLightDir));
          float underGlint = pow(max(0.0, dot(cgR, underBounceDir)), 10.0) * 0.28;
          vec3 wetSpecular = (vec3(1.0, 0.985, 0.97) * ribbon1 * 0.88
                            + mix(vec3(0.92, 0.97, 1.0), syrupyTint, 0.35) * ribbon2 * 0.52
                            + syrupyTint * underGlint) * glossMask * (0.55 + 0.45 * uCandyGlow);
          vec3 wetGrazing = vec3(1.0, 0.99, 0.98) * pow(1.0 - ndv, 5.2) * (0.55 * uCandyGlow) * glossMask;

          // 3. Soft frosted PETG milky scatter
          vec3 frostGlow = mix(uCandyColor, vec3(0.92, 0.95, 1.0), 0.62) * (0.20 + 0.32 * fres) * clamp(uFrostedMix, 0.0, 1.0);

          // 4. Soft stealth rim when in matte obsidian mode
          vec3 stealthRim = vec3(0.55, 0.66, 0.82) * pow(1.0 - ndv, 3.0) * 0.26 * clamp(uMatteMix, 0.0, 1.0);

          // 5. Crystal-clear glass Fresnel rim (for Nixie-tube vacuum envelope)
          vec3 glassRim = mix(vec3(0.76, 0.90, 1.0), vec3(1.0, 0.65, 0.45), 0.35) * pow(1.0 - ndv, 2.0) * 0.80 * clamp(uClearGlass, 0.0, 1.0);

          gl_FragColor.rgb += (uCandyColor * innerScatter + gelRim) * candyAmt + wetSpecular + wetGrazing + frostGlow + stealthRim + glassRim;

          // Deep jewel saturation around curved boundaries
          vec3 deepCandy = gl_FragColor.rgb * (0.60 + 0.72 * uCandyColor);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, deepCandy, fres * 0.34 * candyAmt * (1.0 - uFrostedMix * 0.7));
          gl_FragColor.a = mix(gl_FragColor.a, clamp(0.06 + pow(1.0 - ndv, 1.85) * 0.76, 0.05, 0.86), clamp(uClearGlass, 0.0, 1.0));
          #include <dithering_fragment>
        `);
    };

    return mat;
  }

  static updateCandyGelMaterial(mat, opts = {}) {
    if (!mat) return;
    const matteMix = opts.matteMix !== undefined ? opts.matteMix : 0.0;
    const frostedMix = opts.frostedMix !== undefined ? opts.frostedMix : 0.0;
    const clearGlass = opts.clearGlass !== undefined ? opts.clearGlass : 0.0;
    const opacity = opts.opacity !== undefined ? opts.opacity : mat.opacity;
    const glow = opts.glow !== undefined ? opts.glow : 0.86;
    if (opts.color) {
      mat.color.set(opts.color);
      mat.emissive.set(opts.color);
      if (mat.userData.candyUniforms) mat.userData.candyUniforms.uCandyColor.value.set(opts.color);
    }
    if (mat.userData.candyUniforms) {
      mat.userData.candyUniforms.uCandyGlow.value = glow;
      mat.userData.candyUniforms.uMatteMix.value = matteMix;
      mat.userData.candyUniforms.uFrostedMix.value = frostedMix;
      mat.userData.candyUniforms.uClearGlass.value = clearGlass;
    }
    mat.emissiveIntensity = 0.24 * glow * (1 - matteMix) * (1 - clearGlass) * (1 - frostedMix * 0.45);
    mat.roughness = Math.min(0.88, 0.025 + matteMix * 0.72 + frostedMix * 0.34);
    mat.clearcoat = Math.max(0.06, 1.0 - matteMix * 0.90 - frostedMix * 0.52);
    mat.clearcoatRoughness = 0.012 + matteMix * 0.46 + frostedMix * 0.28;
    mat.envMapIntensity = 2.55 - matteMix * 1.5 - frostedMix * 0.8;
    mat.opacity = opacity;
    mat.transparent = opacity < 0.99 || clearGlass > 0.05;
    mat.depthWrite = opacity >= 0.94 && clearGlass < 0.1;
  }

  /**
   * Adds a subtle 3-point jewelry/product studio accent light rig around `focusPos`
   * so curved candy-gel fillets, bevel cuts, and walnut grain gleam from every angle.
   */
  static installCinemaLightRig(THREE, scene, focusPos = null) {
    if (!THREE || !scene) return { group: null, update() {}, dispose() {} };
    const grp = new THREE.Group();
    grp.name = 'CinemaStudioLightRig';

    const keyLight = new THREE.PointLight(0xfff5e8, 1.15, 2.2, 1.5);
    const rimLight = new THREE.PointLight(0xcceeff, 0.95, 2.2, 1.5);
    const underFill = new THREE.PointLight(0xffd6c2, 0.55, 1.8, 1.6);
    grp.add(keyLight, rimLight, underFill);
    scene.add(grp);

    const update = (pos, phase = 0) => {
      const p = pos || new THREE.Vector3(0, 0.35, 0);
      const ca = Math.cos(phase * 0.35), sa = Math.sin(phase * 0.35);
      keyLight.position.set(p.x + 0.38 * ca - 0.18 * sa, p.y + 0.42, p.z + 0.38 * sa + 0.24 * ca);
      rimLight.position.set(p.x - 0.42 * ca, p.y + 0.22, p.z - 0.36 * sa + 0.22);
      underFill.position.set(p.x + 0.14, Math.max(0.05, p.y - 0.26), p.z + 0.34);
    };
    update(focusPos, 0);

    const dispose = () => {
      if (grp.parent) grp.parent.remove(grp);
    };
    return { group: grp, keyLight, rimLight, underFill, update, dispose };
  }

  /**
   * Strut-Avoiding, Elevation-Safe Coherent Hero Camera Solver:
   *   - Gently shows the sculptural underbelly without EVER dipping straight underneath.
   *   - Smoothly steers around every outgoing strut vector so sticks NEVER poke into the viewer's face.
   */
  static evalSmartHeroCamera(THREE, heroPos, baseDir, strutDirs = [], dist = 0.29, theta = 0, opts = {}) {
    const ampX = opts.ampX !== undefined ? opts.ampX : 0.46;
    const ampY = opts.ampY !== undefined ? opts.ampY : 0.18;
    const minY = opts.minY !== undefined ? opts.minY : -0.22; // Never straight underbelly!
    const maxY = opts.maxY !== undefined ? opts.maxY : 0.34;
    const minFloorY = opts.minFloorY !== undefined ? opts.minFloorY : 0.065;
    const avoidCos = opts.avoidCos !== undefined ? opts.avoidCos : 0.72; // ~44 deg clearance cone from any stick!

    const upWorld = new THREE.Vector3(0, 1, 0);
    const V0 = (baseDir ? baseDir.clone() : new THREE.Vector3(0.35, -0.10, 0.92)).normalize();
    // Clamp base elevation so even the center of the swirl stays flattering
    V0.y = Math.max(minY + 0.04, Math.min(maxY - 0.04, V0.y));
    V0.normalize();

    const right = new THREE.Vector3().crossVectors(upWorld, V0);
    if (right.lengthSq() < 0.02) right.set(1, 0, 0);
    right.normalize();
    const camUp = new THREE.Vector3().crossVectors(V0, right).normalize();

    // Smooth elliptical / figure-8 swirl that lovingly showcases both upper curves & flattering underbelly
    const horizWave = Math.sin(theta) * ampX;
    const vertWave = Math.sin(theta * 2.0 + 0.45) * ampY * 0.62 + Math.cos(theta) * ampY * 0.38;

    const dir = V0.clone()
      .addScaledVector(right, horizWave)
      .addScaledVector(camUp, vertWave)
      .normalize();

    // C² smooth repulsion away from every outgoing stick so nothing pokes in your face
    if (strutDirs && strutDirs.length) {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < strutDirs.length; i++) {
          const sd = strutDirs[i];
          const dot = dir.dot(sd);
          if (dot > avoidCos) {
            const pen = (dot - avoidCos) / Math.max(0.05, 1.0 - avoidCos);
            const pushW = pen * pen * (3 - 2 * pen) * 0.62;
            const perp = dir.clone().addScaledVector(sd, -dot);
            if (perp.lengthSq() < 1e-4) perp.copy(right);
            else perp.normalize();
            dir.addScaledVector(perp, pushW).normalize();
          }
        }
      }
    }

    // Re-clamp elevation gently after repulsion so we never duck straight under
    if (dir.y < minY || dir.y > maxY) {
      const clampedY = Math.max(minY, Math.min(maxY, dir.y));
      const hLen = Math.hypot(dir.x, dir.z) || 1;
      const targetH = Math.sqrt(Math.max(0.01, 1 - clampedY * clampedY));
      dir.set((dir.x / hLen) * targetH, clampedY, (dir.z / hLen) * targetH).normalize();
    }

    const pos = heroPos.clone().addScaledVector(dir, dist);
    if (pos.y < minFloorY) pos.y = minFloorY;
    return { pos, target: heroPos.clone(), camDir: dir };
  }

  /**
   * 3D Swirling Volumetric-Style Plasma Flame inside the connector cavity!
   * Supports smooth blending between:
   *   - nixieMix = 0: White-Hot / Electric-Cyan-Magenta Christmas-Light Core
   *   - nixieMix = 1: Deep Nixie Neon-Orange -> Crimson-Orange -> Peach-White Flame (NO yellow!)
   */
  static createPlasmaFlameMaterial(THREE, opts = {}) {
    const intensity = opts.intensity !== undefined ? opts.intensity : 1.0;
    const nixieMix = opts.nixieMix !== undefined ? opts.nixieMix : 1.0;
    const timeVal = opts.time !== undefined ? opts.time : 0.0;
    const clipPlanes = opts.clippingPlanes || [];
    const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

    const mat = new MatCls({
      color: 0xff3d00,
      emissive: 0xff2a00,
      emissiveIntensity: 1.35 * intensity,
      roughness: 0.12,
      metalness: 0.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.96,
      side: clipPlanes.length ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clipPlanes
    });

    const uniforms = {
      uFlameTime: { value: timeVal },
      uFlameIntensity: { value: intensity },
      uNixieMix: { value: nixieMix }
    };
    mat.userData.plasmaUniforms = uniforms;
    mat.customProgramCacheKey = () => 'nodeshells-plasma-flame-v1';

    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vFlamePos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlamePos = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          varying vec3 vFlamePos;
          uniform float uFlameTime;
          uniform float uFlameIntensity;
          uniform float uNixieMix;

          float pHash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }
          float pNoise(vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(pHash(i + vec3(0,0,0)), pHash(i + vec3(1,0,0)), f.x),
                  mix(pHash(i + vec3(0,1,0)), pHash(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(pHash(i + vec3(0,0,1)), pHash(i + vec3(1,0,1)), f.x),
                  mix(pHash(i + vec3(0,1,1)), pHash(i + vec3(1,1,1)), f.x), f.y), f.z);
          }
          float pFbm(vec3 p) {
            float v = 0.0;
            float a = 0.55;
            for (int i = 0; i < 4; i++) {
              v += a * pNoise(p);
              p = p * 2.05 + vec3(7.1, 13.3, 5.7);
              a *= 0.5;
            }
            return v;
          }
        `)
        .replace('#include <dithering_fragment>', `
          vec3 fV = normalize(vViewPosition);
          vec3 fN = normalize(normal);
          float ndv = abs(dot(fN, fV));

          vec3 pCoord = vFlamePos * 58.0 + vec3(0.0, -uFlameTime * 2.6, uFlameTime * 0.9);
          float swirl1 = pFbm(pCoord);
          float swirl2 = pFbm(pCoord * 1.9 + vec3(swirl1 * 2.2, -uFlameTime * 1.5, 0.0));
          float flame = smoothstep(0.24, 0.88, swirl1 * 0.52 + swirl2 * 0.58);

          float bulbCore = pow(ndv, 1.35) * (0.55 + 0.65 * flame);

          vec3 nixOuter = vec3(0.72, 0.08, 0.02);
          vec3 nixMid   = vec3(1.00, 0.26, 0.03);
          vec3 nixHot   = vec3(1.00, 0.86, 0.80);
          vec3 nixCol   = mix(nixOuter, nixMid, smoothstep(0.15, 0.65, flame));
          nixCol        = mix(nixCol, nixHot, smoothstep(0.55, 1.05, bulbCore));

          vec3 xmasOuter = vec3(0.32, 0.05, 0.78);
          vec3 xmasMid   = vec3(0.04, 0.76, 1.00);
          vec3 xmasHot   = vec3(0.96, 0.98, 1.00);
          vec3 xmasCol   = mix(xmasOuter, xmasMid, smoothstep(0.18, 0.68, flame));
          xmasCol        = mix(xmasCol, xmasHot, smoothstep(0.52, 1.02, bulbCore));

          vec3 finalPlasma = mix(xmasCol, nixCol, clamp(uNixieMix, 0.0, 1.0));
          float fresAura = pow(1.0 - ndv, 2.2) * 0.65;
          vec3 auraCol = mix(vec3(0.15, 0.75, 1.0), vec3(1.0, 0.24, 0.04), clamp(uNixieMix, 0.0, 1.0));

          gl_FragColor.rgb = (finalPlasma * (1.15 + 0.35 * flame) + auraCol * fresAura) * uFlameIntensity;
          #include <dithering_fragment>
        `);
    };

    return mat;
  }

  /**
   * Soft optical glow strictly from the internal plasma cavity — no outside sparks!
   */
  static compositeSelectiveBloom(renderer, scene, camera, glCanvas, outCtx, outW, outH, glowStrength = 1.0, hideForGlowPass = []) {
    if (glowStrength <= 0.01 || !renderer || !scene || !camera) return;

    const prevBg = scene.background;
    const prevFog = scene.fog;
    const prevClearCol = (prevBg && prevBg.isColor) ? prevBg.clone() : null;
    const restoreVis = [];
    for (const o of hideForGlowPass) {
      if (o && o.visible) { restoreVis.push(o); o.visible = false; }
    }

    try {
      scene.background = null;
      scene.fog = null;
      renderer.setClearColor(0x000000, 1);
      renderer.render(scene, camera);

      outCtx.save();
      outCtx.globalCompositeOperation = 'lighter';

      const passes = [
        { blurPx: 8,  alpha: 0.48 * glowStrength },
        { blurPx: 20, alpha: 0.36 * glowStrength },
        { blurPx: 38, alpha: 0.22 * glowStrength }
      ];
      for (const p of passes) {
        outCtx.filter = `blur(${p.blurPx}px)`;
        outCtx.globalAlpha = Math.min(1, p.alpha);
        outCtx.drawImage(glCanvas, 0, 0, outW, outH);
      }

      outCtx.filter = 'none';
      outCtx.restore();
    } finally {
      if (prevClearCol) renderer.setClearColor(prevClearCol, 1);
      scene.background = prevBg;
      scene.fog = prevFog;
      for (const o of restoreVis) o.visible = true;
    }
  }
}

globalThis.CinemaFX = CinemaFX;
if (typeof module !== 'undefined' && module.exports) module.exports = CinemaFX;