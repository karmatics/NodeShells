class NodeShellsDocs {
  static getMeta() {
    return {
      kicker: 'Fabrication System Specification',
      title: '🧪 NodeShells',
      subtitle: 'Arbitrary-angle tetrahedral wood trusses joined by thin-walled 3D-printed Form-Shells & syringe-injected epoxy resin'
    };
  }

  static manifest() {
    return [
      {
        section: 'overview',
        partLabel: 'Section 1 • Core Architecture',
        title: 'How NodeShells Works',
        blocks: [
          { id: 'p_overview', type: 'p' },
          { id: 'sidebar_modules', type: 'sidebar', kicker: 'Pipeline', title: 'Modular Codebase' }
        ]
      },
      {
        section: 'workflow',
        partLabel: 'Section 2 • Benchtop Fabrication',
        title: 'Gen-0 Shop Workflow (Start Today)',
        blocks: [
          { id: 'p_workflow', type: 'p' }
        ]
      }
    ];
  }

  static p_overview() {
    return [
      '**NodeShells** replaces expensive aluminum extrusions and high-skill compound woodworking with **cheap dimensional lumber** (from craft sticks up to 2×2s), **thin-walled 3D-printed Form-Shells** (stay-in-place alignment formwork), and **syringe-injected structural epoxy**.',
      '**Exact Planar Voronoi Cutting (`StrutCutter.js`)**: Converging rectangular struts at arbitrary 3D angles and axial roll rotations are clipped by symmetric bisecting planes offset by half the target epoxy gap (e.g. `1/16"` / `1.6mm`), then tightened in Pass 2 to reclaim dead air left by 1-cut sticks—maximizing wood volume and minimizing expensive resin.',
      '**Manifold Printable Form-Shells (`ShellGenerator.js`)**: A smooth-union SDF wraps tightly around the trimmed wood tips, exact-plane clips every sleeve mouth to a flat rectangular collar, punches a syringe Fill Port, and solidifies into a waterproof millimeter-scaled `.stl` mesh.'
    ];
  }

  static sidebar_modules() {
    return [
      '**TrussModel.js** — Tetrahedral & single-joint graph + exact pass-through overhangs',
      '**StrutCutter.js** — 3D convex half-space clipper, cut budgets, saw-angle constraints & Pass 2 gap tightening',
      '**ShellGenerator.js** — SDF + Surface Nets + laser-flat sleeve clipping + Manifold Solidify + Binary STL export',
      '**CutTemplateSheet.js** — 1:1 millimeter unfolded wrap-around SVG saw templates',
      '**WoodMaterial3D.js** — Object-space 3D walnut/oak/pine grain shader with natural beveled scarf & end grain',
      '**StrutInspector.js** — Interactive 3D click-to-pick board tweaker (roll, azimuth/elevation, priority, explode)'
    ];
  }

  static p_workflow() {
    return [
      '1. **Design & Tweak**: Use **Single Joint** mode (with the Spatial Bounding Cube) or **Multi-Joint Tetra Truss** mode. Click any board in 3D to tune cross-section, roll, entry angles, priority bias, or max cuts per end.',
      '2. **Export 1:1 Cut Templates (`📐 1:1 Cut SVG`)**: Print the SVG at 100% scale, verify the `50mm` ruler bar, wrap each paper strip around your dimensional lumber, and saw along the red bevel lines (rough hand/bandsaw accuracy is plenty because resin fills up to `1/16"` gaps).',
      '3. **Print Form-Shell (`⬇️ Export STL`)**: Slice the exported millimeter STL at 2 perimeters (`~1.0–1.2mm` wall) in translucent PETG or PLA.',
      '4. **Assemble & Charge**: Dry-fit the cut struts into the shell (the shell acts as your self-aligning 3D jig), seal the sleeve mouths with a quick wrap of tape or hot glue, and syringe-inject the calculated mL dose of epoxy (optionally thickened with sawdust) until it peeks out the witness vents.'
    ];
  }
}

globalThis.NodeShellsDocs = NodeShellsDocs;
if (typeof module !== 'undefined' && module.exports) module.exports = NodeShellsDocs;