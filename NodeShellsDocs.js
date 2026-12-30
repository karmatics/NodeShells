/**
 * NodeShellsDocs — Multi-Chapter Living Dossier for NodeShells.
 * Hydrates rich HTML `<template>` sections from `NodeShells/docs/*.html` into
 * `DocumentReader` (`globalThis._DocumentReaderHtmlCache` + `<template>` DOM nodes)
 * while maintaining clean Markdown/JS fallback methods for `📤 Export MD`.
 */

class NodeShellsDocs {
  static _hydrated = false;

  static PAGE_FILES = [
    'overview',
    'geometry',
    'materials',
    'cinema',
    'future'
  ];

  static async hydrateHtmlTemplates() {
    if (NodeShellsDocs._hydrated) return true;
    globalThis._DocumentReaderHtmlCache = globalThis._DocumentReaderHtmlCache || {};

    const spaProj = globalThis._lunoSpaHostContext?.activeProject || null;
    const baseCandidates = spaProj
      ? [`../${spaProj}/docs/`, './docs/', '/NodeShells/docs/']
      : ['./docs/', '../NodeShells/docs/', '/NodeShells/docs/'];

    for (const pageId of NodeShellsDocs.PAGE_FILES) {
      let html = null;
      for (const base of baseCandidates) {
        try {
          const res = await fetch(`${base}${pageId}.html`, { cache: 'no-cache' });
          if (res && res.ok) {
            html = await res.text();
            break;
          }
        } catch (e) {}
      }
      if (!html) continue;

      let tpl = document.querySelector(`template[data-page="${pageId}"]`);
      if (!tpl) {
        tpl = document.createElement('template');
        tpl.setAttribute('data-page', pageId);
        tpl.innerHTML = html;
        document.body.appendChild(tpl);
      }

      if (tpl.content) {
        tpl.content.querySelectorAll('[data-block], [data-block-id]').forEach((el) => {
          const bid = el.getAttribute('data-block') || el.getAttribute('data-block-id');
          if (bid) {
            globalThis._DocumentReaderHtmlCache[`${pageId}:${bid}`] = el.innerHTML.trim() || el.textContent.trim();
          }
        });
      }
    }

    NodeShellsDocs._hydrated = true;
    return true;
  }

  static getPagesConfig() {
    return [
      { id: 'overview',  title: '0. 📖 Vision & Thesis',       docClass: () => globalThis.NodeShellsDocs },
      { id: 'geometry',  title: '1. 📐 Geometry & SDF Kernel', docClass: () => globalThis.NodeShellsGeometryDocs },
      { id: 'materials', title: '2. 🧪 Materials, Ribs & STEM', docClass: () => globalThis.NodeShellsMaterialsDocs },
      { id: 'cinema',    title: '3. 🎬 Glass, Video & Media',  docClass: () => globalThis.NodeShellsCinemaDocs },
      { id: 'future',    title: '4. 🤖 Sag & Future Machine',  docClass: () => globalThis.NodeShellsFutureDocs }
    ];
  }

  static getMeta() {
    return {
      kicker: 'NodeShells • Invention & Living CAD Dossier',
      title: '🧪 0. Vision, Biological Tolerance & Hybrid CAD',
      subtitle: 'Arbitrary-angle wood space frames joined by thin 90%-air 3D-printed Form-Shells, injected epoxy/plaster/concrete, and human-geometry + LLM-code co-design.'
    };
  }

  static manifest() {
    return [
      {
        section: 'core_thesis',
        partLabel: 'Chapter 0 • Core Invention',
        title: 'Separating Alignment Geometry from Structural Core',
        blocks: [
          { id: 'p_thesis', type: 'p' },
          { id: 'p_overview_svg', type: 'p' },
          { id: 'embed_hero_morph', type: 'component', component: 'NodeShellsDocEmbedComponent', options: { preset: 'hero-morph' } }
        ]
      },
      {
        section: 'tolerance_and_cad',
        partLabel: 'Chapter 0 • Philosophy & Hybrid CAD',
        title: 'Biological Tolerance & Luno Hybrid Workflow',
        blocks: [
          { id: 'p_tolerance', type: 'p' },
          { id: 'sidebar_hybrid_cad', type: 'sidebar', kicker: 'AccuDraw / SmartLine × Luno', title: 'Human at the Geometry Layer · LLM at the Code Layer' }
        ]
      }
    ];
  }

