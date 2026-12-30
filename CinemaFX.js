/**
 * CinemaFX — Lickable Sugar-Rush / Blown-Glass Candy-Gel Subsurface Shader
 * with Dual Analytical Studio Softbox Specular Ribbons, Frosted PETG, Matte Obsidian,
 * Swirling 3D Plasma Flame Shader, Studio Cinema Light Rig, and Strut-Avoiding
 * Coherent Camera Choreography for NodeShells.
 */

class CinemaFX {
  // Rich, lickable blown-glass / Sugar-Rush jewel colors (no muddy yellow!)
  static CANDY_PALETTE = [
    { id: 'ruby',      label: 'Cherry Ruby',    hex: '#c4121f', glow: 0.86 },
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

  static createRichGlossMaterial(THREE, opts = {}) {
      const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const col = opts.color ? new THREE.Color(opts.color) : new THREE.Color('#c4121f');
      const opacity = opts.opacity !== undefined ? Math.max(0.0, Math.min(1.0, opts.opacity)) : 1.0;
      const isTransparent = opacity < 0.992;
      const clipPlanes = opts.clippingPlanes || [];

      // Use FrontSide when transparent so dark smoked glass shows the mitered wood cleanly without muddy double-overlap
      const side = opts.isCutaway
        ? THREE.DoubleSide
        : (isTransparent ? THREE.FrontSide : THREE.FrontSide);

      return new MatCls({
        color: col.clone(),
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0.0,
        roughness: opts.roughness !== undefined ? opts.roughness : 0.14,
        metalness: opts.metalness !== undefined ? opts.metalness : 0.0,
        clearcoat: opts.clearcoat !== undefined ? opts.clearcoat : 0.65,
        clearcoatRoughness: opts.clearcoatRoughness !== undefined ? opts.clearcoatRoughness : 0.09,
        ior: opts.ior !== undefined ? opts.ior : 1.49,
        reflectivity: opts.reflectivity !== undefined ? opts.reflectivity : 0.62,
        envMapIntensity: opts.envMapIntensity !== undefined ? opts.envMapIntensity : 1.05,
        transparent: isTransparent,
        opacity,
        depthWrite: !isTransparent,
        side,
        clippingPlanes: clipPlanes
      });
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

          float innerScatter = pow(ndv, 1.15) * 0.50 * uCandyGlow * (1.0 - uFrostedMix * 0.35);
          vec3 syrupyTint = mix(uCandyColor, vec3(1.0, 0.96, 0.95), 0.58);
          vec3 gelRim = syrupyTint * fres * (0.62 * uCandyGlow);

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

          vec3 frostGlow = mix(uCandyColor, vec3(0.92, 0.95, 1.0), 0.62) * (0.20 + 0.32 * fres) * clamp(uFrostedMix, 0.0, 1.0);
          vec3 stealthRim = vec3(0.55, 0.66, 0.82) * pow(1.0 - ndv, 3.0) * 0.26 * clamp(uMatteMix, 0.0, 1.0);
          vec3 glassRim = mix(vec3(0.76, 0.90, 1.0), vec3(1.0, 0.65, 0.45), 0.35) * pow(1.0 - ndv, 2.0) * 0.80 * clamp(uClearGlass, 0.0, 1.0);

          gl_FragColor.rgb += (uCandyColor * innerScatter + gelRim) * candyAmt + wetSpecular + wetGrazing + frostGlow + stealthRim + glassRim;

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

  static installCinemaLightRig(THREE, scene, focusPos = null, opts = {}) {
      if (!THREE || !scene) return { group: null, update() {}, dispose() {} };
      const grp = new THREE.Group();
      grp.name = 'CinemaStudioLightRig';
      const baseScale = opts.intensityScale !== undefined ? opts.intensityScale : 1.0;

      const keyLight = new THREE.PointLight(0xfff1d6, 1.35 * baseScale, 2.8, 1.4);
      const rimLight = new THREE.PointLight(0xbbeeff, 1.15 * baseScale, 2.8, 1.4);
      const underFill = new THREE.PointLight(0xffb86c, 0.85 * baseScale, 2.4, 1.45);
      const backSpark = new THREE.PointLight(0xffdfa8, 0.70 * baseScale, 2.4, 1.5);
      grp.add(keyLight, rimLight, underFill, backSpark);
      scene.add(grp);

      const update = (pos, phase = 0, boost = 1.0) => {
        const p = pos || new THREE.Vector3(0, 0.35, 0);
        const ca = Math.cos(phase), sa = Math.sin(phase);
        const c2 = Math.cos(phase * 0.65 + 1.1), s2 = Math.sin(phase * 0.65 + 1.1);

        keyLight.position.set(p.x + 0.44 * ca - 0.16 * sa, p.y + 0.42 + 0.10 * s2, p.z + 0.44 * sa + 0.22 * ca);
        rimLight.position.set(p.x - 0.46 * ca, p.y + 0.26 - 0.08 * c2, p.z - 0.40 * sa + 0.18);
        underFill.position.set(p.x + 0.24 * c2, Math.max(0.04, p.y - 0.28), p.z + 0.36 * s2 + 0.18);
        backSpark.position.set(p.x - 0.26 * sa, p.y + 0.34, p.z - 0.42 * ca);

        const s = baseScale * boost;
        keyLight.intensity = 1.35 * s;
        rimLight.intensity = 1.15 * s;
        underFill.intensity = 0.85 * s;
        backSpark.intensity = 0.70 * s;
      };
      update(focusPos, 0, 1.0);

      const dispose = () => {
        if (grp.parent) grp.parent.remove(grp);
      };
      return { group: grp, keyLight, rimLight, underFill, backSpark, update, dispose };
    }
  static evalSmartHeroCamera(THREE, heroPos, baseDir, strutDirs = [], dist = 0.29, theta = 0, opts = {}) {
    const ampX = opts.ampX !== undefined ? opts.ampX : 0.46;
    const ampY = opts.ampY !== undefined ? opts.ampY : 0.18;
    const minY = opts.minY !== undefined ? opts.minY : -0.22;
    const maxY = opts.maxY !== undefined ? opts.maxY : 0.34;
    const minFloorY = opts.minFloorY !== undefined ? opts.minFloorY : 0.065;
    const avoidCos = opts.avoidCos !== undefined ? opts.avoidCos : 0.72;

    const upWorld = new THREE.Vector3(0, 1, 0);
    const V0 = (baseDir ? baseDir.clone() : new THREE.Vector3(0.35, -0.10, 0.92)).normalize();
    V0.y = Math.max(minY + 0.04, Math.min(maxY - 0.04, V0.y));
    V0.normalize();

    const right = new THREE.Vector3().crossVectors(upWorld, V0);
    if (right.lengthSq() < 0.02) right.set(1, 0, 0);
    right.normalize();
    const camUp = new THREE.Vector3().crossVectors(V0, right).normalize();

    const horizWave = Math.sin(theta) * ampX;
    const vertWave = Math.sin(theta * 2.0 + 0.45) * ampY * 0.62 + Math.cos(theta) * ampY * 0.38;

    const dir = V0.clone()
      .addScaledVector(right, horizWave)
      .addScaledVector(camUp, vertWave)
      .normalize();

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

  static createDoubleLayerCandyMaterials(THREE, opts = {}) {
    const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const shellHex = opts.shellColor || '#d91636';
    const shellCol = new THREE.Color(shellHex);
    const shellOpacity = opts.shellOpacity !== undefined ? opts.shellOpacity : 0.56;
    const epoxyHex = opts.epoxyColor || '#c96a16';
    const epoxyBaseCol = new THREE.Color(epoxyHex);
    const epoxyCol = epoxyBaseCol.clone().lerp(shellCol.clone().multiplyScalar(0.55), opts.epoxyTintMix !== undefined ? opts.epoxyTintMix : 0.22);
    const clipPlanes = opts.clippingPlanes || [];

    const shellMat = new MatCls({
      color: shellCol.clone(),
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0,
      roughness: 0.028,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.014,
      ior: 1.60,
      reflectivity: 1.0,
      envMapIntensity: 2.45,
      transparent: true,
      opacity: shellOpacity,
      depthWrite: false,
      side: opts.isCutaway ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clipPlanes
    });

    const uniforms = {
      uGlazeColor: { value: shellCol.clone() },
      uBaseAlpha: { value: shellOpacity }
    };
    shellMat.userData.glazeUniforms = uniforms;
    shellMat.customProgramCacheKey = () => 'nodeshells-double-candy-glaze-v1';
    shellMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          uniform vec3 uGlazeColor;
          uniform float uBaseAlpha;
        `)
        .replace('#include <dithering_fragment>', `
          vec3 gV = normalize(vViewPosition);
          vec3 gN = normalize(normal);
          float ndv = abs(dot(gN, gV));
          float fres = pow(1.0 - ndv, 2.4);

          vec3 deepEdge = gl_FragColor.rgb * (0.48 + 0.62 * uGlazeColor);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, deepEdge, fres * 0.58);

          vec3 gR = reflect(-gV, gN);
          vec3 keyL = normalize(vec3(0.42, 0.80, 0.43));
          vec3 rimL = normalize(vec3(-0.68, 0.38, 0.62));
          float spec1 = smoothstep(0.88, 0.992, dot(gR, keyL));
          float spec2 = smoothstep(0.84, 0.985, dot(gR, rimL));
          float sharpRim = pow(1.0 - ndv, 5.5) * 0.42;
          gl_FragColor.rgb += vec3(1.0, 0.99, 0.98) * (spec1 * 0.78 + spec2 * 0.44 + sharpRim);

          gl_FragColor.a = clamp(mix(uBaseAlpha * 0.72, min(0.92, uBaseAlpha + 0.34), fres), 0.12, 0.94);
          #include <dithering_fragment>
        `);
    };

    const epoxyMat = new MatCls({
      color: epoxyCol.clone(),
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0,
      roughness: 0.065,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.028,
      ior: 1.54,
      reflectivity: 1.0,
      envMapIntensity: 2.10,
      transparent: false,
      opacity: 1.0,
      depthWrite: true,
      side: opts.isCutaway ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clipPlanes
    });

    const epoxyInnerMat = new MatCls({
      color: epoxyCol.clone().multiplyScalar(0.55),
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0,
      roughness: 0.28,
      metalness: 0.0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      side: opts.isCutaway ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clipPlanes
    });

    return { shellMat, epoxyMat, epoxyInnerMat };
  }

  static createSmokySunglassesMaterial(THREE, opts = {}) {
    const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const opacity = opts.opacity !== undefined ? opts.opacity : 0.50;
    const clipPlanes = opts.clippingPlanes || [];
    const mat = new MatCls({
      color: new THREE.Color(opts.color || '#07090e'),
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0,
      roughness: 0.035,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.52,
      reflectivity: 1.0,
      envMapIntensity: 1.75,
      transparent: true,
      opacity,
      depthWrite: false,
      side: opts.isCutaway ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clipPlanes
    });
    mat.customProgramCacheKey = () => 'nodeshells-smoky-sunglasses-v1';
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <dithering_fragment>', `
          vec3 sV = normalize(vViewPosition);
          vec3 sN = normalize(normal);
          float ndv = abs(dot(sN, sV));
          float fres = pow(1.0 - ndv, 3.0);
          // Clean neutral-density sunglasses tint with crisp rim highlight (keeps internal sticks super legible!)
          gl_FragColor.rgb += vec3(0.75, 0.84, 0.95) * fres * 0.42;
          gl_FragColor.a = clamp(${opacity.toFixed(2)} * (0.86 + fres * 0.55), 0.34, 0.84);
          #include <dithering_fragment>
        `);
    };
    return mat;
  }

  static createAmberBlueGlowPair(THREE, opts = {}) {
    const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const clipPlanes = opts.clippingPlanes || [];
    const shellOp = opts.shellOpacity !== undefined ? opts.shellOpacity : 0.44;
    const shellMat = new MatCls({
      color: new THREE.Color('#38bdf8'),
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.24,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 0.95,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.8,
      transparent: true,
      opacity: shellOp,
      depthWrite: false,
      side: opts.isCutaway ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clipPlanes
    });
    shellMat.customProgramCacheKey = () => 'nodeshells-amberblue-shell-v1';
    shellMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <dithering_fragment>', `
          vec3 abV = normalize(vViewPosition);
          vec3 abN = normalize(normal);
          float ndv = abs(dot(abN, abV));
          float fres = pow(1.0 - ndv, 2.0);
          gl_FragColor.rgb = mix(vec3(0.05, 0.42, 0.72), vec3(0.58, 0.96, 1.0), fres);
          gl_FragColor.a = clamp(0.09 + fres * 0.76, 0.06, 0.88);
          #include <dithering_fragment>
        `);
    };

    const epoxyMat = new MatCls({
      color: new THREE.Color('#fbbf24'),
      emissive: new THREE.Color('#d97706'),
      emissiveIntensity: 0.88,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: opts.epoxyOpacity !== undefined && opts.epoxyOpacity < 0.99,
      opacity: opts.epoxyOpacity !== undefined ? opts.epoxyOpacity : 0.96,
      depthWrite: (opts.epoxyOpacity === undefined || opts.epoxyOpacity >= 0.95),
      side: opts.isCutaway ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clipPlanes
    });

    return { shellMat, epoxyMat };
  }

  static createAmberGlassMaterial(THREE, opts = {}) {
      const MatCls = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const coreCol = new THREE.Color(opts.coreColor || '#e2983b');
      const edgeCol = new THREE.Color(opts.edgeColor || '#a83c08');
      const baseOpacity = opts.opacity !== undefined ? opts.opacity : 0.28;
      const glow = opts.glow !== undefined ? opts.glow : 0.92;
      const lightPhase = opts.lightPhase !== undefined ? opts.lightPhase : 0.0;
      const clipPlanes = opts.clippingPlanes || [];

      const mat = new MatCls({
        color: coreCol.clone(),
        emissive: edgeCol.clone(),
        emissiveIntensity: 0.14 * glow,
        roughness: 0.022,
        metalness: 0.01,
        clearcoat: 1.0,
        clearcoatRoughness: 0.012,
        ior: 1.56,
        reflectivity: 1.0,
        envMapIntensity: 2.35,
        transparent: true,
        opacity: baseOpacity,
        depthWrite: false,
        side: opts.isCutaway ? THREE.DoubleSide : THREE.FrontSide,
        clippingPlanes: clipPlanes
      });

      const uniforms = {
        uAmberCore: { value: coreCol.clone() },
        uAmberEdge: { value: edgeCol.clone() },
        uAmberAlpha: { value: baseOpacity },
        uAmberGlow: { value: glow },
        uLightPhase: { value: lightPhase }
      };
      mat.userData.amberUniforms = uniforms;
      mat.customProgramCacheKey = () => 'nodeshells-honey-amber-glass-v1';

      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `
            #include <common>
            uniform vec3 uAmberCore;
            uniform vec3 uAmberEdge;
            uniform float uAmberAlpha;
            uniform float uAmberGlow;
            uniform float uLightPhase;
          `)
          .replace('#include <dithering_fragment>', `
            vec3 aV = normalize(vViewPosition);
            vec3 aN = normalize(normal);
            float ndv = abs(dot(aN, aV));
            float fres = pow(1.0 - ndv, 2.05);
            float thinCenter = pow(ndv, 1.35);

            // Beer-Lambert honey-to-cognac amber optical depth
            vec3 amberBody = mix(uAmberCore, uAmberEdge, pow(1.0 - ndv, 1.35));
            vec3 causticGold = mix(uAmberCore, vec3(1.0, 0.90, 0.62), 0.58);

            // Animated dual studio softbox ribbons + warm internal bounce glint
            vec3 aR = reflect(-aV, aN);
            float cp = cos(uLightPhase), sp = sin(uLightPhase);
            vec3 keyL = normalize(vec3(0.46 * cp - 0.30 * sp, 0.78, 0.46 * sp + 0.42 * cp));
            vec3 rimL = normalize(vec3(-0.68 * cp, 0.38 + 0.14 * sp, 0.62 * cp - 0.35 * sp));
            vec3 bounceL = normalize(vec3(0.25 * sp, -0.72, 0.64));

            float ribbon1 = smoothstep(0.84, 0.985, dot(aR, keyL));
            float ribbon2 = smoothstep(0.78, 0.975, dot(aR, rimL));
            float caustic = pow(max(0.0, dot(aR, bounceL)), 7.0) * 0.46;
            float grazingSheen = pow(1.0 - ndv, 4.6) * 0.62;

            vec3 glassLight = vec3(1.0, 0.97, 0.90) * ribbon1 * 0.95
                            + vec3(0.88, 0.96, 1.0) * ribbon2 * 0.54
                            + causticGold * (caustic + fres * 0.68 * uAmberGlow)
                            + vec3(1.0, 0.95, 0.85) * grazingSheen;

            gl_FragColor.rgb = mix(gl_FragColor.rgb, amberBody * (0.82 + 0.35 * thinCenter), 0.55) + glassLight;
            gl_FragColor.a = clamp(uAmberAlpha * (0.78 + 0.22 * (1.0 - thinCenter)) + fres * 0.64 + ribbon1 * 0.22, 0.14, 0.90);
            #include <dithering_fragment>
          `);
      };
      return mat;
    }

  static updateAmberGlassMaterial(mat, opts = {}) {
      if (!mat || !mat.userData?.amberUniforms) return;
      const u = mat.userData.amberUniforms;
      if (opts.coreColor) {
        mat.color.set(opts.coreColor);
        u.uAmberCore.value.set(opts.coreColor);
      }
      if (opts.edgeColor) {
        mat.emissive.set(opts.edgeColor);
        u.uAmberEdge.value.set(opts.edgeColor);
      }
      if (opts.opacity !== undefined) {
        mat.opacity = opts.opacity;
        u.uAmberAlpha.value = opts.opacity;
      }
      if (opts.glow !== undefined) {
        u.uAmberGlow.value = opts.glow;
        mat.emissiveIntensity = 0.14 * opts.glow;
      }
      if (opts.lightPhase !== undefined) {
        u.uLightPhase.value = opts.lightPhase;
      }
    }
}

globalThis.CinemaFX = CinemaFX;
if (typeof module !== 'undefined' && module.exports) module.exports = CinemaFX;