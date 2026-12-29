/**
 * ColorPickerKit — Runnable Smart Color Picker & HueRingCP Example for NodeShells
 * Library deps: ColorUtils.js, HueRingCP.js, TriangleCP.js, ColorPicker.js
 * LLM Quick Reference:
 *   • Smart popup:  const cp = new ColorPicker(); cp.openSmartPicker(anchorEl, "#00f2fe", (hex) => { ... });
 *   • Inline wheel: const ring = new HueRingCP(160); ring.onColorChange = (rgb) => { ... }; parent.appendChild(ring.getElement());
 */
class ColorPickerKit {
  static openDemo(env, onColorPicked = null) {
    let activeColor = "#00f2fe";
    const readout = makeElement("code", { style: { color: "#7ee787", fontSize: "12px" } }, activeColor);
    const swatch = makeElement("div", {
      style: { width: "100%", height: "42px", borderRadius: "8px", background: activeColor, border: "1px solid #30363d", cursor: "pointer" },
      title: "Click to open floating Smart ColorPicker"
    });
    const openPopup = () => {
      if (typeof ColorPicker === "undefined") return;
      const picker = new ColorPicker();
      picker.openSmartPicker(swatch, activeColor, (col) => {
        activeColor = col;
        swatch.style.background = col;
        readout.textContent = String(col);
        if (typeof onColorPicked === "function") onColorPicked(col);
      });
    };
    swatch.onclick = openPopup;
    const children = [swatch, makeElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } }, [readout, makeElement("button", { style: { padding: "5px 10px", borderRadius: "6px", border: "1px solid #00f2fe", background: "#003847", color: "#00f2fe", cursor: "pointer", fontWeight: "700", fontSize: "11px" }, onclick: openPopup }, "🌈 Open Smart Picker")])];
    if (typeof HueRingCP !== "undefined") {
      const ring = new HueRingCP(156);
      ring.onColorChange = (rgb) => {
        activeColor = rgb;
        swatch.style.background = rgb;
        readout.textContent = String(rgb);
        if (typeof onColorPicked === "function") onColorPicked(rgb);
      };
      const ringWrap = makeElement("div", { style: { display: "flex", justifyContent: "center", paddingTop: "6px" } }, [ring.getElement()]);
      children.push(ringWrap);
    }
    const body = makeElement("div", { style: { display: "flex", flexDirection: "column", gap: "10px" } }, children);
    return UITools.makeDialog({ env, title: "🌈 Color Picker Demo", contentElement: body, size: [260, 315] });
  }
}

globalThis.ColorPickerKit = ColorPickerKit;
if (typeof module !== "undefined" && module.exports) module.exports = ColorPickerKit;
