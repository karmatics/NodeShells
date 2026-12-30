/**
 * ShrinkWrapMorph — Temporally coherent, fixed-topology subdivided-icosphere
 * active shrink-wrap solver for liquid-smooth SDF morphing with zero voxel boiling.
 */
class ShrinkWrapMorph {
  static _icoCache = new Map();

  static _getUnitIcosphere(subdiv = 5) {
    const level = Math.max(3, Math.min(6, subdiv | 0));
    if (ShrinkWrapMorph._icoCache.has(level)) return ShrinkWrapMorph._icoCache.get(level);

    const t = (1 + Math.sqrt(5)) * 0.5;
    const rawPts = [
      [-1,  t,  0], [ 1,  t,  0], [-1, -t,  0], [ 1, -t,  0],
      [ 0, -1,  t], [ 0,  1,  t], [ 0, -1, -t], [ 0,  1, -t],
      [ t,  0, -1], [ t,  0,  1], [-t,  0, -1], [-t,  0,  1]
    ];
    let verts = rawPts.map(([x, y, z]) => {
      const l = Math.hypot(x, y, z) || 1;
      return [x / l, y / l, z / l];
    });

    let faces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];

    // Verify outward CCW winding on base icosahedron
    for (let i = 0; i < faces.length; i++) {
      const [ia, ib, ic] = faces[i];
      const a = verts[ia], b = verts[ib], c = verts[ic];
      const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
      const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
      const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
      const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      if (cx * nx + cy * ny + cz * nz < 0) faces[i] = [ia, ic, ib];
    }

    for (let s = 0; s < level; s++) {
      const midCache = new Map();
      const getMid = (i1, i2) => {
        const key = i1 < i2 ? `${i1}_${i2}` : `${i2}_${i1}`;
        if (midCache.has(key)) return midCache.get(key);
        const a = verts[i1], b = verts[i2];
        let mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5, mz = (a[2] + b[2]) * 0.5;
        const l = Math.hypot(mx, my, mz) || 1;
        mx /= l; my /= l; mz /= l;
        const idx = verts.length;
        verts.push([mx, my, mz]);
        midCache.set(key, idx);
        return idx;
      };

      const nextFaces = new Array(faces.length * 4);
      let p = 0;
      for (let i = 0; i < faces.length; i++) {
        const [a, b, c] = faces[i];
        const ab = getMid(a, b);
        const bc = getMid(b, c);
        const ca = getMid(c, a);
        nextFaces[p++] = [a, ab, ca];
        nextFaces[p++] = [b, bc, ab];
        nextFaces[p++] = [c, ca, bc];
        nextFaces[p++] = [ab, bc, ca];
      }
      faces = nextFaces;
    }

    const vCount = verts.length;
    const unitPos = new Float32Array(vCount * 3);
    for (let i = 0; i < vCount; i++) {
      unitPos[i * 3] = verts[i][0];
      unitPos[i * 3 + 1] = verts[i][1];
      unitPos[i * 3 + 2] = verts[i][2];
    }

    const tris = new Uint32Array(faces.length * 3);
    const adjSets = Array.from({ length: vCount }, () => new Set());
    for (let i = 0; i < faces.length; i++) {
      const [a, b, c] = faces[i];
      tris[i * 3] = a; tris[i * 3 + 1] = b; tris[i * 3 + 2] = c;
      adjSets[a].add(b); adjSets[a].add(c);
      adjSets[b].add(a); adjSets[b].add(c);
      adjSets[c].add(a); adjSets[c].add(b);
    }
    const adj = adjSets.map(s => Int32Array.from(s));

