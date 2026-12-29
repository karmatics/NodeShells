/**
 * ArchGenerator — Parametric true inverted-catenary 3-chord tetrahedral space-frame arch.
 * Uses equal arc-length sampling so every bay has balanced triangle geometry and clean
 * 38°-90° strut convergence angles for StrutCutter & ShellGenerator.
 */
class ArchGenerator {
  /**
   * Generates a TrussModel configured as a floor-seated triangulated catenary arch.
   *
   * Geometry layout (for B bays):
   *   - Left inner chord nodes:  B + 1 stations (L0..LB) at z = -depth(f)/2
   *   - Right inner chord nodes: B + 1 stations (R0..RB) at z = +depth(f)/2
   *   - Outer ridge spine nodes: B staggered stations (C0..C{B-1}) offset outward by ribHeight at z = 0
   * Total: 3*B + 2 nodes (e.g., B=4 -> 14 nodes, 32 struts, pure rigid tetrahedra).
   */
  static generateCatenaryArch(opts = {}) {
    const seed = opts.seed !== undefined ? opts.seed : Math.floor(Math.random() * 1e9);
    const rng = TrussModel._makeRng(seed);

    const bays = Math.max(2, Math.min(8, Math.round(opts.bays !== undefined ? opts.bays : 4)));
    const span = Math.max(0.55, Math.min(3.0, opts.span !== undefined ? opts.span : 1.24));
    const height = Math.max(0.25, Math.min(1.8, opts.height !== undefined ? opts.height : 0.62));
    const depth = Math.max(0.18, Math.min(1.0, opts.depth !== undefined ? opts.depth : 0.36));
    const ribHeight = Math.max(0.08, Math.min(0.45, opts.ribHeight !== undefined ? opts.ribHeight : 0.20));
    const taper = Math.max(0.0, Math.min(0.72, opts.taper !== undefined ? opts.taper : 0.35));
    const k = Math.max(0.05, Math.min(3.4, opts.k !== undefined ? opts.k : 1.5));
    const randomRoll = opts.randomRoll !== false;
    const baseY = 0.04;

    // 1. High-resolution true catenary polyline for equal arc-length parameterization
    const samples = 240;
    const chK = Math.cosh(k);
    const denom = chK - 1;
    const pts = [];
    const arc = [0];

    for (let i = 0; i <= samples; i++) {
      const u = -1 + (2 * i) / samples;
      const s = denom > 1e-4 ? (chK - Math.cosh(k * u)) / denom : (1 - u * u);
      const x = u * span * 0.5;
      const y = baseY + height * s;
      pts.push({ x, y });
      if (i > 0) {
        arc.push(arc[i - 1] + Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y));
      }
    }
    const totalArc = arc[samples] || 1;

