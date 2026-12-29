/**
 * TrussModel — Pure-math 3D tetrahedral truss & arbitrary-angle joint generator.
 * Units are meters (with inch display labels). Stores exact orthonormal frames
 * and minimum "completely-through" overhangs for each strut end.
 */
class TrussModel {
  static STOCK_PROFILES = {
    '2x2':  { id: '2x2',  label: '2×2 (1.5"×1.5")',     w: 0.0381,  h: 0.0381, color: 0xd9a76a, maxCutsDefault: 3 },
    '1x3':  { id: '1x3',  label: '1×3 (0.75"×2.5")',    w: 0.01905, h: 0.0635, color: 0xe6c28b, maxCutsDefault: 3 },
    '1x2':  { id: '1x2',  label: '1×2 (0.75"×1.5")',    w: 0.01905, h: 0.0381, color: 0xc6884e, maxCutsDefault: 2 },
    'lath': { id: 'lath', label: 'Stick (0.25"×0.75")', w: 0.00635, h: 0.01905, color: 0xf0d6a3, maxCutsDefault: 1 }
  };

  constructor(data = {}) {
    this.seed = data.seed || Math.floor(Math.random() * 1e9);
    this.mode = data.mode || 'truss';
    this.nodes = data.nodes || [];     // [{ id, x, y, z }]
    this.struts = data.struts || [];   // [{ id, a, b, profileId, roll, ...computed }]
    this.margin = data.margin !== undefined ? data.margin : 0.004;
    this.computeGeometry();
  }

