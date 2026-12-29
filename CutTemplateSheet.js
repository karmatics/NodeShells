/**
 * CutTemplateSheet — Generates true 1:1 millimeter SVG wrap-around paper cut templates
 * by unfolding all 4 rectangular faces of every clipped strut directly from its exact 3D polyhedron.
 * Print at 100% scale, wrap around dimensional lumber, tape the seam, and saw along the cut lines.
 */
class CutTemplateSheet {
  /**
   * Unfolds the 4 longitudinal faces of a clipped strut into a 2D strip in millimeters:
   *   u in [0, w]         : Face -Y (bottom, running -w/2 -> +w/2)
   *   u in [w, w+h]       : Face +X (right,  running -h/2 -> +h/2)
   *   u in [w+h, 2w+h]    : Face +Y (top,    running +w/2 -> -w/2)
   *   u in [2w+h, 2w+2h]  : Face -X (left,   running +h/2 -> -h/2)
   *   v (mm)              : distance along strut axis (0 = earliest cut point)
   */
  static unfoldStrut(strut, poly, endRegionMm = 115) {
    const { ux, uy, uz } = strut.frame;
    const pA = strut.startPt;
    const wMm = strut.w * 1000;
    const hMm = strut.h * 1000;
    const perimMm = 2 * (wMm + hMm);
    const hw = strut.w * 0.5;
    const hh = strut.h * 0.5;

    const toLocal = (p) => {
      const dx = p.x - pA.x, dy = p.y - pA.y, dz = p.z - pA.z;
      return {
        lx: (dx * ux.x + dy * ux.y + dz * ux.z) * 1000,
        ly: (dx * uy.x + dy * uy.y + dz * uy.z) * 1000,
        lz: (dx * uz.x + dy * uz.y + dz * uz.z) * 1000
      };
    };

    // Determine global min/max lz of clipped polyhedron
    let minZ = Infinity, maxZ = -Infinity;
    for (const f of poly) {
      for (const v of f.verts) {
        const { lz } = toLocal(v);
        if (lz < minZ) minZ = lz;
        if (lz > maxZ) maxZ = lz;
      }
    }
    if (!isFinite(minZ)) return null;
    const totalLenMm = maxZ - minZ;
    const displayLenMm = Math.min(totalLenMm, endRegionMm);

    // Map each of the 4 uncut longitudinal side faces onto its 2D unfolded strip
    const facePolys = [];
    const faceDefs = [
      { id: 0, label: 'F1 (-Y)', checkN: (n) => -(n.x * uy.x + n.y * uy.y + n.z * uy.z), uFn: (l) => (l.lx + hw * 1000) },
      { id: 1, label: 'F2 (+X)', checkN: (n) =>  (n.x * ux.x + n.y * ux.y + n.z * ux.z), uFn: (l) => wMm + (l.ly + hh * 1000) },
      { id: 2, label: 'F3 (+Y)', checkN: (n) =>  (n.x * uy.x + n.y * uy.y + n.z * uy.z), uFn: (l) => wMm + hMm + (hw * 1000 - l.lx) },
      { id: 3, label: 'F4 (-X)', checkN: (n) => -(n.x * ux.x + n.y * ux.y + n.z * ux.z), uFn: (l) => 2 * wMm + hMm + (hh * 1000 - l.ly) }
    ];

    for (const f of poly) {
      if (f.isCut || f.tag === 'cubeClip') continue;
      let bestDef = null;
      for (const fd of faceDefs) {
        if (fd.checkN(f.normal) > 0.96) { bestDef = fd; break; }
      }
      if (!bestDef) continue;

      // Clip polygon in 2D to v <= displayLenMm so wrap templates stay compact & printable
      const pts2d = f.verts.map((v) => {
        const l = toLocal(v);
        return { u: bestDef.uFn(l), v: l.lz - minZ };
      });
      const clipped = [];
      for (let i = 0; i < pts2d.length; i++) {
        const a = pts2d[i], b = pts2d[(i + 1) % pts2d.length];
        const aIn = a.v <= displayLenMm + 1e-3;
        const bIn = b.v <= displayLenMm + 1e-3;
        if (aIn) clipped.push(a);
        if (aIn !== bIn) {
          const t = (displayLenMm - a.v) / (b.v - a.v);
          clipped.push({ u: a.u + (b.u - a.u) * t, v: displayLenMm });
        }
      }
      if (clipped.length >= 3) {
        facePolys.push({ def: bestDef, pts: clipped });
      }
    }

    return {
      strutId: strut.id,
      profileId: strut.profileId,
      wMm: +wMm.toFixed(1),
      hMm: +hMm.toFixed(1),
      perimMm: +perimMm.toFixed(1),
      totalLenMm: +totalLenMm.toFixed(1),
      displayLenMm: +displayLenMm.toFixed(1),
      rollDeg: Math.round(((strut.roll || 0) * 180) / Math.PI),
      foldXs: [0, wMm, wMm + hMm, 2 * wMm + hMm, perimMm],
      facePolys
    };
  }

