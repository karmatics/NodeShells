/**
 * AccuDrawKit — AccuDraw CAD & 3D Manipulator Helper (Requires: 3D) for NodeShells
 * Lazy slices: "cad" (CadModules.js) & "manipulator" (ScenePropKit.js, AccuDrawManipulator.js)
 * LLM Quick Reference:
 *   • const slice = await threeApp.loadAccuDraw({ keyboard: true, snapping: true });
 *   • await slice.loadTool("path", true); // path | curve | arc | rectangle | circle | move | delete
 */
class AccuDrawKit {
  static async enableDrafting(threeApp, containerEl) {
    if (!threeApp || typeof threeApp.loadAccuDraw !== "function") return null;
    return await threeApp.loadAccuDraw({
      size: 0.9, center: [0, 0.02, 0], keyboard: true, snapping: true,
      viewMode: "smart-background", wheelZoomMode: "always", keyboardContainer: containerEl
    });
  }

  static async attachGizmo(threeApp, targetMesh) {
    if (typeof ScenePropKit === "undefined" && typeof LunoLoader !== "undefined" && LunoLoader.loadSlice) {
      await LunoLoader.loadSlice("manipulator");
    }
    if (!threeApp || !targetMesh || typeof ScenePropKit === "undefined") return null;
    return ScenePropKit.attachSmartManipulator({
      THREE: threeApp.THREE, scene: threeApp.scene, camera: threeApp.camera,
      renderer: threeApp.renderer, controls: threeApp.controls
    }, targetMesh, { label: targetMesh.name || "Object" });
  }
}

globalThis.AccuDrawKit = AccuDrawKit;
if (typeof module !== "undefined" && module.exports) module.exports = AccuDrawKit;
