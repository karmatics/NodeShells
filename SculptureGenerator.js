/**
 * SculptureGenerator — Organic, non-rectilinear parametric space-frame sculptures
 * for NodeShells:
 *   1. generateSpiralHorn():  Rising tapered twisted 3D helical horn with parallel-transport framing
 *   2. generateLotusCanopy(): Twisted hyperboloid pavilion flaring into a saddle-waved petal canopy
 */
class SculptureGenerator {
  static _cross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x
    };
  }

  static _dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }

  static _norm(v) {
    const l = Math.hypot(v.x, v.y, v.z) || 1;
    return { x: v.x / l, y: v.y / l, z: v.z / l };
  }

  static _pickProfile(enabled, preferred) {
    for (const p of preferred) {
      if (enabled.includes(p)) return p;
    }
    return enabled[0] || '1x2';
  }

  static generateSpiralHorn(opts = {}) {
      const seed = opts.seed !== undefined ? opts.seed : Math.floor(Math.random() * 1e9);
      const rng = TrussModel._makeRng(seed);

      const bays = Math.max(3, Math.min(8, Math.round(opts.bays !== undefined ? opts.bays : 4)));
      const height = Math.max(0.45, Math.min(2.6, opts.height !== undefined ? opts.height : 1.45));
      const orbit = Math.max(0.0, Math.min(0.85, opts.orbit !== undefined ? opts.orbit : 0.34));
      const tubeR = Math.max(0.11, Math.min(0.55, opts.tubeR !== undefined ? opts.tubeR : 0.315));
      const taper = Math.max(0.0, Math.min(0.72, opts.taper !== undefined ? opts.taper : 0.52));
      const turns = Math.max(0.0, Math.min(1.4, opts.turns !== undefined ? opts.turns : 0.56));
      const twistDeg = opts.twistDeg !== undefined ? opts.twistDeg : 96;
      const capStyle = opts.capStyle || 'open';
      const randomRoll = opts.randomRoll !== false;
      const baseY = 0.04;

      const evalCenter = (t) => {
        const th = turns * Math.PI * 2 * t;
        const orbR = orbit * (1 - 0.58 * t);
        return {
          x: orbR * Math.cos(th),
          y: baseY + height * Math.pow(t, 0.94),
          z: orbR * Math.sin(th)
        };
      };

      const evalTangent = (t) => {
        const eps = 0.005;
        const p0 = evalCenter(Math.max(0, t - eps));
        const p1 = evalCenter(Math.min(1, t + eps));
        return SculptureGenerator._norm({ x: p1.x - p0.x, y: p1.y - p0.y, z: p1.z - p0.z });
      };

      const nodes = [];
      const rings = [];

      let U = { x: 1, y: 0, z: 0 };
      let V = { x: 0, y: 0, z: 1 };
      let lastT = { x: 0, y: 1, z: 0 };
      let lastC = evalCenter(1);
      let lastRad = tubeR * (1 - taper);

      for (let i = 0; i <= bays; i++) {
        const t = i / bays;
        const C = evalCenter(t);
        const T = evalTangent(t);

        if (i > 0) {
          const dTU = SculptureGenerator._dot(U, T);
          let uProj = { x: U.x - T.x * dTU, y: U.y - T.y * dTU, z: U.z - T.z * dTU };
          if (Math.hypot(uProj.x, uProj.y, uProj.z) < 1e-4) {
            const ref = Math.abs(T.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
            uProj = SculptureGenerator._cross(ref, T);
          }
          U = SculptureGenerator._norm(uProj);
          V = SculptureGenerator._norm(SculptureGenerator._cross(T, U));
        }

        const rad = Math.max(0.085, tubeR * (1 - taper * Math.pow(t, 0.85)));
        const tw = (twistDeg * Math.PI / 180) * t;
        const ringIds = [];

        for (let k = 0; k < 3; k++) {
          const ang = tw + (k * Math.PI * 2) / 3;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          let px, py, pz;
          if (i === 0) {
            px = C.x + rad * ca;
            py = baseY;
            pz = C.z + rad * sa;
          } else {
            px = C.x + rad * (ca * U.x + sa * V.x);
            py = Math.max(baseY + 0.03, C.y + rad * (ca * U.y + sa * V.y));
            pz = C.z + rad * (ca * U.z + sa * V.z);
          }
          const id = nodes.length;
          nodes.push({ id, x: px, y: py, z: pz });
          ringIds.push(id);
        }

        rings.push(ringIds);
        lastT = T;
        lastC = C;
        lastRad = rad;
      }

      let apexId = null;
      if (capStyle === 'finial') {
        const tipDist = Math.max(0.16, lastRad * 1.85);
        apexId = nodes.length;
        nodes.push({
          id: apexId,
          x: lastC.x + lastT.x * tipDist,
          y: Math.max(baseY + 0.14, lastC.y + lastT.y * tipDist),
          z: lastC.z + lastT.z * tipDist
        });
      }

      const avgX = nodes.reduce((s, n) => s + n.x, 0) / nodes.length;
      const avgZ = nodes.reduce((s, n) => s + n.z, 0) / nodes.length;
      for (const n of nodes) {
        n.x -= avgX;
        n.z -= avgZ;
      }

      const enabled = (opts.profiles && opts.profiles.length) ? opts.profiles : ['2x2', '1x3', '1x2', 'lath'];
      const edgeSet = new Set();
      const struts = [];

      const addStrut = (a, b, role) => {
        if (a === b) return;
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        if (edgeSet.has(key)) return;
        edgeSet.add(key);

        let profileId = '1x2';
        let priorityBias = 0;
        let roll = 0;

        if (role === 'chord') {
          profileId = SculptureGenerator._pickProfile(enabled, ['2x2', '1x3', '1x2']);
          priorityBias = 0.0022;
          roll = randomRoll ? rng() * Math.PI : 0;
        } else if (role === 'ring') {
          profileId = SculptureGenerator._pickProfile(enabled, ['1x2', '1x3', 'lath']);
          priorityBias = 0.0005;
          roll = randomRoll ? rng() * Math.PI : Math.PI * 0.5;
        } else if (role === 'apex') {
          profileId = SculptureGenerator._pickProfile(enabled, ['1x2', '1x3', '2x2']);
          priorityBias = 0.0012;
          roll = randomRoll ? rng() * Math.PI : 0;
        } else {
          profileId = rng() < 0.45
            ? SculptureGenerator._pickProfile(enabled, ['lath', '1x2'])
            : SculptureGenerator._pickProfile(enabled, ['1x2', '1x3']);
          priorityBias = -0.0008;
          roll = randomRoll ? rng() * Math.PI : 0;
        }

        struts.push({
          id: struts.length, a, b, profileId, roll,
          customW: null, customH: null, maxCutsOverride: null,
          priorityBias, explodeOffset: 0
        });
      };

      for (let i = 0; i <= bays; i++) {
        const r = rings[i];
        addStrut(r[0], r[1], 'ring');
        addStrut(r[1], r[2], 'ring');
        addStrut(r[2], r[0], 'ring');
      }

      for (let i = 0; i < bays; i++) {
        const r0 = rings[i];
        const r1 = rings[i + 1];
        for (let k = 0; k < 3; k++) {
          addStrut(r0[k], r1[k], 'chord');
          addStrut(r0[k], r1[(k + 1) % 3], 'web');
        }
      }

      if (apexId !== null) {
        const topRing = rings[bays];
        for (let k = 0; k < 3; k++) {
          addStrut(topRing[k], apexId, 'apex');
        }
      }

      return new TrussModel({
        seed,
        mode: 'spiral',
        nodes,
        struts,
        margin: opts.margin !== undefined ? opts.margin : 0.004
      });
    }
  static generateLotusCanopy(opts = {}) {
      const seed = opts.seed !== undefined ? opts.seed : Math.floor(Math.random() * 1e9);
      const rng = TrussModel._makeRng(seed);

      const petals = Math.max(4, Math.min(8, Math.round(opts.petals !== undefined ? opts.petals : 5)));
      const height = Math.max(0.42, Math.min(1.5, opts.height !== undefined ? opts.height : 0.80));
      const baseR = Math.max(0.18, Math.min(0.65, opts.baseR !== undefined ? opts.baseR : 0.34));
      const waistR = Math.max(0.12, Math.min(0.50, opts.waistR !== undefined ? opts.waistR : 0.19));
      const canopyR = Math.max(0.28, Math.min(0.95, opts.canopyR !== undefined ? opts.canopyR : 0.56));
      const wave = Math.max(0.0, Math.min(0.22, opts.wave !== undefined ? opts.wave : 0.065));
      const twistDeg = opts.twistDeg !== undefined ? opts.twistDeg : 32;
      const randomRoll = opts.randomRoll !== false;
      const baseY = 0.04;
      const twRad = (twistDeg * Math.PI) / 180;

      const nodes = [];
      const B = [];
      const W = [];
      const U = [];

      for (let k = 0; k < petals; k++) {
        const a0 = (k * Math.PI * 2) / petals;
        const bId = nodes.length;
        nodes.push({ id: bId, x: baseR * Math.cos(a0), y: baseY, z: baseR * Math.sin(a0) });
        B.push(bId);
      }

      for (let k = 0; k < petals; k++) {
        const a1 = (k * Math.PI * 2) / petals + twRad;
        const wId = nodes.length;
        nodes.push({
          id: wId,
          x: waistR * Math.cos(a1),
          y: baseY + height * 0.42,
          z: waistR * Math.sin(a1)
        });
        W.push(wId);
      }

      for (let k = 0; k < petals; k++) {
        const a2 = (k * Math.PI * 2) / petals + twRad * 2;
        // 2-lobe hyperbolic paraboloid saddle wave + subtle floral radius scallop
        const harmonic = Math.cos(((k * Math.PI * 2) / petals) * 2);
        const rMod = canopyR * (1 + 0.08 * harmonic);
        const yMod = baseY + height * 0.84 + wave * harmonic;
        const uId = nodes.length;
        nodes.push({
          id: uId,
          x: rMod * Math.cos(a2),
          y: Math.max(baseY + height * 0.56, yMod),
          z: rMod * Math.sin(a2)
        });
        U.push(uId);
      }

      // Slightly taller crown apex opens up convergence angles around the undulating canopy rim
      const apexId = nodes.length;
      nodes.push({ id: apexId, x: 0, y: baseY + height * 1.22, z: 0 });

      const enabled = (opts.profiles && opts.profiles.length) ? opts.profiles : ['2x2', '1x3', '1x2', 'lath'];
      const edgeSet = new Set();
      const struts = [];

      const addStrut = (a, b, role) => {
        if (a === b) return;
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        if (edgeSet.has(key)) return;
        edgeSet.add(key);

        let profileId = '1x2';
        let priorityBias = 0;
        let roll = 0;

        if (role === 'rib') {
          profileId = SculptureGenerator._pickProfile(enabled, ['2x2', '1x3', '1x2']);
          priorityBias = 0.0022;
          roll = randomRoll ? rng() * Math.PI : 0;
        } else if (role === 'rim') {
          profileId = SculptureGenerator._pickProfile(enabled, ['2x2', '1x3', '1x2']);
          priorityBias = 0.0018;
          roll = randomRoll ? rng() * Math.PI : 0;
        } else if (role === 'crown') {
          profileId = SculptureGenerator._pickProfile(enabled, ['1x2', '1x3', '2x2']);
          priorityBias = 0.0010;
          roll = randomRoll ? rng() * Math.PI : 0;
        } else {
          profileId = rng() < 0.48
            ? SculptureGenerator._pickProfile(enabled, ['lath', '1x2'])
            : SculptureGenerator._pickProfile(enabled, ['1x2', '1x3']);
          priorityBias = -0.0008;
          roll = randomRoll ? rng() * Math.PI : Math.PI * 0.5;
        }

        struts.push({
          id: struts.length, a, b, profileId, roll,
          customW: null, customH: null, maxCutsOverride: null,
          priorityBias, explodeOffset: 0
        });
      };

      for (let k = 0; k < petals; k++) {
        const next = (k + 1) % petals;
        const prev = (k - 1 + petals) % petals;

        // Base, waist, and undulating outer canopy rim rings
        addStrut(B[k], B[next], 'web');
        addStrut(W[k], W[next], 'web');
        addStrut(U[k], U[next], 'rim');

        // Counter-twisting hyperboloid trunk
        addStrut(B[k], W[k], 'rib');
        addStrut(B[k], W[prev], 'web');

        // Flared triangulated canopy
        addStrut(W[k], U[k], 'rib');
        addStrut(W[k], U[next], 'web');

        // Radiating skylight crown spokes
        addStrut(U[k], apexId, 'crown');
      }

      return new TrussModel({
        seed,
        mode: 'lotus',
        nodes,
        struts,
        margin: opts.margin !== undefined ? opts.margin : 0.004
      });
    }
}

globalThis.SculptureGenerator = SculptureGenerator;
if (typeof module !== 'undefined' && module.exports) module.exports = SculptureGenerator;