  /**
   * Builds a complete true-millimeter 1:1 SVG sheet for all struts in `cutItemsById`.
   */
  static buildSheetSVG(model, cutItemsById, opts = {}) {
    const strips = [];
    for (const s of model.struts) {
      const item = cutItemsById ? cutItemsById.get(s.id) : null;
      if (!item || !item.poly) continue;
      const u = CutTemplateSheet.unfoldStrut(s, item.poly, opts.endRegionMm || 105);
      if (u) strips.push({ ...u, cutsA: item.cutsA, anglesA: StrutCutter.describeCutAngles(s, 'a', item.poly) });
    }

    const pad = 12;
    const headerH = 22;
    const gapY = 14;
    const maxPerim = strips.reduce((m, s) => Math.max(m, s.perimMm), 120);
    const sheetW = Math.max(195, Math.ceil(maxPerim + pad * 2 + 10));
    let curY = pad + headerH;
    const placements = [];
    for (const st of strips) {
      placements.push({ st, x: pad, y: curY });
      curY += st.displayLenMm + 16 + gapY;
    }
    const sheetH = Math.ceil(curY + pad);

    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW}mm" height="${sheetH}mm" viewBox="0 0 ${sheetW} ${sheetH}" style="background:#ffffff;font-family:ui-monospace,Consolas,monospace;">`);
    parts.push(`<rect x="0" y="0" width="${sheetW}" height="${sheetH}" fill="#ffffff"/>`);

    // Header + 50mm print scale verification bar
    parts.push(`<text x="${pad}" y="${pad + 5}" font-size="4.8" font-weight="700" fill="#0f172a">NodeShells 1:1 Wrap-Around Saw Templates (Seed ${model.seed})</text>`);
    parts.push(`<text x="${pad}" y="${pad + 10.5}" font-size="3.0" fill="#475569">Print at 100% scale (no fit-to-page). Tape strip around lumber end &amp; saw along bold red/black bevel lines.</text>`);

    // 50mm calibration ruler
    const rx = sheetW - pad - 52;
    const ry = pad + 2;
    parts.push(`<rect x="${rx}" y="${ry}" width="50" height="4" fill="none" stroke="#0f172a" stroke-width="0.4"/>`);
    for (let mm = 0; mm <= 50; mm += 10) {
      parts.push(`<line x1="${rx + mm}" y1="${ry}" x2="${rx + mm}" y2="${ry + 4}" stroke="#0f172a" stroke-width="0.35"/>`);
    }
    parts.push(`<text x="${rx}" y="${ry + 8.5}" font-size="2.8" fill="#0f172a">50 mm Scale Check (verify with ruler)</text>`);