  static p_thesis() {
    return [
      '**NodeShells** is a fabrication and 3D CAD system for building arbitrary, non-rectilinear space frames using off-the-shelf dimensional lumber, thin-walled 3D-printed Form-Shells, and injected structural resin or mineral filler.',
      'The 3D-printed shell is 90% air—acting as a fast-printing 1-, 2-, or 3-piece snap-together alignment jig and stay-in-place mold while injected epoxy, plaster, or concrete carries the structural load.'
    ];
  }

  static p_overview_svg() {
    return ['[Concentric Node Architecture Diagram — view in HTML Docs]'];
  }

  static p_tolerance() {
    return [
      'Like biological systems, NodeShells replaces rigid aerospace machining tolerances with **biological tolerance**: the 1–3 mm epoxy jacket absorbs rough saw cuts, warped boards, and seasonal movement.',
      'Every port on a hub independently adapts to **mixed lumber profiles** (from slender lath up to heavy 2x2 beams), scaling sleeve length and epoxy thickness only where needed.'
    ];
  }

  static sidebar_hybrid_cad() {
    return [
      '• **Human (Geometry Layer):** Builds on Rob Brown\'s *AccuDraw* & *SmartLine* drafting heritage to control spatial intent, aesthetics, and proportions.\n' +
      '• **LLM (Code Layer):** Synthesizes half-space Voronoi cutting, sparse Surface Nets SDF wrapping, manifold repair, and GPU shaders inside Luno.'
    ];
  }
}

class NodeShellsGeometryDocs {
  static getMeta() {
    return {
      kicker: 'Chapter 1 • Computational Geometry',
      title: '📐 1. Voronoi Cutting, SDF Shrink-Wrap & Cut Sheets',
      subtitle: 'How implicit Signed Distance Fields and convex half-space clipping solve N-way non-orthogonal junctions cleanly where traditional B-spline UV patches break.'
    };
  }

  static manifest() {
    return [
      {
        section: 'nway_surfacing',
        partLabel: 'Chapter 1 • Surface Topology',
        title: 'Why N-Way Nodes Need SDFs Instead of B-Spline UV Patches',
        blocks: [
          { id: 'p_nway_problem', type: 'p' },
          { id: 'embed_spaceframe_lab', type: 'component', component: 'NodeShellsDocEmbedComponent', options: { preset: 'spaceframe-cutaway' } }
        ]
      },
      {
        section: 'pipeline_modules',
        partLabel: 'Chapter 1 • CAD & CAM Pipeline',
        title: 'Exact Polyhedron Cutting, Manifold STL & 1:1 Paper Templates',
        blocks: [
          { id: 'p_cutter_pipeline', type: 'p' },
          { id: 'p_shell_pipeline', type: 'p' },
          { id: 'sidebar_kernel_map', type: 'sidebar', kicker: 'Verified Kernel Modules', title: 'Pure-Math & Export Architecture' }
        ]
      }
    ];
  }

  static p_nway_problem() {
    return [
      'In classical B-spline/NURBS modeling, rectangular (u, v) surface patches break down into pinched triangular patches at N-sided star intersections.',
      'NodeShells evaluates an implicit SDF blended with Log-Sum-Exp smooth-min, extracts a mesh via block-sparse Surface Nets, and polishes vertices with Taubin smoothing + SDF re-projection.'
    ];
  }

  static p_cutter_pipeline() {
    return [
      '**1. Frame & Overhang Graph (`TrussModel.js`):** Builds orthonormal strut frames and minimum pass-through overhangs.',
      '**2. Planar Voronoi Cutting (`StrutCutter.js`):** Clips exact 3D convex polyhedra with saw-angle constraints, cut budgets, Pass-2 gap tightening, and `bluntSharpTips()`.'
    ];
  }

