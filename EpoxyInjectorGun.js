/**
 * EpoxyInjectorGun — Sleek cordless motorized 2K epoxy dispensing gun (proportional between
 * a heavy hot-glue gun and a twin-tube caulk gun) + removable demo-only shell fill port.
 *
 * Local coordinate frame:
 *   - Nozzle precision tip sits right at (0, 0, 0).
 *   - Gun body extends outward along +Z so `gun.lookAt(tip + outwardNormal)` seats
 *     the nozzle flush onto any NodeShell injection port automatically.
 */
class EpoxyInjectorGun {
  static buildInto(THREE, parentObj, opts = {}) {
    const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const root = new THREE.Group();
    root.name = 'EpoxyInjectorGunRoot';

    // Shared industrial-design PBR materials
    const matteBodyMat = new MatPhys({
      color: 0x1e2530, roughness: 0.56, metalness: 0.18, clearcoat: 0.15, clearcoatRoughness: 0.5
    });
    const gripMat = new MatPhys({
      color: 0x11161d, roughness: 0.88, metalness: 0.05
    });
    const brushedAluMat = new MatPhys({
      color: 0xbac4d0, roughness: 0.28, metalness: 0.86
    });
    const brassMat = new MatPhys({
      color: 0xd4a446, roughness: 0.24, metalness: 0.90
    });
    const tubeShellMat = new MatPhys({
      color: 0xe2e8f0, roughness: 0.12, metalness: 0.05, clearcoat: 1.0,
      transparent: true, opacity: 0.34, depthWrite: false
    });
    const resinFluidMat = new MatPhys({
      color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.28,
      roughness: 0.1, metalness: 0.0, clearcoat: 0.9, transparent: true, opacity: 0.88
    });
    const hardenerFluidMat = new MatPhys({
      color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.22,
      roughness: 0.1, metalness: 0.0, clearcoat: 0.9, transparent: true, opacity: 0.78
    });
    const nozzleShellMat = new MatPhys({
      color: 0xf1f5f9, roughness: 0.16, metalness: 0.02, clearcoat: 0.85,
      transparent: true, opacity: 0.42, depthWrite: false
    });
    const helixMat = new MatPhys({
      color: 0x38bdf8, roughness: 0.35, metalness: 0.1
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x00f2fe });
    const triggerMat = new MatPhys({
      color: 0xf59e0b, emissive: 0x78350f, emissiveIntensity: 0.35,
      roughness: 0.32, metalness: 0.12, clearcoat: 0.4
    });
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24, transparent: true, opacity: 0.0
    });

    // Helper: cylinder along Z axis
    const cylZ = (rTop, rBot, len, segs = 20) => {
      const g = new THREE.CylinderGeometry(rTop, rBot, len, segs);
      g.rotateX(Math.PI / 2);
      return g;
    };

    // 1. Precision Brass Injection Tip (tip ends right at Z = 0)
    const tipNeedle = new THREE.Mesh(cylZ(0.0022, 0.0046, 0.015, 18), brassMat);
    tipNeedle.position.set(0, 0, 0.0075);
    const tipCollar = new THREE.Mesh(cylZ(0.0056, 0.0066, 0.007, 18), brassMat);
    tipCollar.position.set(0, 0, 0.0185);
    const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.0052, 0.0012, 10, 20), gripMat);
    sealRing.position.set(0, 0, 0.006);
    root.add(tipNeedle, tipCollar, sealRing);

    // 2. Translucent Helical Static-Mixer Nozzle (Z: 0.022 -> 0.098)
    const mixerShell = new THREE.Mesh(cylZ(0.0054, 0.0115, 0.076, 20), nozzleShellMat);
    mixerShell.position.set(0, 0, 0.060);
    mixerShell.renderOrder = 6;
    root.add(mixerShell);

    // Internal spiral mixing vanes inside the translucent nozzle
    const helixGroup = new THREE.Group();
    const vaneGeo = new THREE.BoxGeometry(0.0075, 0.0012, 0.006);
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const sc = 0.56 + (1 - t) * 0.44;
      const v = new THREE.Mesh(vaneGeo, helixMat);
      v.position.set(0, 0, 0.028 + t * 0.064);
      v.rotation.z = i * (Math.PI / 3);
      v.scale.set(sc, 1, 1);
      helixGroup.add(v);
    }
    root.add(helixGroup);

    // Animated glowing epoxy flow beads traveling down the nozzle toward tip Z=0
    const pulseBeads = [];
    const beadGeo = new THREE.SphereGeometry(0.0044, 12, 10);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(beadGeo, pulseMat);
      b.position.set(0, 0, 0.03 + i * 0.018);
      root.add(b);
      pulseBeads.push(b);
    }

    // 3. Front Manifold Bayonet Nut (merges twin cartridges into static mixer)
    const manifoldNut = new THREE.Mesh(cylZ(0.014, 0.017, 0.016, 24), brushedAluMat);
    manifoldNut.position.set(0, 0, 0.104);
    const manifoldBlock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.028, 0.014), matteBodyMat);
    manifoldBlock.position.set(0, 0, 0.116);
    root.add(manifoldNut, manifoldBlock);

    // 4. Twin 2K Epoxy Cartridges (Side-by-side amber resin + crystal hardener)
    const cartLen = 0.098;
    const cartZ = 0.172;
    const cartOffX = 0.0138;
    const tubeGeo = cylZ(0.0124, 0.0124, cartLen, 22);
    const fluidGeo = cylZ(0.0108, 0.0108, cartLen * 0.88, 18);

    const tubeL = new THREE.Mesh(tubeGeo, tubeShellMat);
    tubeL.position.set(-cartOffX, 0, cartZ);
    tubeL.renderOrder = 5;
    const tubeR = new THREE.Mesh(tubeGeo, tubeShellMat);
    tubeR.position.set(cartOffX, 0, cartZ);
    tubeR.renderOrder = 5;

    const fluidL = new THREE.Mesh(fluidGeo, resinFluidMat);
    fluidL.position.set(-cartOffX, 0, cartZ - cartLen * 0.04);
    const fluidR = new THREE.Mesh(fluidGeo, hardenerFluidMat);
    fluidR.position.set(cartOffX, 0, cartZ - cartLen * 0.04);
    root.add(fluidL, fluidR, tubeL, tubeR);

    // Sleek open aluminum cradle rails (top/bottom + mid ring)
    const railGeo = new THREE.BoxGeometry(0.005, 0.004, cartLen + 0.008);
    for (const sx of [-0.028, 0.028]) {
      const rMesh = new THREE.Mesh(railGeo, brushedAluMat);
      rMesh.position.set(sx, 0, cartZ);
      root.add(rMesh);
    }
    const midBand = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.030, 0.006), brushedAluMat);
    midBand.position.set(0, 0, cartZ - 0.01);
    root.add(midBand);

    // Twin moving plunger pistons inside cartridges
    const plungerGeo = cylZ(0.0112, 0.0112, 0.008, 18);
    const rodGeo = cylZ(0.0036, 0.0036, 0.068, 12);
    const plungersGroup = new THREE.Group();
    for (const sx of [-cartOffX, cartOffX]) {
      const pDisk = new THREE.Mesh(plungerGeo, gripMat);
      pDisk.position.set(sx, 0, 0.214);
      const pRod = new THREE.Mesh(rodGeo, brushedAluMat);
      pRod.position.set(sx, 0, 0.248);
      plungersGroup.add(pDisk, pRod);
    }
    root.add(plungersGroup);

    // 5. Rear Motorized Pump Housing (hot-glue-gun compact proportions + LED charge ring)
    const motorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.044, 0.056), matteBodyMat);
    motorHousing.position.set(0, -0.002, 0.248);
    const motorCap = new THREE.Mesh(cylZ(0.020, 0.022, 0.016, 22), brushedAluMat);
    motorCap.position.set(0, 0.002, 0.278);
    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0022, 10, 24), ledMat);
    ledRing.position.set(0, 0.002, 0.286);
    root.add(motorHousing, motorCap, ledRing);

    // Subtle cooling vents along the pump sides
    const ventGeo = new THREE.BoxGeometry(0.060, 0.0025, 0.004);
    for (let i = 0; i < 4; i++) {
      const vt = new THREE.Mesh(ventGeo, gripMat);
      vt.position.set(0, 0.008, 0.232 + i * 0.009);
      root.add(vt);
    }

    // 6. Top Flow-Rate Status Strip LED
    const statusStrip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.003, 0.026), ledMat);
    statusStrip.position.set(0, 0.021, 0.245);
    root.add(statusStrip);

    // 7. Ergonomic Angled Pistol Grip + Trigger + Compact Battery Pack
    const gripPivot = new THREE.Group();
    gripPivot.position.set(0, -0.020, 0.242);
    gripPivot.rotation.x = 0.24; // natural comfortable pistol rake
    const gripCore = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.088, 0.036), gripMat);
    gripCore.position.set(0, -0.044, 0);
    const gripTrim = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.062, 0.006), brushedAluMat);
    gripTrim.position.set(0, -0.036, 0.016);
    const battery = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.026, 0.056), matteBodyMat);
    battery.position.set(0, -0.094, 0.004);
    const batAccent = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.004, 0.032), triggerMat);
    batAccent.position.set(0, -0.088, 0.004);
    gripPivot.add(gripCore, gripTrim, battery, batAccent);

    const triggerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.028, 0.016), triggerMat);
    triggerMesh.position.set(0, -0.018, -0.024);
    gripPivot.add(triggerMesh);
    root.add(gripPivot);

    // Cast subtle shadows when lit
    root.traverse((obj) => {
      if (obj.isMesh && obj.material !== tubeShellMat && obj.material !== nozzleShellMat && obj.material !== pulseMat) {
        obj.castShadow = true;
      }
    });

    if (opts.scale !== undefined) root.scale.setScalar(opts.scale);
    if (parentObj) parentObj.add(root);

    // Interactive animation helper (p = 0..1)
    const setInjectProgress = (p, timeSec = 0) => {
      const u = Math.max(0, Math.min(1, p));
      // Smoothly squeeze trigger & push twin plungers forward into cartridges
      triggerMesh.position.z = -0.024 + Math.min(1, u * 4) * 0.007;
      const stroke = u * 0.054;
      plungersGroup.position.z = -stroke;
      const rem = Math.max(0.28, 1 - u * 0.65);
      fluidL.scale.z = rem;
      fluidR.scale.z = rem;
      fluidL.position.z = (cartZ - cartLen * 0.48) + (cartLen * 0.44 * rem);
      fluidR.position.z = (cartZ - cartLen * 0.48) + (cartLen * 0.44 * rem);

      // Pulse amber epoxy beads down static mixer nozzle toward tip Z=0
      const active = u > 0.02 && u < 0.99;
      pulseMat.opacity = active ? 0.92 : 0.0;
      ledMat.color.setHex(active ? 0xfbbf24 : 0x00f2fe);
      for (let i = 0; i < pulseBeads.length; i++) {
        const phase = ((timeSec * 1.9 + i / pulseBeads.length) % 1);
        pulseBeads[i].position.z = 0.095 - phase * 0.088;
        const sc = 0.72 + (1 - phase) * 0.35;
        pulseBeads[i].scale.setScalar(sc);
      }
    };

    const dispose = () => {
      if (root.parent) root.parent.remove(root);
      const geos = new Set();
      const mats = new Set();
      root.traverse((o) => {
        if (o.geometry) geos.add(o.geometry);
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(m => mats.add(m));
          else mats.add(o.material);
        }
      });
      geos.forEach(g => g.dispose());
      mats.forEach(m => m.dispose());
    };

    return { group: root, setInjectProgress, dispose };
  }

  static buildDemoPort(THREE, portPos, portDir, opts = {}) {
      const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const grp = new THREE.Group();
      grp.name = 'DemoInjectionPort';

      const subtle = opts.subtle !== false;
      const collarMat = new MatPhys({
        color: subtle ? 0xdff6ff : 0x00d8e6,
        emissive: subtle ? 0x000000 : 0x0891b2,
        emissiveIntensity: subtle ? 0.0 : 0.45,
        roughness: 0.10,
        metalness: subtle ? 0.05 : 0.25,
        clearcoat: 1.0,
        transparent: true,
        opacity: subtle ? 0.52 : 0.95,
        depthWrite: !subtle
      });
      const ringMat = new MatPhys({
        color: subtle ? 0x94a3b8 : 0xfbbf24,
        emissive: subtle ? 0x000000 : 0xb45309,
        emissiveIntensity: subtle ? 0.0 : 0.5,
        roughness: 0.24,
        metalness: 0.45,
        transparent: true,
        opacity: subtle ? 0.58 : 0.95,
        depthWrite: !subtle
      });

      const cylZ = (rTop, rBot, len) => {
        const g = new THREE.CylinderGeometry(rTop, rBot, len, 24);
        g.rotateX(Math.PI / 2);
        return g;
      };

      const baseFlange = new THREE.Mesh(cylZ(0.0052, 0.0072, 0.0028), collarMat);
      baseFlange.position.set(0, 0, 0.0012);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0046, 0.0009, 10, 22), ringMat);
      rim.position.set(0, 0, 0.0028);
      grp.add(baseFlange, rim);

      const p = new THREE.Vector3(portPos.x, portPos.y, portPos.z);
      const d = new THREE.Vector3(portDir.x, portDir.y, portDir.z).normalize();
      grp.position.copy(p);
      grp.lookAt(p.clone().add(d));

      const tipWorld = p.clone().addScaledVector(d, 0.0032);

      const setOpacity = (alpha) => {
        const a = Math.max(0, Math.min(1, alpha));
        collarMat.opacity = (subtle ? 0.52 : 0.95) * a;
        ringMat.opacity = (subtle ? 0.58 : 0.95) * a;
        grp.visible = a > 0.02;
      };

      const dispose = () => {
        if (grp.parent) grp.parent.remove(grp);
        grp.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
      };

      return { group: grp, tipWorld, outwardDir: d, setOpacity, dispose };
    }
  static getAssetSpec() {
    return { id: 'epoxy-injector-gun', name: '2K Epoxy Injector Gun', category: 'tools', attachment: 'free', seatable: false, defaultScale: 1.0 };
  }
}

globalThis.EpoxyInjectorGun = EpoxyInjectorGun;
if (typeof module !== 'undefined' && module.exports) module.exports = EpoxyInjectorGun;