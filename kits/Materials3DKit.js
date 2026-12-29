/**
 * Materials3DKit — MaterialStudio3D & SelectionOutlineFX Helper (Requires: 3D) for NodeShells
 * Lazy slice: "materials3d" (Library/MaterialStudio3D.js, Library/SelectionOutlineFX.js)
 */
class Materials3DKit {
  static async load() {
    if (typeof LunoLoader !== "undefined" && LunoLoader.loadSlice) {
      await LunoLoader.loadSlice("materials3d");
    }
    return {
      MaterialStudio3D: globalThis.MaterialStudio3D || null,
      SelectionOutlineFX: globalThis.SelectionOutlineFX || null
    };
  }
}

globalThis.Materials3DKit = Materials3DKit;
if (typeof module !== "undefined" && module.exports) module.exports = Materials3DKit;