    for (const { st, x, y } of placements) {
      const topY = y + 8;
      // Label line
      const angTxt = st.anglesA.map(a => `C${a.index}:M${a.miterDeg}°/B${a.bevelDeg}°`).join('  ');
      parts.push(`<text x="${x}" y="${y + 4}" font-size="3.4" font-weight="700" fill="#0f172a">S${st.strutId} • ${st.profileId} (${st.wMm}×${st.hMm}mm) • Len ${st.totalLenMm}mm • Roll ${st.rollDeg}° • ${st.cutsA} cuts</text>`);
      if (angTxt) {
        parts.push(`<text x="${x}" y="${y + 7.2}" font-size="2.6" fill="#b91c1c">${angTxt}</text>`);
      }

      // Uncut reference envelope (dashed gray)
      parts.push(`<rect x="${x}" y="${topY}" width="${st.perimMm}" height="${st.displayLenMm}" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.25" stroke-dasharray="2 1.5"/>`);

      // Shaded kept-wood unfolded faces + crisp saw-cut outlines
      for (const fp of st.facePolys) {
        const dStr = fp.pts.map(p => `${(x + p.u).toFixed(2)},${(topY + p.v).toFixed(2)}`).join(' ');
        parts.push(`<polygon points="${dStr}" fill="#fde68a" fill-opacity="0.55" stroke="#b91c1c" stroke-width="0.55"/>`);
      }

      // Vertical fold lines along the 4 board corners
      const labels = ['W', 'H', 'W', 'H'];
      for (let fi = 0; fi < st.foldXs.length; fi++) {
        const fx = x + st.foldXs[fi];
        parts.push(`<line x1="${fx.toFixed(2)}" y1="${topY}" x2="${fx.toFixed(2)}" y2="${topY + st.displayLenMm}" stroke="#0284c7" stroke-width="0.3" stroke-dasharray="1.5 1.5"/>`);
        if (fi < 4) {
          const midX = x + (st.foldXs[fi] + st.foldXs[fi + 1]) * 0.5;
          parts.push(`<text x="${midX.toFixed(2)}" y="${topY + st.displayLenMm - 3}" font-size="2.8" text-anchor="middle" fill="#0369a1">${labels[fi]}</text>`);
        }
      }
      // Glue overlap tab on right edge
      parts.push(`<rect x="${(x + st.perimMm).toFixed(2)}" y="${topY + st.displayLenMm * 0.35}" width="7" height="${(st.displayLenMm * 0.65).toFixed(2)}" fill="#e2e8f0" stroke="#64748b" stroke-width="0.25" stroke-dasharray="1.2 1.2"/>`);
      parts.push(`<text x="${(x + st.perimMm + 3.5).toFixed(2)}" y="${(topY + st.displayLenMm * 0.7).toFixed(2)}" font-size="2.3" text-anchor="middle" fill="#475569" transform="rotate(-90 ${(x + st.perimMm + 3.5).toFixed(2)} ${(topY + st.displayLenMm * 0.7).toFixed(2)})">TAPE TAB</text>`);
    }

    parts.push('</svg>');
    return { svg: parts.join('\n'), sheetW, sheetH, stripCount: strips.length };
  }

  static openDialog(owner) {
    if (!owner || !owner.model) return null;
    const cutMap = owner.rootGroup?.userData?.cutItemsById;
    if (!cutMap || cutMap.size === 0) return null;

    const { svg, sheetW, sheetH, stripCount } = CutTemplateSheet.buildSheetSVG(owner.model, cutMap);

    const dlBtn = makeElement('button', {
      style: { padding: '6px 12px', borderRadius: '6px', border: '1px solid #3fb950', background: '#0d2818', color: '#7ee787', cursor: 'pointer', fontWeight: '700', fontSize: '12px' },
      onclick: () => {
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `NodeShells_CutTemplates_seed${owner.state.seed}.svg`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
      }
    }, '⬇️ Download 1:1 Print SVG');

    const headerRow = makeElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px' } }, [
      makeElement('span', { style: { fontSize: '12px', color: '#c9d1d9' } }, `${stripCount} unfolded board templates • ${sheetW}×${sheetH} mm`),
      dlBtn
    ]);

    const preview = makeElement('div', {
      style: { background: '#fff', borderRadius: '8px', padding: '10px', overflow: 'auto', maxHeight: '500px', border: '1px solid #30363d' },
      innerHTML: svg
    });
    const svgEl = preview.querySelector('svg');
    if (svgEl) { svgEl.style.width = '100%'; svgEl.style.height = 'auto'; }

    const wrap = makeElement('div', {}, [makeElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } }, [headerRow, preview])]);
    return UITools.makeDialog({
      env: owner.env,
      title: '📐 1:1 Wrap-Around Cut Templates',
      contentElement: wrap,
      size: [620, 600]
    });
  }
}

globalThis.CutTemplateSheet = CutTemplateSheet;
if (typeof module !== 'undefined' && module.exports) module.exports = CutTemplateSheet;