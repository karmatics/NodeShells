/**
 * StrutCutter — Exact 3D convex polyhedron half-space clipper & compound miter solver.
 * Computes collision-free planar end-cuts for arbitrary-angle multi-way joints with
 * configurable epoxy gap, per-end cut count budget, and saw-angle constraints.
 */
class StrutCutter {
  static EPS = 1e-6;

  static _sub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
  static _add(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
  static _scale(a, s) { return { x: a.x * s, y: a.y * s, z: a.z * s }; }
  static _dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
  static _cross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x
    };
  }
  static _len(a) { return Math.hypot(a.x, a.y, a.z); }
  static _norm(a) {
    const l = Math.hypot(a.x, a.y, a.z);
    return l > 1e-12 ? { x: a.x / l, y: a.y / l, z: a.z / l } : { x: 0, y: 0, z: 0 };
  }

  /**
   * Builds the 6 CCW-outward quad faces of an uncut rectangular strut box in world space.
   */
  static createStrutBoxPolyhedron(strut) {
    const { ux, uy, uz } = strut.frame;
    const hw = strut.w * 0.5;
    const hh = strut.h * 0.5;
    const sPt = strut.startPt;
    const ePt = strut.endPt;

    const pt = (base, sx, sy) => ({
      x: base.x + ux.x * (sx * hw) + uy.x * (sy * hh),
      y: base.y + ux.y * (sx * hw) + uy.y * (sy * hh),
      z: base.z + ux.z * (sx * hw) + uy.z * (sy * hh)
    });

    // 8 corners: 0..3 at startPt (-uz), 4..7 at endPt (+uz)
    const v0 = pt(sPt, -1, -1);
    const v1 = pt(sPt,  1, -1);
    const v2 = pt(sPt,  1,  1);
    const v3 = pt(sPt, -1,  1);
    const v4 = pt(ePt, -1, -1);
    const v5 = pt(ePt,  1, -1);
    const v6 = pt(ePt,  1,  1);
    const v7 = pt(ePt, -1,  1);

    const neg = (v) => ({ x: -v.x, y: -v.y, z: -v.z });

    return [
      { verts: [v0, v3, v2, v1], normal: neg(uz), isCut: false, tag: 'endA' },
      { verts: [v4, v5, v6, v7], normal: { ...uz }, isCut: false, tag: 'endB' },
      { verts: [v0, v1, v5, v4], normal: neg(uy), isCut: false, tag: 'side' },
      { verts: [v3, v7, v6, v2], normal: { ...uy }, isCut: false, tag: 'side' },
      { verts: [v0, v4, v7, v3], normal: neg(ux), isCut: false, tag: 'side' },
      { verts: [v1, v2, v6, v5], normal: { ...ux }, isCut: false, tag: 'side' }
    ];
  }

  static clipPolyhedron(faces, normal, offset, meta = {}) {
      if (!faces || faces.length === 0) return [];
      const EPS = StrutCutter.EPS;
      const n = StrutCutter._norm(normal);
      const outFaces = [];
      let anyClipped = false;
      const capPts = [];

      const addCapPt = (p) => {
        for (let i = 0; i < capPts.length; i++) {
          const q = capPts[i];
          if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 2e-5) return;
        }
        capPts.push({ x: p.x, y: p.y, z: p.z });
      };

      for (let fi = 0; fi < faces.length; fi++) {
        const f = faces[fi];
        const verts = f.verts;
        if (!verts || verts.length < 3) continue;

        const dists = verts.map(v => StrutCutter._dot(v, n) - offset);
        let allOut = true;
        let allOn = true;
        for (let i = 0; i < dists.length; i++) {
          if (dists[i] <= EPS) allOut = false;
          if (Math.abs(dists[i]) > EPS) allOn = false;
        }
        if (allOut) {
          anyClipped = true;
          continue;
        }
        if (allOn) {
          if (StrutCutter._dot(f.normal, n) > 0.99) {
            anyClipped = true;
            verts.forEach(addCapPt);
            continue;
          }
          return [];
        }

        const newVerts = [];
        for (let i = 0; i < verts.length; i++) {
          const a = verts[i];
          const b = verts[(i + 1) % verts.length];
          const da = dists[i];
          const db = dists[(i + 1) % verts.length];
          const aIn = da <= EPS;
          const bIn = db <= EPS;

          if (!aIn) anyClipped = true;
          if (aIn) {
            newVerts.push(a);
            if (Math.abs(da) <= 2e-5) addCapPt(a);
          }
          if ((aIn && !bIn) || (!aIn && bIn)) {
            const denom = da - db;
            const t = Math.abs(denom) > 1e-12 ? da / denom : 0.5;
            const ip = {
              x: a.x + (b.x - a.x) * t,
              y: a.y + (b.y - a.y) * t,
              z: a.z + (b.z - a.z) * t
            };
            newVerts.push(ip);
            addCapPt(ip);
          }
        }

        const cleaned = [];
        for (let i = 0; i < newVerts.length; i++) {
          const cur = newVerts[i];
          const prev = cleaned.length ? cleaned[cleaned.length - 1] : null;
          if (!prev || Math.hypot(cur.x - prev.x, cur.y - prev.y, cur.z - prev.z) > 1e-6) {
            cleaned.push(cur);
          }
        }
        if (cleaned.length > 2) {
          const first = cleaned[0], last = cleaned[cleaned.length - 1];
          if (Math.hypot(first.x - last.x, first.y - last.y, first.z - last.z) <= 1e-6) {
            cleaned.pop();
          }
        }
        if (cleaned.length >= 3) {
          outFaces.push({ ...f, verts: cleaned });
        }
      }

      if (!anyClipped) return faces;

      if (capPts.length >= 3) {
        const c = capPts.reduce((acc, p) => ({
          x: acc.x + p.x / capPts.length,
          y: acc.y + p.y / capPts.length,
          z: acc.z + p.z / capPts.length
        }), { x: 0, y: 0, z: 0 });

        const ref = Math.abs(n.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
        const t1 = StrutCutter._norm(StrutCutter._cross(ref, n));
        const t2 = StrutCutter._norm(StrutCutter._cross(n, t1));

        capPts.sort((p, q) => {
          const dp = StrutCutter._sub(p, c);
          const dq = StrutCutter._sub(q, c);
          return Math.atan2(StrutCutter._dot(dp, t2), StrutCutter._dot(dp, t1)) -
                 Math.atan2(StrutCutter._dot(dq, t2), StrutCutter._dot(dq, t1));
        });

        outFaces.push({
          verts: capPts,
          normal: n,
          isCut: meta.isCut !== undefined ? meta.isCut : true,
          tag: meta.tag || 'cut',
          cutKey: meta.cutKey !== undefined ? meta.cutKey : null,
          neighborId: meta.neighborId !== undefined ? meta.neighborId : null
        });
      }

      return outFaces;
    }
  static computeFaceArea(face) {
    const v = face.verts;
    if (!v || v.length < 3) return 0;
    let area = 0;
    for (let i = 1; i < v.length - 1; i++) {
      const e1 = StrutCutter._sub(v[i], v[0]);
      const e2 = StrutCutter._sub(v[i + 1], v[0]);
      area += 0.5 * StrutCutter._len(StrutCutter._cross(e1, e2));
    }
    return area;
  }

  static computePolyhedronVolume(faces) {
    if (!faces || faces.length < 4) return 0;
    let vol6 = 0;
    for (const f of faces) {
      const v = f.verts;
      if (v.length < 3) continue;
      for (let i = 1; i < v.length - 1; i++) {
        vol6 += StrutCutter._dot(v[0], StrutCutter._cross(v[i], v[i + 1]));
      }
    }
    return Math.abs(vol6) / 6;
  }

  /**
   * Computes the 4 longitudinal corner rail minimum pull-back distances `tMin` along `uOut`
   * required to stay strictly inside the provided Voronoi half-spaces `(n_j, d_j)`.
   */
  static _computeRailMinimums(nodePt, strut, uOut, voronoiPlanes) {
    const hw = strut.w * 0.5;
    const hh = strut.h * 0.5;
    const { ux, uy } = strut.frame;
    const signs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

    return signs.map(([sx, sy]) => {
      const offsetVec = StrutCutter._add(StrutCutter._scale(ux, sx * hw), StrutCutter._scale(uy, sy * hh));
      let tMin = -Infinity;
      for (const vp of voronoiPlanes) {
        const denom = -StrutCutter._dot(uOut, vp.normal); // > 0
        if (denom < 1e-6) continue;
        // Require (nodePt + t*uOut + offsetVec) . n <= d
        // => t * (uOut . n) <= d - (nodePt + offsetVec) . n
        // => t >= ((nodePt + offsetVec) . n - d) / (-uOut . n)
        const num = StrutCutter._dot(StrutCutter._add(nodePt, offsetVec), vp.normal) - vp.offset;
        const tReq = num / denom;
        if (tReq > tMin) tMin = tReq;
      }
      if (!isFinite(tMin)) tMin = 0;
      const pt = StrutCutter._add(StrutCutter._add(nodePt, offsetVec), StrutCutter._scale(uOut, tMin));
      return { sx, sy, offsetVec, tMin, pt };
    });
  }

  /**
   * Given a desired outward normal `candNormal` (pointing toward node, dot(m, uOut) < 0),
   * computes the furthest-forward safe offset `d` so all 4 rails stay at t >= rails[r].tMin,
   * and returns the mean rail pull-back `avgT` (lower = more wood kept).
   */
  static _fitSafePlaneToRails(nodePt, uOut, candNormal, rails) {
    let m = StrutCutter._norm(candNormal);
    const dotU = StrutCutter._dot(m, uOut);
    if (Math.abs(dotU) < 1e-5) return null;
    if (dotU > 0) m = StrutCutter._scale(m, -1);

    // Keep condition: x . m <= d. To guarantee t_r(d) >= tMin_r, d = min_r(Q_r . m)
    let d = Infinity;
    for (const r of rails) {
      const qDot = StrutCutter._dot(r.pt, m);
      if (qDot < d) d = qDot;
    }

    // Evaluate actual rail cut positions for scoring (lower avgT => more wood retained)
    const denom = StrutCutter._dot(uOut, m); // < 0
    let sumT = 0;
    for (const r of rails) {
      const baseDot = StrutCutter._dot(StrutCutter._add(nodePt, r.offsetVec), m);
      sumT += (d - baseDot) / denom;
    }
    return { normal: m, offset: d, avgT: sumT / rails.length };
  }

  /**
   * Projects a normal perpendicular to `axis` (so the saw cut line runs parallel to `axis`)
   * and slides its offset back just enough to remain 100% safe against `voronoiSubset`.
   */
  static _constrainPlane(nodePt, strut, uOut, desiredNormal, voronoiSubset, angleMode) {
    const rails = StrutCutter._computeRailMinimums(nodePt, strut, uOut, voronoiSubset);
    if (angleMode === 'arbitrary') {
      return StrutCutter._fitSafePlaneToRails(nodePt, uOut, desiredNormal, rails);
    }

    // Wide dimension axis: whichever of (ux, uy) has larger dimension (h >= w => uy is wide)
    const wideAxis = strut.h >= strut.w ? strut.frame.uy : strut.frame.ux;
    const thinAxis = strut.h >= strut.w ? strut.frame.ux : strut.frame.uy;

    const projectPerp = (n, axis) => StrutCutter._sub(n, StrutCutter._scale(axis, StrutCutter._dot(n, axis)));

    if (angleMode === 'parallel-wide') {
      const proj = projectPerp(desiredNormal, wideAxis);
      const fit = StrutCutter._fitSafePlaneToRails(nodePt, uOut, StrutCutter._len(proj) > 1e-4 ? proj : StrutCutter._scale(uOut, -1), rails);
      return fit;
    }

    // 'parallel-either': test both axes and keep whichever loses less wood
    const pW = projectPerp(desiredNormal, wideAxis);
    const pT = projectPerp(desiredNormal, thinAxis);
    const fitW = StrutCutter._fitSafePlaneToRails(nodePt, uOut, StrutCutter._len(pW) > 1e-4 ? pW : StrutCutter._scale(uOut, -1), rails);
    const fitT = StrutCutter._fitSafePlaneToRails(nodePt, uOut, StrutCutter._len(pT) > 1e-4 ? pT : StrutCutter._scale(uOut, -1), rails);
    if (!fitW) return fitT;
    if (!fitT) return fitW;
    return fitW.avgT <= fitT.avgT ? fitW : fitT;
  }

  /**
   * Finds the maximum-wood single planar cut (1 cut per board end) that respects
   * all Voronoi constraints in `voronoiSubset` and the active `angleMode`.
   */
  static _solveOptimalSingleCut(nodePt, strut, uOut, voronoiSubset, angleMode) {
    const rails = StrutCutter._computeRailMinimums(nodePt, strut, uOut, voronoiSubset);
    const candidates = [];

    if (angleMode === 'arbitrary') {
      // Exact planes through every triplet of the 4 minimum rail points Q_0..Q_3
      const triplets = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];
      for (const [a, b, c] of triplets) {
        const n = StrutCutter._cross(
          StrutCutter._sub(rails[b].pt, rails[a].pt),
          StrutCutter._sub(rails[c].pt, rails[a].pt)
        );
        if (StrutCutter._len(n) > 1e-7) candidates.push(n);
      }
      // Also include square cut & average Voronoi normal
      candidates.push(StrutCutter._scale(uOut, -1));
      const avgN = voronoiSubset.reduce((acc, vp) => StrutCutter._add(acc, vp.normal), { x: 0, y: 0, z: 0 });
      if (StrutCutter._len(avgN) > 1e-6) candidates.push(avgN);
    } else {
      const axesToTest = [];
      const wideAxis = strut.h >= strut.w ? strut.frame.uy : strut.frame.ux;
      const thinAxis = strut.h >= strut.w ? strut.frame.ux : strut.frame.uy;
      axesToTest.push({ paraAxis: wideAxis, spanAxis: thinAxis, spanLen: Math.min(strut.w, strut.h), useSx: strut.h >= strut.w });
      if (angleMode === 'parallel-either') {
        axesToTest.push({ paraAxis: thinAxis, spanAxis: wideAxis, spanLen: Math.max(strut.w, strut.h), useSx: strut.h < strut.w });
      }
      for (const cfg of axesToTest) {
        // Exact optimal 1-axis tilt connects max tMin on -span side to max tMin on +span side
        const negRails = rails.filter(r => (cfg.useSx ? r.sx : r.sy) < 0);
        const posRails = rails.filter(r => (cfg.useSx ? r.sx : r.sy) > 0);
        const tNeg = Math.max(...negRails.map(r => r.tMin));
        const tPos = Math.max(...posRails.map(r => r.tMin));
        const edgeVec = StrutCutter._add(
          StrutCutter._scale(uOut, tPos - tNeg),
          StrutCutter._scale(cfg.spanAxis, cfg.spanLen)
        );
        const n = StrutCutter._cross(edgeVec, cfg.paraAxis);
        if (StrutCutter._len(n) > 1e-7) candidates.push(n);
      }
      candidates.push(StrutCutter._scale(uOut, -1));
    }

    let best = null;
    for (const cn of candidates) {
      const fit = StrutCutter._fitSafePlaneToRails(nodePt, uOut, cn, rails);
      if (fit && (!best || fit.avgT < best.avgT)) {
        best = fit;
      }
    }
    return best;
  }

  static computeEndCutPlanes(model, strut, endKey, opts = {}) {
        const nodeIdx = endKey === 'a' ? strut.a : strut.b;
        const nodePt = model.nodes[nodeIdx];
        const inc = model.nodeStruts[nodeIdx] || [];
        const uOut = endKey === 'a' ? strut.dir : StrutCutter._scale(strut.dir, -1);

        if (inc.length < 2) {
          const n = StrutCutter._scale(uOut, -1);
          return [{ normal: n, offset: StrutCutter._dot(nodePt, n), tag: `end_${endKey}`, neighborId: null }];
        }

        const gap = opts.gap !== undefined ? opts.gap : 0.0010;
        const angleMode = opts.angleMode || 'arbitrary';
        const maxCutsPolicy = (strut.maxCutsOverride && strut.maxCutsOverride !== 'inherit')
          ? strut.maxCutsOverride
          : (opts.maxCutsPolicy || 'auto');
        const neighborPolys = opts.neighborPolys || null;
        const hubBackStop = opts.hubBackStop !== false;

        let maxCuts = 99;
        if (maxCutsPolicy === 'auto') {
          maxCuts = (strut.profile && strut.profile.maxCutsDefault) || 2;
        } else if (maxCutsPolicy !== 'unlimited') {
          maxCuts = Math.max(1, parseInt(maxCutsPolicy, 10) || 2);
        }

        const myBias = strut.priorityBias || 0;
        const allVoronoi = [];
        for (const other of inc) {
          if (other.strut.id === strut.id) continue;
          const vOut = other.outDir;
          const diff = StrutCutter._sub(vOut, uOut);
          if (StrutCutter._len(diff) < 1e-6) continue;
          const n = StrutCutter._norm(diff);
          const otherBias = other.strut.priorityBias || 0;
          let d = StrutCutter._dot(nodePt, n) + (myBias - otherBias) - gap * 0.5;

          if (neighborPolys && neighborPolys.has(other.strut.id)) {
            const otherPoly = neighborPolys.get(other.strut.id);
            let minNeighborProj = Infinity;
            for (const f of otherPoly) {
              for (const v of f.verts) {
                const proj = StrutCutter._dot(v, n);
                if (proj < minNeighborProj) minNeighborProj = proj;
              }
            }
            if (isFinite(minNeighborProj)) {
              const tightD = minNeighborProj - gap;
              if (tightD > d) d = tightD;
            }
          }

          allVoronoi.push({ normal: n, offset: d, neighborId: other.strut.id, tag: `voronoi_${endKey}_${other.strut.id}` });
        }

        if (hubBackStop) {
          const spec = StrutCutter.computeHubSpec(model, nodeIdx, opts);
          if (spec.shellFirst) {
            // Keep cut board ends tucked cleanly inside the compact rounded hub cap + smooth back dome!
            const wideHalf = Math.max(strut.w, strut.h) * 0.5;
            const thinHalf = Math.min(strut.w, strut.h) * 0.5;
            const compactBack = Math.min(wideHalf * 0.52, thinHalf * 1.25 + 0.004);
            const backN = StrutCutter._scale(uOut, -1);
            allVoronoi.push({
              normal: backN,
              offset: StrutCutter._dot(nodePt, backN) + compactBack,
              neighborId: null,
              tag: `compactBack_${endKey}`
            });
            if (spec.backDir && spec.backPlaneDist !== null && StrutCutter._dot(spec.backDir, uOut) < -0.10) {
              allVoronoi.push({
                normal: spec.backDir,
                offset: StrutCutter._dot(nodePt, spec.backDir) + spec.backPlaneDist,
                neighborId: null,
                tag: `backDome_${endKey}`
              });
            }
          } else {
            const diag = Math.hypot(strut.w * 0.5, strut.h * 0.5);
            const shiftProj = StrutCutter._dot(spec.centerOffset, uOut);
            const zBackMax = Math.sqrt(Math.max(0.0, spec.woodMaxR * spec.woodMaxR - diag * diag)) - shiftProj;
            const backN = StrutCutter._scale(uOut, -1);
            const backD = StrutCutter._dot(nodePt, backN) + Math.max(0, zBackMax);
            allVoronoi.push({ normal: backN, offset: backD, neighborId: null, tag: `backStop_${endKey}` });

            if (spec.backDir && spec.backPlaneDist !== null && StrutCutter._dot(spec.backDir, uOut) < -0.12) {
              const dp = StrutCutter._dot(nodePt, spec.backDir) + spec.backPlaneDist;
              allVoronoi.push({ normal: spec.backDir, offset: dp, neighborId: null, tag: `backDome_${endKey}` });
            }
          }
        }

        if (allVoronoi.length === 0) return [];

        if (maxCuts === 1) {
          const single = StrutCutter._solveOptimalSingleCut(nodePt, strut, uOut, allVoronoi, angleMode);
          return single ? [{ normal: single.normal, offset: single.offset, tag: `single_${endKey}`, neighborId: null }] : [];
        }

        let testPoly = StrutCutter.createStrutBoxPolyhedron(strut);
        for (let i = 0; i < allVoronoi.length; i++) {
          testPoly = StrutCutter.clipPolyhedron(testPoly, allVoronoi[i].normal, allVoronoi[i].offset, {
            tag: allVoronoi[i].tag,
            cutKey: i,
            neighborId: allVoronoi[i].neighborId
          });
        }

        const areaByKey = new Map();
        for (const f of testPoly) {
          if (f.isCut && f.cutKey !== null && f.cutKey !== undefined) {
            areaByKey.set(f.cutKey, (areaByKey.get(f.cutKey) || 0) + StrutCutter.computeFaceArea(f));
          }
        }

        let active = allVoronoi
          .map((vp, idx) => ({ ...vp, area: areaByKey.get(idx) || 0 }))
          .filter(vp => vp.area > 1e-8)
          .sort((a, b) => b.area - a.area);

        if (active.length === 0) active = allVoronoi;

        if (active.length <= maxCuts) {
          return active.map((vp) => {
            if (angleMode === 'arbitrary') return vp;
            const constrained = StrutCutter._constrainPlane(nodePt, strut, uOut, vp.normal, [vp], angleMode);
            return constrained
              ? { normal: constrained.normal, offset: constrained.offset, tag: vp.tag, neighborId: vp.neighborId }
              : vp;
          });
        }

        const kept = active.slice(0, maxCuts - 1);
        const omitted = active.slice(maxCuts - 1);
        const result = kept.map((vp) => {
          if (angleMode === 'arbitrary') return vp;
          const constrained = StrutCutter._constrainPlane(nodePt, strut, uOut, vp.normal, [vp], angleMode);
          return constrained
            ? { normal: constrained.normal, offset: constrained.offset, tag: vp.tag, neighborId: vp.neighborId }
            : vp;
        });

        const merged = StrutCutter._solveOptimalSingleCut(nodePt, strut, uOut, omitted, angleMode);
        if (merged) {
          result.push({ normal: merged.normal, offset: merged.offset, tag: `merged_${endKey}`, neighborId: null });
        }
        return result;
      }
  static computeAllCuts(model, opts = {}) {
        const clipCube = opts.clipCube || null;
        const hubBackStop = opts.hubBackStop !== false;
        const bluntTips = opts.bluntTips !== false;

        const clipIfViolated = (p, normal, offset, tag, cutKey) => {
          let needsClip = false;
          for (let i = 0; i < p.length && !needsClip; i++) {
            const verts = p[i].verts;
            for (let j = 0; j < verts.length; j++) {
              if (StrutCutter._dot(verts[j], normal) > offset + 1e-4) { needsClip = true; break; }
            }
          }
          if (!needsClip) return p;
          return StrutCutter.clipPolyhedron(p, normal, offset, { tag, cutKey, neighborId: null });
        };

        const applyBackStopSafety = (p, strut, endKey, runOpts) => {
          if (!hubBackStop) return p;
          const nodeIdx = endKey === 'a' ? strut.a : strut.b;
          if (!model.nodeStruts[nodeIdx] || model.nodeStruts[nodeIdx].length < 2) return p;
          const spec = StrutCutter.computeHubSpec(model, nodeIdx, runOpts);
          const nodePt = model.nodes[nodeIdx];
          const uOut = endKey === 'a' ? strut.dir : StrutCutter._scale(strut.dir, -1);
          const tag = endKey === 'a' ? 'cutA' : 'cutB';

          if (spec.shellFirst) {
            // Enforce strict containment inside the board's semicircle volume defined before cuts
            const wideHalf = Math.max(strut.w, strut.h) * 0.5;
            const wideAxis = strut.h >= strut.w ? strut.frame.uy : strut.frame.ux;
            const inscribedR = wideHalf * 0.97;
            const anglesDeg = [112.5, 135, 157.5, 180, 202.5, 225, 247.5];
            let out = p;
            for (let ai = 0; ai < anglesDeg.length; ai++) {
              const rad = (anglesDeg[ai] * Math.PI) / 180;
              const n = StrutCutter._norm(StrutCutter._add(
                StrutCutter._scale(uOut, Math.cos(rad)),
                StrutCutter._scale(wideAxis, Math.sin(rad))
              ));
              out = clipIfViolated(out, n, StrutCutter._dot(nodePt, n) + inscribedR, tag, `${endKey.toUpperCase()}_semi_${ai}`);
            }
            return out;
          }

          const diag = Math.hypot(strut.w * 0.5, strut.h * 0.5);
          const shiftProj = StrutCutter._dot(spec.centerOffset, uOut);
          const zBackMax = Math.sqrt(Math.max(0.0, spec.woodMaxR * spec.woodMaxR - diag * diag)) - shiftProj;
          const backN = StrutCutter._scale(uOut, -1);
          const backD = StrutCutter._dot(nodePt, backN) + Math.max(0, zBackMax);
          let out = clipIfViolated(p, backN, backD, tag, `${endKey.toUpperCase()}_hub`);

          if (spec.backDir && spec.backPlaneDist !== null) {
            const domeD = StrutCutter._dot(nodePt, spec.backDir) + spec.backPlaneDist;
            out = clipIfViolated(out, spec.backDir, domeD, tag, `${endKey.toUpperCase()}_dome`);
          }
          return out;
        };

        const clipOne = (strut, extraOpts = {}) => {
          const uncutPoly = StrutCutter.createStrutBoxPolyhedron(strut);
          const uncutCubePoly = clipCube ? StrutCutter.clipToCube(uncutPoly, clipCube) : uncutPoly;
          const uncutVol = StrutCutter.computePolyhedronVolume(uncutCubePoly);
          const runOpts = Object.assign({}, opts, extraOpts);
          const planesA = StrutCutter.computeEndCutPlanes(model, strut, 'a', runOpts);
          const planesB = StrutCutter.computeEndCutPlanes(model, strut, 'b', runOpts);

          let poly = uncutPoly;
          for (let i = 0; i < planesA.length; i++) {
            poly = StrutCutter.clipPolyhedron(poly, planesA[i].normal, planesA[i].offset, {
              tag: 'cutA',
              cutKey: `A_${i}`,
              neighborId: planesA[i].neighborId
            });
          }
          for (let i = 0; i < planesB.length; i++) {
            poly = StrutCutter.clipPolyhedron(poly, planesB[i].normal, planesB[i].offset, {
              tag: 'cutB',
              cutKey: `B_${i}`,
              neighborId: planesB[i].neighborId
            });
          }

          poly = applyBackStopSafety(poly, strut, 'a', runOpts);
          poly = applyBackStopSafety(poly, strut, 'b', runOpts);

          const jointPoly = poly;
          if (clipCube) {
            poly = StrutCutter.clipToCube(poly, clipCube);
          }

          let degenerate = false;
          const cutVol = StrutCutter.computePolyhedronVolume(poly);
          if (poly.length < 4 || cutVol <= 1e-10) {
            degenerate = true;
            poly = uncutCubePoly;
          }

          return {
            strut,
            poly,
            jointPoly,
            planesA,
            planesB,
            cutsA: poly.filter(f => f.isCut && f.tag === 'cutA').length,
            cutsB: poly.filter(f => f.isCut && f.tag === 'cutB').length,
            bluntCuts: 0,
            uncutVol,
            cutVol: degenerate ? uncutVol : cutVol,
            degenerate
          };
        };

        const itemById = new Map();
        const polyById = new Map();
        for (const strut of model.struts) {
          const item = clipOne(strut, { neighborPolys: null });
          itemById.set(strut.id, item);
          polyById.set(strut.id, item.jointPoly);
        }

        if (opts.tightenGaps !== false) {
          const order = model.struts.slice().sort((a, b) => {
            const pb = (b.priorityBias || 0) - (a.priorityBias || 0);
            if (Math.abs(pb) > 1e-5) return pb;
            return (b.w * b.h) - (a.w * a.h);
          });
          for (let pass = 0; pass < 2; pass++) {
            for (const strut of order) {
              const updated = clipOne(strut, { neighborPolys: polyById });
              if (!updated.degenerate && updated.cutVol >= itemById.get(strut.id).cutVol - 1e-9) {
                itemById.set(strut.id, updated);
                polyById.set(strut.id, updated.jointPoly);
              }
            }
          }
        }

        // Post-pass: chamfer/blunt razor-sharp acute edges & needle tips on junction ends (collision-safe — only removes wood!)
        let totalBluntCuts = 0;
        if (bluntTips && typeof StrutCutter.bluntSharpTips === 'function') {
          for (const strut of model.struts) {
            const item = itemById.get(strut.id);
            if (!item || item.degenerate) continue;
            let jp = item.jointPoly;
            let added = 0;
            if (model.nodeStruts[strut.a] && model.nodeStruts[strut.a].length >= 2) {
              const rA = StrutCutter.bluntSharpTips(jp, strut, model.nodes[strut.a], 'a', opts);
              jp = rA.poly; added += rA.cutsAdded;
            }
            if (model.nodeStruts[strut.b] && model.nodeStruts[strut.b].length >= 2) {
              const rB = StrutCutter.bluntSharpTips(jp, strut, model.nodes[strut.b], 'b', opts);
              jp = rB.poly; added += rB.cutsAdded;
            }
            if (added > 0) {
              const displayPoly = clipCube ? StrutCutter.clipToCube(jp, clipCube) : jp;
              const newVol = StrutCutter.computePolyhedronVolume(displayPoly);
              if (displayPoly.length >= 4 && newVol > 1e-10) {
                item.jointPoly = jp;
                item.poly = displayPoly;
                item.cutVol = newVol;
                item.cutsA = displayPoly.filter(f => f.isCut && f.tag === 'cutA').length;
                item.cutsB = displayPoly.filter(f => f.isCut && f.tag === 'cutB').length;
                item.bluntCuts = added;
                totalBluntCuts += added;
              }
            }
          }
        }

        const results = model.struts.map(s => itemById.get(s.id));
        let totalUncutVol = 0;
        let totalCutVol = 0;
        let totalCutFaces = 0;
        let maxFacesPerEnd = 0;
        let degenerateCount = 0;

        for (const r of results) {
          totalUncutVol += r.uncutVol;
          totalCutVol += r.cutVol;
          totalCutFaces += r.cutsA + r.cutsB;
          if (r.cutsA > maxFacesPerEnd) maxFacesPerEnd = r.cutsA;
          if (r.cutsB > maxFacesPerEnd) maxFacesPerEnd = r.cutsB;
          if (r.degenerate) degenerateCount++;
        }

        const totalEnds = model.struts.length * 2;
        return {
          items: results,
          stats: {
            totalCutFaces,
            totalBluntCuts,
            avgCutsPerEnd: totalEnds ? +(totalCutFaces / totalEnds).toFixed(2) : 0,
            maxFacesPerEnd,
            uncutVolCm3: +(totalUncutVol * 1e6).toFixed(1),
            cutVolCm3: +(totalCutVol * 1e6).toFixed(1),
            woodRetainedPct: totalUncutVol > 0 ? +((totalCutVol / totalUncutVol) * 100).toFixed(1) : 100,
            degenerateCount
          }
        };
      }
  static polyhedronToBufferGeometry(THREE, faces, strut = null) {
      const sidePos = [];
      const sideNrm = [];
      const cutPos = [];
      const cutNrm = [];

      // If `strut` is provided, express geometry in strut's local orthonormal frame (ux, uy, uz)
      // centered at strut midpoint so 3D object-space wood grain runs strictly along local Z!
      let mid = null, ux = null, uy = null, uz = null;
      if (strut && strut.frame && strut.startPt && strut.endPt) {
        mid = {
          x: (strut.startPt.x + strut.endPt.x) * 0.5,
          y: (strut.startPt.y + strut.endPt.y) * 0.5,
          z: (strut.startPt.z + strut.endPt.z) * 0.5
        };
        ux = strut.frame.ux;
        uy = strut.frame.uy;
        uz = strut.frame.uz;
      }

      const toLocalPt = (p) => {
        if (!mid) return p;
        const dx = p.x - mid.x, dy = p.y - mid.y, dz = p.z - mid.z;
        return {
          x: dx * ux.x + dy * ux.y + dz * ux.z,
          y: dx * uy.x + dy * uy.y + dz * uy.z,
          z: dx * uz.x + dy * uz.y + dz * uz.z
        };
      };

      const toLocalNrm = (n) => {
        if (!mid) return n;
        return {
          x: n.x * ux.x + n.y * ux.y + n.z * ux.z,
          y: n.x * uy.x + n.y * uy.y + n.z * uy.z,
          z: n.x * uz.x + n.y * uz.y + n.z * uz.z
        };
      };

      for (const f of faces) {
        const v = f.verts;
        if (!v || v.length < 3) continue;
        const targetPos = f.isCut ? cutPos : sidePos;
        const targetNrm = f.isCut ? cutNrm : sideNrm;
        const n = toLocalNrm(f.normal);

        for (let i = 1; i < v.length - 1; i++) {
          const a = toLocalPt(v[0]);
          const b = toLocalPt(v[i]);
          const c = toLocalPt(v[i + 1]);
          targetPos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
          targetNrm.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z);
        }
      }

      const sideVertCount = sidePos.length / 3;
      const cutVertCount = cutPos.length / 3;
      const allPos = new Float32Array(sidePos.length + cutPos.length);
      const allNrm = new Float32Array(sideNrm.length + cutNrm.length);

      allPos.set(sidePos, 0);
      allPos.set(cutPos, sidePos.length);
      allNrm.set(sideNrm, 0);
      allNrm.set(cutNrm, sideNrm.length);

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(allPos, 3));
      geom.setAttribute('normal', new THREE.BufferAttribute(allNrm, 3));
      geom.clearGroups();
      if (sideVertCount > 0) geom.addGroup(0, sideVertCount, 0);
      if (cutVertCount > 0) geom.addGroup(sideVertCount, cutVertCount, 1);
      geom.computeBoundingBox();
      geom.computeBoundingSphere();
      return geom;
    }

  static clipToCube(faces, clipCube) {
      if (!clipCube || !faces || !faces.length) return faces;
      const c = clipCube.center;
      const r = clipCube.halfSize;
      const cubePlanes = [
        { n: { x:  1, y:  0, z:  0 }, d:  (c.x + r) },
        { n: { x: -1, y:  0, z:  0 }, d: -(c.x - r) },
        { n: { x:  0, y:  1, z:  0 }, d:  (c.y + r) },
        { n: { x:  0, y: -1, z:  0 }, d: -(c.y - r) },
        { n: { x:  0, y:  0, z:  1 }, d:  (c.z + r) },
        { n: { x:  0, y:  0, z: -1 }, d: -(c.z - r) }
      ];
      let poly = faces;
      for (let i = 0; i < cubePlanes.length; i++) {
        poly = StrutCutter.clipPolyhedron(poly, cubePlanes[i].n, cubePlanes[i].d, {
          isCut: false,
          tag: 'cubeClip',
          cutKey: `cube_${i}`
        });
      }
      return poly;
    }

  static describeCutAngles(strut, endKey, poly) {
      if (!strut || !poly) return [];
      const tag = endKey === 'a' ? 'cutA' : 'cutB';
      const uOut = endKey === 'a' ? strut.dir : StrutCutter._scale(strut.dir, -1);
      const { ux, uy } = strut.frame;
      const faces = poly.filter(f => f.isCut && f.tag === tag);
      return faces.map((f, idx) => {
        const nx = StrutCutter._dot(f.normal, ux);
        const ny = StrutCutter._dot(f.normal, uy);
        const nz = StrutCutter._dot(f.normal, uOut);
        const cosA = Math.max(-1, Math.min(1, -nz));
        return {
          index: idx + 1,
          totalDeg: +(Math.acos(cosA) * 180 / Math.PI).toFixed(1),
          miterDeg: +(Math.atan2(ny, Math.max(1e-5, -nz)) * 180 / Math.PI).toFixed(1),
          bevelDeg: +(Math.atan2(nx, Math.max(1e-5, -nz)) * 180 / Math.PI).toFixed(1),
          areaCm2: +(StrutCutter.computeFaceArea(f) * 1e4).toFixed(2)
        };
      });
    }

  static computeHubWoodRadius(model, nodeIdx, opts = {}) {
      const spec = StrutCutter.computeHubSpec(model, nodeIdx, opts);
      return { maxDiag: spec.maxDiag, pad: spec.pad, woodMaxR: spec.woodMaxR };
    }

  static computeHubSpec(model, nodeIdx, opts = {}) {
        const inc = (model && model.nodeStruts && model.nodeStruts[nodeIdx]) || [];
        let maxDiag = 0.01;
        let maxWideHalf = 0.01;
        let sumX = 0, sumY = 0, sumZ = 0;
        for (let i = 0; i < inc.length; i++) {
          const s = inc[i].strut;
          const d = Math.hypot(s.w * 0.5, s.h * 0.5);
          if (d > maxDiag) maxDiag = d;
          const wh = Math.max(s.w, s.h) * 0.5;
          if (wh > maxWideHalf) maxWideHalf = wh;
          const o = inc[i].outDir;
          sumX += o.x; sumY += o.y; sumZ += o.z;
        }

        const n = Math.max(1, inc.length);
        const mx = sumX / n, my = sumY / n, mz = sumZ / n;
        const clusterLen = Math.hypot(mx, my, mz);
        const meanDir = clusterLen > 1e-4 ? { x: mx / clusterLen, y: my / clusterLen, z: mz / clusterLen } : null;
        const backDir = (clusterLen > 0.16 && meanDir) ? { x: -meanDir.x, y: -meanDir.y, z: -meanDir.z } : null;

        const hubMode = opts.hubMode || 'shell-first';
        const hubMorph = opts.hubMorph !== undefined ? Math.max(0, Math.min(1, opts.hubMorph)) : 0.0;
        const pad = opts.hubSpherePad !== undefined ? Math.max(0, opts.hubSpherePad) : 0.002;
        const wall = opts.wallThickness !== undefined ? opts.wallThickness : 0.0018;
        const epoxySpace = opts.epoxyJacket !== undefined ? opts.epoxyJacket : 0.0075;
        const rHub = epoxySpace + wall;
        const backTuck = opts.hubBackTuck !== undefined ? Math.max(0, Math.min(1, opts.hubBackTuck)) : 0.72;
        const clusterFactor = Math.min(1, Math.max(0, (clusterLen - 0.16) / 0.52));

        // Gentle back-stop plane for WOOD trimming only (keeps awkward rear timber corners tucked inside the smooth dome)
        const woodBackPlaneDist = (backDir && backTuck > 0.02)
          ? Math.max(0.005, maxDiag * (0.62 - 0.24 * backTuck * clusterFactor) + pad)
          : null;

        if (hubMode === 'sphere-morph') {
          const tightR = Math.max(0.014, maxWideHalf + pad);
          const fullR = maxDiag + pad;
          const sphereBlend = Math.min(1, hubMorph * 2);
          const woodMaxR = tightR * (1 - sphereBlend) + fullR * sphereBlend;
          return {
            hubMode, hubMorph, maxDiag, maxWideHalf, pad, wall, epoxySpace, rHub, backTuck,
            clusterLen, meanDir, backDir,
            centerOffset: { x: 0, y: 0, z: 0 },
            woodMaxR,
            hubSphereR: fullR + rHub,
            backPlaneDist: woodBackPlaneDist,
            shellFirst: true
          };
        }

        if (hubMode === 'shell-first') {
          const woodMaxR = Math.max(0.014, maxDiag * 0.90 + pad);
          return {
            hubMode, hubMorph, maxDiag, maxWideHalf, pad, wall, epoxySpace, rHub, backTuck,
            clusterLen, meanDir, backDir,
            centerOffset: { x: 0, y: 0, z: 0 },
            woodMaxR,
            hubSphereR: 0,
            backPlaneDist: woodBackPlaneDist,
            shellFirst: true
          };
        }

        if (hubMode === 'wood-wrap') {
          const woodMaxR = Math.max(0.012, maxDiag * (1.0 - 0.08 * backTuck * clusterFactor) + pad);
          return {
            hubMode, hubMorph, maxDiag, maxWideHalf, pad, wall, epoxySpace, rHub, backTuck,
            clusterLen, meanDir, backDir: null,
            centerOffset: { x: 0, y: 0, z: 0 },
            woodMaxR,
            hubSphereR: 0,
            backPlaneDist: null
          };
        }

        if (hubMode === 'sphere') {
          const woodMaxR = maxDiag + pad;
          return {
            hubMode, hubMorph, maxDiag, maxWideHalf, pad, wall, epoxySpace, rHub, backTuck,
            clusterLen, meanDir, backDir,
            centerOffset: { x: 0, y: 0, z: 0 },
            woodMaxR,
            hubSphereR: woodMaxR + rHub,
            backPlaneDist: woodBackPlaneDist,
            shellFirst: true
          };
        }

        if (hubMode === 'rounded-core') {
          const woodMaxR = maxDiag * 0.90 + pad;
          const shiftAmt = (meanDir && clusterFactor > 0) ? maxDiag * 0.28 * backTuck * clusterFactor : 0;
          const backPlaneDist = (backDir && backTuck > 0.02)
            ? Math.max(0.002, maxDiag * (0.48 - 0.34 * backTuck * clusterFactor) + pad)
            : null;
          return {
            hubMode, hubMorph, maxDiag, maxWideHalf, pad, wall, epoxySpace, rHub, backTuck,
            clusterLen, meanDir, backDir,
            centerOffset: meanDir ? { x: meanDir.x * shiftAmt, y: meanDir.y * shiftAmt, z: meanDir.z * shiftAmt } : { x: 0, y: 0, z: 0 },
            woodMaxR,
            hubSphereR: 0,
            backPlaneDist
          };
        }

        const shiftAmt = (meanDir && clusterFactor > 0) ? maxDiag * 0.32 * backTuck * clusterFactor : 0;
        const woodMaxR = Math.max(0.012, maxDiag * (1 - 0.14 * backTuck * clusterFactor) + pad);
        const backPlaneDist = (backDir && backTuck > 0.02)
          ? Math.max(0.002, maxDiag * (0.50 - 0.36 * backTuck * clusterFactor) + pad)
          : null;

        return {
          hubMode: 'tight-dome', hubMorph, maxDiag, maxWideHalf, pad, wall, epoxySpace, rHub, backTuck,
          clusterLen, meanDir, backDir,
          centerOffset: meanDir ? { x: meanDir.x * shiftAmt, y: meanDir.y * shiftAmt, z: meanDir.z * shiftAmt } : { x: 0, y: 0, z: 0 },
          woodMaxR,
          hubSphereR: woodMaxR + rHub,
          backPlaneDist
        };
      }

  static bluntSharpTips(poly, strut, nodePt, endKey, opts = {}) {
        if (!poly || poly.length < 4) return { poly, cutsAdded: 0 };
        const tag = endKey === 'a' ? 'cutA' : 'cutB';
        const minAngleDeg = opts.bluntMinAngleDeg !== undefined ? opts.bluntMinAngleDeg : 82;
        const maxCosLimit = Math.cos(((180 - minAngleDeg) * Math.PI) / 180);
        const rawDepth = opts.bluntChamferMm !== undefined ? opts.bluntChamferMm / 1000 : 0.007;
        const maxPasses = Math.max(1, Math.min(6, opts.bluntPasses !== undefined ? opts.bluntPasses + 1 : 4));
        const maxDistFromNode = Math.hypot(strut.w, strut.h) * 1.85 + 0.018;
        const minDim = Math.min(strut.w, strut.h);
        const depth = Math.max(0.0008, Math.min(rawDepth, minDim * 0.48));
        const baseVol = StrutCutter.computePolyhedronVolume(poly);
        const minAllowedVol = baseVol * 0.68;

        const vKey = (p) => `${Math.round(p.x * 1e5)}_${Math.round(p.y * 1e5)}_${Math.round(p.z * 1e5)}`;
        let cur = poly;
        let cutsAdded = 0;

        for (let pass = 0; pass < maxPasses; pass++) {
          const edgeFaces = new Map();
          const vertFaces = new Map();

          for (let fi = 0; fi < cur.length; fi++) {
            const f = cur[fi];
            if (!f.verts || f.verts.length < 3) continue;
            for (let i = 0; i < f.verts.length; i++) {
              const a = f.verts[i];
              const b = f.verts[(i + 1) % f.verts.length];
              const ka = vKey(a), kb = vKey(b);
              const ek = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
              if (!edgeFaces.has(ek)) edgeFaces.set(ek, { a, b, faces: [] });
              edgeFaces.get(ek).faces.push(f);

              if (!vertFaces.has(ka)) vertFaces.set(ka, { pt: a, faces: [] });
              vertFaces.get(ka).faces.push(f);
            }
          }

          let bestCand = null;
          for (const info of edgeFaces.values()) {
            if (info.faces.length < 2) continue;
            const f1 = info.faces[0], f2 = info.faces[1];
            if (f1.tag !== tag && f2.tag !== tag) continue;
            if (f1.tag === 'cubeClip' || f2.tag === 'cubeClip') continue;

            const mx = (info.a.x + info.b.x) * 0.5;
            const my = (info.a.y + info.b.y) * 0.5;
            const mz = (info.a.z + info.b.z) * 0.5;
            const radialDist = Math.hypot(mx - nodePt.x, my - nodePt.y, mz - nodePt.z);
            if (radialDist > maxDistFromNode) continue;

            const dp = StrutCutter._dot(f1.normal, f2.normal);
            if (dp >= maxCosLimit) continue;

            const sumN = StrutCutter._add(f1.normal, f2.normal);
            const lenN = StrutCutter._len(sumN);
            if (lenN < 1e-4) continue;
            const nChamf = StrutCutter._scale(sumN, 1 / lenN);
            const edgeMax = Math.max(StrutCutter._dot(info.a, nChamf), StrutCutter._dot(info.b, nChamf));
            const score = -dp + Math.min(0.25, radialDist * 3.0);
            if (!bestCand || score > bestCand.score) {
              bestCand = { normal: nChamf, offset: edgeMax - depth, score, kind: 'edge', wedgeDot: dp };
            }
          }

          for (const info of vertFaces.values()) {
            const fs = info.faces;
            if (fs.length < 3) continue;
            const hasCut = fs.some(f => f.tag === tag);
            if (!hasCut) continue;
            const p = info.pt;
            const radialDist = Math.hypot(p.x - nodePt.x, p.y - nodePt.y, p.z - nodePt.z);
            if (radialDist > maxDistFromNode) continue;

            let worstDp = 1;
            for (let i = 0; i < fs.length; i++) {
              for (let j = i + 1; j < fs.length; j++) {
                const dp = StrutCutter._dot(fs[i].normal, fs[j].normal);
                if (dp < worstDp) worstDp = dp;
              }
            }
            if (worstDp >= maxCosLimit) continue;

            let sx = 0, sy = 0, sz = 0;
            for (let i = 0; i < fs.length; i++) {
              sx += fs[i].normal.x; sy += fs[i].normal.y; sz += fs[i].normal.z;
            }
            const sl = Math.hypot(sx, sy, sz);
            if (sl < 1e-4) continue;
            const nTip = { x: sx / sl, y: sy / sl, z: sz / sl };
            const score = -worstDp + 0.12 + Math.min(0.30, radialDist * 3.5);
            if (!bestCand || score > bestCand.score) {
              bestCand = { normal: nTip, offset: StrutCutter._dot(p, nTip) - depth, score, kind: 'tip', wedgeDot: worstDp };
            }
          }

          if (!bestCand) break;

          const next = StrutCutter.clipPolyhedron(cur, bestCand.normal, bestCand.offset, {
            isCut: true,
            tag,
            cutKey: `${endKey.toUpperCase()}_blunt_${pass}`,
            neighborId: null
          });
          const nextVol = StrutCutter.computePolyhedronVolume(next);
          if (next.length >= 4 && nextVol >= minAllowedVol) {
            cur = next;
            cutsAdded++;
          } else {
            const halfOff = bestCand.offset + depth * 0.5;
            const halfNext = StrutCutter.clipPolyhedron(cur, bestCand.normal, halfOff, {
              isCut: true,
              tag,
              cutKey: `${endKey.toUpperCase()}_blunt_${pass}`,
              neighborId: null
            });
            const halfVol = StrutCutter.computePolyhedronVolume(halfNext);
            if (halfNext.length >= 4 && halfVol >= minAllowedVol) {
              cur = halfNext;
              cutsAdded++;
            } else {
              break;
            }
          }
        }

        return { poly: cur, cutsAdded };
      }
}

globalThis.StrutCutter = StrutCutter;
if (typeof module !== 'undefined' && module.exports) module.exports = StrutCutter;