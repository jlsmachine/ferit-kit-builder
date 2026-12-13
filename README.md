# FERIT Tools — 3D Viewer & Modular Kit Builder

An interactive WebGL 3D product configurator, Bill of Materials (BOM) builder, and custom CNC **Shadow Foam** case layout planner built for **FERIT Tools** modular inspection, pyrotechnic maintenance, and field mounting kits.

## Features

### 3D Kit Configurator
- **RECON Line** — Ready-to-go `SR` (36"), `XR` (72"), and `XR2` (108" dual-head) configurations with modular `FT-HD195BK` 18" handle sections, McMaster `90978A200` wire-retainer clips, fixed 6" stainless Clearing Mirror Assembly, and toggleable LED illumination beam preview.
- **PYRO Line** — Interchangeable non-sparking mortar bore cleaning brush, brass mortar tamper, illuminated mortar mirror, and real-CAD **PYRO ALIGN V2** mortar rack spacing gauge (plus an **Include all 4 PYRO working heads** toggle that stages unmounted heads on the 3D kitting mat).
- **SIGNAL Line** — Collapsible 3-stance tripod mast with dual LED flood crossbar, 360° perimeter beacon, or instrument/camera sensor plate.
- **Extra Individual Items** — Add standalone handles, retaining clips, working heads, end caps, or PYRO ALIGN gauges staged alongside the main kit in 3D and included in the live BOM.
- **Local 3D CAD Viewer (`CAD Import` tab)** — Upload or drag-and-drop local `.glb`, `.gltf`, `.stl`, or `.obj` files directly onto the canvas for 100% client-side 3D inspection, bounding-box measurement, material preview, and coupler fit checks.
- **Interactive Viewport Controls** — Orbit/zoom, preset camera angles (`Isometric`, `Side profile`, `Head detail`, `Coupler pin`), double-click top-down snap, `0–100%` **Exploded view** slider, and automatic 360° showroom rotation after 5 seconds of inactivity.

### Pelican 1510 & 70 mm Shadow Foam Auto-Packer
- **True 2-Layer Shadow Foam (`SFS-120/60/70Y`)** — Sizes two stacked `70 mm` (`2.76"`) black-over-yellow PE trays (`140 mm / 5.51"`) inside the `19.75" × 11.00" × 5.79"` Pelican 1510 interior, respecting internal rear/front corner wheel wells.
- **1:1 Tool-Shaped Contours** — Cuts contoured pockets (`+1/16"` clearance per side, `2 × 1/2"` finger grabs on handles and tool heads, `>= 0.625"` ribs, `>= 0.375"` surviving foam web) including:
  - Detached **PYRO ALIGN V2** Large & Small End body contours + a dedicated stacked **6" Align Rings** pocket with a solid full-height circular center foam post.
  - **Clearing Mirror Assembly** orientation controls (`Vertical` pass-through across L1+L2, or flat single-layer `Mirror up` with a 2-depth stepped support shelf / `Mirror down`, plus 90° CW/CCW rotation).
- **Pelican 1510 Lid Handle Rack Insert** — Mounts up to `4× FT-HD195BK` handles inside the lid and automatically keeps vertical 6" Clearing Heads inside the rear MOLLE clearance zone so the closed lid clears mounted handles.
- **Space-Maximizing Multi-Layout Optimizer** — Automatically evaluates multi-orientation flips/rotations, head-to-tail interlocking, and Layer 1/Layer 2 offloading to maximize single-case utilization before flagging overflow for a **2nd Pelican 1510 Protector Case**.
- **Per-Part & Per-Layer Controls** — Assign any individual part to `Auto`, `Lid`, `L1`, `L2`, or `Omit` (keeps omitted parts on the order BOM), toggle per-layer **Tray lift hand holds** (`Off`, `Left & Right`, `Front & Rear`), toggle 3D case shell visibility (`Case: Shown / Hidden`), and export **1:1 CNC foam SVGs** (`Shadow foam`, `Solid charcoal`, or `CNC blueprint`).

## Tech Stack

- **TypeScript 5.9** + **Vite 8**
- **Three.js 0.184** (`OrbitControls`, `GLTFLoader`, `STLLoader`, `OBJLoader`, `ExtrudeGeometry`)

## Project Structure

```text
ferit-kit-builder/
├── index.html                  # App shell, configurator panels, 2D foam & BOM views
├── public/
│   └── models/                 # Converted 3D CAD assets (.glb)
│       ├── FT-HD195BK.glb              # 18" modular handle (19.5" OA)
│       ├── FT-Clearing-Head.glb        # Clearing Head + 6" mirror + Streamlight
│       ├── FERIT-Align-V2.glb          # PYRO ALIGN V2 Large/Small ends + 6" rings
│       ├── Pelican-1510.glb            # Pelican 1510 Protector Case (base + hinged lid)
│       └── Pelican-1510-Lid-Insert.glb # 4-handle MOLLE lid rack insert
└── src/
    ├── catalog.ts              # Product definitions, pricing, weights, and BOM builder
    ├── casePacker.ts           # Pelican 1510 foam auto-packer, contours & 1:1 SVG export
    ├── scene.ts                # Three.js 3D viewer, CAD assembly, open-case foam & explode
    ├── main.ts                 # UI state management, controls & quote/CSV/SVG export
    └── styles.css              # Industrial dark/chartreuse UI styling
```

## Getting Started

### Prerequisites
- **Node.js** 20+ and **npm**

### Install & Run Locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173/` (or the local URL printed by Vite).

### Production Build & Preview

```bash
npm run build
npm run preview
```

`npm run build` runs TypeScript type-checking (`tsc`) and outputs a static bundle to `dist/` with relative asset paths (`base: './'`).
