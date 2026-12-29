/**
 * View3DKit — CameraViewTools & ViewDepth3D Helper (Requires: 3D) for NodeShells
 * Lazy slice: "view3d" (Library/ViewDepth3D.js, Library/CameraViewTools.js)
 * Wires cursor-pivot zoom AND modifier-key Flick-to-Spin / Circular Camera-Plane Wobble.
 */
class View3DKit {
  static async attach(threeApp, opts = {}) {
    if (!threeApp) return null;
    if (typeof CameraViewTools === "undefined" && typeof LunoLoader !== "undefined" && LunoLoader.loadSlice) {
      await LunoLoader.loadSlice("view3d");
    }
    const cleanups = [];
    const domEl = threeApp.renderer && threeApp.renderer.domElement;
    if (domEl && typeof ViewDepth3D !== "undefined") {
      cleanups.push(ViewDepth3D.attachCursorZoom(domEl, {
        THREE: threeApp.THREE, camera: threeApp.camera, controls: threeApp.controls
      }));
    }
    let flickWobble = null;
    if (domEl && typeof CameraViewTools !== "undefined" && typeof CameraViewTools.installFlickAndWobble === "function") {
      flickWobble = CameraViewTools.installFlickAndWobble(
        threeApp.THREE, threeApp.camera, threeApp.controls, domEl,
        { onChange: opts.onMotionChange }
      );
      cleanups.push(() => flickWobble && flickWobble.destroy());
    }
    return {
      flickWobble,
      flyTo: (obj) => CameraViewTools.flyToObject(threeApp.THREE, threeApp.camera, threeApp.controls, obj, { durationMs: 650 }),
      destroy: () => cleanups.forEach(fn => { try { fn(); } catch (e) {} })
    };
  }
}

globalThis.View3DKit = View3DKit;
if (typeof module !== "undefined" && module.exports) module.exports = View3DKit;