  static p_shell_pipeline() {
    return [
      '**3. Manifold Form-Shell & Binary STL (`ShellGenerator.js`):** Clips wood socket mouths, offsets inner walls, repairs bow-tie vertices, checks `openEdges === 0`, and exports millimeter STL + matched epoxy volume (`mL`).',
      '**4. 1:1 Wrap-Around Templates (`CutTemplateSheet.js`):** Unfolds all 4 faces of every clipped strut into printable millimeter `.svg` saw strips with a 50 mm scale check bar.'
    ];
  }

  static sidebar_kernel_map() {
    return [
      '• `TrussModel.js` — Graph, profiles, spherical angles\n' +
      '• `StrutCutter.js` — Half-space clipping & bluntSharpTips\n' +
      '• `ShellGenerator.js` — Sparse Surface Nets, STL & hollow epoxy\n' +
      '• `CutTemplateSheet.js` — 1:1 unfolded SVG saw templates'
    ];
  }
}

class NodeShellsMaterialsDocs {
  static getMeta() {
    return {
      kicker: 'Chapter 2 • Fabrication & Multi-Scale Kits',
      title: '🧪 2. 90%-Air Ribbed Shells, Sawdust Epoxy, Concrete & STEM Lego',
      subtitle: 'From classroom craft sticks and Plaster of Paris to sawdust-thickened epoxy furniture and concrete-cored outdoor structures.'
    };
  }

  static manifest() {
    return [
      {
        section: 'snap_shells_and_matrix',
        partLabel: 'Chapter 2 • Structural Strategy',
        title: '1/2/3-Part Snap Shells & Multi-Scale Core Matrix',
        blocks: [
          { id: 'p_separation', type: 'p' },
          { id: 'p_matrix_scale', type: 'p' },
          { id: 'p_materials_svg', type: 'p' }
        ]
      },
      {
        section: 'clamshell_photobooth',
        partLabel: 'Chapter 2 • Open Clamshell Studio',
        title: 'Open Clamshell Halves (With & Without Sticks) + Channel Photo Export',
        blocks: [
          { id: 'p_clamshell_intro', type: 'p' },
          { id: 'embed_clamshell_photo', type: 'component', component: 'NodeShellsClamshellPhotoComponent' }
        ]
      },
      {
        section: 'ribs_and_lego',
        partLabel: 'Chapter 2 • Internal Channels & Hybrids',
        title: 'Internal Flow Ribs, Finger-Joint Shear Keys & Lego Adapters',
        blocks: [
          { id: 'p_ribs_fingers', type: 'p' },
          { id: 'sidebar_lego_hybrid', type: 'sidebar', kicker: 'STEM & Rapid Robotics', title: 'Breaking Lego Free from the 90° Grid' }
        ]
      }
    ];
  }
  static p_separation() {
    return [
      'Each 3D-printed shell is thin-walled and 90% air—exported as 1, 2, or 3 snap-together halves that hold boards loosely in alignment while the injected structural core cures.'
    ];
  }

  static p_matrix_scale() {
    return [
      '• **STEM / Kids:** Craft sticks or balsa + **Plaster of Paris** (non-toxic, fast-setting, cheap).\n' +
      '• **Furniture / Shop:** Dimensional lumber + **epoxy thickened with harvested sawdust**.\n' +
      '• **Outdoor / Large Span:** Heavy timber or tubing + **grout / concrete**.'
    ];
  }

  static p_materials_svg() {
    return ['[Internal Rib Flow Channels & Off-Grid Lego Adapter Diagram — view in HTML Docs]'];
  }

  static p_ribs_fingers() {
    return [
      '**Internal Ribs & Channels:** Standoff ribs inside the hollow shell grip wood lightly while channeling liquid epoxy/plaster around the joint to upper air-bleed pinholes.',
      '**Grooved / Finger-Joint Cuts:** Simple saw kerfs or finger grooves with 1–2 mm gaps create mechanical shear keys so failure occurs in the strut, not the hub.'
    ];
  }

  static sidebar_lego_hybrid() {
    return [
      '• Print a Lego stud or Technic axle socket on any hub port and back it with injected plaster or epoxy for zero-play rigidity while linking arbitrary 3D stick angles straight to Lego motors and gears.'
    ];
  }

