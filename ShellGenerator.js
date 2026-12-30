/**
 * ShellGenerator — Exact Quarter-Circle Bullnose & Hub-Flare SDF +
 * Sparse Narrow-Band Surface Nets + Wood-Perimeter Socket Clipping +
 * Analytical Normals + Matched-Topology Epoxy Core + Watertight Binary STL Export.
 */
class ShellGenerator {
  static _dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }

  static _smin(a, b, k) {
    if (k <= 1e-6) return a < b ? a : b;
    const h = Math.max(k - Math.abs(a - b), 0.0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  }

  static _buildNodeSleeves(model, nodeIdx, opts = {}) {
          const P = model.nodes[nodeIdx];
          const inc = model.nodeStruts[nodeIdx] || [];
          const wall = opts.wallThickness !== undefined ? opts.wallThickness : 0.0018;
          const epoxySpace = opts.epoxyJacket !== undefined ? opts.epoxyJacket : 0.0075;
          const hubFlare = opts.hubFlare !== undefined ? opts.hubFlare : 0.38;
          const baseSleeveLen = opts.sleeveLen !== undefined ? opts.sleeveLen : 0.048;
          const blendR = opts.blendR !== undefined ? opts.blendR : 0.013;
          const hubMorph = opts.hubMorph !== undefined ? Math.max(0, Math.min(1, opts.hubMorph)) : 0.0;
          const cutItemsById = opts.cutItemsById || null;
          const minWoodCollar = opts.sleeveCollar !== undefined ? Math.max(0, opts.sleeveCollar) : 0.0025;
          const smoothContinuous = !!opts.smoothContinuous;

          const smoothstep01 = (x) => {
            const t = x < 0 ? 0 : (x > 1 ? 1 : x);
            return t * t * (3 - 2 * t);
          };

          const spec = (typeof StrutCutter !== 'undefined' && StrutCutter.computeHubSpec)
            ? StrutCutter.computeHubSpec(model, nodeIdx, opts)
            : {
                hubMode: 'shell-first', hubMorph, maxDiag: 0.025, maxWideHalf: 0.020, woodMaxR: 0.028,
                hubSphereR: 0, centerOffset: { x: 0, y: 0, z: 0 }, backDir: null, backPlaneDist: null,
                meanDir: null, clusterLen: 0, rHub: epoxySpace + wall
              };

          const rHub = epoxySpace + wall;
          const epoxyTip = Math.max(0.0010, epoxySpace * (1 - Math.max(0, Math.min(0.80, hubFlare))));
          const rArc = epoxyTip + wall;
          const isWoodWrap = spec.hubMode === 'wood-wrap';
          const isShellFirst = spec.hubMode === 'shell-first';
          const isSphereMorph = spec.hubMode === 'sphere-morph';
          const tightHub = isWoodWrap || isShellFirst || isSphereMorph;
          let hubSphereR = (isWoodWrap || isShellFirst) ? 0 : spec.hubSphereR;
          const kBack = Math.max(0.012, blendR * 1.4);
          const outerBackDist = (!tightHub && spec.backDir && spec.backPlaneDist !== null)
            ? (spec.backPlaneDist + rHub + kBack * 0.25)
            : null;

          // Pass 1: Collect per-sleeve profiles with C1 continuous sizeScale (zero binary isSlender jump!)
          const rearWoodPts = [];
          const hubVerifyPts = [];
          let maxHubCutSphereReqR = 0;

          const prelim = inc.map((entry, idx) => {
            const s = entry.strut;
            const uOut = entry.outDir;
            const ux = s.frame.ux;
            const uy = s.frame.uy;
            const hw = s.w * 0.5;
            const hh = s.h * 0.5;
            const wideHalf = Math.max(hw, hh);
            const thinHalf = Math.min(hw, hh);
            const maxCross = Math.max(s.w, s.h);
            const minCross = Math.min(s.w, s.h);

            // Continuous C1 ramp from slender craft stick (~6-20mm) to heavy 2x2/1x3 (~38-64mm)
            const crossMetric = (maxCross - 0.016) / 0.026;
            const thinMetric = (minCross - 0.006) / 0.014;
            const heaviness = smoothstep01(
              Math.max(0, Math.min(1, crossMetric)) * 0.65 +
              Math.max(0, Math.min(1, thinMetric)) * 0.35
            );
            const isSlender = heaviness < 0.25;
            const sizeScale = 0.50 + 0.50 * heaviness;

            const slEpoxyHub = Math.max(0.0022, epoxySpace * sizeScale);
            const slEpoxyTip = Math.max(0.0010, slEpoxyHub * (1 - Math.max(0, Math.min(0.78, hubFlare))));
            const slRHub = wall + slEpoxyHub;
            const slRArc = wall + slEpoxyTip;

            const cutItem = cutItemsById ? cutItemsById.get(s.id) : null;
            const endTag = entry.end === 'a' ? 'cutA' : 'cutB';
            let maxCutZ = -Infinity;
            let minWoodZ = Infinity;

            if (!smoothContinuous && cutItem && cutItem.jointPoly) {
              const seen = new Set();
              for (let fi = 0; fi < cutItem.jointPoly.length; fi++) {
                const f = cutItem.jointPoly[fi];
                if (!f.verts) continue;
                const isThisEndCut = !!(f.isCut && f.tag === endTag);
                for (let vi = 0; vi < f.verts.length; vi++) {
                  const v = f.verts[vi];
                  const qx = v.x - P.x, qy = v.y - P.y, qz = v.z - P.z;
                  const lz = qx * uOut.x + qy * uOut.y + qz * uOut.z;
                  if (lz < minWoodZ) minWoodZ = lz;
                  if (isThisEndCut && lz > maxCutZ) maxCutZ = lz;

                  const radialR = Math.hypot(qx, qy, qz);
                  if (isThisEndCut || lz <= 0.012) {
                    const reqR = radialR + wall + Math.max(0.0016, slEpoxyHub * 0.45);
                    if (reqR > maxHubCutSphereReqR) maxHubCutSphereReqR = reqR;
                  }

                  const vKey = `${Math.round(qx * 2000)}_${Math.round(qy * 2000)}_${Math.round(qz * 2000)}`;
                  if (!seen.has(vKey)) {
                    seen.add(vKey);
                    if (lz <= 0.007) {
                      rearWoodPts.push({ x: qx, y: qy, z: qz, pad: wall + Math.max(0.0018, slEpoxyHub * 0.62) });
                    }
                    if (lz <= 0.030) {
                      hubVerifyPts.push({ x: qx, y: qy, z: qz, lz, sleeveIdx: idx, reqDepth: wall + 0.0014 });
                    }
                  }
                }
              }
            } else {
              for (const sx of [-1, 1]) {
                for (const sy of [-1, 1]) {
                  const qx = ux.x * (sx * hw) + uy.x * (sy * hh);
                  const qy = ux.y * (sx * hw) + uy.y * (sy * hh);
                  const qz = ux.z * (sx * hw) + uy.z * (sy * hh);
                  rearWoodPts.push({ x: qx, y: qy, z: qz, pad: wall + slEpoxyHub * 0.65 });
                  const reqR = Math.hypot(qx, qy, qz) + wall + Math.max(0.0016, slEpoxyHub * 0.45);
                  if (reqR > maxHubCutSphereReqR) maxHubCutSphereReqR = reqR;
                }
              }
            }

            const maxSafeL = s.centerLength
              ? Math.min(s.centerLength * 0.45, Math.max(baseSleeveLen * 1.6, 0.135))
              : Math.max(baseSleeveLen * 1.6, 0.135);

            return {
              idx, strut: s, uOut, ux, uy,
              hw, hh, wideHalf, thinHalf, maxCross, minCross, isSlender, heaviness, sizeScale,
              wall, epoxySpace: slEpoxyHub, epoxyTip: slEpoxyTip,
              rHub: slRHub, rArc: slRArc,
              maxSafeL,
              maxCutZ: isFinite(maxCutZ) ? maxCutZ : null,
              minWoodZ: isFinite(minWoodZ) ? minWoodZ : 0
            };
          });

          if (opts.fixedHubSphereR && opts.fixedHubSphereR > 0) {
            hubSphereR = Math.max(opts.fixedHubSphereR, maxHubCutSphereReqR + 0.0005);
          } else if (hubSphereR > 0 && maxHubCutSphereReqR > hubSphereR) {
            hubSphereR = Math.min(spec.hubSphereR + 0.022, maxHubCutSphereReqR + 0.0008);
          }

          // Pass 1b: Central dome (coreCenter, coreR)
          let coreCenter = { x: 0, y: 0, z: 0 };
          let coreR = Math.max(0.014, spec.maxWideHalf * 0.85 + rHub * 0.65);

          if (smoothContinuous && prelim.length > 0) {
            // 100% C-infinity smooth analytical core — zero discrete vertex-count jumps!
            const reqList = prelim.map(pl => Math.hypot(pl.hw, pl.hh) * 0.94 + pl.rHub * 0.82);
            let lseMax = reqList[0];
            for (let i = 1; i < reqList.length; i++) if (reqList[i] > lseMax) lseMax = reqList[i];
            const smK = 0.0045;
            let lseSum = 0;
            for (let i = 0; i < reqList.length; i++) lseSum += Math.exp((reqList[i] - lseMax) / smK);
            coreR = Math.max(0.015, lseMax + smK * Math.log(Math.max(1.0, lseSum / reqList.length)) + 0.0018);
            coreCenter = { x: 0, y: 0, z: 0 };
          } else if (rearWoodPts.length > 0) {
            let cx = 0, cy = 0, cz = 0;
            for (let i = 0; i < rearWoodPts.length; i++) {
              cx += rearWoodPts[i].x; cy += rearWoodPts[i].y; cz += rearWoodPts[i].z;
            }
            cx /= rearWoodPts.length; cy /= rearWoodPts.length; cz /= rearWoodPts.length;

            if (spec.meanDir && spec.clusterLen > 0.16) {
              const pull = Math.min(0.008, spec.maxDiag * 0.18 * Math.min(1, (spec.clusterLen - 0.16) / 0.55));
              cx += spec.meanDir.x * pull;
              cy += spec.meanDir.y * pull;
              cz += spec.meanDir.z * pull;
            }

            for (let it = 0; it < 4; it++) {
              let farIdx = 0, farDist = -1;
              for (let i = 0; i < rearWoodPts.length; i++) {
                const pt = rearWoodPts[i];
                const d = Math.hypot(pt.x - cx, pt.y - cy, pt.z - cz) + pt.pad;
                if (d > farDist) { farDist = d; farIdx = i; }
              }
              const fp = rearWoodPts[farIdx];
              const pull = 0.22 / (it + 1);
              cx += (fp.x - cx) * pull;
              cy += (fp.y - cy) * pull;
              cz += (fp.z - cz) * pull;
            }

            let reqR = 0.012;
            for (let i = 0; i < rearWoodPts.length; i++) {
              const pt = rearWoodPts[i];
              const d = Math.hypot(pt.x - cx, pt.y - cy, pt.z - cz) + pt.pad;
              if (d > reqR) reqR = d;
            }
            const fullSphR = hubSphereR > 0 ? hubSphereR : ((spec.maxDiag || 0.025) + (spec.pad || 0.002) + rHub);
            coreCenter = { x: cx, y: cy, z: cz };
            coreR = Math.min(fullSphR * 0.94, Math.max(0.015, reqR));
          }

          // Pass 2: Sleeve emergence & length
          const sleeveScale = Math.max(0.32, Math.min(1.85, baseSleeveLen / 0.048));

          const sleeves = prelim.map((pl) => {
            const cProj = coreCenter.x * pl.uOut.x + coreCenter.y * pl.uOut.y + coreCenter.z * pl.uOut.z;
            const dxC = coreCenter.x - pl.uOut.x * cProj;
            const dyC = coreCenter.y - pl.uOut.y * cProj;
            const dzC = coreCenter.z - pl.uOut.z * cProj;
            const cPerp2 = dxC * dxC + dyC * dyC + dzC * dzC;
            const zCoreExit = Math.max(0.008, cProj + Math.sqrt(Math.max(0, coreR * coreR - cPerp2)));

            let L;
            let pastCutL = 0;
            let desiredL = 0;

            if (smoothContinuous) {
              // Pure C-infinity analytical pairwise clearance — zero discrete scan jumps!
              const zCandidates = [zCoreExit * 0.94];
              for (let oi = 0; oi < prelim.length; oi++) {
                if (oi === pl.idx) continue;
                const o = prelim[oi];
                const cosT = Math.max(-0.98, Math.min(0.98,
                  pl.uOut.x * o.uOut.x + pl.uOut.y * o.uOut.y + pl.uOut.z * o.uOut.z
                ));
                const sinT = Math.sqrt(Math.max(0.08, 1 - cosT * cosT));
                const rMe = Math.hypot(pl.hw, pl.hh) + pl.rHub * 0.55;
                const rOt = Math.hypot(o.hw, o.hh) + o.rHub * 0.55;
                const posCos = Math.max(0, cosT);
                const zPair = ((rOt + rMe * posCos) / sinT) * 0.72;
                zCandidates.push(Math.min(0.068, zPair));
              }
              let zm = zCandidates[0];
              for (let i = 1; i < zCandidates.length; i++) if (zCandidates[i] > zm) zm = zCandidates[i];
              let zs = 0;
              for (let i = 0; i < zCandidates.length; i++) zs += Math.exp((zCandidates[i] - zm) / 0.006);
              const zEmerge = zm + 0.006 * Math.log(Math.max(1.0, zs));
              const visibleCollar = (0.0115 + 0.0105 * pl.heaviness) * sleeveScale;
              L = Math.min(pl.maxSafeL, Math.max(0.026, zEmerge + visibleCollar + pl.rArc));
            } else {
              let zNeighborExit = 0.008;
              const scanCap = Math.min(pl.maxSafeL - 0.012, zCoreExit + (0.022 + 0.010 * pl.heaviness));
              const sampleOffsets = [
                [0, 0],
                [ pl.hw * 0.48, 0], [-pl.hw * 0.48, 0],
                [0,  pl.hh * 0.48], [0, -pl.hh * 0.48]
              ];
              for (let z = 0.008; z <= scanCap; z += 0.0006) {
                const cx = pl.uOut.x * z, cy = pl.uOut.y * z, cz = pl.uOut.z * z;
                let touched = false;
                for (let oi = 0; oi < prelim.length && !touched; oi++) {
                  if (oi === pl.idx) continue;
                  const o = prelim[oi];
                  const oMaxCheck = Math.max(0.038, coreR + (0.012 + 0.010 * o.heaviness));
                  for (let si = 0; si < sampleOffsets.length; si++) {
                    const sx = cx + pl.ux.x * sampleOffsets[si][0] + pl.uy.x * sampleOffsets[si][1];
                    const sy = cy + pl.ux.y * sampleOffsets[si][0] + pl.uy.y * sampleOffsets[si][1];
                    const sz = cz + pl.ux.z * sampleOffsets[si][0] + pl.uy.z * sampleOffsets[si][1];
                    const olz = sx * o.uOut.x + sy * o.uOut.y + sz * o.uOut.z;
                    if (olz < -0.006 || olz > oMaxCheck) continue;
                    const olx = sx * o.ux.x + sy * o.ux.y + sz * o.ux.z;
                    const oly = sx * o.uy.x + sy * o.uy.y + sz * o.uy.z;
                    const dx = Math.abs(olx) - o.hw;
                    const dy = Math.abs(oly) - o.hh;
                    const d2 = Math.hypot(dx > 0 ? dx : 0, dy > 0 ? dy : 0) + Math.min(dx > dy ? dx : dy, 0);
                    if (d2 <= o.rHub * 0.92) { touched = true; break; }
                  }
                }
                if (touched) zNeighborExit = z;
              }

              const zEmerge = Math.max(zCoreExit * 0.92, zNeighborExit);
              const visibleCollar = (0.0105 + 0.0095 * pl.heaviness) * sleeveScale;

              pastCutL = pl.maxCutZ !== null ? (pl.maxCutZ + minWoodCollar + pl.rArc) : 0;
              desiredL = zEmerge + visibleCollar + pl.rArc;
              const minVisibleL = zCoreExit + (0.0075 + 0.0030 * pl.heaviness) + pl.rArc;

              if (tightHub) {
                L = Math.max(desiredL, minVisibleL, pastCutL);
              } else {
                const minClearLen = hubSphereR > 0
                  ? (hubSphereR + pl.rArc + 0.010)
                  : (spec.maxDiag * 0.90 + rHub + pl.rArc + 0.008);
                L = Math.max(desiredL, minClearLen, pastCutL);
              }
              L = Math.min(pl.maxSafeL, Math.max(0.020, L));
            }

            const zArcStart = Math.max(0.009, L - pl.rArc);
            const hasUncutMouth = pl.maxCutZ === null || zArcStart >= (pl.maxCutZ - 0.0005);

            const coreBack = (isShellFirst || isSphereMorph)
              ? 0.0025
              : (spec.hubMode === 'rounded-core' ? Math.max(0, Math.min(spec.woodMaxR * 0.85, Math.max(0, -pl.minWoodZ))) : 0);

            const cutItem = cutItemsById ? cutItemsById.get(pl.strut.id) : null;
            let woodFaces = null;
            if (isWoodWrap && typeof StrutCutter !== 'undefined') {
              let poly = (cutItem && cutItem.jointPoly) ? cutItem.jointPoly : StrutCutter.createStrutBoxPolyhedron(pl.strut);
              const zCutD = (P.x * pl.uOut.x + P.y * pl.uOut.y + P.z * pl.uOut.z) + zArcStart;
              poly = StrutCutter.clipPolyhedron(poly, pl.uOut, zCutD, { isCut: false, tag: 'sleeveCap' });
              woodFaces = ShellGenerator._buildConvexPolyData(poly);
            }

            return {
              idx: pl.idx, strut: pl.strut, uOut: pl.uOut, ux: pl.ux, uy: pl.uy,
              hw: pl.hw, hh: pl.hh, wideHalf: pl.wideHalf, thinHalf: pl.thinHalf,
              isSlender: pl.isSlender, heaviness: pl.heaviness, sizeScale: pl.sizeScale,
              wall: pl.wall, epoxySpace: pl.epoxySpace, epoxyTip: pl.epoxyTip,
              rHub: pl.rHub, rArc: pl.rArc,
              L, zArcStart, zCoreExit, coreBack,
              maxCutZ: pl.maxCutZ,
              hasUncutMouth,
              extendedPastCut: !smoothContinuous && pl.maxCutZ !== null && pastCutL > desiredL + 0.0005,
              woodFaces,
              shellFirst: isShellFirst || isSphereMorph,
              roundEnds: spec.hubMode === 'rounded-core'
            };
          });

          const desc = {
            P, sleeves, wall, epoxySpace, rHub, rArc,
            hubMode: spec.hubMode,
            hubMorph,
            woodMaxR: spec.woodMaxR,
            maxWideHalf: spec.maxWideHalf || 0.02,
            hubSphereR,
            hubSphereEnabled: hubSphereR > 0,
            coreCenter,
            coreR,
            centerOffset: spec.centerOffset,
            backDir: tightHub ? null : spec.backDir,
            backPlaneDist: tightHub ? null : spec.backPlaneDist,
            outerBackDist,
            kBack,
            maxDiag: spec.maxDiag,
            shellFirst: isShellFirst,
            sphereMorph: isSphereMorph,
            smoothContinuous
          };

          // Pass 3: Exact wood-vertex containment check (skipped in smoothContinuous mode to guarantee zero discrete step-jumps)
          if (!smoothContinuous && (isShellFirst || isSphereMorph || spec.hubMode === 'sphere') && hubVerifyPts.length > 0) {
            for (let pass = 0; pass < 3; pass++) {
              let worstCoreDeficit = 0;
              let worstSphereDeficit = 0;
              for (let i = 0; i < hubVerifyPts.length; i++) {
                const vp = hubVerifyPts[i];
                const sl = sleeves[vp.sleeveIdx];
                if (sl && vp.lz > sl.zArcStart - 0.002) continue;
                const dVal = ShellGenerator._evalOuterSDF(P.x + vp.x, P.y + vp.y, P.z + vp.z, desc, blendR);
                const deficit = dVal + vp.reqDepth;
                if (deficit > worstCoreDeficit) worstCoreDeficit = deficit;

                if (desc.hubSphereR > 0 && vp.lz <= 0.015) {
                  const sDist = Math.hypot(vp.x, vp.y, vp.z) - desc.hubSphereR + vp.reqDepth;
                  if (sDist > worstSphereDeficit) worstSphereDeficit = sDist;
                }
              }
              if (worstCoreDeficit <= 0.0002 && worstSphereDeficit <= 0.0002) break;
              if (worstCoreDeficit > 0.0002) {
                desc.coreR += Math.min(0.012, worstCoreDeficit * 1.08 + 0.0004);
              }
              if (worstSphereDeficit > 0.0002) {
                desc.hubSphereR += Math.min(0.014, worstSphereDeficit * 1.08 + 0.0005);
              }
            }
          }

          return desc;
        }
  /**
   * Exact 2D signed distance outside sleeve `sl`'s rectangular wood cross-section
   * (0 right on the wood surface, >0 outside wood, <0 inside wood).
   */
  static _evalWood2D(qx, qy, qz, sl) {
    const lx = qx * sl.ux.x + qy * sl.ux.y + qz * sl.ux.z;
    const ly = qx * sl.uy.x + qy * sl.uy.y + qz * sl.uy.z;
    const dx = Math.abs(lx) - sl.hw;
    const dy = Math.abs(ly) - sl.hh;
    return Math.hypot(dx > 0 ? dx : 0, dy > 0 ? dy : 0) + Math.min(dx > dy ? dx : dy, 0);
  }

  static _evalSleeveSD(qx, qy, qz, sl, P = null, radiusOverride = null, lenScale = 1.0) {
      const lz = qx * sl.uOut.x + qy * sl.uOut.y + qz * sl.uOut.z;
      const lx = qx * sl.ux.x + qy * sl.ux.y + qz * sl.ux.z;
      const ly = qx * sl.uy.x + qy * sl.uy.y + qz * sl.uy.z;

      const rHubUse = radiusOverride !== null ? radiusOverride.rHub : sl.rHub;
      const rArcUse = radiusOverride !== null ? radiusOverride.rArc : sl.rArc;
      const zArcUse = Math.max(0.006, sl.zArcStart * lenScale);

      // 0. Sleek forward-only sleeve ('shell-first' / 'sphere-morph'):
      // Smoothly rounds its cross-section as it enters the hub center and terminates cleanly at lz = 0
      // so NO rectangular board butts ever stick out the back of the hub!
      if (sl.shellFirst) {
        let rc = 0;
        const zRoundZone = Math.min(zArcUse * 0.55, 0.018);
        if (lz < zRoundZone) {
          const u = Math.max(0, Math.min(1, (zRoundZone - lz) / Math.max(0.008, zRoundZone + 0.006)));
          const su = u * u * (3 - 2 * u);
          rc = Math.min(sl.hw, sl.hh) * 0.85 * su;
        }

        const dx = Math.abs(lx) - (sl.hw - rc);
        const dy = Math.abs(ly) - (sl.hh - rc);
        const dWood2D = Math.hypot(dx > 0 ? dx : 0, dy > 0 ? dy : 0) + Math.min(dx > dy ? dx : dy, 0) - rc;

        const vFwd = lz - zArcUse;
        if (vFwd > 0) {
          return Math.hypot(dWood2D > 0 ? dWood2D : 0, vFwd) - rArcUse;
        }

        const vBack = -sl.coreBack - lz;
        if (vBack > 0) {
          // Tuck cleanly behind lz = 0 with rapid smooth taper so rectangular width never bulges out the rear dome
          const taperD = dWood2D + vBack * 0.35;
          return Math.hypot(taperD > 0 ? taperD : 0, vBack) - rHubUse;
        }

        const t = Math.max(0, Math.min(1, lz / Math.max(0.004, zArcUse)));
        const s = t * t * (3 - 2 * t);
        const localR = rHubUse * (1 - s) + rArcUse * s;
        return dWood2D - localR;
      }

      // 1. Exact cut-wood rounded-edge wrapper ('wood-wrap' mode)
      if (sl.woodFaces && P) {
        const vFwd = lz - zArcUse;
        if (vFwd > 0) {
          if (sl.hasUncutMouth !== false) {
            const dx = Math.abs(lx) - sl.hw;
            const dy = Math.abs(ly) - sl.hh;
            const dWood2D = Math.hypot(dx > 0 ? dx : 0, dy > 0 ? dy : 0) + Math.min(dx > dy ? dx : dy, 0);
            const uOut = dWood2D > 0 ? dWood2D : 0;
            return Math.hypot(uOut, vFwd) - rArcUse;
          }
          const dPolyFwd = ShellGenerator._evalConvexRoundedDist(P.x + qx, P.y + qy, P.z + qz, sl.woodFaces);
          return Math.hypot(dPolyFwd > 0 ? dPolyFwd : 0, vFwd) - rArcUse;
        }

        const t = Math.max(0, Math.min(1, lz / Math.max(0.004, zArcUse)));
        const s = t * t * (3 - 2 * t);
        const localR = rHubUse * (1 - s) + rArcUse * s;
        const dPoly = ShellGenerator._evalConvexRoundedDist(P.x + qx, P.y + qy, P.z + qz, sl.woodFaces);
        return dPoly - localR;
      }

      // 2. Classic / rounded-core sleeve distance
      let rc = 0;
      if (sl.roundEnds) {
        const zRoundStart = zArcUse * 0.55;
        if (lz < zRoundStart) {
          const u = Math.max(0, Math.min(1, (zRoundStart - lz) / Math.max(0.012, zRoundStart + sl.coreBack * 0.5)));
          const su = u * u * (3 - 2 * u);
          rc = Math.min(sl.hw, sl.hh) * 0.96 * su;
        }
      }

      const dx = Math.abs(lx) - (sl.hw - rc);
      const dy = Math.abs(ly) - (sl.hh - rc);
      const dWood2D = Math.hypot(dx > 0 ? dx : 0, dy > 0 ? dy : 0) + Math.min(dx > dy ? dx : dy, 0) - rc;

      const vFwd = lz - zArcUse;
      if (vFwd > 0) {
        const uOut = dWood2D > 0 ? dWood2D : 0;
        return Math.hypot(uOut, vFwd) - rArcUse;
      }

      const vBack = -sl.coreBack - lz;
      if (vBack > 0) {
        const uOut = dWood2D > 0 ? dWood2D : 0;
        return Math.hypot(uOut, vBack) - rHubUse;
      }

      const t = Math.max(0, Math.min(1, lz / Math.max(0.004, zArcUse)));
      const s = t * t * (3 - 2 * t);
      const localR = rHubUse * (1 - s) + rArcUse * s;
      return dWood2D - localR;
    }

  static _evalOuterSDF(x, y, z, desc, blendR) {
      const P = desc.P;
      const qx = x - P.x, qy = y - P.y, qz = z - P.z;
      const sleeves = desc.sleeves;
      const cc = desc.coreCenter || { x: 0, y: 0, z: 0 };

      const lseSmoothMin = (arr, s) => {
        let dMin = arr[0];
        for (let i = 1; i < arr.length; i++) if (arr[i] < dMin) dMin = arr[i];
        if (s <= 1e-6 || arr.length <= 1) return dMin;
        let sum = 0;
        for (let i = 0; i < arr.length; i++) {
          const diff = (arr[i] - dMin) / s;
          if (diff < 18) sum += Math.exp(-diff);
        }
        return dMin - s * Math.log(Math.max(1.0, sum));
      };

      if (desc.sphereMorph) {
        const m = desc.hubMorph !== undefined ? desc.hubMorph : 0.0;
        const dPureSphere = Math.hypot(qx, qy, qz) - desc.hubSphereR;
        if (m >= 0.998) return dPureSphere;

        const sm = m * m * (3 - 2 * m);
        const cx = cc.x * (1 - sm);
        const cy = cc.y * (1 - sm);
        const cz = cc.z * (1 - sm);
        const curCoreR = desc.coreR * (1 - sm) + desc.hubSphereR * sm;
        const dCore = Math.hypot(qx - cx, qy - cy, qz - cz) - curCoreR;

        const midBump = Math.sin(m * Math.PI);
        const retractU = Math.max(0, Math.min(1, (m - 0.30) / 0.68));
        const sRetract = retractU * retractU * (3 - 2 * retractU);
        const lenScale = 1.0 - 0.58 * sRetract;

        const allDists = [dCore];
        for (let i = 0; i < sleeves.length; i++) {
          const sl = sleeves[i];
          const curRad = {
            rHub: sl.rHub * (0.95 + 0.12 * midBump),
            rArc: sl.rArc * (0.95 + 0.10 * midBump)
          };
          allDists.push(ShellGenerator._evalSleeveSD(qx, qy, qz, sl, P, curRad, lenScale));
        }

        const sMain = desc.smoothContinuous
          ? Math.max(0.0068, Math.min(0.0145, blendR * 0.64 + 0.0040 * sm))
          : Math.max(0.0052, Math.min(0.012, blendR * 0.48 + 0.0036 * sm));
        const dSculpt = lseSmoothMin(allDists, sMain);

        if (m <= 0.42) return dSculpt;
        const blendSphereU = Math.min(1, (m - 0.42) / 0.56);
        const sSphere = blendSphereU * blendSphereU * (3 - 2 * blendSphereU);
        return dSculpt * (1 - sSphere) + dPureSphere * sSphere;
      }

      if (desc.shellFirst) {
        const dCore = Math.hypot(qx - cc.x, qy - cc.y, qz - cc.z) - desc.coreR;
        const allDists = [dCore];
        for (let i = 0; i < sleeves.length; i++) {
          allDists.push(ShellGenerator._evalSleeveSD(qx, qy, qz, sleeves[i], P));
        }
        const sMain = desc.smoothContinuous
          ? Math.max(0.0072, Math.min(0.014, blendR * 0.68))
          : Math.max(0.0050, Math.min(0.0095, blendR * 0.48));
        return lseSmoothMin(allDists, sMain);
      }

      const kLeg = desc.hubMode === 'rounded-core' ? Math.max(blendR, 0.014) : blendR;
      const baseK = Math.max(kLeg, 0.011);
      const prims = [];
      if (desc.hubSphereR > 0) {
        const co = desc.centerOffset || { x: 0, y: 0, z: 0 };
        prims.push(Math.hypot(qx - co.x, qy - co.y, qz - co.z) - desc.hubSphereR);
      }
      for (let i = 0; i < sleeves.length; i++) {
        prims.push(ShellGenerator._evalSleeveSD(qx, qy, qz, sleeves[i], P));
      }

      let d = prims.length > 0 ? lseSmoothMin(prims, Math.max(0.0050, baseK * 0.50)) : Infinity;

      if (desc.backDir && desc.outerBackDist !== null) {
        const backD = (qx * desc.backDir.x + qy * desc.backDir.y + qz * desc.backDir.z) - desc.outerBackDist;
        const kBack = desc.kBack || Math.max(0.014, blendR * 1.6);
        d = -ShellGenerator._smin(-d, -backD, kBack);
      }
      return d;
    }
  static _closestSleeveOwner(x, y, z, desc) {
      const P = desc.P;
      const qx = x - P.x, qy = y - P.y, qz = z - P.z;
      let bestIdx = -1;
      let bestD = Infinity;
      let secondD = Infinity;
      for (let i = 0; i < desc.sleeves.length; i++) {
        const sd = ShellGenerator._evalSleeveSD(qx, qy, qz, desc.sleeves[i], P);
        if (sd < bestD) {
          secondD = bestD;
          bestD = sd;
          bestIdx = i;
        } else if (sd < secondD) {
          secondD = sd;
        }
      }
      return (secondD - bestD > 0.0008) ? bestIdx : -1;
    }
  static _evalOuterGrad(x, y, z, desc, blendR) {
    const e = 0.0003;
    const gx = ShellGenerator._evalOuterSDF(x + e, y, z, desc, blendR) - ShellGenerator._evalOuterSDF(x - e, y, z, desc, blendR);
    const gy = ShellGenerator._evalOuterSDF(x, y + e, z, desc, blendR) - ShellGenerator._evalOuterSDF(x, y - e, z, desc, blendR);
    const gz = ShellGenerator._evalOuterSDF(x, y, z + e, desc, blendR) - ShellGenerator._evalOuterSDF(x, y, z - e, desc, blendR);
    const len = Math.hypot(gx, gy, gz) || 1;
    return { x: gx / len, y: gy / len, z: gz / len };
  }

  static _extractSurfaceNetsSparse(bounds, res, evalFn, isoLevel = 0, lipSlopeGuard = 1.6) {
    const { minX, minY, minZ, maxX, maxY, maxZ } = bounds;
    const dx = (maxX - minX) / (res - 1);
    const dy = (maxY - minY) / (res - 1);
    const dz = (maxZ - minZ) / (res - 1);
    const step = Math.max(dx, dy, dz);
    const n2 = res * res;

    const B = 8;
    const nb = Math.ceil(res / B);
    const nb2 = nb * nb;
    const activeBlock = new Uint8Array(nb * nb * nb);
    const blockSafety = (0.5 * Math.sqrt(3) * B * step + 2.5 * step) * lipSlopeGuard + 0.004;

    for (let bz = 0; bz < nb; bz++) {
      const cz = minZ + Math.min(res - 1, (bz + 0.5) * B) * dz;
      for (let by = 0; by < nb; by++) {
        const cy = minY + Math.min(res - 1, (by + 0.5) * B) * dy;
        for (let bx = 0; bx < nb; bx++) {
          const cx = minX + Math.min(res - 1, (bx + 0.5) * B) * dx;
          const d = evalFn(cx, cy, cz) - isoLevel;
          if (Math.abs(d) <= blockSafety) {
            activeBlock[bz * nb2 + by * nb + bx] = 1;
          }
        }
      }
    }

    const SENTINEL = 1e9;
    const field = new Float32Array(res * res * res);
    field.fill(SENTINEL);

    for (let bz = 0; bz < nb; bz++) {
      for (let by = 0; by < nb; by++) {
        for (let bx = 0; bx < nb; bx++) {
          if (!activeBlock[bz * nb2 + by * nb + bx]) continue;
          const z0 = Math.max(0, bz * B - 1), z1 = Math.min(res - 1, (bz + 1) * B + 1);
          const y0 = Math.max(0, by * B - 1), y1 = Math.min(res - 1, (by + 1) * B + 1);
          const x0 = Math.max(0, bx * B - 1), x1 = Math.min(res - 1, (bx + 1) * B + 1);
          for (let z = z0; z <= z1; z++) {
            const wz = minZ + z * dz;
            const zOff = z * n2;
            for (let y = y0; y <= y1; y++) {
              const wy = minY + y * dy;
              const yzOff = zOff + y * res;
              for (let x = x0; x <= x1; x++) {
                const idx = yzOff + x;
                if (field[idx] < 1e8) continue;
                field[idx] = evalFn(minX + x * dx, wy, wz) - isoLevel;
              }
            }
          }
        }
      }
    }

    const cellVert = new Int32Array(res * res * res);
    cellVert.fill(-1);
    const verts = [];

    const edges12 = [
      [0, 1], [2, 3], [4, 5], [6, 7],
      [0, 2], [1, 3], [4, 6], [5, 7],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];
    const cornerOff = [
      [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
      [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]
    ];
    const cVals = new Float32Array(8);

    for (let bz = 0; bz < nb; bz++) {
      for (let by = 0; by < nb; by++) {
        for (let bx = 0; bx < nb; bx++) {
          if (!activeBlock[bz * nb2 + by * nb + bx]) continue;
          const z0 = Math.max(0, bz * B - 1), z1 = Math.min(res - 2, (bz + 1) * B - 1);
          const y0 = Math.max(0, by * B - 1), y1 = Math.min(res - 2, (by + 1) * B - 1);
          const x0 = Math.max(0, bx * B - 1), x1 = Math.min(res - 2, (bx + 1) * B - 1);

          for (let z = z0; z <= z1; z++) {
            for (let y = y0; y <= y1; y++) {
              for (let x = x0; x <= x1; x++) {
                const cIdx = z * n2 + y * res + x;
                if (cellVert[cIdx] >= 0) continue;

                let neg = 0, pos = 0, valid = true;
                for (let c = 0; c < 8; c++) {
                  const co = cornerOff[c];
                  const v = field[(z + co[2]) * n2 + (y + co[1]) * res + (x + co[0])];
                  if (v > 1e8) { valid = false; break; }
                  cVals[c] = v;
                  if (v <= 0) neg++; else pos++;
                }
                if (!valid || neg === 0 || pos === 0) continue;

                let sx = 0, sy = 0, sz = 0, cnt = 0;
                for (let e = 0; e < 12; e++) {
                  const a = edges12[e][0], b = edges12[e][1];
                  const va = cVals[a], vb = cVals[b];
                  if ((va <= 0) !== (vb <= 0)) {
                    const t = va / (va - vb);
                    const ca = cornerOff[a], cb = cornerOff[b];
                    sx += ca[0] + (cb[0] - ca[0]) * t;
                    sy += ca[1] + (cb[1] - ca[1]) * t;
                    sz += ca[2] + (cb[2] - ca[2]) * t;
                    cnt++;
                  }
                }
                if (cnt === 0) continue;
                const vid = verts.length / 3;
                cellVert[cIdx] = vid;
                verts.push(
                  minX + (x + sx / cnt) * dx,
                  minY + (y + sy / cnt) * dy,
                  minZ + (z + sz / cnt) * dz
                );
              }
            }
          }
        }
      }
    }

    const tris = [];
    const emitQuad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (!flip) tris.push(a, b, c, a, c, d);
      else tris.push(a, c, b, a, d, c);
    };

    for (let bz = 0; bz < nb; bz++) {
      for (let by = 0; by < nb; by++) {
        for (let bx = 0; bx < nb; bx++) {
          if (!activeBlock[bz * nb2 + by * nb + bx]) continue;
          const z0 = Math.max(1, bz * B), z1 = Math.min(res - 2, (bz + 1) * B - 1);
          const y0 = Math.max(1, by * B), y1 = Math.min(res - 2, (by + 1) * B - 1);
          const x0 = Math.max(1, bx * B), x1 = Math.min(res - 2, (bx + 1) * B - 1);

          for (let z = z0; z <= z1; z++) {
            for (let y = y0; y <= y1; y++) {
              for (let x = x0; x <= x1; x++) {
                const v0 = field[z * n2 + y * res + x];
                if (v0 > 1e8) continue;

                const vx = field[z * n2 + y * res + (x + 1)];
                if (vx < 1e8 && (v0 <= 0) !== (vx <= 0)) {
                  emitQuad(
                    cellVert[(z - 1) * n2 + (y - 1) * res + x],
                    cellVert[(z - 1) * n2 + y * res + x],
                    cellVert[z * n2 + y * res + x],
                    cellVert[z * n2 + (y - 1) * res + x],
                    v0 > 0
                  );
                }

                const vy = field[z * n2 + (y + 1) * res + x];
                if (vy < 1e8 && (v0 <= 0) !== (vy <= 0)) {
                  emitQuad(
                    cellVert[(z - 1) * n2 + y * res + (x - 1)],
                    cellVert[z * n2 + y * res + (x - 1)],
                    cellVert[z * n2 + y * res + x],
                    cellVert[(z - 1) * n2 + y * res + x],
                    v0 > 0
                  );
                }

                const vz = field[(z + 1) * n2 + y * res + x];
                if (vz < 1e8 && (v0 <= 0) !== (vz <= 0)) {
                  emitQuad(
                    cellVert[z * n2 + (y - 1) * res + (x - 1)],
                    cellVert[z * n2 + (y - 1) * res + x],
                    cellVert[z * n2 + y * res + x],
                    cellVert[z * n2 + y * res + (x - 1)],
                    v0 > 0
                  );
                }
              }
            }
          }
        }
      }
    }

    return { verts, tris, step };
  }

  static _smoothAndProject(verts, tris, evalFn, isoLevel, passes = 10) {
      const vCount = verts.length / 3;
      const adjSets = Array.from({ length: vCount }, () => new Set());
      for (let i = 0; i < tris.length; i += 3) {
        const a = tris[i], b = tris[i + 1], c = tris[i + 2];
        adjSets[a].add(b); adjSets[a].add(c);
        adjSets[b].add(a); adjSets[b].add(c);
        adjSets[c].add(a); adjSets[c].add(b);
      }
      const adj = adjSets.map(s => Array.from(s));

      const tmp = new Float32Array(verts.length);
      const stepPass = (w) => {
        for (let vi = 0; vi < vCount; vi++) {
          const nb = adj[vi];
          const i3 = vi * 3;
          if (!nb.length) {
            tmp[i3] = verts[i3]; tmp[i3 + 1] = verts[i3 + 1]; tmp[i3 + 2] = verts[i3 + 2];
            continue;
          }
          let sx = 0, sy = 0, sz = 0;
          for (let k = 0; k < nb.length; k++) {
            const j3 = nb[k] * 3;
            sx += verts[j3]; sy += verts[j3 + 1]; sz += verts[j3 + 2];
          }
          const inv = 1 / nb.length;
          tmp[i3]     = verts[i3]     + w * (sx * inv - verts[i3]);
          tmp[i3 + 1] = verts[i3 + 1] + w * (sy * inv - verts[i3 + 1]);
          tmp[i3 + 2] = verts[i3 + 2] + w * (sz * inv - verts[i3 + 2]);
        }
        for (let i = 0; i < verts.length; i++) verts[i] = tmp[i];
      };

      const projectAll = (iters = 3) => {
        const eps = 0.00025;
        for (let vi = 0; vi < vCount; vi++) {
          const i3 = vi * 3;
          let vx = verts[i3], vy = verts[i3 + 1], vz = verts[i3 + 2];
          for (let it = 0; it < iters; it++) {
            const f0 = evalFn(vx, vy, vz) - isoLevel;
            if (Math.abs(f0) < 1e-5) break;
            const gx = evalFn(vx + eps, vy, vz) - evalFn(vx - eps, vy, vz);
            const gy = evalFn(vx, vy + eps, vz) - evalFn(vx, vy - eps, vz);
            const gz = evalFn(vx, vy, vz + eps) - evalFn(vx, vy, vz - eps);
            const gLen = Math.hypot(gx, gy, gz);
            if (gLen > 1e-6) {
              const s = Math.max(-0.003, Math.min(0.003, f0 / (gLen / (2 * eps))));
              vx -= (gx / gLen) * s;
              vy -= (gy / gLen) * s;
              vz -= (gz / gLen) * s;
            }
          }
          verts[i3] = vx; verts[i3 + 1] = vy; verts[i3 + 2] = vz;
        }
      };

      for (let p = 0; p < passes; p++) {
        stepPass(0.48);
        stepPass(-0.495);
        if (p === 2 || (p > 2 && p % 6 === 0) || p === passes - 1) {
          projectAll(p === passes - 1 ? 3 : 2);
        }
      }

      // Gentle final Taubin micro-polish removes microscopic SDF seam ripples while keeping volume intact
      if (passes >= 12) {
        stepPass(0.26);
        stepPass(-0.265);
      }
    }
  static _clipBullnoseWoodSocket(verts, tris, desc, sl, socketClear = 0.00025) {
        const P = desc.P;
        const vCount = verts.length / 3;
        const vOutFlag = new Uint8Array(vCount);
        const vD2 = new Float32Array(vCount);
        // Guard minimum axial distance so socket clipping can NEVER punch a hole in the middle of the hub!
        const zMinCheck = (desc.sphereMorph && desc.hubMorph > 0.72)
          ? 0.010
          : Math.max(0.012, sl.zArcStart + sl.rArc * 0.25);

        for (let vi = 0; vi < vCount; vi++) {
          const i3 = vi * 3;
          const vx = verts[i3], vy = verts[i3 + 1], vz = verts[i3 + 2];
          const qx = vx - P.x, qy = vy - P.y, qz = vz - P.z;
          const lz = qx * sl.uOut.x + qy * sl.uOut.y + qz * sl.uOut.z;
          const d2 = ShellGenerator._evalWood2D(qx, qy, qz, sl);
          vD2[vi] = d2;
          if (lz > zMinCheck && d2 < socketClear - 1e-5) {
            if (ShellGenerator._closestSleeveOwner(vx, vy, vz, desc) === sl.idx) {
              vOutFlag[vi] = 1;
            }
          }
        }

        const outTris = [];
        const splitCache = new Map();
        const rimEdges = [];

        const getSplitVert = (u, v) => {
          const lo = u < v ? u : v;
          const hi = u < v ? v : u;
          const key = `${lo}_${hi}`;
          if (splitCache.has(key)) return splitCache.get(key);
          const du = vD2[u] - socketClear;
          const dv = vD2[v] - socketClear;
          const denom = du - dv;
          const t = Math.abs(denom) > 1e-8 ? Math.max(0.02, Math.min(0.98, du / denom)) : 0.5;
          const u3 = u * 3, v3 = v * 3;
          const nid = verts.length / 3;
          verts.push(
            verts[u3]     + (verts[v3]     - verts[u3])     * t,
            verts[u3 + 1] + (verts[v3 + 1] - verts[u3 + 1]) * t,
            verts[u3 + 2] + (verts[v3 + 2] - verts[u3 + 2]) * t
          );
          splitCache.set(key, nid);
          return nid;
        };

        const pushTri = (a, b, c) => {
          if (a !== b && b !== c && c !== a) outTris.push(a, b, c);
        };

        for (let i = 0; i < tris.length; i += 3) {
          const a = tris[i], b = tris[i + 1], c = tris[i + 2];
          const aOut = vOutFlag[a], bOut = vOutFlag[b], cOut = vOutFlag[c];
          const outCount = aOut + bOut + cOut;

          if (outCount === 0) {
            pushTri(a, b, c);
          } else if (outCount === 3) {
            continue;
          } else if (outCount === 2) {
            let v0, v1, v2;
            if (!aOut) { v0 = a; v1 = b; v2 = c; }
            else if (!bOut) { v0 = b; v1 = c; v2 = a; }
            else { v0 = c; v1 = a; v2 = b; }
            const s1 = getSplitVert(v0, v1);
            const s2 = getSplitVert(v0, v2);
            pushTri(v0, s1, s2);
            if (s1 !== s2) rimEdges.push([s1, s2]);
          } else {
            let v0, v1, v2;
            if (aOut) { v0 = b; v1 = c; v2 = a; }
            else if (bOut) { v0 = c; v1 = a; v2 = b; }
            else { v0 = a; v1 = b; v2 = c; }
            const s1 = getSplitVert(v1, v2);
            const s0 = getSplitVert(v0, v2);
            pushTri(v0, v1, s1);
            pushTri(v0, s1, s0);
            if (s1 !== s0) rimEdges.push([s1, s0]);
          }
        }

        return { tris: outTris, rimEdges };
      }
  static _checkManifold(tris) {
    const undirMap = new Map();
    for (let i = 0; i < tris.length; i += 3) {
      const tri = [tris[i], tris[i + 1], tris[i + 2]];
      for (let e = 0; e < 3; e++) {
        const a = tri[e], b = tri[(e + 1) % 3];
        const uk = a < b ? `${a}_${b}` : `${b}_${a}`;
        undirMap.set(uk, (undirMap.get(uk) || 0) + 1);
      }
    }
    let openEdges = 0, nonManifoldEdges = 0;
    for (const cnt of undirMap.values()) {
      if (cnt === 1) openEdges++;
      else if (cnt > 2) nonManifoldEdges++;
    }
    return { openEdges, nonManifoldEdges, manifold: tris.length > 0 && openEdges === 0 && nonManifoldEdges === 0 };
  }

  static _meshVolumeAndArea(verts, tris) {
    let vol6 = 0, area = 0;
    for (let i = 0; i < tris.length; i += 3) {
      const ia = tris[i] * 3, ib = tris[i + 1] * 3, ic = tris[i + 2] * 3;
      const ax = verts[ia], ay = verts[ia + 1], az = verts[ia + 2];
      const bx = verts[ib], by = verts[ib + 1], bz = verts[ib + 2];
      const cx = verts[ic], cy = verts[ic + 1], cz = verts[ic + 2];
      vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
      const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
      const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
      area += 0.5 * Math.hypot(
        e1y * e2z - e1z * e2y,
        e1z * e2x - e1x * e2z,
        e1x * e2y - e1y * e2x
      );
    }
    return { vol: Math.abs(vol6) / 6, signedVol: vol6 / 6, area };
  }

  static _pointInsidePoly(x, y, z, faces) {
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      const v0 = f.verts[0];
      const n = f.normal;
      if ((x - v0.x) * n.x + (y - v0.y) * n.y + (z - v0.z) * n.z > 1e-5) return false;
    }
    return true;
  }

  static _buildSmoothShellGeometry(THREE, solidVerts, outerTris, innerTris, rimTris, outerNormals) {
    const totalTris = (outerTris.length + innerTris.length + rimTris.length) / 3;
    const pos = new Float32Array(totalTris * 9);
    const nrm = new Float32Array(totalTris * 9);
    let ptr = 0;

    for (let i = 0; i < outerTris.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const vi = outerTris[i + k];
        const i3 = vi * 3;
        pos[ptr] = solidVerts[i3]; pos[ptr + 1] = solidVerts[i3 + 1]; pos[ptr + 2] = solidVerts[i3 + 2];
        nrm[ptr] = outerNormals[i3]; nrm[ptr + 1] = outerNormals[i3 + 1]; nrm[ptr + 2] = outerNormals[i3 + 2];
        ptr += 3;
      }
    }

    const vCount = outerNormals.length / 3;
    for (let i = 0; i < innerTris.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const vi = innerTris[i + k];
        const origVi = vi - vCount;
        const i3 = vi * 3;
        const n3 = origVi * 3;
        pos[ptr] = solidVerts[i3]; pos[ptr + 1] = solidVerts[i3 + 1]; pos[ptr + 2] = solidVerts[i3 + 2];
        nrm[ptr] = -outerNormals[n3]; nrm[ptr + 1] = -outerNormals[n3 + 1]; nrm[ptr + 2] = -outerNormals[n3 + 2];
        ptr += 3;
      }
    }

    for (let i = 0; i < rimTris.length; i += 3) {
      const ia = rimTris[i] * 3, ib = rimTris[i + 1] * 3, ic = rimTris[i + 2] * 3;
      const ax = solidVerts[ia], ay = solidVerts[ia + 1], az = solidVerts[ia + 2];
      const bx = solidVerts[ib], by = solidVerts[ib + 1], bz = solidVerts[ib + 2];
      const cx = solidVerts[ic], cy = solidVerts[ic + 1], cz = solidVerts[ic + 2];
      const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
      const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;

      pos[ptr] = ax; pos[ptr + 1] = ay; pos[ptr + 2] = az; nrm[ptr] = nx; nrm[ptr + 1] = ny; nrm[ptr + 2] = nz; ptr += 3;
      pos[ptr] = bx; pos[ptr + 1] = by; pos[ptr + 2] = bz; nrm[ptr] = nx; nrm[ptr + 1] = ny; nrm[ptr + 2] = nz; ptr += 3;
      pos[ptr] = cx; pos[ptr + 1] = cy; pos[ptr + 2] = cz; nrm[ptr] = nx; nrm[ptr + 1] = ny; nrm[ptr + 2] = nz; ptr += 3;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.computeBoundingBox();
    return geo;
  }

  static generateNodeShell(THREE, model, nodeIdx, opts = {}) {
      const inc = model.nodeStruts[nodeIdx] || [];
      if (inc.length < 2) return null;

      const desc = ShellGenerator._buildNodeSleeves(model, nodeIdx, opts);
      const blendR = opts.blendR !== undefined ? opts.blendR : 0.009;
      const res = opts.resolution || (model.mode === 'single' ? 76 : 64);
      const cutItemsById = opts.cutItemsById || null;
      const skipEpoxy = !!opts.skipEpoxy;

      const P = desc.P;
      let bounds;
      let extendedCount = 0;
      for (const sl of desc.sleeves) {
        if (sl.extendedPastCut) extendedCount++;
      }

      if (opts.fixedBounds) {
        bounds = opts.fixedBounds;
      } else {
        const basePad = Math.max(0.014, desc.rHub + blendR * 0.7);
        let minX = P.x - basePad, maxX = P.x + basePad;
        let minY = P.y - basePad, maxY = P.y + basePad;
        let minZ = P.z - basePad, maxZ = P.z + basePad;
        const expand = (x, y, z, r) => {
          if (x - r < minX) minX = x - r;
          if (x + r > maxX) maxX = x + r;
          if (y - r < minY) minY = y - r;
          if (y + r > maxY) maxY = y + r;
          if (z - r < minZ) minZ = z - r;
          if (z + r > maxZ) maxZ = z + r;
        };
        if (desc.hubSphereR > 0) {
          const co = desc.centerOffset || { x: 0, y: 0, z: 0 };
          expand(P.x + co.x, P.y + co.y, P.z + co.z, desc.hubSphereR + 0.012);
        }
        if (desc.coreR > 0) {
          const cc = desc.coreCenter || { x: 0, y: 0, z: 0 };
          expand(P.x + cc.x, P.y + cc.y, P.z + cc.z, desc.coreR + 0.014);
        }
        for (const sl of desc.sleeves) {
          const crossR = Math.hypot(sl.hw + sl.rHub, sl.hh + sl.rHub) + 0.010;
          expand(P.x, P.y, P.z, crossR);
          expand(P.x + sl.uOut.x * sl.L, P.y + sl.uOut.y * sl.L, P.z + sl.uOut.z * sl.L, crossR);
          if (sl.coreBack > 0) {
            expand(P.x - sl.uOut.x * sl.coreBack, P.y - sl.uOut.y * sl.coreBack, P.z - sl.uOut.z * sl.coreBack, crossR);
          }
        }
        const ensureSpan = (lo, hi, minSpan = 0.04) => {
          const span = hi - lo;
          if (span >= minSpan) return [lo, hi];
          const d = (minSpan - span) * 0.5;
          return [lo - d, hi + d];
        };
        [minX, maxX] = ensureSpan(minX, maxX);
        [minY, maxY] = ensureSpan(minY, maxY);
        [minZ, maxZ] = ensureSpan(minZ, maxZ);
        bounds = { minX, maxX, minY, maxY, minZ, maxZ };
      }

      const evalOuter = (x, y, z) => ShellGenerator._evalOuterSDF(x, y, z, desc, blendR);

      const outerMesh = ShellGenerator._extractSurfaceNetsSparse(bounds, res, evalOuter, 0, 1.75);
      const verts = outerMesh.verts;
      let tris = outerMesh.tris;
      const smoothPasses = opts.smoothPasses !== undefined
        ? opts.smoothPasses
        : (skipEpoxy ? 14 : (res >= 100 ? 12 : 10));
      ShellGenerator._smoothAndProject(verts, tris, evalOuter, 0, smoothPasses);

      const sleeveRimLoops = [];
      for (const sl of desc.sleeves) {
        const clipped = ShellGenerator._clipBullnoseWoodSocket(verts, tris, desc, sl, 0.00025);
        tris = clipped.tris;
        sleeveRimLoops.push({ sl, edges: clipped.rimEdges });
      }

      const keptTris = typeof ShellGenerator._makeManifoldOpenSurface === 'function'
        ? ShellGenerator._makeManifoldOpenSurface(verts, tris)
        : tris;

      const vCount = verts.length / 3;
      const outerNormals = new Float32Array(vCount * 3);
      for (let vi = 0; vi < vCount; vi++) {
        const i3 = vi * 3;
        const g = ShellGenerator._evalOuterGrad(verts[i3], verts[i3 + 1], verts[i3 + 2], desc, blendR);
        outerNormals[i3] = g.x; outerNormals[i3 + 1] = g.y; outerNormals[i3 + 2] = g.z;
      }

      // Topological vertex-normal smoothing removes subtle voxel/gradient banding in glossy HDR reflections
      const smoothNormalPasses = opts.smoothNormalPasses !== undefined
        ? opts.smoothNormalPasses
        : (skipEpoxy ? 5 : 3);
      if (smoothNormalPasses > 0 && keptTris.length >= 3) {
        const adjSets = Array.from({ length: vCount }, () => new Set());
        for (let i = 0; i < keptTris.length; i += 3) {
          const a = keptTris[i], b = keptTris[i + 1], c = keptTris[i + 2];
          adjSets[a].add(b); adjSets[a].add(c);
          adjSets[b].add(a); adjSets[b].add(c);
          adjSets[c].add(a); adjSets[c].add(b);
        }
        const nAdj = adjSets.map(s => Array.from(s));
        const nTmp = new Float32Array(outerNormals.length);
        for (let pass = 0; pass < smoothNormalPasses; pass++) {
          for (let vi = 0; vi < vCount; vi++) {
            const i3 = vi * 3;
            const nb = nAdj[vi];
            if (!nb.length) {
              nTmp[i3] = outerNormals[i3];
              nTmp[i3 + 1] = outerNormals[i3 + 1];
              nTmp[i3 + 2] = outerNormals[i3 + 2];
              continue;
            }
            let sx = 0, sy = 0, sz = 0;
            for (let k = 0; k < nb.length; k++) {
              const j3 = nb[k] * 3;
              sx += outerNormals[j3];
              sy += outerNormals[j3 + 1];
              sz += outerNormals[j3 + 2];
            }
            const inv = 1 / nb.length;
            let nx = outerNormals[i3] * 0.52 + sx * inv * 0.48;
            let ny = outerNormals[i3 + 1] * 0.52 + sy * inv * 0.48;
            let nz = outerNormals[i3 + 2] * 0.52 + sz * inv * 0.48;
            const nl = Math.hypot(nx, ny, nz);
            if (nl > 1e-6) { nx /= nl; ny /= nl; nz /= nl; }
            nTmp[i3] = nx; nTmp[i3 + 1] = ny; nTmp[i3 + 2] = nz;
          }
          outerNormals.set(nTmp);
        }
      }

      let epoxyGeo = null;
      let hollowEpoxy = { outerTris: 0, innerTris: 0, hollowVolCm3: 0, socketStats: [] };
      let coreCm3 = 0, woodInNodeCm3 = 0, voxEpoxyMl = 0;

      if (!skipEpoxy) {
        const epoxyInset = desc.wall + 0.00045;
        const eVerts = new Float32Array((vCount + sleeveRimLoops.length) * 3);
        const eNormals = new Float32Array((vCount + sleeveRimLoops.length) * 3);
        for (let vi = 0; vi < vCount; vi++) {
          const i3 = vi * 3;
          eVerts[i3]     = verts[i3]     - outerNormals[i3]     * epoxyInset;
          eVerts[i3 + 1] = verts[i3 + 1] - outerNormals[i3 + 1] * epoxyInset;
          eVerts[i3 + 2] = verts[i3 + 2] - outerNormals[i3 + 2] * epoxyInset;
          eNormals[i3]     = outerNormals[i3];
          eNormals[i3 + 1] = outerNormals[i3 + 1];
          eNormals[i3 + 2] = outerNormals[i3 + 2];
        }

        const eBodyTris = keptTris.slice();
        hollowEpoxy = ShellGenerator._buildHollowEpoxyGeometry(
          THREE, desc, eVerts, eNormals, eBodyTris, sleeveRimLoops, cutItemsById, epoxyInset
        );
        epoxyGeo = hollowEpoxy.epoxyGeo;

        const eCapTris = [];
        for (let li = 0; li < sleeveRimLoops.length; li++) {
          const { edges } = sleeveRimLoops[li];
          if (edges.length < 3) continue;
          let cx = 0, cy = 0, cz = 0;
          for (let k = 0; k < edges.length; k++) {
            const i3 = edges[k][0] * 3;
            cx += eVerts[i3]; cy += eVerts[i3 + 1]; cz += eVerts[i3 + 2];
          }
          const inv = 1 / edges.length;
          const cIdx = vCount + li;
          eVerts[cIdx * 3] = cx * inv; eVerts[cIdx * 3 + 1] = cy * inv; eVerts[cIdx * 3 + 2] = cz * inv;
          for (let k = 0; k < edges.length; k++) {
            eCapTris.push(cIdx, edges[k][1], edges[k][0]);
          }
        }

        const coreMetrics = ShellGenerator._meshVolumeAndArea(eVerts, [...eBodyTris, ...eCapTris]);
        let woodInCoreVol = 0;
        if (cutItemsById) {
          const polys = desc.sleeves.map(sl => cutItemsById.get(sl.strut.id)?.poly).filter(Boolean);
          const sRes = 26;
          const sdx = (bounds.maxX - bounds.minX) / sRes;
          const sdy = (bounds.maxY - bounds.minY) / sRes;
          const sdz = (bounds.maxZ - bounds.minZ) / sRes;
          let coreVox = 0, woodVox = 0;
          for (let iz = 0; iz < sRes; iz++) {
            const wz = bounds.minZ + (iz + 0.5) * sdz;
            for (let iy = 0; iy < sRes; iy++) {
              const wy = bounds.minY + (iy + 0.5) * sdy;
              for (let ix = 0; ix < sRes; ix++) {
                const wx = bounds.minX + (ix + 0.5) * sdx;
                if (evalOuter(wx, wy, wz) <= -desc.wall) {
                  coreVox++;
                  for (let p = 0; p < polys.length; p++) {
                    if (ShellGenerator._pointInsidePoly(wx, wy, wz, polys[p])) {
                      woodVox++;
                      break;
                    }
                  }
                }
              }
            }
          }
          if (coreVox > 0) woodInCoreVol = coreMetrics.vol * (woodVox / coreVox);
        }
        coreCm3 = +(coreMetrics.vol * 1e6).toFixed(2);
        woodInNodeCm3 = +(woodInCoreVol * 1e6).toFixed(2);
        voxEpoxyMl = +Math.max(0.5, coreCm3 - woodInNodeCm3).toFixed(1);
      }

      const solidVerts = new Float32Array(vCount * 2 * 3);
      solidVerts.set(verts, 0);
      for (let vi = 0; vi < vCount; vi++) {
        const i3 = vi * 3;
        const off = (vCount + vi) * 3;
        solidVerts[off]     = verts[i3]     - outerNormals[i3]     * desc.wall;
        solidVerts[off + 1] = verts[i3 + 1] - outerNormals[i3 + 1] * desc.wall;
        solidVerts[off + 2] = verts[i3 + 2] - outerNormals[i3 + 2] * desc.wall;
      }

      const dirEdgeCount = new Map();
      for (let i = 0; i < keptTris.length; i += 3) {
        const a = keptTris[i], b = keptTris[i + 1], c = keptTris[i + 2];
        for (const [u, v] of [[a, b], [b, c], [c, a]]) {
          const k = `${u}_${v}`;
          dirEdgeCount.set(k, (dirEdgeCount.get(k) || 0) + 1);
        }
      }

      const innerTris = [];
      const rimTris = [];
      const emittedRim = new Set();
      for (let i = 0; i < keptTris.length; i += 3) {
        const a = keptTris[i], b = keptTris[i + 1], c = keptTris[i + 2];
        innerTris.push(vCount + a, vCount + c, vCount + b);
        for (const [u, v] of [[a, b], [b, c], [c, a]]) {
          const uk = `${u}_${v}`;
          if (!dirEdgeCount.has(`${v}_${u}`) && !emittedRim.has(uk)) {
            emittedRim.add(uk);
            rimTris.push(u, vCount + u, vCount + v, u, vCount + v, v);
          }
        }
      }

      const allSolidTris = [...keptTris, ...innerTris, ...rimTris];
      const manifoldInfo = skipEpoxy ? { openEdges: 0, nonManifoldEdges: 0, manifold: true } : ShellGenerator._checkManifold(allSolidTris);
      const shellGeo = ShellGenerator._buildSmoothShellGeometry(THREE, solidVerts, keptTris, innerTris, rimTris, outerNormals);

      const shellMetrics = skipEpoxy ? { vol: 0, signedVol: 1 } : ShellGenerator._meshVolumeAndArea(solidVerts, allSolidTris);
      const plasticCm3 = +(shellMetrics.vol * 1e6).toFixed(2);
      const epoxyMl = hollowEpoxy.hollowVolCm3 > 1 ? hollowEpoxy.hollowVolCm3 : voxEpoxyMl;
      const totalFillCm3 = plasticCm3 + epoxyMl;
      const plasticPct = totalFillCm3 > 0 ? +((plasticCm3 / totalFillCm3) * 100).toFixed(1) : 0;

      const vents = skipEpoxy ? [] : desc.sleeves.map((sl) => {
        const dist = Math.max(0.002, sl.zArcStart - 0.005);
        const sideAxis = Math.abs(sl.uy.y) >= Math.abs(sl.ux.y) ? sl.uy : sl.ux;
        const sideSign = sideAxis.y >= 0 ? 1 : -1;
        const t = Math.max(0, Math.min(1, dist / Math.max(0.004, sl.zArcStart)));
        const s = t * t * (3 - 2 * t);
        const localR = sl.rHub * (1 - s) + sl.rArc * s;
        const sideOff = (sideAxis === sl.uy ? sl.hh : sl.hw) + localR + 0.0005;
        return {
          pos: {
            x: P.x + sl.uOut.x * dist + sideAxis.x * sideSign * sideOff,
            y: P.y + sl.uOut.y * dist + sideAxis.y * sideSign * sideOff,
            z: P.z + sl.uOut.z * dist + sideAxis.z * sideSign * sideOff
          },
          normal: { x: sideAxis.x * sideSign, y: sideAxis.y * sideSign, z: sideAxis.z * sideSign }
        };
      });

      return {
        nodeIdx,
        resolution: res,
        shellGeo,
        epoxyGeo,
        evalOuterFn: evalOuter,
        portPos: null,
        portDir: null,
        portRadius: 0,
        vents,
        socketStats: hollowEpoxy.socketStats,
        metrics: {
          resolution: res,
          hubMode: desc.hubMode,
          plasticCm3,
          epoxyMl,
          voxEpoxyMl,
          woodInNodeCm3,
          coreCm3,
          plasticPct,
          rHubMm: +(desc.rHub * 1000).toFixed(1),
          rArcMm: +(desc.rArc * 1000).toFixed(1),
          hubSphereRMm: +(desc.hubSphereR * 1000).toFixed(1),
          coreRMm: +(desc.coreR * 1000).toFixed(1),
          woodMaxRMm: +(desc.woodMaxR * 1000).toFixed(1),
          backDistMm: desc.outerBackDist !== null ? +(desc.outerBackDist * 1000).toFixed(1) : null,
          extendedSleeveCount: extendedCount,
          stepMm: +(outerMesh.step * 1000).toFixed(2),
          shellTris: allSolidTris.length / 3,
          epoxyOuterTris: hollowEpoxy.outerTris,
          epoxyInnerTris: hollowEpoxy.innerTris,
          openEdges: manifoldInfo.openEdges,
          nonManifoldEdges: manifoldInfo.nonManifoldEdges,
          manifold: manifoldInfo.manifold && shellMetrics.signedVol > 0
        }
      };
    }
  static buildBinarySTL(geom, scaleToMm = 1000) {
    const pos = geom.getAttribute('position');
    const idx = geom.getIndex();
    const triCount = idx ? idx.count / 3 : pos.count / 3;
    const buf = new ArrayBuffer(84 + triCount * 50);
    const dv = new DataView(buf);
    const header = 'NodeShells Binary STL (units: mm)';
    for (let i = 0; i < header.length && i < 80; i++) dv.setUint8(i, header.charCodeAt(i));
    dv.setUint32(80, triCount, true);

    let offset = 84;
    for (let t = 0; t < triCount; t++) {
      const ia = idx ? idx.getX(t * 3) : t * 3;
      const ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      const ax = pos.getX(ia) * scaleToMm, ay = pos.getY(ia) * scaleToMm, az = pos.getZ(ia) * scaleToMm;
      const bx = pos.getX(ib) * scaleToMm, by = pos.getY(ib) * scaleToMm, bz = pos.getZ(ib) * scaleToMm;
      const cx = pos.getX(ic) * scaleToMm, cy = pos.getY(ic) * scaleToMm, cz = pos.getZ(ic) * scaleToMm;
      const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
      const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      dv.setFloat32(offset, nx, true); dv.setFloat32(offset + 4, ny, true); dv.setFloat32(offset + 8, nz, true);
      dv.setFloat32(offset + 12, ax, true); dv.setFloat32(offset + 16, ay, true); dv.setFloat32(offset + 20, az, true);
      dv.setFloat32(offset + 24, bx, true); dv.setFloat32(offset + 28, by, true); dv.setFloat32(offset + 32, bz, true);
      dv.setFloat32(offset + 36, cx, true); dv.setFloat32(offset + 40, cy, true); dv.setFloat32(offset + 44, cz, true);
      dv.setUint16(offset + 48, 0, true);
      offset += 50;
    }
    return buf;
  }

  static downloadSTL(geom, filename = 'NodeShell.stl') {
    const buf = ShellGenerator.buildBinarySTL(geom, 1000);
    const blob = new Blob([buf], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
    return buf.byteLength;
  }

  static _buildHollowEpoxyGeometry(THREE, desc, eVerts, eNormals, eBodyTris, sleeveRimLoops, cutItemsById, epoxyInset) {
        const P = desc.P;
        const outerPos = [];
        const outerNrm = [];
        const innerPos = [];
        const innerNrm = [];
        const hollowTriVerts = [];

        const pushOuterTri = (ax, ay, az, bx, by, bz, cx, cy, cz, nax, nay, naz, nbx, nby, nbz, ncx, ncy, ncz) => {
          outerPos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
          outerNrm.push(nax, nay, naz, nbx, nby, nbz, ncx, ncy, ncz);
          hollowTriVerts.push(ax, ay, az, bx, by, bz, cx, cy, cz);
        };

        const pushInnerTri = (ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz) => {
          innerPos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
          innerNrm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
          hollowTriVerts.push(ax, ay, az, bx, by, bz, cx, cy, cz);
        };

        // 1. Smooth outer epoxy skin (no flat blob caps)
        for (let i = 0; i < eBodyTris.length; i += 3) {
          const ia = eBodyTris[i] * 3, ib = eBodyTris[i + 1] * 3, ic = eBodyTris[i + 2] * 3;
          pushOuterTri(
            eVerts[ia], eVerts[ia + 1], eVerts[ia + 2],
            eVerts[ib], eVerts[ib + 1], eVerts[ib + 2],
            eVerts[ic], eVerts[ic + 1], eVerts[ic + 2],
            eNormals[ia], eNormals[ia + 1], eNormals[ia + 2],
            eNormals[ib], eNormals[ib + 1], eNormals[ib + 2],
            eNormals[ic], eNormals[ic + 1], eNormals[ic + 2]
          );
        }

        const socketStats = [];

        // 2. For every sleeve: exact clipped hollow wood tunnel + crisp rectangular mouth lip
        for (let li = 0; li < sleeveRimLoops.length; li++) {
          const { sl, edges } = sleeveRimLoops[li];
          if (!edges || edges.length < 3) continue;

          let sumZ = 0;
          for (let k = 0; k < edges.length; k++) {
            const i3 = edges[k][0] * 3;
            sumZ += (eVerts[i3] - P.x) * sl.uOut.x + (eVerts[i3 + 1] - P.y) * sl.uOut.y + (eVerts[i3 + 2] - P.z) * sl.uOut.z;
          }
          const avgZ = sumZ / edges.length;
          const maxSafeZ = sl.strut && sl.strut.centerLength ? sl.strut.centerLength * 0.48 : (sl.L - epoxyInset + 0.001);
          const zRim = Math.max(0.003, Math.min(avgZ, maxSafeZ, sl.L - epoxyInset + 0.0004));

          const hw = sl.hw;
          const hh = sl.hh;
          const u = sl.ux, v = sl.uy, w = sl.uOut;

          const toWorldRect = (lx, ly) => ({
            x: P.x + u.x * lx + v.x * ly + w.x * zRim,
            y: P.y + u.y * lx + v.y * ly + w.y * zRim,
            z: P.z + u.z * lx + v.z * ly + w.z * zRim
          });

          const rectCorners = [
            toWorldRect( hw,  hh),
            toWorldRect(-hw,  hh),
            toWorldRect(-hw, -hh),
            toWorldRect( hw, -hh)
          ];

          const projectToRectPerimeter = (vx, vy, vz) => {
            const qx = vx - P.x, qy = vy - P.y, qz = vz - P.z;
            const lx = qx * u.x + qy * u.y + qz * u.z;
            const ly = qx * v.x + qy * v.y + qz * v.z;
            const sx = Math.abs(lx) > 1e-6 ? (hw / Math.abs(lx)) : 1e9;
            const sy = Math.abs(ly) > 1e-6 ? (hh / Math.abs(ly)) : 1e9;
            const t = Math.min(sx, sy);
            const rx = Math.max(-hw, Math.min(hw, lx * t));
            const ry = Math.max(-hh, Math.min(hh, ly * t));
            let side;
            if (sx <= sy) side = lx >= 0 ? 0 : 2;
            else side = ly >= 0 ? 1 : 3;
            return { side, pt: toWorldRect(rx, ry) };
          };

          const emitLipTri = (a, b, c) => {
            const e1x = b.x - a.x, e1y = b.y - a.y, e1z = b.z - a.z;
            const e2x = c.x - a.x, e2y = c.y - a.y, e2z = c.z - a.z;
            const nx = e1y * e2z - e1z * e2y;
            const ny = e1z * e2x - e1x * e2z;
            const nz = e1x * e2y - e1y * e2x;
            const area2 = Math.hypot(nx, ny, nz);
            if (area2 < 1e-10) return;
            if (nx * w.x + ny * w.y + nz * w.z >= 0) {
              pushOuterTri(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, w.x, w.y, w.z, w.x, w.y, w.z, w.x, w.y, w.z);
            } else {
              pushOuterTri(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, w.x, w.y, w.z, w.x, w.y, w.z, w.x, w.y, w.z);
            }
          };

          let lipCount = 0;
          for (let k = 0; k < edges.length; k++) {
            const ia = edges[k][0] * 3;
            const ib = edges[k][1] * 3;
            const oA = { x: eVerts[ia], y: eVerts[ia + 1], z: eVerts[ia + 2] };
            const oB = { x: eVerts[ib], y: eVerts[ib + 1], z: eVerts[ib + 2] };
            const pA = projectToRectPerimeter(oA.x, oA.y, oA.z);
            const pB = projectToRectPerimeter(oB.x, oB.y, oB.z);

            const innerChain = [pA.pt];
            if (pA.side !== pB.side) {
              const ccwSteps = (pB.side - pA.side + 4) % 4;
              const cwSteps = (pA.side - pB.side + 4) % 4;
              if (ccwSteps <= cwSteps) {
                for (let s = 0; s < ccwSteps; s++) {
                  innerChain.push(rectCorners[(pA.side + s) % 4]);
                }
              } else {
                for (let s = 0; s < cwSteps; s++) {
                  innerChain.push(rectCorners[(pA.side - 1 - s + 4) % 4]);
                }
              }
            }
            innerChain.push(pB.pt);

            for (let ci = 0; ci < innerChain.length - 1; ci++) {
              emitLipTri(oA, innerChain[ci], innerChain[ci + 1]);
              lipCount++;
            }
            emitLipTri(oA, innerChain[innerChain.length - 1], oB);
            lipCount++;
          }

          const rawItem = cutItemsById ? cutItemsById.get(sl.strut.id) : null;
          const woodPoly = (rawItem && rawItem.jointPoly)
            ? rawItem.jointPoly
            : (typeof StrutCutter !== 'undefined' ? StrutCutter.createStrutBoxPolyhedron(sl.strut) : null);

          let cavityFaceCount = 0;
          let cavityTriCount = 0;
          if (woodPoly && typeof StrutCutter !== 'undefined') {
            const rimOffset = (P.x * w.x + P.y * w.y + P.z * w.z) + zRim;
            const clipped = StrutCutter.clipPolyhedron(woodPoly, w, rimOffset, {
              isCut: false,
              tag: 'epoxyRimCap',
              cutKey: `epRim_${sl.idx}`
            });

            for (let fi = 0; fi < clipped.length; fi++) {
              const f = clipped[fi];
              if (!f.verts || f.verts.length < 3) continue;
              if (f.tag === 'epoxyRimCap' || f.tag === 'cubeClip') continue;
              const nx = -f.normal.x, ny = -f.normal.y, nz = -f.normal.z;
              const v0 = f.verts[0];
              cavityFaceCount++;
              for (let ti = 1; ti < f.verts.length - 1; ti++) {
                const v1 = f.verts[ti];
                const v2 = f.verts[ti + 1];
                pushInnerTri(v0.x, v0.y, v0.z, v2.x, v2.y, v2.z, v1.x, v1.y, v1.z, nx, ny, nz);
                cavityTriCount++;
              }
            }
          }

          socketStats.push({
            strutId: sl.strut.id,
            profileId: sl.strut.profileId,
            zRimMm: +(zRim * 1000).toFixed(1),
            rimEdges: edges.length,
            lipTris: lipCount,
            cavityFaces: cavityFaceCount,
            cavityTris: cavityTriCount
          });
        }

        const outerVertCount = outerPos.length / 3;
        const innerVertCount = innerPos.length / 3;
        const pos = new Float32Array(outerPos.length + innerPos.length);
        const nrm = new Float32Array(outerNrm.length + innerNrm.length);
        pos.set(outerPos, 0);
        pos.set(innerPos, outerPos.length);
        nrm.set(outerNrm, 0);
        nrm.set(innerNrm, outerNrm.length);

        const epoxyGeo = new THREE.BufferGeometry();
        epoxyGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        epoxyGeo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
        epoxyGeo.clearGroups();
        if (outerVertCount > 0) epoxyGeo.addGroup(0, outerVertCount, 0);
        if (innerVertCount > 0) epoxyGeo.addGroup(outerVertCount, innerVertCount, 1);
        epoxyGeo.computeBoundingBox();
        epoxyGeo.computeBoundingSphere();

        let vol6 = 0;
        for (let i = 0; i < hollowTriVerts.length; i += 9) {
          const ax = hollowTriVerts[i], ay = hollowTriVerts[i + 1], az = hollowTriVerts[i + 2];
          const bx = hollowTriVerts[i + 3], by = hollowTriVerts[i + 4], bz = hollowTriVerts[i + 5];
          const cx = hollowTriVerts[i + 6], cy = hollowTriVerts[i + 7], cz = hollowTriVerts[i + 8];
          vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
        }

        return {
          epoxyGeo,
          outerTris: outerVertCount / 3,
          innerTris: innerVertCount / 3,
          hollowVolCm3: +(Math.abs(vol6) / 6 * 1e6).toFixed(1),
          socketStats
        };
      }
  static _evalConvexRoundedDist(wx, wy, wz, data) {
      // TRUE exact Euclidean signed distance to a convex polyhedron (zero acute-angle horn inflation!):
      // Support both legacy array and new { faces, edges } structure.
      const faces = data.faces || data;
      const edges = data.edges || null;

      let maxDf = -Infinity;
      let anyOutside = false;

      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        const df = (wx - f.v0x) * f.nx + (wy - f.v0y) * f.ny + (wz - f.v0z) * f.nz;
        if (df > maxDf) maxDf = df;
        if (df > 0) {
          anyOutside = true;
          // If q projects inside this front-facing convex face, df IS the exact Euclidean distance!
          const en = f.en;
          if (en) {
            let insideFace = true;
            for (let j = 0; j < en.length; j++) {
              const e = en[j];
              if ((wx - e.vx) * e.nx + (wy - e.vy) * e.ny + (wz - e.vz) * e.nz > 1e-7) {
                insideFace = false;
                break;
              }
            }
            if (insideFace) return df;
          }
        }
      }

      if (!anyOutside) return maxDf;

      // Outside all face interiors: closest point lies on one of the precomputed unique edges (incl. vertices)
      if (edges) {
        let minDistSq = Infinity;
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          const px = wx - e.ax, py = wy - e.ay, pz = wz - e.az;
          let t = (px * e.dx + py * e.dy + pz * e.dz) * e.invLen2;
          if (t < 0) t = 0;
          else if (t > 1) t = 1;
          const cx = px - e.dx * t;
          const cy = py - e.dy * t;
          const cz = pz - e.dz * t;
          const d2 = cx * cx + cy * cy + cz * cz;
          if (d2 < minDistSq) minDistSq = d2;
        }
        return Math.sqrt(minDistSq);
      }

      return maxDf;
    }
  static _buildConvexPolyData(poly) {
      if (!poly || poly.length < 4) return null;
      const faces = [];
      const edgeMap = new Map();
      const edges = [];

      const vKey = (p) => `${Math.round(p.x * 1e5)}_${Math.round(p.y * 1e5)}_${Math.round(p.z * 1e5)}`;

      for (let fi = 0; fi < poly.length; fi++) {
        const f = poly[fi];
        const verts = f.verts;
        if (!verts || verts.length < 3) continue;
        const n = f.normal;

        // Always collect unique edges for exact point-to-edge/vertex fallback (even across clipped caps)
        for (let i = 0; i < verts.length; i++) {
          const a = verts[i];
          const b = verts[(i + 1) % verts.length];
          const ka = vKey(a), kb = vKey(b);
          const ek = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
          if (!edgeMap.has(ek)) {
            const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
            const len2 = dx * dx + dy * dy + dz * dz;
            if (len2 > 1e-12) {
              edgeMap.set(ek, 1);
              edges.push({ ax: a.x, ay: a.y, az: a.z, dx, dy, dz, invLen2: 1 / len2 });
            }
          }
        }

        // Skip far-end sleeveCap/cubeClip from face list so bullnose joins cleanly at zArcStart
        if (f.tag === 'sleeveCap' || f.tag === 'cubeClip') continue;

        // Precompute outward edge normals lying in face plane: cross(edge, faceNormal) points outward for CCW faces
        const en = [];
        for (let i = 0; i < verts.length; i++) {
          const a = verts[i];
          const b = verts[(i + 1) % verts.length];
          const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z;
          en.push({
            vx: a.x, vy: a.y, vz: a.z,
            nx: ey * n.z - ez * n.y,
            ny: ez * n.x - ex * n.z,
            nz: ex * n.y - ey * n.x
          });
        }
        const v0 = verts[0];
        faces.push({
          v0x: v0.x, v0y: v0.y, v0z: v0.z,
          nx: n.x, ny: n.y, nz: n.z,
          en
        });
      }

      if (faces.length < 3 || edges.length < 3) return null;
      return { faces, edges };
    }

  static _makeManifoldOpenSurface(verts, tris) {
        // 1. Remove degenerate & duplicate triangles
        const seenTri = new Set();
        let clean = [];
        for (let i = 0; i < tris.length; i += 3) {
          const a = tris[i], b = tris[i + 1], c = tris[i + 2];
          if (a === b || b === c || c === a) continue;
          const s = [a, b, c].sort((x, y) => x - y);
          const key = `${s[0]}_${s[1]}_${s[2]}`;
          if (seenTri.has(key)) continue;
          seenTri.add(key);
          clean.push(a, b, c);
        }

        // 2. Drop any extra faces on an already non-manifold edge (>2 incident faces)
        const edgeCount = new Map();
        const filtered = [];
        for (let i = 0; i < clean.length; i += 3) {
          const a = clean[i], b = clean[i + 1], c = clean[i + 2];
          const e1 = a < b ? `${a}_${b}` : `${b}_${a}`;
          const e2 = b < c ? `${b}_${c}` : `${c}_${b}`;
          const e3 = c < a ? `${c}_${a}` : `${a}_${c}`;
          const c1 = edgeCount.get(e1) || 0;
          const c2 = edgeCount.get(e2) || 0;
          const c3 = edgeCount.get(e3) || 0;
          if (c1 >= 2 || c2 >= 2 || c3 >= 2) continue;
          edgeCount.set(e1, c1 + 1);
          edgeCount.set(e2, c2 + 1);
          edgeCount.set(e3, c3 + 1);
          filtered.push(a, b, c);
        }
        clean = filtered;

        // 3. Split any bow-tie pinch vertices into independent face fans so boundary edges never share a vertical stitch edge twice
        for (let pass = 0; pass < 3; pass++) {
          const triCount = clean.length / 3;
          const vTris = new Map();
          for (let t = 0; t < triCount; t++) {
            const i3 = t * 3;
            for (let k = 0; k < 3; k++) {
              const v = clean[i3 + k];
              if (!vTris.has(v)) vTris.set(v, []);
              vTris.get(v).push(t);
            }
          }

          let splits = 0;
          for (const [v, list] of vTris.entries()) {
            if (list.length < 2) continue;
            const adj = new Map();
            for (const t of list) adj.set(t, []);
            for (let i = 0; i < list.length; i++) {
              const t1 = list[i], b1 = t1 * 3;
              const o1a = clean[b1] === v ? clean[b1 + 1] : clean[b1];
              const o1b = clean[b1 + 2] === v ? clean[b1 + 1] : (clean[b1] === v ? clean[b1 + 2] : clean[b1 + 2]);
              for (let j = i + 1; j < list.length; j++) {
                const t2 = list[j], b2 = t2 * 3;
                const v2a = clean[b2], v2b = clean[b2 + 1], v2c = clean[b2 + 2];
                const matchA = (o1a === v2a || o1a === v2b || o1a === v2c);
                const matchB = (o1b === v2a || o1b === v2b || o1b === v2c);
                if (matchA || matchB) {
                  adj.get(t1).push(t2);
                  adj.get(t2).push(t1);
                }
              }
            }

            const visited = new Set();
            const comps = [];
            for (const t of list) {
              if (visited.has(t)) continue;
              const comp = [];
              const stack = [t];
              visited.add(t);
              while (stack.length) {
                const cur = stack.pop();
                comp.push(cur);
                for (const nb of adj.get(cur)) {
                  if (!visited.has(nb)) { visited.add(nb); stack.push(nb); }
                }
              }
              comps.push(comp);
            }

            if (comps.length > 1) {
              const vx = verts[v * 3], vy = verts[v * 3 + 1], vz = verts[v * 3 + 2];
              for (let c = 1; c < comps.length; c++) {
                const nv = verts.length / 3;
                verts.push(vx, vy, vz);
                for (const t of comps[c]) {
                  const i3 = t * 3;
                  if (clean[i3] === v) clean[i3] = nv;
                  if (clean[i3 + 1] === v) clean[i3 + 1] = nv;
                  if (clean[i3 + 2] === v) clean[i3 + 2] = nv;
                }
                splits++;
              }
            }
          }
          if (splits === 0) break;
        }

        return clean;
      }

  static generateBallHub(THREE, model, nodeIdx, opts = {}) {
        const inc = model.nodeStruts[nodeIdx] || [];
        if (inc.length < 2) return null;
        const P = model.nodes[nodeIdx];
        const wall = opts.wallThickness !== undefined ? opts.wallThickness : 0.0016;
        const epoxySpace = opts.epoxyJacket !== undefined ? opts.epoxyJacket : 0.0020;
        const pad = opts.hubSpherePad !== undefined ? Math.max(0, opts.hubSpherePad) : 0.002;

        let woodMaxR = 0.005;
        for (let i = 0; i < inc.length; i++) {
          const s = inc[i].strut;
          const d = Math.hypot(s.w * 0.5, s.h * 0.5);
          if (d > woodMaxR) woodMaxR = d;
        }

        // Radius covers every board corner ending on the node center plane plus epoxy + wall + safety pad
        const ballR = woodMaxR + epoxySpace + wall + Math.max(0.001, pad);
        const ballGeo = new THREE.SphereGeometry(ballR, 26, 18);
        ballGeo.translate(P.x, P.y, P.z);
        const ballTris = ballGeo.index ? ballGeo.index.count / 3 : ballGeo.getAttribute('position').count / 3;
        const volCm3 = +((4 / 3) * Math.PI * Math.pow(ballR, 3) * 1e6).toFixed(1);

        return {
          nodeIdx,
          resolution: 0,
          shellGeo: ballGeo,
          epoxyGeo: null,
          isSimpleProxy: true,
          proxyKind: 'ball',
          ballR,
          woodMaxR,
          vents: [],
          metrics: {
            resolution: 0,
            hubMode: 'ball',
            plasticCm3: 0,
            epoxyMl: volCm3,
            woodInNodeCm3: 0,
            plasticPct: 0,
            rHubMm: +((epoxySpace + wall) * 1000).toFixed(1),
            rArcMm: +((epoxySpace + wall) * 1000).toFixed(1),
            hubSphereRMm: +(ballR * 1000).toFixed(1),
            ballRMm: +(ballR * 1000).toFixed(1),
            woodMaxRMm: +(woodMaxR * 1000).toFixed(1),
            shellTris: Math.round(ballTris),
            epoxyOuterTris: 0,
            epoxyInnerTris: 0,
            manifold: true
          }
        };
      }

  static generateSimpleShellFirstNode(THREE, model, nodeIdx, opts = {}) {
        const inc = model.nodeStruts[nodeIdx] || [];
        if (inc.length < 2) return null;

        const sfOpts = Object.assign({}, opts, { hubMode: 'shell-first' });
        const desc = ShellGenerator._buildNodeSleeves(model, nodeIdx, sfOpts);
        const P = desc.P;
        const simpleGroup = new THREE.Group();
        simpleGroup.name = `SimpleShellFirst_${nodeIdx}`;
        const sleeveGeos = [];
        let totalTris = 0;
        let extendedCount = 0;

        for (const sl of desc.sleeves) {
          if (sl.extendedPastCut) extendedCount++;
          const wideHalf = sl.wideHalf;
          const thinHalf = sl.thinHalf;
          const r = Math.max(0.001, sl.rHub);
          const zLen = Math.max(0.004, sl.L - r);

          // 2D shape in (X = wide axis, Y = uOut axis): full semicircle at Y <= 0, straight sides to Y = zLen
          const shape = new THREE.Shape();
          shape.absarc(0, 0, wideHalf, Math.PI, Math.PI * 2, false);
          shape.lineTo(wideHalf, zLen);
          shape.lineTo(-wideHalf, zLen);
          shape.closePath();

          const geo = new THREE.ExtrudeGeometry(shape, {
            depth: thinHalf * 2,
            bevelEnabled: true,
            bevelThickness: r,
            bevelSize: r,
            bevelSegments: 4,
            curveSegments: 16
          });
          geo.translate(0, 0, -thinHalf);

          // Orthonormal right-handed basis (wideAxis, uOut, cross(wideAxis, uOut))
          const wideSrc = sl.hw >= sl.hh ? sl.ux : sl.uy;
          const vX = new THREE.Vector3(wideSrc.x, wideSrc.y, wideSrc.z).normalize();
          const vY = new THREE.Vector3(sl.uOut.x, sl.uOut.y, sl.uOut.z).normalize();
          const vZ = new THREE.Vector3().crossVectors(vX, vY).normalize();
          const mat4 = new THREE.Matrix4().makeBasis(vX, vY, vZ);
          mat4.setPosition(P.x, P.y, P.z);
          geo.applyMatrix4(mat4);
          geo.computeVertexNormals();

          const tris = geo.index ? geo.index.count / 3 : geo.getAttribute('position').count / 3;
          totalTris += tris;
          sleeveGeos.push(geo);
        }

        return {
          nodeIdx,
          resolution: 0,
          shellGeo: null,
          sleeveGeos,
          epoxyGeo: null,
          isSimpleProxy: true,
          proxyKind: 'shell-first-fast',
          vents: [],
          metrics: {
            resolution: 0,
            hubMode: 'shell-first-fast',
            plasticCm3: 0,
            epoxyMl: 0,
            woodInNodeCm3: 0,
            plasticPct: 0,
            rHubMm: +(desc.rHub * 1000).toFixed(1),
            rArcMm: +(desc.rArc * 1000).toFixed(1),
            hubSphereRMm: 0,
            woodMaxRMm: +(desc.maxWideHalf * 1000).toFixed(1),
            extendedSleeveCount: extendedCount,
            shellTris: Math.round(totalTris),
            epoxyOuterTris: 0,
            epoxyInnerTris: 0,
            manifold: true
          }
        };
      }
}

globalThis.ShellGenerator = ShellGenerator;
if (typeof module !== 'undefined' && module.exports) module.exports = ShellGenerator;