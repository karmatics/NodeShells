/**
 * ThreeDKit — Dual-Mode ThreeJSLoader Helper & Lego Asset Pattern for NodeShells
 * Lazy slice: "3d" (Library/ThreeJSLoader.js, Library/ModelLoader.js, Library/Simple3dShapes.js)
 * LLM Quick Reference:
 *   • await LunoLoader.loadSlice("3d");
 *   • const app = new ThreeJSLoader(el.id, { cameraPos: { x: 1.8, y: 1.5, z: 2.8 }, lighting: true, environment: true });
 *   • await app.init(el);
 *   • Dual-mode Lego convention: expose buildInto(THREE, parentObj, opts) with +Z front & y=0 floor origin.
 */
class ThreeDKit {
  static async mountInto(containerEl, opts = {}) {
    if (typeof ThreeJSLoader === "undefined" && typeof LunoLoader !== "undefined" && LunoLoader.loadSlice) {
      await LunoLoader.loadSlice("3d");
    }
    if (!containerEl.id) containerEl.id = "luno-3d-" + Math.random().toString(36).slice(2, 7);
    const app = new ThreeJSLoader(containerEl.id, Object.assign({
      cameraPos: { x: 1.6, y: 1.5, z: 2.8 },
      enableControls: true,
      useThickLines: true,
      useRaycaster: true,
      commonLoaders: true,
      lighting: true,
      environment: true
    }, opts));
    await app.init(containerEl);
    return app;
  }

  static buildStarterGroup(THREE, opts = {}) {
    const grp = new THREE.Group();
    grp.name = "NodeShellsRoot";
    grp.userData.isRoomPropRoot = true;
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x00f2fe, metalness: 0.1, roughness: 0.18, clearcoat: 1.0 });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), mat);
    cube.position.set(-0.75, 0.35, 0);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.38, 36, 24), mat.clone());
    sphere.material.color.setHex(0xff5e7e);
    sphere.position.set(0.75, 0.38, 0);
    grp.add(cube, sphere);
    if (opts.scale !== undefined) grp.scale.setScalar(opts.scale);
    return grp;
  }
}

globalThis.ThreeDKit = ThreeDKit;
if (typeof module !== "undefined" && module.exports) module.exports = ThreeDKit;