  static p_clamshell_intro() {
    return [
      '**Open Clamshell Studio Generator:** View both clamshell halves lying open side-by-side (empty or with mitered/finger-jointed sticks seated inside) and download a clean 1600×900 studio PNG ready for AI image-generator liquid-channel simulation.'
    ];
  }
}

class NodeShellsCinemaDocs {
  static getMeta() {
    return {
      kicker: 'Chapter 3 • Optics, Cinema & Media Hub',
      title: '🎬 3. Ray-Traced Glass Epoxy, Finger Joints & Media Showcase',
      subtitle: 'Physical transmission crystal/smoky glass epoxy over finger-jointed timber, Morph Studio WebP/WebM reels, and live Stage capture.'
    };
  }

  static manifest() {
    return [
      {
        section: 'cinema_optics',
        partLabel: 'Chapter 3 • Visual Design & Optics',
        title: 'Clear & Smoky Glass Epoxy Over Finger-Jointed Timber',
        blocks: [
          { id: 'p_visual_story', type: 'p' },
          { id: 'p_glass_raytrace', type: 'p' },
          { id: 'embed_glass_finger_lab', type: 'component', component: 'NodeShellsDocEmbedComponent', options: { preset: 'glass-finger' } }
        ]
      },
      {
        section: 'media_showcase',
        partLabel: 'Chapter 3 • Live Showcase Deck',
        title: 'Cinema Studio Reels, Stage Snapshot & Video Drop',
        blocks: [
          { id: 'sidebar_media_guide', type: 'sidebar', kicker: 'Interactive Media Hub', title: 'Playing Cached Morph Reels, Local Videos & YouTube' },
          { id: 'embed_media_hub', type: 'component', component: 'NodeShellsMediaComponent' }
        ]
      }
    ];
  }

  static p_visual_story() {
    return [
      '`WoodMaterial3D.js`, `CinemaFX.js`, `DemoDirector.js`, and `MorphCaptureStudio.js` showcase the invention with continuous 3D wood grain, Venice Sunset HDR reflections, and multi-chapter WebP/WebM video export.'
    ];
  }

  static p_glass_raytrace() {
    return [
      'With interlocking finger-joint wood cuts carrying primary load, the outer shell and epoxy jacket can be razor-thin—creating **clear or dark smoky glass-epoxy hubs** rendered via Three.js `transmission` (IOR ~1.52) and progressive GPU path tracing (`three-gpu-pathtracer`).'
    ];
  }

  static sidebar_media_guide() {
    return [
      '• Auto-plays chapters cached by Morph Studio in IndexedDB (`NodeShellsCinemaDB`).\n' +
      '• Snap a live 3D Stage still or drag-and-drop any `.webm`, `.mp4`, `.png`, or YouTube link.'
    ];
  }
}

class NodeShellsFutureDocs {
  static getMeta() {
    return {
      kicker: 'Chapter 4 • Self-Bootstrapping Roadmap',
      title: '🤖 4. Gravity Pre-Camber, Project 1 Saw Machine & Bespoke AI Robotics',
      subtitle: 'Designing for gravity sag before curing, building the automated saw/drill/feeder machine out of NodeShells, and iterating bespoke task robots with AI.'
    };
  }

  static manifest() {
    return [
      {
        section: 'status_and_handoff',
        partLabel: 'Chapter 4 • Current State & Handoff',
        title: 'Where We Are & Next-Thread Roadmap',
        blocks: [
          { id: 'p_status_handoff', type: 'p' }
        ]
      },
      {
        section: 'gravity_and_machine',
        partLabel: 'Chapter 4 • Physical Systems',
        title: 'Gravity-Compensated Pre-Camber & Project 1 (Automated Saw/Feeder)',
        blocks: [
          { id: 'p_gravity_sag', type: 'p' },
          { id: 'p_future_svg', type: 'p' },
          { id: 'p_project_one', type: 'p' },
          { id: 'p_bespoke_robots', type: 'p' },
          { id: 'sidebar_roadmap_cleanup', type: 'sidebar', kicker: 'Next Passes', title: 'Engineering & Feature Roadmap' }
        ]
      }
    ];
  }
  static p_gravity_sag() {
    return [
      '**Designing for Sag:** Instead of shoring up large roofs during curing, simulate dead-load deflection and calibrated shell-rib compliance so the unloaded frame assembles slightly taller and settles under gravity into exact target geometry before the epoxy cures.'
    ];
  }

