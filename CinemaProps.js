/**
 * CinemaProps — 3D Cinema Storytelling Props & Geometry Builders for MorphCaptureStudio:
 *   - Spinning Carbide Circular Saw Blade + Laser Kerf Ring
 *   - Exact Complementary Off-Cut Chunk Splitter (using StrutCutter half-spaces)
 *   - Superellipse Round-Dowel <-> Rectangular-Board Geometry Morpher
 *   - Toy Ball-and-Stick Joint, Dowel Arch & Growing Helical Christmas Tree Cone
 */
class CinemaProps {
  // Rich jewel Christmas-bulb colors (zero muddy yellow!)
  static TREE_COLORS = [
    '#e11d48', // Cherry Ruby
    '#10b981', // Emerald Mint
    '#06b6d4', // Bondi Cyan
    '#f94d16', // Blood Orange
    '#9333ea', // Amethyst Grape
    '#2563eb'  // Sapphire Blue
  ];

  static buildSawBlade(THREE, radius = 0.026) {
      const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const grp = new THREE.Group();
      grp.name = 'CinemaSawBlade';

      const steelMat = new MatPhys({
        color: 0xe2e8f0,
        roughness: 0.20,
        metalness: 0.92,
        clearcoat: 0.5,
        envMapIntensity: 1.9
      });
      const toothMat = new MatPhys({
        color: 0x1e293b,
        roughness: 0.28,
        metalness: 0.88
      });
      const carbideTipMat = new MatPhys({
        color: 0xf59e0b,
        emissive: 0x78350f,
        emissiveIntensity: 0.25,
        roughness: 0.22,
        metalness: 0.85
      });
      const hubMat = new MatPhys({
        color: 0xe11d48,
        roughness: 0.26,
        metalness: 0.55
      });
      const spindleMat = new MatPhys({
        color: 0x475569,
        roughness: 0.36,
        metalness: 0.82
      });
      const kerfMat = new THREE.MeshBasicMaterial({
        color: 0xff3d00,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      // Main steel plate disc (thin 0.9mm kerf)
      const plateR = radius * 0.86;
      const plateGeo = new THREE.CylinderGeometry(plateR, plateR, 0.0009, 44);
      plateGeo.rotateX(Math.PI / 2);
      const plateMesh = new THREE.Mesh(plateGeo, steelMat);
      plateMesh.castShadow = true;

      const spinGrp = new THREE.Group();
      spinGrp.add(plateMesh);

      // 24 sharp carbide teeth around the 2-inch perimeter
      const teethCount = 24;
      const toothGeo = new THREE.BoxGeometry(radius * 0.17, radius * 0.08, 0.0012);
      const tipGeo = new THREE.BoxGeometry(radius * 0.07, radius * 0.06, 0.0014);
      for (let i = 0; i < teethCount; i++) {
        const ang = (i / teethCount) * Math.PI * 2;
        const tMesh = new THREE.Mesh(toothGeo, toothMat);
        const rMid = radius * 0.91;
        tMesh.position.set(Math.cos(ang) * rMid, Math.sin(ang) * rMid, 0);
        tMesh.rotation.z = ang + 0.36;
        spinGrp.add(tMesh);

        const cMesh = new THREE.Mesh(tipGeo, carbideTipMat);
        const rTip = radius * 0.975;
        cMesh.position.set(Math.cos(ang) * rTip, Math.sin(ang) * rTip, 0);
        cMesh.rotation.z = ang + 0.36;
        spinGrp.add(cMesh);
      }

      // Cooling expansion slots
      const slotGeo = new THREE.BoxGeometry(radius * 0.22, 0.0012, 0.0013);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const sMesh = new THREE.Mesh(slotGeo, toothMat);
        sMesh.position.set(Math.cos(ang) * radius * 0.56, Math.sin(ang) * radius * 0.56, 0);
        sMesh.rotation.z = ang + Math.PI / 2;
        spinGrp.add(sMesh);
      }

      // Center arbor flange & hex nut
      const arborGeo = new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, 0.0032, 20);
      arborGeo.rotateX(Math.PI / 2);
      spinGrp.add(new THREE.Mesh(arborGeo, hubMat));

      const boltGeo = new THREE.CylinderGeometry(radius * 0.10, radius * 0.10, 0.0046, 6);
      boltGeo.rotateX(Math.PI / 2);
      spinGrp.add(new THREE.Mesh(boltGeo, steelMat));

      grp.add(spinGrp);

      // Compact CNC spindle shaft & motor collar extending onto +Z (waste side, never hits kept wood)
      const shaftLen = radius * 1.45;
      const shaftGeo = new THREE.CylinderGeometry(radius * 0.13, radius * 0.15, shaftLen, 16);
      shaftGeo.rotateX(Math.PI / 2);
      const shaftMesh = new THREE.Mesh(shaftGeo, steelMat);
      shaftMesh.position.z = shaftLen * 0.5 + 0.002;
      grp.add(shaftMesh);

      const motorLen = radius * 1.65;
      const motorGeo = new THREE.CylinderGeometry(radius * 0.38, radius * 0.34, motorLen, 20);
      motorGeo.rotateX(Math.PI / 2);
      const motorMesh = new THREE.Mesh(motorGeo, spindleMat);
      motorMesh.position.z = shaftLen + motorLen * 0.5;
      grp.add(motorMesh);

      const ringGeo = new THREE.TorusGeometry(radius * 0.38, 0.0012, 8, 20);
      const ringMesh = new THREE.Mesh(ringGeo, hubMat);
      ringMesh.position.z = shaftLen + 0.003;
      grp.add(ringMesh);

      // Crisp glowing laser kerf ring around blade perimeter
      const kerfGeo = new THREE.RingGeometry(radius * 0.96, radius * 1.04, 44);
      const kerfMesh = new THREE.Mesh(kerfGeo, kerfMat);
      grp.add(kerfMesh);

      grp.userData.spinGrp = spinGrp;
      grp.userData.kerfMat = kerfMat;
      grp.userData.dispose = () => {
        const geos = new Set();
        const mats = new Set();
        grp.traverse((o) => {
          if (o.geometry) geos.add(o.geometry);
          if (o.material) mats.add(o.material);
        });
        geos.forEach(g => g.dispose());
        mats.forEach(m => m.dispose());
      };
      return grp;
    }
  /**
   * Sequentially splits a strut's uncut polyhedron by `cutPlanes`, returning:
   *   - `keptPoly`: final mitered strut polyhedron
   *   - `chunks`: array of `{ poly, normal, offset, centroid }` for EVERY chopped-off wood piece!
   */
  static splitStrutWithSawPlanes(strut, nodePt, endKey, uncutPoly, cutPlanes) {
    if (typeof StrutCutter === 'undefined' || !uncutPoly || !cutPlanes || !cutPlanes.length) {
      return { keptPoly: uncutPoly, chunks: [] };
    }
    const tag = endKey === 'a' ? 'cutA' : 'cutB';
    let cur = uncutPoly;
    const chunks = [];

    for (let i = 0; i < cutPlanes.length; i++) {
      const cp = cutPlanes[i];
      const n = StrutCutter._norm(cp.normal);
      const off = cp.offset;

      // Exact complementary off-cut wedge on the discarded side (x . n >= off)
      const negN = { x: -n.x, y: -n.y, z: -n.z };
      const wastePoly = StrutCutter.clipPolyhedron(cur, negN, -off, {
        isCut: true,
        tag: 'sawWaste',
        cutKey: `waste_${endKey}_${i}`
      });

      const nextKept = StrutCutter.clipPolyhedron(cur, n, off, {
        isCut: true,
        tag,
        cutKey: `${endKey}_${i}`,
        neighborId: cp.neighborId || null
      });

      if (wastePoly && wastePoly.length >= 4 && StrutCutter.computePolyhedronVolume(wastePoly) > 1e-8) {
        let cx = 0, cy = 0, cz = 0, cnt = 0;
        for (const f of wastePoly) {
          for (const v of f.verts) { cx += v.x; cy += v.y; cz += v.z; cnt++; }
        }
        const centroid = cnt ? { x: cx / cnt, y: cy / cnt, z: cz / cnt } : { ...nodePt };
        chunks.push({ poly: wastePoly, normal: n, offset: off, centroid });
      }

      if (nextKept && nextKept.length >= 4) {
        cur = nextKept;
      }
    }

    return { keptPoly: cur, chunks };
  }