    const sampleAtFrac = (frac) => {
      const target = Math.max(0, Math.min(1, frac)) * totalArc;
      let lo = 0, hi = samples;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (arc[mid] <= target) lo = mid;
        else hi = mid;
      }
      const seg = Math.max(1e-8, arc[hi] - arc[lo]);
      const t = (target - arc[lo]) / seg;
      const p0 = pts[lo], p1 = pts[hi];
      const x = p0.x + (p1.x - p0.x) * t;
      const y = p0.y + (p1.y - p0.y) * t;
      const tx = p1.x - p0.x;
      const ty = p1.y - p0.y;
      const tLen = Math.hypot(tx, ty) || 1;
      // Outward normal away from the arch interior
      const nx = -ty / tLen;
      const ny = tx / tLen;
      return { x, y, nx, ny };
    };

    const halfDepthAt = (frac) => {
      const waist = Math.sin(Math.PI * Math.max(0, Math.min(1, frac)));
      return depth * 0.5 * (1 - taper * waist);
    };

    // 2. Place nodes: L0..LB, R0..RB, then staggered outer ridge C0..C{B-1}
    const nodes = [];
    const L = [];
    const R = [];
    const C = [];

    for (let i = 0; i <= bays; i++) {
      const f = i / bays;
      const sp = sampleAtFrac(f);
      const hd = halfDepthAt(f);
      const lId = nodes.length;
      nodes.push({ id: lId, x: sp.x, y: sp.y, z: -hd });
      L.push(lId);

      const rId = nodes.length;
      nodes.push({ id: rId, x: sp.x, y: sp.y, z: hd });
      R.push(rId);
    }

    for (let j = 0; j < bays; j++) {
      const f = (j + 0.5) / bays;
      const sp = sampleAtFrac(f);
      // Slightly deeper rib at the crown for graceful structural drama
      const ribScale = 0.88 + 0.22 * Math.sin(Math.PI * f);
      const cId = nodes.length;
      nodes.push({
        id: cId,
        x: sp.x + sp.nx * ribHeight * ribScale,
        y: Math.max(baseY + 0.06, sp.y + sp.ny * ribHeight * ribScale),
        z: 0
      });
      C.push(cId);
    }

    // 3. Connect pure triangulated tetrahedral bays with role-appropriate lumber profiles
    const edgeSet = new Set();
    const struts = [];
    const enabled = (opts.profiles && opts.profiles.length) ? opts.profiles : ['2x2', '1x3', '1x2', 'lath'];
    const pick = (preferred) => {
      for (const p of preferred) {
        if (enabled.includes(p)) return p;
      }
      return enabled[0] || '1x2';
    };

    const addStrut = (a, b, role) => {
      if (a === b) return;
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (edgeSet.has(key)) return;
      edgeSet.add(key);

      let profileId = '1x2';
      let priorityBias = 0;
      let roll = 0;

      if (role === 'chord') {
        profileId = pick(['2x2', '1x3', '1x2']);
        priorityBias = 0.0022;
        roll = randomRoll ? rng() * Math.PI : 0;
      } else if (role === 'spine') {
        profileId = pick(['2x2', '1x3', '1x2']);
        priorityBias = 0.0025;
        roll = randomRoll ? rng() * Math.PI : 0;
      } else if (role === 'rung') {
        profileId = pick(['1x2', '1x3', 'lath']);
        priorityBias = 0.0005;
        roll = randomRoll ? rng() * Math.PI : Math.PI * 0.5;
      } else {
        // Diagonal tetrahedral web members — alternate slender lumber for expressive contrast
        profileId = rng() < 0.42 ? pick(['lath', '1x2']) : pick(['1x2', '1x3']);
        priorityBias = -0.0008;
        roll = randomRoll ? rng() * Math.PI : 0;
      }

      struts.push({
        id: struts.length,
        a,
        b,
        profileId,
        roll,
        customW: null,
        customH: null,
        maxCutsOverride: null,
        priorityBias,
        explodeOffset: 0
      });
    };

    // Inner twin chords
    for (let i = 0; i < bays; i++) {
      addStrut(L[i], L[i + 1], 'chord');
      addStrut(R[i], R[i + 1], 'chord');
    }

    // Cross rungs at every lower station (creates rigid triangular cross-sections)
    for (let i = 0; i <= bays; i++) {
      addStrut(L[i], R[i], 'rung');
    }

    // Outer ridge spine chords
    for (let j = 0; j < bays - 1; j++) {
      addStrut(C[j], C[j + 1], 'spine');
    }

    // Diagonal web braces linking each ridge node down to its 4 surrounding inner nodes
    for (let j = 0; j < bays; j++) {
      addStrut(C[j], L[j], 'web');
      addStrut(C[j], R[j], 'web');
      addStrut(C[j], L[j + 1], 'web');
      addStrut(C[j], R[j + 1], 'web');
    }

    return new TrussModel({
      seed,
      mode: 'arch',
      nodes,
      struts,
      margin: opts.margin !== undefined ? opts.margin : 0.004
    });
  }
}

globalThis.ArchGenerator = ArchGenerator;
if (typeof module !== 'undefined' && module.exports) module.exports = ArchGenerator;