  static p_future_svg() {
    return ['[Gravity Pre-Camber & Project 1 Saw/Drill Machine Diagram — view in HTML Docs]'];
  }

  static p_project_one() {
    return [
      '**Project 1 — Automated Saw, Kerf-Groover, Drill & Feeder:** A self-bootstrapping machine framed with NodeShells joints that feeds stock lumber, cuts compound miters + perimeter kerfs/finger grooves, drills accurate mounting holes for actuators/bearings/pulleys/springs/cables, harvests sawdust, and labels strut IDs.'
    ];
  }

  static p_bespoke_robots() {
    return [
      '**Bespoke Task Machines vs. Humanoids:** Businesses can iterate rigid, vision-compensated custom machines in hours using AI feedback, salvaging untouched timber struts from old epoxy hubs into the next revision.'
    ];
  }

  static sidebar_roadmap_cleanup() {
    return [
      '• **1.** Consolidate shared cinema staging between `DemoDirector.js` and `MorphCaptureStudio.js`.\n' +
      '• **2.** Add internal flow ribs, bleed vents & 2-piece snap-shell parting lines in `ShellGenerator.js`.\n' +
      '• **3.** Add post-Voronoi finger-tooth wood ends + `three-gpu-pathtracer` clear glass mode.\n' +
      '• **4.** Wire `AccuDrawKit` spatial sketching and automated `RUN: APP` manifold verification.'
    ];
  }

  static p_status_handoff() {
      return [
        '**What We Are Building:** A hybrid human-geometry + LLM-code CAD and fabrication system for building arbitrary 3D structures and bespoke machines using straight/grooved dimensional lumber, thin 90%-air snap-together 3D-printed Form-Shells, and injected epoxy/sawdust, plaster, or concrete.',
        '**Verified Working State:** Pure-math cutting & Surface Nets STL kernel (`TrussModel`, `StrutCutter`, `ShellGenerator`, `CutTemplateSheet`), 5-chapter Living Docs with SVG diagrams, embedded joint-centered 3D labs, Open Clamshell Photobooth, `⛶ Expand` modal dialogs, and unified 6-chapter continuous **`🎥 Cinema Movie Maker`** + synced **`🎬 Live Demo`** (`ch0` Catenary Arch sweeping under-arch flight + 78mm big spheres true SDF morph → `ch1` seamless Arch hero joint with 3D angle swings, 180° board rotation, thickness/roundness morph, clearish Honey-Amber Glass over live flat miter cuts, Smoky & Blue-Amber finger-joints → `ch2` zero-overlap board swap + rotating top-down 68mm saw with pure downward ballistic off-cuts → `ch4` photoreal clamshell & wood slide-in with zero centerlines + side-profile epoxy wrap camera + clean flush-port gun retract → `ch5` oblique traveling translucent glass cross-section plane with true solid 3-material caps for shell wall, golden epoxy & walnut wood grain → `ch6` continuous pull-back to full Arch, glide to Twisted Helical Tree with evenly spiraled clear Honey-Amber hubs, and close-up hover/linger on one high-res clear hub).',
        '**Open Next-Thread Targets:** (1) Internal standoff ribs, epoxy flow channels, bleed vents & 2-piece clamshell parting lines in `ShellGenerator.js`; (2) `three-gpu-pathtracer` clear/smoky/amber glass render toggle in `MorphCaptureStudio.js`; (3) Gravity-sag pre-cambering & Project 1 Automated Saw/Drill/Feeder machine + `AccuDrawKit` sketching; (4) Deduplicating shared cinema staging between `DemoDirector.js` and `MorphCaptureStudio.js`.'
      ];
    }
}

globalThis.NodeShellsDocs = NodeShellsDocs;
globalThis.NodeShellsGeometryDocs = NodeShellsGeometryDocs;
globalThis.NodeShellsMaterialsDocs = NodeShellsMaterialsDocs;
globalThis.NodeShellsCinemaDocs = NodeShellsCinemaDocs;
globalThis.NodeShellsFutureDocs = NodeShellsFutureDocs;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = NodeShellsDocs;
}