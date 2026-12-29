/**
 * StrutInspector — Floating interactive dialog to pick any strut (by clicking in 3D or via chips)
 * and live-tweak every geometric & cutting parameter on that individual board and joint.
 */
class StrutInspector {
  constructor(owner) {
    this.owner = owner; // NodeShells instance
    this.dialog = null;
    this.selectedStrutId = 0;
    this._bodyEl = null;
  }

  open(strutId = null) {
    if (strutId !== null && strutId !== undefined) this.selectedStrutId = strutId;
    if (this.dialog && this.dialog.element && this.dialog.element.isConnected) {
      this.refresh();
      this.dialog.bringToFront();
      return;
    }
    this._bodyEl = makeElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '7px' } });
    const wrap = makeElement('div', {}, [this._bodyEl]);
    const rightX = Math.max(340, (window.innerWidth || 1200) - 325);
    this.dialog = UITools.makeDialog({
      env: this.owner.env,
      title: '🔧 Strut & Joint Tweaker',
      contentElement: wrap,
      size: [305, 520],
      position: [rightX, 54],
      onClose: () => { this.dialog = null; }
    });
    this.refresh();
  }

  select(strutId, openIfClosed = true) {
    this.selectedStrutId = strutId;
    this.owner.state.selectedStrutId = strutId;
    this.owner.renderModel({ fitCamera: false });
    if (openIfClosed) this.open(strutId);
    else this.refresh();
  }

  refresh() {
    if (!this._bodyEl || !this.owner.model) return;
    const model = this.owner.model;
    let strut = model.struts.find(s => s.id === this.selectedStrutId);
    if (!strut && model.struts.length) {
      strut = model.struts[0];
      this.selectedStrutId = strut.id;
      this.owner.state.selectedStrutId = strut.id;
    }
    this._bodyEl.innerHTML = '';
    if (!strut) return;

    const rowStyle = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '7px', fontSize: '11px' };
    const selStyle = { background: '#161b22', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '5px', padding: '3px 6px', fontSize: '11px', flex: '1' };
    const secLabel = (txt) => makeElement('div', { style: { fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#8b949e', marginTop: '3px' } }, txt);

    const makeSliderRow = (label, min, max, step, val, fmt, onChange) => {
      const readout = makeElement('code', { style: { color: '#7ee787', minWidth: '48px', textAlign: 'right', fontSize: '11px' } }, fmt(val));
      const inp = makeElement('input', {
        type: 'range', min: String(min), max: String(max), step: String(step), value: String(val),
        style: { flex: '1' },
        oninput: (e) => {
          const v = parseFloat(e.target.value);
          readout.textContent = fmt(v);
          onChange(v);
        }
      });
      return makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '64px' } }, label), inp, readout]);
    };

    // 1. Strut selector chips
    const chips = makeElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } });
    for (const s of model.struts) {
      const active = s.id === strut.id;
      chips.appendChild(makeElement('button', {
        style: {
          padding: '3px 7px', borderRadius: '5px', cursor: 'pointer', fontSize: '11px', fontFamily: 'monospace',
          border: active ? '1px solid #00f2fe' : '1px solid #30363d',
          background: active ? '#083344' : '#161b22',
          color: active ? '#67e8f9' : '#c9d1d9',
          fontWeight: active ? '700' : '500'
        },
        onclick: () => this.select(s.id, false)
      }, `S${s.id}·${s.profileId}`));
    }
    this._bodyEl.appendChild(secLabel('Select Strut (or click board in 3D)'));
    this._bodyEl.appendChild(chips);

    // 2. Stock profile + custom W / H sliders
    this._bodyEl.appendChild(secLabel('Cross-Section & Roll'));
    const profSel = makeElement('select', {
      style: selStyle,
      onchange: (e) => {
        strut.profileId = e.target.value;
        strut.customW = null;
        strut.customH = null;
        this.owner.renderModel({ fitCamera: false });
        this.refresh();
      }
    }, Object.values(TrussModel.STOCK_PROFILES).map(p =>
      makeElement('option', { value: p.id, selected: strut.profileId === p.id }, p.label)
    ));
    this._bodyEl.appendChild(makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '64px' } }, 'Stock:'), profSel]));

    this._bodyEl.appendChild(makeSliderRow(
      'Thick (W):', 4, 65, 1, Math.round(strut.w * 1000), v => `${v}mm`,
      (v) => { strut.customW = v / 1000; this.owner.renderModel({ fitCamera: false }); this._updateReadout(); }
    ));
    this._bodyEl.appendChild(makeSliderRow(
      'Width (H):', 8, 95, 1, Math.round(strut.h * 1000), v => `${v}mm`,
      (v) => { strut.customH = v / 1000; this.owner.renderModel({ fitCamera: false }); this._updateReadout(); }
    ));
    this._bodyEl.appendChild(makeSliderRow(
      'Axial Roll:', 0, 180, 1, Math.round(((strut.roll || 0) * 180) / Math.PI), v => `${v}°`,
      (v) => { strut.roll = (v * Math.PI) / 180; this.owner.renderModel({ fitCamera: false }); this._updateReadout(); }
    ));

    // 3. 3D Direction sliders (Single Joint mode)
    if (model.mode === 'single') {
      const sph = model.getStrutSpherical(strut.id);
      this._bodyEl.appendChild(secLabel('3D Entry Angle (Swing in Space)'));
      let curAz = sph.azDeg;
      let curEl = sph.elDeg;
      this._bodyEl.appendChild(makeSliderRow(
        'Azimuth:', -180, 180, 1, curAz, v => `${v}°`,
        (v) => { curAz = v; model.setSingleJointStrutSpherical(strut.id, curAz, curEl); this.owner.renderModel({ fitCamera: false }); this._updateReadout(); }
      ));
      this._bodyEl.appendChild(makeSliderRow(
        'Elevation:', -85, 85, 1, curEl, v => `${v}°`,
        (v) => { curEl = v; model.setSingleJointStrutSpherical(strut.id, curAz, curEl); this.owner.renderModel({ fitCamera: false }); this._updateReadout(); }
      ));
    }

    // 4. Per-strut cut priority, max-cuts override, and pull-out explode
    this._bodyEl.appendChild(secLabel('Per-Strut Cutting & Pull-Out'));
    const curMax = strut.maxCutsOverride || 'inherit';
    const maxSel = makeElement('select', {
      style: selStyle,
      onchange: (e) => {
        strut.maxCutsOverride = e.target.value === 'inherit' ? null : e.target.value;
        this.owner.renderModel({ fitCamera: false });
        this._updateReadout();
      }
    }, [
      makeElement('option', { value: 'inherit', selected: curMax === 'inherit' }, 'Inherit Global Policy'),
      makeElement('option', { value: '1', selected: curMax === '1' }, 'Force 1 Cut'),
      makeElement('option', { value: '2', selected: curMax === '2' }, 'Max 2 Cuts'),
      makeElement('option', { value: '3', selected: curMax === '3' }, 'Max 3 Cuts'),
      makeElement('option', { value: 'unlimited', selected: curMax === 'unlimited' }, 'Unlimited (Full Voronoi)')
    ]);
    this._bodyEl.appendChild(makeElement('div', { style: rowStyle }, [makeElement('span', { style: { minWidth: '64px' } }, 'Max Cuts:'), maxSel]));

    this._bodyEl.appendChild(makeSliderRow(
      'Priority:', -15, 15, 0.5, +((strut.priorityBias || 0) * 1000).toFixed(1), v => `${v > 0 ? '+' : ''}${v}mm`,
      (v) => { strut.priorityBias = v / 1000; this.owner.renderModel({ fitCamera: false }); this._updateReadout(); }
    ));

    this._bodyEl.appendChild(makeSliderRow(
      'Pull Out:', 0, 120, 1, Math.round((strut.explodeOffset || 0) * 1000), v => `${v}mm`,
      (v) => { strut.explodeOffset = v / 1000; this.owner.renderModel({ fitCamera: false }); }
    ));

    // Reset strut button
    const resetBtn = makeElement('button', {
      style: { padding: '5px 8px', borderRadius: '6px', border: '1px solid #30363d', background: '#21262d', color: '#c9d1d9', cursor: 'pointer', fontSize: '11px' },
      onclick: () => {
        strut.customW = null;
        strut.customH = null;
        strut.maxCutsOverride = null;
        strut.priorityBias = 0;
        strut.explodeOffset = 0;
        this.owner.renderModel({ fitCamera: false });
        this.refresh();
      }
    }, '↺ Reset This Strut Overrides');
    this._bodyEl.appendChild(resetBtn);

    // 5. Saw-cut angles readout
    this._readoutEl = makeElement('div', {
      style: {
        fontFamily: 'monospace', fontSize: '11px', color: '#7dd3fc', whiteSpace: 'pre-line',
        background: 'rgba(0,0,0,0.38)', padding: '7px 8px', borderRadius: '6px', border: '1px solid #21262d'
      }
    }, '');
    this._bodyEl.appendChild(this._readoutEl);
    this._updateReadout();
  }

  _updateReadout() {
    if (!this._readoutEl || !this.owner.model) return;
    const strut = this.owner.model.struts.find(s => s.id === this.selectedStrutId);
    if (!strut) return;
    const wIn = (strut.w / 0.0254).toFixed(2);
    const hIn = (strut.h / 0.0254).toFixed(2);
    let txt = `Strut S${strut.id} (${strut.profileId}) • ${wIn}" × ${hIn}"`;
    const cutMap = this.owner.rootGroup?.userData?.cutItemsById;
    const item = cutMap ? cutMap.get(strut.id) : null;
    if (item) {
      const cutsA = StrutCutter.describeCutAngles(strut, 'a', item.poly);
      txt += `\nKept vol: ${(item.cutVol * 1e6).toFixed(1)} cm³ (${item.cutsA} hub cuts)`;
      for (const c of cutsA) {
        txt += `\n  Cut ${c.index}: Miter ${c.miterDeg}° | Bevel ${c.bevelDeg}° (${c.areaCm2} cm²)`;
      }
    } else {
      txt += '\n(Uncut mode — enable Saw Cuts to inspect facets)';
    }
    this._readoutEl.textContent = txt;
  }

  close() {
    if (this.dialog) { try { this.dialog.close(); } catch (e) {} this.dialog = null; }
  }
}

globalThis.StrutInspector = StrutInspector;
if (typeof module !== 'undefined' && module.exports) module.exports = StrutInspector;