    const packed = { level, vCount, unitPos, tris, adj };
    ShrinkWrapMorph._icoCache.set(level, packed);
    return packed;
  }

  static createSession(THREE, center, radius = 0.05, subdiv = 5) {
    const base = ShrinkWrapMorph._getUnitIcosphere(subdiv);
    const vCount = base.vCount;
    const pos = new Float32Array(vCount * 3);
    const nrm = new Float32Array(vCount * 3);
    const cx = center.x || 0, cy = center.y || 0, cz = center.z || 0;

    for (let i = 0; i < vCount; i++) {
      const i3 = i * 3;
      const nx = base.unitPos[i3], ny = base.unitPos[i3 + 1], nz = base.unitPos[i3 + 2];
      pos[i3]     = cx + nx * radius;
      pos[i3 + 1] = cy + ny * radius;
      pos[i3 + 2] = cz + nz * radius;
      nrm[i3]     = nx;
      nrm[i3 + 1] = ny;
      nrm[i3 + 2] = nz;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setIndex(new THREE.BufferAttribute(base.tris, 1));

    return {
      vCount,
      pos,
      nrm,
      gradBuf: new Float32Array(vCount * 3),
      tmpBuf: new Float32Array(vCount * 3),
      tmpNrm: new Float32Array(vCount * 3),
      tris: base.tris,
      adj: base.adj,
      geo
    };
  }

  static resetToSphere(session, center, radius) {
    const base = ShrinkWrapMorph._getUnitIcosphere(
      session.vCount > 20000 ? 6 : (session.vCount > 5000 ? 5 : (session.vCount > 1500 ? 4 : 3))
    );
    const cx = center.x || 0, cy = center.y || 0, cz = center.z || 0;
    const { pos, nrm, vCount } = session;
    for (let i = 0; i < vCount; i++) {
      const i3 = i * 3;
      const nx = base.unitPos[i3], ny = base.unitPos[i3 + 1], nz = base.unitPos[i3 + 2];
      pos[i3] = cx + nx * radius;
      pos[i3 + 1] = cy + ny * radius;
      pos[i3 + 2] = cz + nz * radius;
      nrm[i3] = nx; nrm[i3 + 1] = ny; nrm[i3 + 2] = nz;
    }
  }

  static step(session, evalFn, opts = {}) {
    const { vCount, pos, nrm, gradBuf, tmpBuf, tmpNrm, tris, adj } = session;
    const steps = opts.steps !== undefined ? opts.steps : 8;
    const finalProj = opts.finalProj !== undefined ? opts.finalProj : 1;
    const maxStep = opts.maxStep !== undefined ? opts.maxStep : 0.0026;
    const tangWeight = opts.tangWeight !== undefined ? opts.tangWeight : 0.36;
    const h = 0.00035;

    for (let it = 0; it < steps; it++) {
      // 1. 4-tap symmetric tetrahedral SDF value + gradient (43% fewer SDF evals!)
      for (let vi = 0; vi < vCount; vi++) {
        const i3 = vi * 3;
        const vx = pos[i3], vy = pos[i3 + 1], vz = pos[i3 + 2];
        const d0 = evalFn(vx + h, vy - h, vz - h);
        const d1 = evalFn(vx - h, vy - h, vz + h);
        const d2 = evalFn(vx - h, vy + h, vz - h);
        const d3 = evalFn(vx + h, vy + h, vz + h);
        const d = (d0 + d1 + d2 + d3) * 0.25;
        let gx = d0 - d1 - d2 + d3;
        let gy = -d0 - d1 + d2 + d3;
        let gz = -d0 + d1 - d2 + d3;
        const gLen = Math.hypot(gx, gy, gz);
        if (gLen > 1e-7) {
          gx /= gLen; gy /= gLen; gz /= gLen;
          const s = Math.max(-maxStep, Math.min(maxStep, d * 0.74));
          pos[i3]     = vx - gx * s;
          pos[i3 + 1] = vy - gy * s;
          pos[i3 + 2] = vz - gz * s;
        } else {
          gx = nrm[i3]; gy = nrm[i3 + 1]; gz = nrm[i3 + 2];
        }
        gradBuf[i3] = gx; gradBuf[i3 + 1] = gy; gradBuf[i3 + 2] = gz;
      }

      // 2. Tangential-only Laplacian vertex equalization (preserves volume & crisp fillets!)
      if (tangWeight > 0.001) {
        for (let vi = 0; vi < vCount; vi++) {
          const i3 = vi * 3;
          const nb = adj[vi];
          const vx = pos[i3], vy = pos[i3 + 1], vz = pos[i3 + 2];
          let sx = 0, sy = 0, sz = 0;
          for (let k = 0; k < nb.length; k++) {
            const j3 = nb[k] * 3;
            sx += pos[j3]; sy += pos[j3 + 1]; sz += pos[j3 + 2];
          }
          const inv = 1 / nb.length;
          const dx = sx * inv - vx, dy = sy * inv - vy, dz = sz * inv - vz;
          const gx = gradBuf[i3], gy = gradBuf[i3 + 1], gz = gradBuf[i3 + 2];
          const dot = dx * gx + dy * gy + dz * gz;
          tmpBuf[i3]     = vx + (dx - dot * gx) * tangWeight;
          tmpBuf[i3 + 1] = vy + (dy - dot * gy) * tangWeight;
          tmpBuf[i3 + 2] = vz + (dz - dot * gz) * tangWeight;
        }
        pos.set(tmpBuf);
      }
    }

    // 3. Final exact surface projection
    for (let p = 0; p < finalProj; p++) {
      for (let vi = 0; vi < vCount; vi++) {
        const i3 = vi * 3;
        const vx = pos[i3], vy = pos[i3 + 1], vz = pos[i3 + 2];
        const d0 = evalFn(vx + h, vy - h, vz - h);
        const d1 = evalFn(vx - h, vy - h, vz + h);
        const d2 = evalFn(vx - h, vy + h, vz - h);
        const d3 = evalFn(vx + h, vy + h, vz + h);
        const d = (d0 + d1 + d2 + d3) * 0.25;
        let gx = d0 - d1 - d2 + d3;
        let gy = -d0 - d1 + d2 + d3;
        let gz = -d0 + d1 - d2 + d3;
        const gLen = Math.hypot(gx, gy, gz);
        if (gLen > 1e-7) {
          gx /= gLen; gy /= gLen; gz /= gLen;
          const s = Math.max(-0.0018, Math.min(0.0018, d * 0.88));
          pos[i3]     = vx - gx * s;
          pos[i3 + 1] = vy - gy * s;
          pos[i3 + 2] = vz - gz * s;
        }
      }
    }

    // 4. Area-weighted mesh vertex normals + 1 light normal polish pass for liquid-mirror HDR gloss
    nrm.fill(0);
    for (let i = 0; i < tris.length; i += 3) {
      const ia = tris[i] * 3, ib = tris[i + 1] * 3, ic = tris[i + 2] * 3;
      const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2];
      const e1x = pos[ib] - ax, e1y = pos[ib + 1] - ay, e1z = pos[ib + 2] - az;
      const e2x = pos[ic] - ax, e2y = pos[ic + 1] - ay, e2z = pos[ic + 2] - az;
      const nx = e1y * e2z - e1z * e2y;
      const ny = e1z * e2x - e1x * e2z;
      const nz = e1x * e2y - e1y * e2x;
      nrm[ia] += nx; nrm[ia + 1] += ny; nrm[ia + 2] += nz;
      nrm[ib] += nx; nrm[ib + 1] += ny; nrm[ib + 2] += nz;
      nrm[ic] += nx; nrm[ic + 1] += ny; nrm[ic + 2] += nz;
    }
    for (let vi = 0; vi < vCount; vi++) {
      const i3 = vi * 3;
      const l = Math.hypot(nrm[i3], nrm[i3 + 1], nrm[i3 + 2]) || 1;
      nrm[i3] /= l; nrm[i3 + 1] /= l; nrm[i3 + 2] /= l;
    }
    for (let vi = 0; vi < vCount; vi++) {
      const i3 = vi * 3;
      const nb = adj[vi];
      let sx = 0, sy = 0, sz = 0;
      for (let k = 0; k < nb.length; k++) {
        const j3 = nb[k] * 3;
        sx += nrm[j3]; sy += nrm[j3 + 1]; sz += nrm[j3 + 2];
      }
      const inv = 1 / nb.length;
      let nx = nrm[i3] * 0.68 + sx * inv * 0.32;
      let ny = nrm[i3 + 1] * 0.68 + sy * inv * 0.32;
      let nz = nrm[i3 + 2] * 0.68 + sz * inv * 0.32;
      const l = Math.hypot(nx, ny, nz) || 1;
      tmpNrm[i3] = nx / l; tmpNrm[i3 + 1] = ny / l; tmpNrm[i3 + 2] = nz / l;
    }
    nrm.set(tmpNrm);

    if (opts.updateGeo !== false && session.geo) {
      session.geo.getAttribute('position').needsUpdate = true;
      session.geo.getAttribute('normal').needsUpdate = true;
      session.geo.computeBoundingSphere();
    }
  }
}

globalThis.ShrinkWrapMorph = ShrinkWrapMorph;
if (typeof module !== 'undefined' && module.exports) module.exports = ShrinkWrapMorph;