  /**
   * Builds a smooth superellipse strut BufferGeometry in the strut's local frame (Z along axis):
   *   - `roundness = 1.0`: exact circular wooden dowel of radius `dowelR`
   *   - `roundness = 0.0`: crisp rectangular board of half-extents `(hw, hh)`
   */
  static buildSuperellipseStrutGeo(THREE, strut, roundness = 1.0, zStart = null, zEnd = null) {
    const hw = strut.w * 0.5;
    const hh = strut.h * 0.5;
    const dowelR = Math.min(0.014, Math.max(0.0085, Math.min(hw, hh) * 0.96));
    const r = Math.max(0, Math.min(1, roundness));
    const s = r * r * (3 - 2 * r);

    const rx = hw * (1 - s) + dowelR * s;
    const ry = hh * (1 - s) + dowelR * s;
    // Exponent p = 2 (circle) -> 24 (crisp rectangle)
    const expP = 2.0 + Math.pow(1 - s, 1.85) * 22.0;
    const invPow = 2.0 / expP;

    const halfLen = (strut.totalLength || strut.centerLength || 0.45) * 0.5;
    const z0 = zStart !== null ? zStart : -halfLen;
    const z1 = zEnd !== null ? zEnd : halfLen;

    const segs = 28;
    const ringPts = [];
    for (let i = 0; i < segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      const px = rx * Math.sign(ct) * Math.pow(Math.abs(ct), invPow);
      const py = ry * Math.sign(st) * Math.pow(Math.abs(st), invPow);
      ringPts.push([px, py]);
    }

    const pos = [];
    const nrm = [];

    const pushTri = (ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz) => {
      pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      nrm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    };

    // Smooth side quads (using analytical radial normals so WoodMaterial3D looks glassy & natural!)
    const ringNormals = ringPts.map(([px, py]) => {
      const gx = Math.sign(px) * Math.pow(Math.max(1e-5, Math.abs(px) / rx), expP - 1) / rx;
      const gy = Math.sign(py) * Math.pow(Math.max(1e-5, Math.abs(py) / ry), expP - 1) / ry;
      const l = Math.hypot(gx, gy) || 1;
      return [gx / l, gy / l];
    });

    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      const [ax, ay] = ringPts[i], [bx, by] = ringPts[ni];
      const [nax, nay] = ringNormals[i], [nbx, nby] = ringNormals[ni];

      pos.push(ax, ay, z0, bx, by, z0, bx, by, z1);
      nrm.push(nax, nay, 0, nbx, nby, 0, nbx, nby, 0);

      pos.push(ax, ay, z0, bx, by, z1, ax, ay, z1);
      nrm.push(nax, nay, 0, nbx, nby, 0, nax, nay, 0);
    }