  static _makeRng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  static _vSub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
  static _vAdd(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
  static _vScale(a, s) { return { x: a.x * s, y: a.y * s, z: a.z * s }; }
  static _vDot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
  static _vCross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x
    };
  }
  static _vLen(a) { return Math.hypot(a.x, a.y, a.z); }
  static _vNorm(a) {
    const l = Math.hypot(a.x, a.y, a.z) || 1;
    return { x: a.x / l, y: a.y / l, z: a.z / l };
  }

  /**
   * Builds a deterministic orthonormal basis (ux, uy, uz) for a strut along uz
   * rotated axially by `roll` radians.
   */
  static buildStrutFrame(dir, roll = 0) {
    const uz = TrussModel._vNorm(dir);
    const ref = Math.abs(uz.y) < 0.92 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    const bx = TrussModel._vNorm(TrussModel._vCross(ref, uz));
    const by = TrussModel._vNorm(TrussModel._vCross(uz, bx));
    const c = Math.cos(roll);
    const s = Math.sin(roll);
    const ux = TrussModel._vAdd(TrussModel._vScale(bx, c), TrussModel._vScale(by, s));
    const uy = TrussModel._vAdd(TrussModel._vScale(bx, -s), TrussModel._vScale(by, c));
    return { ux, uy, uz };
  }

  /**
   * Generates a random non-rectilinear tetrahedral space frame with `nodeCount` nodes.
   * Each added node triangulates onto an existing face (3 new edges -> rigid tetrahedra).
   */
  static generateTetrahedralTruss(opts = {}) {
    const seed = opts.seed !== undefined ? opts.seed : Math.floor(Math.random() * 1e9);
    const rng = TrussModel._makeRng(seed);
    const nodeCount = Math.max(4, Math.min(12, opts.nodeCount || 5));
    const enabledProfiles = (opts.profiles && opts.profiles.length)
      ? opts.profiles.slice()
      : ['2x2', '1x3', '1x2'];
    const randomRoll = opts.randomRoll !== false;
    const scale = opts.scale || 0.65;

    const randRange = (lo, hi) => lo + rng() * (hi - lo);

    // Base triangle with organic variation (non-equilateral, non-rectilinear)
    const nodes = [
      { id: 0, x: -0.45 * scale, y: randRange(0.02, 0.08), z: 0.32 * scale },
      { id: 1, x:  0.48 * scale, y: randRange(0.02, 0.09), z: 0.25 * scale },
      { id: 2, x: randRange(-0.18, 0.18) * scale, y: randRange(0.04, 0.14), z: -0.46 * scale }
    ];

    const edgeSet = new Set();
    const edges = [];
    const addEdge = (a, b) => {
      const k = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (a === b || edgeSet.has(k)) return;
      edgeSet.add(k);
      edges.push([a, b]);
    };

    addEdge(0, 1);
    addEdge(1, 2);
    addEdge(2, 0);

    // First apex forms initial tetrahedron
    const apex = {
      id: 3,
      x: randRange(-0.22, 0.22) * scale,
      y: randRange(0.52, 0.78) * scale,
      z: randRange(-0.18, 0.20) * scale
    };
    nodes.push(apex);
    addEdge(3, 0);
    addEdge(3, 1);
    addEdge(3, 2);

    // Track triangular faces (oriented outward from interior centroid)
    const faces = [
      [0, 1, 2],
      [0, 1, 3],
      [1, 2, 3],
      [2, 0, 3]
    ];

    const minAngleCos = Math.cos((26 * Math.PI) / 180);

    for (let id = 4; id < nodeCount; id++) {
      let placed = null;
      let chosenFace = null;

      // Compute current center of mass so new tetrahedra grow outward
      const com = nodes.reduce((acc, n) => ({ x: acc.x + n.x / nodes.length, y: acc.y + n.y / nodes.length, z: acc.z + n.z / nodes.length }), { x: 0, y: 0, z: 0 });

      for (let attempt = 0; attempt < 40; attempt++) {
        // Prefer faces with higher index (outer frontier) to create an open truss
        const fIdx = Math.floor(Math.pow(rng(), 0.7) * faces.length);
        const face = faces[faces.length - 1 - fIdx];
        const p0 = nodes[face[0]], p1 = nodes[face[1]], p2 = nodes[face[2]];
        const fc = {
          x: (p0.x + p1.x + p2.x) / 3,
          y: (p0.y + p1.y + p2.y) / 3,
          z: (p0.z + p1.z + p2.z) / 3
        };
        let nrm = TrussModel._vNorm(TrussModel._vCross(TrussModel._vSub(p1, p0), TrussModel._vSub(p2, p0)));
        if (TrussModel._vDot(nrm, TrussModel._vSub(fc, com)) < 0) {
          nrm = TrussModel._vScale(nrm, -1);
        }

        const dist = randRange(0.42, 0.72) * scale;
        const jitter = {
          x: randRange(-0.22, 0.22) * scale,
          y: randRange(-0.14, 0.22) * scale,
          z: randRange(-0.22, 0.22) * scale
        };
        const cand = {
          id,
          x: fc.x + nrm.x * dist + jitter.x,
          y: Math.max(0.05, fc.y + nrm.y * dist + jitter.y),
          z: fc.z + nrm.z * dist + jitter.z
        };

        // Check minimum distance to all existing nodes
        let ok = true;
        for (const existing of nodes) {
          if (TrussModel._vLen(TrussModel._vSub(cand, existing)) < 0.30 * scale) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;

        // Check that the 3 new struts don't form overly acute angles at the face nodes or new node
        const newDirs = face.map(fi => TrussModel._vNorm(TrussModel._vSub(cand, nodes[fi])));
        for (let i = 0; i < 3 && ok; i++) {
          for (let j = i + 1; j < 3; j++) {
            if (Math.abs(TrussModel._vDot(newDirs[i], newDirs[j])) > minAngleCos) { ok = false; break; }
          }
          // Check against existing edges at face[i]
          const fi = face[i];
          const dOut = TrussModel._vNorm(TrussModel._vSub(cand, nodes[fi]));
          for (const [ea, eb] of edges) {
            if (ea === fi || eb === fi) {
              const other = ea === fi ? eb : ea;
              const dEx = TrussModel._vNorm(TrussModel._vSub(nodes[other], nodes[fi]));
              if (Math.abs(TrussModel._vDot(dOut, dEx)) > minAngleCos) { ok = false; break; }
            }
          }
        }
        if (ok) {
          placed = cand;
          chosenFace = face;
          break;
        }
      }

      if (!placed) {
        // Fallback outward placement on last face
        const face = faces[faces.length - 1];
        const p0 = nodes[face[0]], p1 = nodes[face[1]], p2 = nodes[face[2]];
        placed = {
          id,
          x: (p0.x + p1.x + p2.x) / 3 + randRange(0.25, 0.45) * scale,
          y: Math.max(0.08, (p0.y + p1.y + p2.y) / 3 + randRange(0.15, 0.35) * scale),
          z: (p0.z + p1.z + p2.z) / 3 + randRange(-0.25, 0.25) * scale
        };
        chosenFace = face;
      }

      nodes.push(placed);
      addEdge(id, chosenFace[0]);
      addEdge(id, chosenFace[1]);
      addEdge(id, chosenFace[2]);
      faces.push([chosenFace[0], chosenFace[1], id]);
      faces.push([chosenFace[1], chosenFace[2], id]);
      faces.push([chosenFace[2], chosenFace[0], id]);
    }

    // Center X/Z around origin
    const avgX = nodes.reduce((s, n) => s + n.x, 0) / nodes.length;
    const avgZ = nodes.reduce((s, n) => s + n.z, 0) / nodes.length;
    for (const n of nodes) {
      n.x -= avgX;
      n.z -= avgZ;
    }

    // Build struts with mixed profiles & arbitrary axial rolls
    const struts = edges.map(([a, b], idx) => {
      const profileId = enabledProfiles[Math.floor(rng() * enabledProfiles.length)];
      const roll = randomRoll ? rng() * Math.PI : 0;
      return { id: idx, a, b, profileId, roll };
    });

    return new TrussModel({
      seed,
      mode: 'truss',
      nodes,
      struts,
      margin: opts.margin !== undefined ? opts.margin : 0.004
    });
  }

  static generateSingleJoint(opts = {}) {
      const seed = opts.seed !== undefined ? opts.seed : Math.floor(Math.random() * 1e9);
      const rng = TrussModel._makeRng(seed);
      const strutCount = Math.max(3, Math.min(8, opts.strutCount || 5));
      const enabledProfiles = (opts.profiles && opts.profiles.length)
        ? opts.profiles.slice()
        : ['2x2', '1x3', '1x2', 'lath'];
      const randomRoll = opts.randomRoll !== false;
      const armLen = opts.armLen || 0.52;
      const hub = { id: 0, x: 0, y: 0.28, z: 0 };
      const nodes = [hub];
      const dirs = [];
      const minCos = Math.cos((36 * Math.PI) / 180);

      for (let i = 0; i < strutCount; i++) {
        let bestDir = null;
        for (let attempt = 0; attempt < 60; attempt++) {
          const u = rng() * 2 - 1;
          const phi = rng() * Math.PI * 2;
          const r = Math.sqrt(Math.max(0, 1 - u * u));
          const d = { x: r * Math.cos(phi), y: u, z: r * Math.sin(phi) };
          let ok = true;
          for (const prev of dirs) {
            if (Math.abs(TrussModel._vDot(d, prev)) > minCos) { ok = false; break; }
          }
          if (ok) { bestDir = d; break; }
        }
        if (!bestDir) {
          const ang = (i / strutCount) * Math.PI * 2;
          bestDir = TrussModel._vNorm({ x: Math.cos(ang), y: (i % 2 ? 0.45 : -0.35), z: Math.sin(ang) });
        }
        dirs.push(bestDir);
        nodes.push({
          id: i + 1,
          x: hub.x + bestDir.x * armLen,
          y: hub.y + bestDir.y * armLen,
          z: hub.z + bestDir.z * armLen
        });
      }

      const struts = dirs.map((_, idx) => ({
        id: idx,
        a: 0,
        b: idx + 1,
        profileId: enabledProfiles[Math.floor(rng() * enabledProfiles.length)],
        roll: randomRoll ? rng() * Math.PI : 0,
        customW: null,
        customH: null,
        maxCutsOverride: null,
        priorityBias: 0,
        explodeOffset: 0
      }));

      return new TrussModel({
        seed,
        mode: 'single',
        nodes,
        struts,
        margin: opts.margin !== undefined ? opts.margin : 0.004
      });
    }

  computeGeometry() {
      this.nodeStruts = this.nodes.map(() => []);
      for (const s of this.struts) {
        const pA = this.nodes[s.a];
        const pB = this.nodes[s.b];
        const prof = TrussModel.STOCK_PROFILES[s.profileId] || TrussModel.STOCK_PROFILES['1x2'];
        const diff = TrussModel._vSub(pB, pA);
        s.centerLength = TrussModel._vLen(diff);
        s.dir = TrussModel._vNorm(diff);
        s.frame = TrussModel.buildStrutFrame(s.dir, s.roll || 0);
        s.w = (s.customW && s.customW > 0.002) ? s.customW : prof.w;
        s.h = (s.customH && s.customH > 0.002) ? s.customH : prof.h;
        s.profile = prof;
        s.overhangA = 0;
        s.overhangB = 0;
        if (s.priorityBias === undefined) s.priorityBias = 0;
        if (s.explodeOffset === undefined) s.explodeOffset = 0;
        this.nodeStruts[s.a].push({ strut: s, end: 'a', outDir: s.dir });
        this.nodeStruts[s.b].push({ strut: s, end: 'b', outDir: TrussModel._vScale(s.dir, -1) });
      }

      const maxOverhangClamp = 0.18;
      for (let ni = 0; ni < this.nodes.length; ni++) {
        const inc = this.nodeStruts[ni];
        if (inc.length < 2) continue;

        for (let i = 0; i < inc.length; i++) {
          const A = inc[i];
          const u = A.outDir;
          const a1 = A.strut.w * 0.5;
          const b1 = A.strut.h * 0.5;
          let required = 0;

          for (let j = 0; j < inc.length; j++) {
            if (i === j) continue;
            const B = inc[j];
            const v = B.outDir;
            const a2 = B.strut.w * 0.5;
            const b2 = B.strut.h * 0.5;

            const uv = TrussModel._vDot(u, v);
            const perp = TrussModel._vSub(u, TrussModel._vScale(v, uv));
            const sinTheta = TrussModel._vLen(perp);

            let clearDist;
            if (sinTheta < 0.12) {
              clearDist = Math.hypot(a2, b2);
            } else {
              const nPerp = TrussModel._vScale(perp, 1 / sinTheta);
              const r1 = a1 * Math.abs(TrussModel._vDot(A.strut.frame.ux, nPerp)) +
                         b1 * Math.abs(TrussModel._vDot(A.strut.frame.uy, nPerp));
              const r2 = a2 * Math.abs(TrussModel._vDot(B.strut.frame.ux, nPerp)) +
                         b2 * Math.abs(TrussModel._vDot(B.strut.frame.uy, nPerp));
              clearDist = (r1 + r2) / sinTheta;
            }
            if (clearDist > required) required = clearDist;
          }

          const finalOverhang = Math.min(maxOverhangClamp, required + this.margin);
          if (A.end === 'a') A.strut.overhangA = finalOverhang;
          else A.strut.overhangB = finalOverhang;
        }
      }

      for (const s of this.struts) {
        const pA = this.nodes[s.a];
        const pB = this.nodes[s.b];
        s.startPt = TrussModel._vSub(pA, TrussModel._vScale(s.dir, s.overhangA));
        s.endPt = TrussModel._vAdd(pB, TrussModel._vScale(s.dir, s.overhangB));
        s.totalLength = s.centerLength + s.overhangA + s.overhangB;
      }
    }
  getSummary() {
    const profileCounts = {};
    for (const s of this.struts) {
      profileCounts[s.profileId] = (profileCounts[s.profileId] || 0) + 1;
    }
    const junctionNodes = this.nodeStruts.filter(list => list.length >= 2).length;
    const maxValence = this.nodeStruts.reduce((m, list) => Math.max(m, list.length), 0);
    return {
      seed: this.seed,
      mode: this.mode,
      nodeCount: this.nodes.length,
      junctionNodes,
      strutCount: this.struts.length,
      maxValence,
      profileCounts
    };
  }

  getStrutSpherical(strutId) {
      const s = this.struts.find(x => x.id === strutId);
      if (!s) return { azDeg: 0, elDeg: 0, length: 0.5 };
      const az = Math.atan2(s.dir.z, s.dir.x);
      const el = Math.asin(Math.max(-1, Math.min(1, s.dir.y)));
      return {
        azDeg: Math.round((az * 180) / Math.PI),
        elDeg: Math.round((el * 180) / Math.PI),
        length: s.centerLength
      };
    }

  setSingleJointStrutSpherical(strutId, azDeg, elDeg) {
      if (this.mode !== 'single') return false;
      const s = this.struts.find(x => x.id === strutId);
      if (!s) return false;
      const hub = this.nodes[s.a];
      const outer = this.nodes[s.b];
      const len = Math.max(0.45, s.centerLength || 0.52);
      const az = (azDeg * Math.PI) / 180;
      const el = (Math.max(-85, Math.min(85, elDeg)) * Math.PI) / 180;
      const cosEl = Math.cos(el);
      outer.x = hub.x + Math.cos(az) * cosEl * len;
      outer.y = hub.y + Math.sin(el) * len;
      outer.z = hub.z + Math.sin(az) * cosEl * len;
      this.computeGeometry();
      return true;
    }
}

globalThis.TrussModel = TrussModel;
if (typeof module !== 'undefined' && module.exports) module.exports = TrussModel;