    // End caps
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      const [ax, ay] = ringPts[i], [bx, by] = ringPts[ni];
      pushTri(0, 0, z0, bx, by, z0, ax, ay, z0, 0, 0, -1);
      pushTri(0, 0, z1, ax, ay, z1, bx, by, z1, 0, 0, 1);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.computeBoundingBox();
    return geo;
  }

  /**
   * Builds a clean 3-dowel Ball-and-Stick Toy Joint that smoothly expands into a Dowel Catenary Arch.
   */
  static createToyJointModel() {
    const P0 = { id: 0, x: 0, y: 0.42, z: 0 };
    const arm = 0.28;
    const d0 = { x:  0.65, y: -0.58, z:  0.49 };
    const d1 = { x: -0.68, y: -0.54, z:  0.50 };
    const d2 = { x:  0.02, y:  0.76, z: -0.65 };
    const norm = (d) => { const l = Math.hypot(d.x, d.y, d.z) || 1; return { x: d.x/l, y: d.y/l, z: d.z/l }; };
    const dirs = [norm(d0), norm(d1), norm(d2)];
    const nodes = [P0, ...dirs.map((d, idx) => ({ id: idx + 1, x: P0.x + d.x * arm, y: P0.y + d.y * arm, z: P0.z + d.z * arm }))];
    const struts = dirs.map((_, idx) => ({
      id: idx, a: 0, b: idx + 1, profileId: '1x2', roll: 0,
      customW: 0.018, customH: 0.018, priorityBias: 0, explodeOffset: 0
    }));
    return new TrussModel({ seed: 101, mode: 'single', nodes, struts, margin: 0.002 });
  }

  /**
   * Builds a dramatic tapered Helical Twisted Triangle Christmas-Tree Cone model (4 bays + finial cone tip).
   */
  static createChristmasTreeModel() {
    if (typeof SculptureGenerator !== 'undefined') {
      return SculptureGenerator.generateSpiralHorn({
        seed: 2026,
        bays: 4,
        height: 1.48,
        orbit: 0.08,
        tubeR: 0.40,
        taper: 0.72,
        turns: 0.52,
        twistDeg: 118,
        capStyle: 'finial',
        profiles: ['2x2', '1x3', '1x2', 'lath'],
        randomRoll: true
      });
    }
    return TrussModel.generateTetrahedralTruss({ seed: 2026, nodeCount: 7 });
  }

  static computeCutPlungeFrame(THREE, chunk, bladeRadius = 0.068, arborRadius = 0.011, cameraDir = null) {
      const n = new THREE.Vector3(chunk.normal.x, chunk.normal.y, chunk.normal.z).normalize();
      const off = chunk.offset;

      const facePts = [];
      for (const f of (chunk.poly || [])) {
        for (const v of (f.verts || [])) {
          const dist = v.x * n.x + v.y * n.y + v.z * n.z - off;
          if (Math.abs(dist) < 0.0012) {
            facePts.push(new THREE.Vector3(v.x, v.y, v.z));
          }
        }
      }

      const center = new THREE.Vector3();
      if (facePts.length > 0) {
        for (const p of facePts) center.add(p);
        center.divideScalar(facePts.length);
      } else {
        center.set(chunk.centroid.x, chunk.centroid.y, chunk.centroid.z);
      }

      const ref = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const t1 = new THREE.Vector3().crossVectors(ref, n).normalize();
      const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();

      const camVec = cameraDir ? cameraDir.clone().normalize() : new THREE.Vector3(0.3, 0.15, 0.94).normalize();
      let bestDir = t1.clone();
      let bestHalfSpan = 0.015;
      let bestScore = -Infinity;

      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        const cand = t1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(t2, Math.sin(ang)).normalize();
        let minP = Infinity, maxP = -Infinity;
        for (const p of facePts) {
          const pr = p.clone().sub(center).dot(cand);
          if (pr < minP) minP = pr;
          if (pr > maxP) maxP = pr;
        }
        const halfSpan = facePts.length >= 2 ? (maxP - minP) * 0.5 : 0.015;
        const camAlign = Math.abs(cand.dot(camVec));
        const lateralScore = 1.0 - camAlign;
        // Strongly prefer approaching from ABOVE (like a real miter/chop saw) so blade lifts UP while off-cut drops DOWN!
        const upBonus = cand.y * 3.4;
        const thinBonus = Math.max(0, 0.045 - halfSpan) * 20.0;
        const score = upBonus + lateralScore * 1.9 + thinBonus;
        if (score > bestScore) {
          bestScore = score;
          bestDir = cand;
          bestHalfSpan = halfSpan;
        }
      }

      if (!isFinite(bestHalfSpan)) bestHalfSpan = 0.015;
      const sweepTan = new THREE.Vector3().crossVectors(n, bestDir).normalize();
      let minT = Infinity, maxT = -Infinity;
      for (const p of facePts) {
        const pt = p.clone().sub(center).dot(sweepTan);
        if (pt < minT) minT = pt;
        if (pt > maxT) maxT = pt;
      }
      const halfCross = facePts.length >= 2 ? (maxT - minT) * 0.5 : 0.015;

      const minSafeArborDist = bestHalfSpan + arborRadius + 0.006;
      const fullThroughNeeded = bladeRadius - bestHalfSpan - 0.004;
      const cutCenterDist = Math.max(minSafeArborDist, Math.min(minSafeArborDist + 0.004, fullThroughNeeded));
      const waitDist = bestHalfSpan + bladeRadius + 0.034;

      return {
        faceCenter: center,
        normal: n,
        plungeDir: bestDir,
        sweepTan,
        halfThin: bestHalfSpan,
        halfCross,
        cutCenterDist,
        waitDist,
        facePts
      };
    }
  static computeSafeSawCamera(THREE, focusPos, strutOutDir, chunks = [], preferredDir = null) {
      const sDir = strutOutDir.clone().normalize();
      const pref = (preferredDir ? preferredDir.clone() : new THREE.Vector3(0.35, 0.16, 0.92)).normalize();
      const cutNormals = (chunks || []).map(ch => new THREE.Vector3(ch.normal.x, ch.normal.y, ch.normal.z).normalize());

      let bestDir = pref.clone();
      let bestScore = -Infinity;

      // Sample comfortable slightly-elevated 3/4 workshop angles (never underside, never staring down the stick or blade edge!)
      for (const yVal of [0.08, 0.18, 0.28]) {
        const hr = Math.sqrt(Math.max(0.01, 1 - yVal * yVal));
        for (let ai = 0; ai < 24; ai++) {
          const az = (ai / 24) * Math.PI * 2;
          const cand = new THREE.Vector3(Math.cos(az) * hr, yVal, Math.sin(az) * hr).normalize();

          // 1. Strongly prefer perpendicular to the stick axis (so stick runs cleanly across screen, never poking your face!)
          const stickPerp = 1.0 - Math.abs(cand.dot(sDir));
          if (stickPerp < 0.45) continue;

          // 2. For every cut plane, prefer a 35°-60° 3/4 angle so you see BOTH the cut face and the saw clearly (never edge-on toward your face!)
          let cutScore = 0;
          for (const cn of cutNormals) {
            const ad = Math.abs(cand.dot(cn)); // 0 = blade edge pointed straight at your face! 1 = flat spindle pointed at your face!
            const ideal = 1.0 - Math.abs(ad - 0.58) * 1.9;
            cutScore += ideal;
          }
          if (cutNormals.length) cutScore /= cutNormals.length;

          const prefBonus = cand.dot(pref) * 0.45;
          const score = stickPerp * 2.2 + cutScore * 1.8 + prefBonus;
          if (score > bestScore) {
            bestScore = score;
            bestDir = cand;
          }
        }
      }
      return bestDir;
    }

  static buildLaserCutPreview(THREE, facePts, normal, liftY = 0) {
      if (!facePts || facePts.length < 3) return null;
      const n = normal.clone().normalize();
      const center = new THREE.Vector3();
      for (const p of facePts) center.add(p);
      center.divideScalar(facePts.length);

      const ref = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const t1 = new THREE.Vector3().crossVectors(ref, n).normalize();
      const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();

      const ordered = facePts.map(p => {
        const d = p.clone().sub(center);
        return { p, ang: Math.atan2(d.dot(t2), d.dot(t1)) };
      }).sort((a, b) => a.ang - b.ang).map(x => x.p);

      const loopPts = ordered.map(p => new THREE.Vector3(p.x + n.x * 0.0005, p.y + liftY + n.y * 0.0005, p.z + n.z * 0.0005));
      loopPts.push(loopPts[0].clone());

      const geo = new THREE.BufferGeometry().setFromPoints(loopPts);
      const mat = new THREE.LineBasicMaterial({
        color: 0xff4d1a,
        transparent: true,
        opacity: 0.95,
        depthTest: true
      });
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 10;
      line.visible = false;
      return line;
    }

  static buildFingerJointGroup(THREE, model, opts = {}) {
    const grp = new THREE.Group();
    grp.name = 'SharedFingerJointStruts';
    if (typeof StrutCutter === 'undefined') return grp;

    const stubLen = opts.stubLen !== undefined ? opts.stubLen : 0.24;
    const nodeIdx = opts.nodeIdx !== undefined ? opts.nodeIdx : 0;

    for (const s of model.struts) {
      const isEndA = s.a === nodeIdx;
      const isEndB = s.b === nodeIdx;
      if (!isEndA && !isEndB) continue;
      const endKey = isEndA ? 'a' : 'b';
      const nodePt = model.nodes[nodeIdx];
      const uOut = isEndA ? s.dir : { x: -s.dir.x, y: -s.dir.y, z: -s.dir.z };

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
      strutGrp.userData = { strutId: s.id, basePos: xf.pos.clone(), explodeDir: eDir };

      const planes = StrutCutter.computeEndCutPlanes(model, s, endKey, {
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

      let miteredStub = baseStub;
      for (const vp of planes) {
        miteredStub = StrutCutter.clipPolyhedron(miteredStub, vp.normal, vp.offset, { isCut: true, tag: isEndA ? 'cutA' : 'cutB' });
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

      const zSlotBottom = Math.max(minZ + 0.018, maxCutZ + 0.012);
      const zFingerBase = zSlotBottom + 0.001;
      const shaftBackN = { x: -uOut.x, y: -uOut.y, z: -uOut.z };
      const nDotBack = nodePt.x * shaftBackN.x + nodePt.y * shaftBackN.y + nodePt.z * shaftBackN.z;
      const nDotFwd = nodePt.x * uOut.x + nodePt.y * uOut.y + nodePt.z * uOut.z;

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
          fPoly = StrutCutter.clipPolyhedron(fPoly, shaftBackN, nDotBack - zSlotBottom, { isCut: true, tag: isEndA ? 'cutA' : 'cutB' });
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

  static pickSawCameraAndFocus(THREE, heroPos, beamEntries, preferredDir = null) {
    const pref = (preferredDir ? preferredDir.clone() : new THREE.Vector3(0.35, 0.16, 0.92)).normalize();
    let bestFocus = beamEntries[0] || null;
    let bestZoomDir = pref.clone();
    let bestAvgCutNormal = new THREE.Vector3(0, 0, 1);
    let bestScore = -Infinity;

    for (const be of beamEntries) {
      if (!be.chunks || !be.chunks.length) continue;
      const sDir = be.outDir.clone().normalize();
      const avgN = new THREE.Vector3();
      for (const ch of be.chunks) avgN.add(ch.cutNormal);
      if (avgN.lengthSq() < 1e-4) avgN.copy(sDir).negate();
      else avgN.normalize();

      // Search camera directions that look straight onto the FRONT of the freshly revealed cut faces!
      let bestDirForBeam = pref.clone();
      let bestDirScore = -Infinity;
      for (const yVal of [0.06, 0.18, 0.30, 0.42]) {
        const hr = Math.sqrt(Math.max(0.01, 1 - yVal * yVal));
        for (let ai = 0; ai < 24; ai++) {
          const az = (ai / 24) * Math.PI * 2;
          const cand = new THREE.Vector3(Math.cos(az) * hr, yVal, Math.sin(az) * hr).normalize();
          const frontDot = cand.dot(avgN);
          if (frontDot < 0.38) continue; // MUST see the revealed front cut faces!
          const stickPerp = 1.0 - Math.abs(cand.dot(sDir));
          if (stickPerp < 0.32) continue;

          let cutBalance = 0;
          for (const ch of be.chunks) {
            const d = cand.dot(ch.cutNormal);
            cutBalance += Math.max(-0.5, d) * 1.4 - Math.abs(Math.abs(d) - 0.65) * 0.4;
          }
          cutBalance /= be.chunks.length;

          const score = frontDot * 3.0 + stickPerp * 1.4 + cutBalance + cand.dot(pref) * 0.35;
          if (score > bestDirScore) {
            bestDirScore = score;
            bestDirForBeam = cand;
          }
        }
      }

      const beamScore = bestDirScore + be.chunks.length * 1.6 + (be.strut.w + be.strut.h) * 10;
      if (beamScore > bestScore) {
        bestScore = beamScore;
        bestFocus = be;
        bestZoomDir = bestDirForBeam;
        bestAvgCutNormal = avgN;
      }
    }

    return { focusEntry: bestFocus, zoomDir: bestZoomDir, avgCutNormal: bestAvgCutNormal };
  }

  static evalSawTravelArc(THREE, prevExit, nextEntry, heroPos, outDir, trU) {
    const axis = outDir.clone().normalize();
    const rel0 = prevExit.pos.clone().sub(heroPos);
    const rel1 = nextEntry.pos.clone().sub(heroPos);

    const z0 = rel0.dot(axis);
    const z1 = rel1.dot(axis);
    const rv0 = rel0.clone().addScaledVector(axis, -z0);
    const rv1 = rel1.clone().addScaledVector(axis, -z1);

    const r0 = rv0.length();
    const r1 = rv1.length();
    const fallback = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 1, 0));
    if (fallback.lengthSq() < 1e-4) fallback.set(1, 0, 0);
    fallback.normalize();

    const d0 = r0 > 1e-4 ? rv0.clone().divideScalar(r0) : fallback.clone();
    const d1 = r1 > 1e-4 ? rv1.clone().divideScalar(r1) : fallback.clone();

    // Slerp radial direction around `axis` (prefer upper side if nearly 180° opposite)
    let rDir = new THREE.Vector3();
    const dot = Math.max(-1, Math.min(1, d0.dot(d1)));
    if (dot > 0.999) {
      rDir.copy(d1);
    } else if (dot < -0.94) {
      let midPerp = new THREE.Vector3().crossVectors(axis, d0).normalize();
      if (midPerp.y < 0) midPerp.negate();
      const ang = Math.PI * trU;
      rDir.copy(d0).multiplyScalar(Math.cos(ang)).addScaledVector(midPerp, Math.sin(ang)).normalize();
    } else {
      const theta = Math.acos(dot);
      const sinT = Math.sin(theta);
      rDir.copy(d0).multiplyScalar(Math.sin((1 - trU) * theta) / sinT)
        .addScaledVector(d1, Math.sin(trU * theta) / sinT).normalize();
    }

    const arc = Math.sin(trU * Math.PI);
    const safeMinR = Math.max(r0, r1, 0.112);
    const rCur = (r0 * (1 - trU) + r1 * trU) * (1 - arc) + (safeMinR + 0.032) * arc;
    const zCur = (z0 * (1 - trU) + z1 * trU) - arc * 0.055;

    const pos = heroPos.clone().addScaledVector(axis, zCur).addScaledVector(rDir, rCur);
    const quat = prevExit.quat.clone().slerp(nextEntry.quat, trU);
    return { pos, quat };
  }

  static createStoryArchContext(THREE, opts = {}) {
      const archModel = typeof ArchGenerator !== 'undefined'
        ? ArchGenerator.generateCatenaryArch({
            seed: opts.seed !== undefined ? opts.seed : 42071,
            bays: opts.bays !== undefined ? opts.bays : 4,
            span: opts.span !== undefined ? opts.span : 1.28,
            height: opts.height !== undefined ? opts.height : 0.68,
            depth: opts.depth !== undefined ? opts.depth : 0.38,
            ribHeight: opts.ribHeight !== undefined ? opts.ribHeight : 0.21,
            taper: opts.taper !== undefined ? opts.taper : 0.34,
            k: opts.k !== undefined ? opts.k : 1.5
          })
        : TrussModel.generateTetrahedralTruss({ seed: 42071, nodeCount: 6 });
      archModel.computeGeometry();

      // Estimate floor ground offset so arch sits cleanly on y = 0
      let minY = Infinity, maxY = -Infinity;
      let minX = Infinity, maxX = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;
      for (const n of archModel.nodes) {
        if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
        if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
        if (n.z < minZ) minZ = n.z; if (n.z > maxZ) maxZ = n.z;
      }
      const liftY = Math.max(0, -minY + 0.022);
      const archCenter = new THREE.Vector3(
        (minX + maxX) * 0.5,
        (minY + maxY) * 0.5 + liftY,
        (minZ + maxZ) * 0.5
      );
      const archSize = new THREE.Vector3(
        Math.max(0.4, maxX - minX),
        Math.max(0.3, maxY - minY),
        Math.max(0.25, maxZ - minZ)
      );

      // Pick the front-facing inner-crown 5-way node (high up, front +Z side, unobstructed from under the arch!)
      let heroIdx = 0;
      let bestScore = -Infinity;
      for (let i = 0; i < archModel.nodes.length; i++) {
        const inc = archModel.nodeStruts[i] || [];
        if (inc.length < 4) continue;
        const n = archModel.nodes[i];
        const wy = n.y + liftY;
        const relH = (wy - (minY + liftY)) / Math.max(0.2, maxY - minY);
        const centerBonus = 1.0 - Math.min(1.0, Math.abs(n.x - archCenter.x) / Math.max(0.25, archSize.x * 0.5));
        const frontBonus = n.z > 0.02 ? 1.4 : (n.z < -0.02 ? -0.4 : 0.4);
        const valBonus = inc.length === 5 ? 1.5 : (inc.length === 6 ? 1.1 : 0.7);
        const score = relH * 2.2 + centerBonus * 1.8 + frontBonus + valBonus;
        if (score > bestScore) { bestScore = score; heroIdx = i; }
      }

      const hn = archModel.nodes[heroIdx] || archModel.nodes[0];
      const heroPos = new THREE.Vector3(hn.x, hn.y + liftY, hn.z);

      // Find a clean, strut-free front/slightly-below hero view direction for that exact node
      const inc = archModel.nodeStruts[heroIdx] || [];
      const strutDirs = inc.map(e => new THREE.Vector3(e.outDir.x, e.outDir.y, e.outDir.z).normalize());
      let heroViewDir = new THREE.Vector3(0.24, -0.14, 0.96).normalize();
      let bestDirScore = -Infinity;
      for (const yVal of [-0.22, -0.12, -0.02, 0.10]) {
        const hr = Math.sqrt(Math.max(0.01, 1 - yVal * yVal));
        for (let ai = 0; ai < 24; ai++) {
          const az = -1.1 + (ai / 23) * 2.2; // front hemisphere (+Z)
          const cand = new THREE.Vector3(Math.sin(az) * hr, yVal, Math.cos(az) * hr).normalize();
          let minAng = Infinity;
          for (const d of strutDirs) {
            minAng = Math.min(minAng, Math.acos(Math.max(-1, Math.min(1, cand.dot(d)))));
          }
          if (minAng < 0.42) continue;
          const score = minAng * 2.2 + cand.z * 1.4 - Math.abs(yVal + 0.08) * 1.2;
          if (score > bestDirScore) { bestDirScore = score; heroViewDir = cand; }
        }
      }

      const heroCamDist = 0.295;
      const heroCamPos = heroPos.clone().addScaledVector(heroViewDir, heroCamDist);
      if (heroCamPos.y < 0.08) heroCamPos.y = 0.08;

      return {
        archModel,
        liftY,
        archCenter,
        archSize,
        heroIdx,
        heroPos,
        heroViewDir,
        heroCamDist,
        heroCamPos,
        heroCamTgt: heroPos.clone(),
        strutDirs
      };
    }

  static evalOffcutDropPose(THREE, ch, dtDrop) {
      const t = Math.max(0, dtDrop);

      // Pure horizontal separation away from the cut face (strictly y = 0 so it NEVER kicks upward!)
      const horizOut = new THREE.Vector3(ch.cutNormal.x, 0, ch.cutNormal.z);
      if (horizOut.lengthSq() < 0.02) {
        // Nearly horizontal cut face: nudge gently outward perpendicular to the saw plunge
        const p = ch.plungeDir || ch.sweepDir || new THREE.Vector3(1, 0, 0);
        horizOut.set(-p.x, 0, -p.z);
      }
      if (horizOut.lengthSq() < 0.01) horizOut.set(1, 0, 0);
      horizOut.normalize();

      // Small smooth horizontal drift (max ~3.2 cm) + clean downward ballistic fall under gravity
      const horizDisp = 0.032 * (1.0 - Math.exp(-t * 2.6)) + 0.014 * t;
      const vertDisp = -0.024 * t - 0.5 * 0.78 * t * t;

      const pos = ch.basePos.clone()
        .addScaledVector(horizOut, horizDisp)
        .add(new THREE.Vector3(0, vertDisp, 0));

      // Natural gentle forward tumble around horizontal axis perpendicular to horizOut
      const tumbleAxis = new THREE.Vector3(horizOut.z, 0, -horizOut.x).normalize();
      const qSpin = new THREE.Quaternion().setFromAxisAngle(tumbleAxis, t * 2.1);
      const quat = ch.baseQuat.clone().premultiply(qSpin);

      return { pos, quat, visible: t < 1.55 };
    }

  static createSolidSectionPlaneRig(THREE, opts = {}) {
      const planeSize = opts.planeSize || 0.25;
      const texRes = opts.texRes || 224;
      const wallThickness = opts.wallThickness || 0.0018;

      const canvas = document.createElement('canvas');
      canvas.width = texRes;
      canvas.height = texRes;
      const ctx = canvas.getContext('2d');
      const imgData = ctx.createImageData(texRes, texRes);

      const capTex = new THREE.CanvasTexture(canvas);
      capTex.minFilter = THREE.LinearFilter;
      capTex.magFilter = THREE.LinearFilter;
      capTex.generateMipmaps = false;

      const group = new THREE.Group();
      group.name = 'SolidSectionPlaneRig';

      // 1. Opaque solid cross-section cap mesh (draws ONLY the solid shell wall + solid epoxy resin;
      //    wood regions stay alpha=0 so the exact StrutCutter-clipped 3D walnut caps shine right through!)
      const capGeo = new THREE.PlaneGeometry(planeSize, planeSize);
      const capMat = new THREE.MeshBasicMaterial({
        map: capTex,
        transparent: true,
        alphaTest: 0.45,
        depthWrite: true,
        side: THREE.DoubleSide
      });
      const capMesh = new THREE.Mesh(capGeo, capMat);
      capMesh.renderOrder = 11;
      group.add(capMesh);

      // 2. Sleek translucent oblique glass slicer sheet (visibly travels through space around the joint!)
      const sheetGeo = new THREE.PlaneGeometry(planeSize * 1.12, planeSize * 1.12);
      const sheetMat = new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.14,
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
      sheetMesh.position.z = 0.0004;
      sheetMesh.renderOrder = 14;
      group.add(sheetMesh);

      // Crisp glowing border frame around the translucent slicer plane
      const halfF = planeSize * 0.56;
      const borderPts = [
        new THREE.Vector3(-halfF, -halfF, 0.0005),
        new THREE.Vector3( halfF, -halfF, 0.0005),
        new THREE.Vector3( halfF,  halfF, 0.0005),
        new THREE.Vector3(-halfF,  halfF, 0.0005),
        new THREE.Vector3(-halfF, -halfF, 0.0005)
      ];
      const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
      const borderMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72
      });
      const borderLine = new THREE.Line(borderGeo, borderMat);
      borderLine.renderOrder = 15;
      group.add(borderLine);

      const pointInsidePoly = (x, y, z, faces) => {
        for (let i = 0; i < faces.length; i++) {
          const f = faces[i];
          const v0 = f.verts[0];
          const n = f.normal;
          if ((x - v0.x) * n.x + (y - v0.y) * n.y + (z - v0.z) * n.z > 0.00025) return false;
        }
        return true;
      };

      const update = (sliceCenterModel, planeNormal, evalOuterFn, woodPolys, liftY = 0, shellHex = '#d91636', epoxyHex = '#d9821e') => {
        const n = planeNormal.clone().normalize();
        const ref = Math.abs(n.y) < 0.88 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        const uAx = new THREE.Vector3().crossVectors(ref, n).normalize();
        const vAx = new THREE.Vector3().crossVectors(n, uAx).normalize();

        // Orient & position the plane rig in WORLD space (matching storyLiftY)
        const basis = new THREE.Matrix4().makeBasis(uAx, vAx, n);
        group.quaternion.setFromRotationMatrix(basis);
        group.position.set(sliceCenterModel.x, sliceCenterModel.y + liftY, sliceCenterModel.z);
        // Slight tiny inset behind clip plane so clipped 3D wood end-caps win depth cleanly without Z-fighting
        capMesh.position.z = -0.00018;

        const sCol = new THREE.Color(shellHex);
        const eCol = new THREE.Color(epoxyHex);
        const sr = Math.round(sCol.r * 255), sg = Math.round(sCol.g * 255), sb = Math.round(sCol.b * 255);
        const er = Math.round(eCol.r * 255), eg = Math.round(eCol.g * 255), eb = Math.round(eCol.b * 255);

        const data = imgData.data;
        const half = planeSize * 0.5;
        const step = planeSize / texRes;
        const ux = uAx.x, uy = uAx.y, uz = uAx.z;
        const vx = vAx.x, vy = vAx.y, vz = vAx.z;
        const cx = sliceCenterModel.x, cy = sliceCenterModel.y, cz = sliceCenterModel.z;
        const rBoundSq = (half * 0.96) * (half * 0.96);

        // Evaluate exact SDF + wood containment on every pixel of the oblique plane!
        for (let py = 0; py < texRes; py++) {
          // Canvas Y=0 is top (+vAx in Three.js PlaneGeometry UV!)
          const ly = half - (py + 0.5) * step;
          const rowOff = py * texRes * 4;
          for (let px = 0; px < texRes; px++) {
            const lx = -half + (px + 0.5) * step;
            const idx = rowOff + px * 4;

            if (lx * lx + ly * ly > rBoundSq) {
              data[idx + 3] = 0;
              continue;
            }

            const wx = cx + ux * lx + vx * ly;
            const wy = cy + uy * lx + vy * ly;
            const wz = cz + uz * lx + vz * ly;

            const dOut = evalOuterFn(wx, wy, wz);
            if (dOut > 0.00035) {
              data[idx + 3] = 0;
              continue;
            }

            // Check if point lies inside any clipped wood strut (leave transparent so real 3D walnut cap shows!)
            let inWood = false;
            if (woodPolys && woodPolys.length) {
              for (let wi = 0; wi < woodPolys.length; wi++) {
                if (pointInsidePoly(wx, wy, wz, woodPolys[wi])) { inWood = true; break; }
              }
            }
            if (inWood) {
              data[idx + 3] = 0;
              continue;
            }

            // Subtle diagonal CAD hatch / depth modulation so the solid cut surface reads crisply!
            const hatch = 0.93 + 0.07 * Math.sin((px + py) * 0.72);
            if (dOut >= -wallThickness) {
              // Solid thin 3D-printed shell wall cross-section (crisp bright ruby ring + bright outer edge!)
              const edgeGlow = dOut > -0.00045 ? 1.18 : 1.0;
              data[idx]     = Math.min(255, Math.round(sr * hatch * edgeGlow + 24));
              data[idx + 1] = Math.min(255, Math.round(sg * hatch * edgeGlow + 10));
              data[idx + 2] = Math.min(255, Math.round(sb * hatch * edgeGlow + 14));
              data[idx + 3] = 255;
            } else {
              // Solid injected golden-amber epoxy resin cross-section (rich warm translucent-style sheen!)
              const depthShade = 0.86 + 0.22 * Math.min(1, (-dOut - wallThickness) / 0.012);
              const speckle = 0.95 + 0.05 * Math.sin(px * 1.9 + py * 2.3);
              data[idx]     = Math.min(255, Math.round(er * depthShade * speckle));
              data[idx + 1] = Math.min(255, Math.round(eg * depthShade * speckle));
              data[idx + 2] = Math.min(255, Math.round(eb * depthShade * speckle));
              data[idx + 3] = 255;
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        capTex.needsUpdate = true;
      };

      const dispose = () => {
        if (group.parent) group.parent.remove(group);
        capGeo.dispose(); capMat.dispose(); capTex.dispose();
        sheetGeo.dispose(); sheetMat.dispose();
        borderGeo.dispose(); borderMat.dispose();
      };

      return { group, capMesh, sheetMesh, borderLine, update, dispose };
    }
}

globalThis.CinemaProps = CinemaProps;
if (typeof module !== 'undefined' && module.exports) module.exports = CinemaProps;