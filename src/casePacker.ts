import { KitState, ProductLineId, PyroHeadId, SignalMountId } from './catalog';

export const SHADOW_FOAM_70MM = {
  name: 'Shadow Foam Large Sheet — Yellow / 70mm',
  sku: 'SFS-120/60/70Y',
  sheetWmm: 1200,
  sheetDmm: 600,
  thicknessMm: 70,
  thicknessIn: 2.756, // 70 mm = 2.756"
  topSkinMm: 10, // ~10 mm black PE top face over 60 mm multi-layer peelable yellow core
  traysPerSheet: 4, // 2×2 nesting of 501.7 × 279.4 mm Pelican 1510 inserts per 1200×600 mm sheet
  twoLayerStackMm: 140, // 2 × 70 mm = 140 mm (5.51") inside 147 mm (5.79") Pelican 1510 base
  twoLayerStackIn: 5.512,
};

export const PELICAN_1510 = {
  sku: '1510-000-110',
  exteriorW: 22.0,
  exteriorD: 13.81,
  exteriorH: 9.0,
  interiorW: 19.75, // inches (X: 0 = wheel end, 19.75 = non-wheel end)
  interiorD: 11.0, // inches (Y: 0 = back/hinge, 11.00 = front/latches)
  baseDepth: 5.79, // inches (147 mm) -> fits 2× 70 mm (140 mm / 5.51") Shadow Foam trays cleanly
  lidDepth: 1.79,
  endBumperIn: 0.125, // 1/8" glued PE bumper pad at each +/-X rigid case wall for 19.50" handles
  minRibIn: 0.625, // 5/8" rib between pockets -> guarantees >= 0.375" (3/8") surviving foam behind 0.25" finger grabs
  minSurvivingWallIn: 0.375, // Minimum surviving LDPE/Shadow Foam web behind finger scoops
  // Real Pelican 1510 internal molded wheel wells at the -X (left) corners, rising 2.50" from case floor
  wheelWells: [
    { x: 0, y: 0, w: 2.55, d: 2.45, heightIn: 2.5, label: 'Wheel well (rear-left)' },
    { x: 0, y: 11.0 - 2.45, w: 2.55, d: 2.45, heightIn: 2.5, label: 'Wheel well (front-left)' },
  ],
  maxLayers: 2,
};

export type FoamLayoutMode = 'quick-grab' | 'stacked';

export type PartPlacement = 'auto' | 'lid' | 'layer1' | 'layer2' | 'omit';
export type FoamPlacementOverrides = Record<string, PartPlacement>;

export type HandHoldMode = 'none' | 'sides' | 'front-back';
export type LayerHandHoldConfig = Record<number, HandHoldMode>;

export type ClearingHeadPosture = 'vertical' | 'mirror-up' | 'mirror-down';

export interface ClearingHeadOrientation {
  /** Clockwise top-down rotation in the foam tray (0 = default, 90 = CW, 180 = flipped, 270 = CCW) */
  rotDeg: 0 | 90 | 180 | 270;
  /** vertical = default 6" standing on edge (L1+L2); mirror-up / mirror-down = laying flat in 1 layer (1.62" thick) */
  posture: ClearingHeadPosture;
}
export type HeadOrientationOverrides = Record<string, ClearingHeadOrientation>;

export interface OrderPackItem {
  partKey: string;
  type: PackPartType;
  sku: string;
  label: string;
  shortLabel: string;
  qty: number;
  deepZone: boolean;
  canUseLid: boolean;
  canUseLayer2: boolean;
  override: PartPlacement;
  orientation?: ClearingHeadOrientation;
  resolved: 'lid' | 'layer1' | 'layer2' | 'case2-layer1' | 'case2-layer2' | 'omitted' | 'overflow';
}

export type PackPartType =
  | 'handle'
  | 'pinWell'
  | 'clearingHead'
  | 'endCap'
  | 'pyroBrush'
  | 'pyroTamper'
  | 'pyroAlignLarge'
  | 'pyroAlignSmall'
  | 'pyroAlignRing'
  | 'tripodBase'
  | 'signalFlood'
  | 'signalBeacon'
  | 'signalSensor';

export type ContourShapeKind =
  | 'handleStepped'
  | 'clearingL'
  | 'clearingFlat'
  | 'tamperT'
  | 'brushStepped'
  | 'alignLarge'
  | 'alignSmall'
  | 'alignRing'
  | 'roundedRect';

export interface PackPartSpec {
  type: PackPartType;
  sku: string;
  label: string;
  shortLabel: string;
  /** Bounding width of contoured cutout (exact part outline + 1/16" per side) */
  w: number;
  /** Bounding depth of contoured cutout (exact part outline + 1/16" per side) */
  d: number;
  /** Required CNC pocket depth (inches) */
  pocketDepth: number;
  /** True if pocket extends deeper than the upper 3.2" zone (must stay clear of Pelican 1510 wheel wells!) */
  deepZone: boolean;
  /** True if this pocket holds multiple stacked items (e.g. 2x stacked handles or N clips in shared well) */
  stackCount: number;
  contour: ContourShapeKind;
  fingerNotch: 'top-bottom' | 'sides' | 'none';
  allowRotate: boolean;
  partKeys?: string[];
  lockedLayer?: 0 | 1;
  rotDeg?: 0 | 90 | 180 | 270;
  flipY?: boolean;
  posture?: ClearingHeadPosture;
  /** True when the user has not manually locked this Clearing Head's rotation, allowing 0°/180° interlocking */
  autoOrientAllowed?: boolean;
}

export interface PocketStepShelf {
  /** Shallow support shelf depth below top of foam (inches, e.g. 0.29" for flat mirror plate) */
  shelfDepthIn: number;
  /** Deeper recessed pocket depth below top of foam (inches, e.g. 1.70" for machined Clearing Head + Streamlight) */
  deepDepthIn: number;
  /** 2D polygon (Pelican interior inches) of the deeper sub-pocket (shown as step-cut in 2D CNC SVG) */
  deepPolygon: Array<[number, number]>;
  /** 2D polygon (Pelican interior inches) of the raised shallow support shelf (extruded inside 3D pocket) */
  shelfPolygon: Array<[number, number]>;
}

export interface PackedPocket {
  id: string;
  type: PackPartType;
  sku: string;
  label: string;
  shortLabel: string;
  layer: number; // 0 = Upper Tray (above wheel wells), 1 = Lower Tray (notched for wheel wells)
  x: number;
  y: number;
  w: number;
  d: number;
  rotated: boolean;
  rotDeg?: 0 | 90 | 180 | 270;
  flipY?: boolean;
  posture?: ClearingHeadPosture;
  pocketDepth: number;
  deepZone: boolean;
  stackCount: number;
  contour: ContourShapeKind;
  fingerNotch: 'top-bottom' | 'sides' | 'none';
  /** Normalized position (0..1) along the notched edge for 2 opposing 1/2" half-circle finger grabs */
  notchPos: number;
  /** Radius of half-circle finger grabs in inches (0.25" = 1/2" diameter half-circle) */
  notchRadius: number;
  /** True if this cutout is a pass-through receiving slot from a deep part in the layer above */
  isPassThrough?: boolean;
  /** Optional 2-depth stepped foam shelf (e.g. Flat Mirror Up: shallow 0.29" mirror shelf + deep 1.70" head well) */
  stepShelf?: PocketStepShelf;
  /** Optional solid full-height center foam island inside a hollow pocket (e.g. 6" Align Ring center post) */
  islandPolygon?: Array<[number, number]>;
  partKeys?: string[];
  /** Ordered 2D polygon points in Pelican 1510 interior inches (SVG Y-down clockwise) */
  polygon: Array<[number, number]>;
}

export interface FoamSafetyAudit {
  minRibIn: number;
  minBehindNotchIn: number;
  wheelWellsClear: boolean;
  handlesUseEndBumpers: boolean;
  status: 'pass' | 'tight' | 'warn';
  summaryText: string;
}

export interface FoamLayerPlan {
  layerIndex: number;
  title: string;
  foamThicknessIn: number;
  pockets: PackedPocket[];
  utilizationPct: number;
  hasWheelWellNotches: boolean;
  handHolds: HandHoldMode;
  /** Clockwise 2D outer tray perimeter polygon in Pelican 1510 interior inches (includes wheel-well notches & hand holds) */
  outerPolygon: Array<[number, number]>;
}

export interface CaseFoamPlan {
  caseIndex: number; // 0 = Case 1, 1 = Case 2
  title: string;
  layers: FoamLayerPlan[];
  lidInsertEnabled: boolean;
  lidHandlesCount: number;
  packedParts: number;
}

export interface CasePackPlan {
  layoutMode: FoamLayoutMode;
  cases: CaseFoamPlan[];
  layers: FoamLayerPlan[];
  overflow: PackPartSpec[];
  overflowPartCount: number;
  case1OverflowCount: number;
  omittedPartCount: number;
  lidInsertEnabled: boolean;
  lidHandlesCount: number;
  secondCaseEnabled: boolean;
  orderItems: OrderPackItem[];
  totalParts: number;
  packedParts: number;
  overallUtilizationPct: number;
  fitsSingleCase: boolean;
  fitsConfiguredCases: boolean;
  safety: FoamSafetyAudit;
}

// Exact physical part outline + 1/16" (0.0625") clearance on each side (+0.125" total W & D)
const CLEARANCE = 0.125;
export const FINGER_NOTCH_RADIUS = 0.25; // 1/2" (0.500") diameter half-circle finger grab

function makeHandleSpec(
  stackedQty: number,
  partKeys?: string[],
  lockedLayer?: 0 | 1
): PackPartSpec {
  return {
    type: 'handle',
    sku: 'FT-HD195BK',
    label:
      stackedQty > 1
        ? `${stackedQty}× 18" Modular Handles (Stacked w/ Divider Pad)`
        : '18" Modular Handle (19.5" OA)',
    shortLabel: stackedQty > 1 ? `${stackedQty}× FT-HD195BK` : 'FT-HD195BK',
    // 19.50" handle sits between 1/8" end bumper pads glued to the rigid 19.75" Pelican walls
    w: 19.5,
    d: 1.25 + CLEARANCE, // 1.375"
    pocketDepth: stackedQty > 1 ? 2.55 : 1.35, // 2× 1.25" handles fit inside 70 mm (2.76") Shadow Foam w/ 5 mm base layer
    deepZone: false,
    stackCount: stackedQty,
    contour: 'handleStepped',
    fingerNotch: 'top-bottom',
    allowRotate: false,
    partKeys,
    lockedLayer,
  };
}

function makePinWellSpec(pinCount: number): PackPartSpec {
  // Single shared finger-accessible accessory well sized dynamically to hold all clips cleanly
  // Kept <= 1.75" deep so it drops right into the open center bay alongside the Clearing Head & End Cap!
  const cols = Math.min(5, Math.max(2, Math.ceil(pinCount / 2)));
  const w = Math.min(5.6, Math.max(2.6, cols * 1.15 + 0.55));
  const d = 1.72;
  return {
    type: 'pinWell',
    sku: 'FR-PIN-90978',
    label: `Shared Clip Well (${pinCount}× McMaster 90978A200)`,
    shortLabel: `${pinCount}× 90978A200 Well`,
    w: Math.round(w * 100) / 100,
    d,
    pocketDepth: 1.2,
    deepZone: false,
    stackCount: pinCount,
    contour: 'roundedRect',
    fingerNotch: 'none',
    allowRotate: true,
  };
}

const BASE_SPECS: Record<Exclude<PackPartType, 'handle' | 'pinWell'>, PackPartSpec> = {
  clearingHead: {
    type: 'clearingHead',
    sku: 'FR-HD-CLEAR',
    label: 'Clearing Mirror Assembly (Vertical Through-Cut L-Slot)',
    shortLabel: 'Clearing Head',
    w: 7.288 + CLEARANCE, // 7.413" (6" vertical mirror + upper Clearing Head/Streamlight rotated 90deg in-plane!)
    d: 1.637 + CLEARANCE, // 1.762" (exact 1.637" depth + 1/16" each side)
    pocketDepth: 5.51, // Spans full 2× 70 mm (140 mm / 5.51") Shadow Foam stack (6.00" tall mirror, flush w/ Pelican base/lid foam)
    deepZone: true, // Full-depth vertical slot MUST stay clear of Pelican 1510 wheel wells & punch through Layer 2!
    stackCount: 1,
    contour: 'clearingL',
    fingerNotch: 'top-bottom',
    allowRotate: false,
  },
  endCap: {
    type: 'endCap',
    sku: 'FR-CAP-TETH',
    label: 'End Cap & Coiled Wrist Tether',
    shortLabel: 'End Cap',
    w: 3.15 + CLEARANCE, // 3.275"
    d: 1.45 + CLEARANCE, // 1.575"
    pocketDepth: 1.35,
    deepZone: false,
    stackCount: 1,
    contour: 'roundedRect',
    fingerNotch: 'none',
    allowRotate: true,
  },
  pyroBrush: {
    type: 'pyroBrush',
    sku: 'FP-HD-BRUSH',
    label: 'Mortar Bore Brush',
    shortLabel: 'Bore Brush',
    w: 7.5 + CLEARANCE,
    d: 2.125 + CLEARANCE,
    pocketDepth: 2.1,
    deepZone: false,
    stackCount: 1,
    contour: 'brushStepped',
    fingerNotch: 'top-bottom',
    allowRotate: true,
  },
  pyroTamper: {
    type: 'pyroTamper',
    sku: 'FP-HD-TAMP',
    label: 'Brass Mortar Tamper',
    shortLabel: 'Brass Tamper',
    w: 5.0 + CLEARANCE,
    d: 2.25 + CLEARANCE,
    pocketDepth: 2.15,
    deepZone: false,
    stackCount: 1,
    contour: 'tamperT',
    fingerNotch: 'top-bottom',
    allowRotate: true,
  },
  pyroAlignLarge: {
    type: 'pyroAlignLarge',
    sku: 'FP-HD-ALIGN-L',
    label: 'PYRO ALIGN V2 Large End (Body)',
    shortLabel: 'Align Large',
    // Real FERIT_Align_V2.step Large End body (6" ring detached): 14.940" x 3.929" x 1.482" + 1/16" clearance per side
    w: 14.94 + CLEARANCE,
    d: 3.929 + CLEARANCE,
    pocketDepth: 1.56,
    deepZone: false,
    stackCount: 1,
    contour: 'alignLarge',
    fingerNotch: 'top-bottom',
    allowRotate: false,
  },
  pyroAlignSmall: {
    type: 'pyroAlignSmall',
    sku: 'FP-HD-ALIGN-S',
    label: 'PYRO ALIGN V2 Small End (Body)',
    shortLabel: 'Align Small',
    // Real FERIT_Align_V2.step Small End body (6" ring detached): 4.692" x 3.866" x 1.482" + 1/16" clearance per side
    w: 4.692 + CLEARANCE,
    d: 3.866 + CLEARANCE,
    pocketDepth: 1.56,
    deepZone: false,
    stackCount: 1,
    contour: 'alignSmall',
    fingerNotch: 'top-bottom',
    allowRotate: true,
  },
  pyroAlignRing: {
    type: 'pyroAlignRing',
    sku: 'FP-HD-ALIGN-R6',
    label: '6" Align Rings (Stacked w/ Center Island)',
    shortLabel: '2× 6" Align Rings',
    // Real FERIT_Align_V2.step 6" ring rotated 90° CW sideways: 10.737" W x 8.756" true OD (8.731" chord flat) x 0.1875" thick + 1/16" concentric clearance
    w: 10.762 + CLEARANCE,
    d: 8.756 + CLEARANCE,
    pocketDepth: 0.46,
    deepZone: false,
    stackCount: 2,
    contour: 'alignRing',
    fingerNotch: 'top-bottom',
    allowRotate: false,
  },
  tripodBase: {
    type: 'tripodBase',
    sku: 'FS-BASE-TRI',
    label: 'Collapsible Tripod Base',
    shortLabel: 'Tripod Base',
    w: 18.6 + CLEARANCE,
    d: 3.9 + CLEARANCE,
    pocketDepth: 2.6,
    deepZone: false,
    stackCount: 1,
    contour: 'roundedRect',
    fingerNotch: 'top-bottom',
    allowRotate: false,
  },
  signalFlood: {
    type: 'signalFlood',
    sku: 'FS-MT-FLOD',
    label: 'Dual LED Flood Crossbar',
    shortLabel: 'LED Flood',
    w: 11.4 + CLEARANCE,
    d: 3.1 + CLEARANCE,
    pocketDepth: 2.2,
    deepZone: false,
    stackCount: 1,
    contour: 'roundedRect',
    fingerNotch: 'top-bottom',
    allowRotate: false,
  },
  signalBeacon: {
    type: 'signalBeacon',
    sku: 'FS-MT-BEAC',
    label: '360° Perimeter Beacon',
    shortLabel: 'Beacon',
    w: 4.1 + CLEARANCE,
    d: 4.1 + CLEARANCE,
    pocketDepth: 2.5,
    deepZone: false,
    stackCount: 1,
    contour: 'roundedRect',
    fingerNotch: 'sides',
    allowRotate: false,
  },
  signalSensor: {
    type: 'signalSensor',
    sku: 'FS-MT-SENS',
    label: 'Instrument & Camera Plate',
    shortLabel: 'Sensor Plate',
    w: 5.1 + CLEARANCE,
    d: 3.9 + CLEARANCE,
    pocketDepth: 1.6,
    deepZone: false,
    stackCount: 1,
    contour: 'roundedRect',
    fingerNotch: 'sides',
    allowRotate: false,
  },
};

interface CollectedOrderData {
  orderItems: OrderPackItem[];
  lidHandlesCount: number;
  omittedPartCount: number;
  totalIndividualParts: number;
  layer0Specs: PackPartSpec[];
  layer1ForcedSpecs: PackPartSpec[];
  lidPartKeys: Set<string>;
  omittedPartKeys: Set<string>;
}

function collectKitPartSpecs(
  state: KitState,
  layoutMode: FoamLayoutMode,
  overrides: FoamPlacementOverrides = {},
  headOrientations: HeadOrientationOverrides = {}
): CollectedOrderData {
  const line: ProductLineId = state.line === 'cad' ? 'recon' : state.line;
  const lidInsertEnabled = Boolean(state.includeHardCase && state.includeLidInsert);
  let handleTotal = 0;
  let pinTotal = 0;
  let alignRingTotal = 0;
  const otherTypes: Array<Exclude<PackPartType, 'handle' | 'pinWell' | 'pyroAlignRing'>> = [];

  const pushOther = (
    type: Exclude<PackPartType, 'handle' | 'pinWell' | 'pyroAlignRing'>,
    count: number
  ) => {
    for (let i = 0; i < count; i++) {
      otherTypes.push(type);
    }
  };

  if (line === 'recon') {
    const heads = state.dualHead ? 2 : 1;
    handleTotal += state.handleCount;
    pinTotal += state.handleCount + heads;
    pushOther('clearingHead', heads);
    pushOther('endCap', heads);
  } else if (line === 'pyro') {
    handleTotal += state.handleCount;
    pinTotal += state.handleCount + 1;
    const addPyroHead = (h: PyroHeadId) => {
      if (h === 'brush') pushOther('pyroBrush', 1);
      else if (h === 'tamper') pushOther('pyroTamper', 1);
      else if (h === 'mirror') pushOther('clearingHead', 1);
      else {
        pushOther('pyroAlignLarge', 1);
        pushOther('pyroAlignSmall', 1);
        alignRingTotal += 2;
      }
    };
    addPyroHead(state.pyroHead);
    if (state.includeSpareHeads) {
      (['brush', 'tamper', 'mirror', 'align'] as PyroHeadId[])
        .filter((h) => h !== state.pyroHead)
        .forEach(addPyroHead);
    }
    if (state.pyroHead !== 'align') {
      pushOther('endCap', 1);
    }
  } else {
    handleTotal += state.handleCount;
    pinTotal += state.handleCount + 1;
    pushOther('tripodBase', 1);
    const mountMap: Record<
      SignalMountId,
      Exclude<PackPartType, 'handle' | 'pinWell' | 'pyroAlignRing'>
    > = {
      flood: 'signalFlood',
      beacon: 'signalBeacon',
      sensor: 'signalSensor',
    };
    pushOther(mountMap[state.signalMount], 1);
  }

  // Extra individual items
  handleTotal += state.extras.handle || 0;
  pinTotal += state.extras.pin || 0;
  pushOther('clearingHead', state.extras.clearingHead || 0);
  pushOther('endCap', state.extras.endCap || 0);
  pushOther('pyroBrush', state.extras.pyroBrush || 0);
  pushOther('pyroTamper', state.extras.pyroTamper || 0);
  if (state.extras.pyroAlign) {
    pushOther('pyroAlignLarge', state.extras.pyroAlign);
    pushOther('pyroAlignSmall', state.extras.pyroAlign);
    alignRingTotal += state.extras.pyroAlign * 2;
  }

  const totalIndividualParts = handleTotal + pinTotal + otherTypes.length + alignRingTotal;
  const orderItems: OrderPackItem[] = [];
  const omittedPartKeys = new Set<string>();
  const lidPartKeys = new Set<string>();

  // 1) Register individual handles with stable partKeys (handle-1 .. handle-N)
  const lidExplicitHandles: string[] = [];
  const autoHandles: string[] = [];
  const layer1ExplicitHandles: string[] = [];
  const layer2ExplicitHandles: string[] = [];

  for (let i = 1; i <= handleTotal; i++) {
    const partKey = `handle-${i}`;
    let ov: PartPlacement = overrides[partKey] ?? 'auto';
    if (ov === 'lid' && !lidInsertEnabled) ov = 'auto';

    orderItems.push({
      partKey,
      type: 'handle',
      sku: 'FT-HD195BK',
      label: handleTotal > 1 ? `18" Modular Handle #${i}` : '18" Modular Handle',
      shortLabel: `FT-HD195BK #${i}`,
      qty: 1,
      deepZone: false,
      canUseLid: lidInsertEnabled,
      canUseLayer2: true,
      override: ov,
      resolved: 'overflow',
    });

    if (ov === 'omit') {
      omittedPartKeys.add(partKey);
    } else if (ov === 'lid') {
      lidExplicitHandles.push(partKey);
    } else if (ov === 'layer1') {
      layer1ExplicitHandles.push(partKey);
    } else if (ov === 'layer2') {
      layer2ExplicitHandles.push(partKey);
    } else {
      autoHandles.push(partKey);
    }
  }

  // Fill up to 4 Pelican 1510 lid rack slots (explicit 'lid' handles first, then 'auto' handles)
  const remainingAutoHandles: string[] = [];
  if (lidInsertEnabled) {
    for (const k of lidExplicitHandles) {
      if (lidPartKeys.size < 4) lidPartKeys.add(k);
      else layer1ExplicitHandles.push(k);
    }
    for (const k of autoHandles) {
      if (lidPartKeys.size < 4) lidPartKeys.add(k);
      else remainingAutoHandles.push(k);
    }
  } else {
    remainingAutoHandles.push(...autoHandles);
  }

  // Helper to bundle handle keys into 1-deep or 2-deep stacked handle channel specs
  const bundleHandles = (keys: string[], lockedLayer?: 0 | 1): PackPartSpec[] => {
    const out: PackPartSpec[] = [];
    if (layoutMode === 'stacked' && keys.length >= 2) {
      for (let i = 0; i < keys.length; i += 2) {
        const chunk = keys.slice(i, i + 2);
        out.push(makeHandleSpec(chunk.length, chunk, lockedLayer));
      }
    } else {
      for (const k of keys) {
        out.push(makeHandleSpec(1, [k], lockedLayer));
      }
    }
    return out;
  };

  const layer0Specs: PackPartSpec[] = [];
  const layer1ForcedSpecs: PackPartSpec[] = [];

  // Place explicit Layer 1 handles first, then remaining auto handles, and hold explicit Layer 2 handles for Layer 2
  layer0Specs.push(...bundleHandles(layer1ExplicitHandles, 0));
  layer0Specs.push(...bundleHandles(remainingAutoHandles));
  layer1ForcedSpecs.push(...bundleHandles(layer2ExplicitHandles, 1));

  // 2) Register individual non-handle parts with stable partKeys (e.g. clearingHead-1, endCap-1, ...)
  const typeTotals = new Map<string, number>();
  for (const t of otherTypes) {
    typeTotals.set(t, (typeTotals.get(t) ?? 0) + 1);
  }
  const typeSeen = new Map<string, number>();

  for (const t of otherTypes) {
    const idx = (typeSeen.get(t) ?? 0) + 1;
    typeSeen.set(t, idx);
    const totalOfType = typeTotals.get(t) ?? 1;
    const base = BASE_SPECS[t];
    const partKey = `${t}-${idx}`;

    // Optional per-head orientation for Clearing Mirror Assembly:
    // - vertical (default): 6.00" tall standing on edge (L1+L2 pass-through)
    // - mirror-up / mirror-down: laying flat at 1.623" thick -> fits cleanly in 1 single 70 mm layer (L1 OR L2!)
    const orientation: ClearingHeadOrientation | undefined =
      t === 'clearingHead'
        ? headOrientations[partKey] ?? { rotDeg: 0, posture: 'vertical' }
        : undefined;

    const isFlatHead = orientation ? orientation.posture !== 'vertical' : false;
    const isVertRot = orientation ? orientation.rotDeg === 90 || orientation.rotDeg === 270 : false;
    const rawW = isFlatHead ? 7.296 + CLEARANCE : base.w; // 7.421" flat vs 7.413" vertical
    const rawD = isFlatHead ? 6.0 + CLEARANCE : base.d; // 6.125" flat vs 1.762" vertical
    const effectiveDeepZone = isFlatHead ? false : base.deepZone;
    const effectiveDepth = isFlatHead ? 1.7 : base.pocketDepth; // 1.623" flat head fits in 1.70" pocket inside 70 mm (2.76") tray!

    const canUseLayer2 =
      !effectiveDeepZone && effectiveDepth <= SHADOW_FOAM_70MM.thicknessIn + 0.01;
    let ov: PartPlacement = overrides[partKey] ?? 'auto';
    if (ov === 'lid') ov = 'auto';
    if (ov === 'layer2' && !canUseLayer2) ov = 'layer1';

    const niceName =
      totalOfType > 1 ? `${base.shortLabel} #${idx}` : base.shortLabel;

    const hasManualOrient = Boolean(headOrientations[partKey]);
    const orientedSpec: PackPartSpec = orientation
      ? {
          ...base,
          label: isFlatHead
            ? `Clearing Mirror Assembly (Flat · ${orientation.posture === 'mirror-up' ? 'Mirror Up' : 'Mirror Down'})`
            : base.label,
          w: isVertRot ? rawD : rawW,
          d: isVertRot ? rawW : rawD,
          pocketDepth: effectiveDepth,
          deepZone: effectiveDeepZone,
          contour: isFlatHead ? 'clearingFlat' : 'clearingL',
          fingerNotch: isVertRot ? 'sides' : 'top-bottom',
          rotDeg: orientation.rotDeg,
          posture: orientation.posture,
          autoOrientAllowed: !isFlatHead && !hasManualOrient,
          partKeys: [partKey],
        }
      : { ...base, partKeys: [partKey] };

    orderItems.push({
      partKey,
      type: t,
      sku: base.sku,
      label: niceName,
      shortLabel: niceName,
      qty: 1,
      deepZone: effectiveDeepZone,
      canUseLid: false,
      canUseLayer2,
      override: ov,
      orientation,
      resolved: 'overflow',
    });

    if (ov === 'omit') {
      omittedPartKeys.add(partKey);
    } else if (ov === 'layer2') {
      layer1ForcedSpecs.push({ ...orientedSpec, lockedLayer: 1 });
    } else if (ov === 'layer1') {
      layer0Specs.push({ ...orientedSpec, lockedLayer: 0 });
    } else {
      layer0Specs.push(orientedSpec);
    }
  }

  // 2b) Register Stacked 6" Align Rings (all rings stacked together in one deeper contoured pocket w/ center foam island!)
  //     Default 'auto' places the 10.86" x 8.86" stacked ring pocket on Layer 2 (clear of wheel wells) so handles & Align bodies stay on Layer 1.
  if (alignRingTotal > 0) {
    const MAX_RINGS_PER_STACK = 6; // 6 x 0.1875" = 1.125" + 0.085" floor = 1.21" deep inside 70 mm (2.76") Shadow Foam
    const stackCounts: number[] = [];
    let remRings = alignRingTotal;
    while (remRings > 0) {
      const take = Math.min(MAX_RINGS_PER_STACK, remRings);
      stackCounts.push(take);
      remRings -= take;
    }

    stackCounts.forEach((qty, sIdx) => {
      const partKey = `pyroAlignRing-${sIdx + 1}`;
      const baseRing = BASE_SPECS.pyroAlignRing;
      const pocketDepth = Math.min(2.45, Math.round((qty * 0.1875 + 0.085) * 100) / 100);
      const shortLabel = `${qty}× 6" Align Rings`;
      const ringSpec: PackPartSpec = {
        ...baseRing,
        label: `6" Align Rings (${qty}× Stacked w/ Center Foam Island)`,
        shortLabel,
        pocketDepth,
        stackCount: qty,
        partKeys: [partKey],
      };
      let ov: PartPlacement = overrides[partKey] ?? 'auto';
      if (ov === 'lid') ov = 'auto';

      orderItems.push({
        partKey,
        type: 'pyroAlignRing',
        sku: baseRing.sku,
        label: stackCounts.length > 1 ? `6" Align Rings Stack #${sIdx + 1} (${qty}×)` : `6" Align Rings (${qty}× Stacked)`,
        shortLabel,
        qty,
        deepZone: false,
        canUseLid: false,
        canUseLayer2: true,
        override: ov,
        resolved: 'overflow',
      });

      if (ov === 'omit') {
        omittedPartKeys.add(partKey);
      } else if (ov === 'layer1') {
        layer0Specs.push({ ...ringSpec, lockedLayer: 0 });
      } else if (ov === 'layer2') {
        layer1ForcedSpecs.push({ ...ringSpec, lockedLayer: 1 });
      } else {
        // Auto-place on Layer 2 (clear of wheel wells) so full-length handles & Align bodies stay quick-grab on Layer 1!
        layer1ForcedSpecs.push(ringSpec);
      }
    });
  }

  // 3) Register Shared Clip Well (all McMaster 90978A200 clips)
  if (pinTotal > 0) {
    const partKey = 'pinWell-1';
    const pinSpec = makePinWellSpec(pinTotal);
    let ov: PartPlacement = overrides[partKey] ?? 'auto';
    if (ov === 'lid') ov = 'auto';

    orderItems.push({
      partKey,
      type: 'pinWell',
      sku: pinSpec.sku,
      label: `Clip Well (${pinTotal}× 90978A200)`,
      shortLabel: pinSpec.shortLabel,
      qty: pinTotal,
      deepZone: false,
      canUseLid: false,
      canUseLayer2: true,
      override: ov,
      resolved: 'overflow',
    });

    if (ov === 'omit') {
      omittedPartKeys.add(partKey);
    } else if (ov === 'layer2') {
      layer1ForcedSpecs.push({ ...pinSpec, partKeys: [partKey], lockedLayer: 1 });
    } else if (ov === 'layer1') {
      layer0Specs.push({ ...pinSpec, partKeys: [partKey], lockedLayer: 0 });
    } else {
      layer0Specs.push({ ...pinSpec, partKeys: [partKey] });
    }
  }

  const omittedPartCount = orderItems
    .filter((item) => omittedPartKeys.has(item.partKey))
    .reduce((acc, item) => acc + item.qty, 0);

  return {
    orderItems,
    lidHandlesCount: lidPartKeys.size,
    omittedPartCount,
    totalIndividualParts,
    layer0Specs,
    layer1ForcedSpecs,
    lidPartKeys,
    omittedPartKeys,
  };
}

/**
 * Helper to append sampled circular arc points cleanly in exact monotonic direction
 * Eliminates all Earcut/ExtrudeGeometry arc-winding triangulation artifacts!
 */
function pushArc(
  pts: Array<[number, number]>,
  cx: number,
  cy: number,
  r: number,
  startRad: number,
  endRad: number,
  steps = 10
): void {
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = startRad + (endRad - startRad) * t;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
}

/**
 * Shared 2D canonical-to-tray orientation transform matching Three.js `rotGrp -> flipGrp -> obj` 1:1:
 *   1) flipY FIRST:  (u, v) -> (u, D0 - v)  [3D flipGrp.rotation.x = Math.PI]
 *   2) rotDeg SECOND (CW top-down):         [3D rotGrp.rotation.y = -degToRad(rotDeg)]
 *      0° -> [x+u, y+v], 90° -> [x+(D0-v), y+u], 180° -> [x+(W0-u), y+(D0-v)], 270° -> [x+v, y+(W0-u)]
 * Legacy `rotated: true` (when rotDeg is unset) is mathematically identical to rotDeg = 270° (Ry +PI/2).
 */
function resolveEffectiveRotDeg(p: {
  rotated?: boolean;
  rotDeg?: 0 | 90 | 180 | 270;
}): 0 | 90 | 180 | 270 {
  if (p.rotDeg !== undefined) return p.rotDeg;
  return p.rotated ? 270 : 0;
}

function applyFlipAndRotatePt(
  u: number,
  v: number,
  x: number,
  y: number,
  W0: number,
  D0: number,
  rotDeg: 0 | 90 | 180 | 270,
  flipY: boolean
): [number, number] {
  const fv = flipY ? D0 - v : v;
  if (rotDeg === 90) return [x + (D0 - fv), y + u];
  if (rotDeg === 180) return [x + (W0 - u), y + (D0 - fv)];
  if (rotDeg === 270) return [x + fv, y + (W0 - u)];
  return [x + u, y + fv];
}

function applyFlipAndRotatePts(
  localPts: Array<[number, number]>,
  x: number,
  y: number,
  W0: number,
  D0: number,
  rotDeg: 0 | 90 | 180 | 270,
  flipY: boolean
): Array<[number, number]> {
  // Reversing vertex order on flipY preserves strict CW winding in SVG Y-down coordinates
  const ordered = flipY ? [...localPts].reverse() : localPts;
  return ordered.map(([u, v]) => applyFlipAndRotatePt(u, v, x, y, W0, D0, rotDeg, flipY));
}

/**
 * Builds the 2-depth stepped Shadow Foam shelf geometry for a Flat Mirror Up Clearing Head:
 * - Shallow mirror support shelf: 0.29" (7.4 mm) deep under the flat 6"x6" stainless steel mirror
 * - Deeper head & flashlight well: 1.70" (43 mm) deep under the machined Clearing Head + Streamlight (u=[5.05..7.421], v=[0..3.125])
 */
export function buildMirrorUpStepShelf(
  p: Omit<PackedPocket, 'polygon' | 'stepShelf'>
): PocketStepShelf | undefined {
  if (p.contour !== 'clearingFlat' || p.posture !== 'mirror-up') return undefined;

  const { x, y, w, d, fingerNotch, notchRadius: nr } = p;
  const rotDeg = p.rotDeg ?? 0;
  const isVert = rotDeg === 90 || rotDeg === 270;
  const W0 = isVert ? d : w; // ~7.421"
  const D0 = isVert ? w : d; // ~6.125"

  const mirrorW = Math.min(6.125, W0 - 1.15);
  const headStartU = Math.min(5.04, mirrorW - 0.9); // Clearing Head minX=5.11" - 1/16" clearance = 5.04"
  const earH = Math.min(3.125, D0 - 1.5); // Clearing Head Z=0..3.00" + 1/8" clearance
  const r0 = 0.14;
  const hasGrabs = fingerNotch !== 'none';
  const gripCx = mirrorW * 0.5;

  const transformPts = (pts: Array<[number, number]>): Array<[number, number]> =>
    pts.map(([u, v]): [number, number] => {
      if (rotDeg === 90) return [x + (D0 - v), y + u];
      if (rotDeg === 180) return [x + (W0 - u), y + (D0 - v)];
      if (rotDeg === 270) return [x + v, y + (W0 - u)];
      return [x + u, y + v];
    });

  // 1) Deeper 1.70" head + Streamlight sub-pocket (u=[headStartU..W0], v=[0..earH])
  const deepLocal: Array<[number, number]> = [];
  pushArc(deepLocal, headStartU + r0, r0, r0, Math.PI, Math.PI * 1.5, 4);
  pushArc(deepLocal, W0 - r0, r0, r0, -Math.PI * 0.5, 0, 4);
  pushArc(deepLocal, W0 - r0, earH - r0, r0, 0, Math.PI * 0.5, 4);
  pushArc(deepLocal, headStartU + r0, earH - r0, r0, Math.PI * 0.5, Math.PI, 4);

  // 2) Raised 0.29" shallow yellow support shelf covering everything under the flat 6"x6" mirror
  //    (exact complement of deepLocal inside clearingFlat!)
  const shelfLocal: Array<[number, number]> = [];
  pushArc(shelfLocal, r0, r0, r0, Math.PI, Math.PI * 1.5, 4);
  if (hasGrabs) {
    shelfLocal.push([gripCx - nr, 0]);
    pushArc(shelfLocal, gripCx, 0, nr, Math.PI, Math.PI * 2, 10);
  }
  shelfLocal.push([headStartU, 0]);
  shelfLocal.push([headStartU, earH - 0.08]);
  shelfLocal.push([headStartU + 0.08, earH]);
  shelfLocal.push([mirrorW, earH]);
  pushArc(shelfLocal, mirrorW - r0, D0 - r0, r0, 0, Math.PI * 0.5, 4);
  if (hasGrabs) {
    shelfLocal.push([gripCx + nr, D0]);
    pushArc(shelfLocal, gripCx, D0, nr, 0, Math.PI, 10);
  }
  pushArc(shelfLocal, r0, D0 - r0, r0, Math.PI * 0.5, Math.PI, 4);

  return {
    shelfDepthIn: 0.29,
    deepDepthIn: p.pocketDepth, // 1.70"
    deepPolygon: transformPts(deepLocal),
    shelfPolygon: transformPts(shelfLocal),
  };
}

/**
 * Generates a clean, non-self-intersecting, clockwise 2D polygon (in SVG Y-down inches)
 * for EVERY contoured part cutout + 2 opposing 1/2" half-circle finger grabs!
 */
export function buildPocketPolygon(p: Omit<PackedPocket, 'polygon'>): Array<[number, number]> {
  const { x, y, w, d, contour, fingerNotch, notchPos, notchRadius: nr } = p;
  const pts: Array<[number, number]> = [];
  const r = Math.min(0.14, w * 0.12, d * 0.14);

  // 1a) Single-layer Flat Clearing Mirror Assembly (7.421" x 6.125" x 1.70" deep — fits in ONE 70 mm layer!):
  //     Mirror Up (rotZ +120deg): 6.125"x6.125" mirror square on left (u=0..6.125), Clearing Head + Streamlight ear on upper-right (u=6.125..7.421, v=0..3.125)
  //     Mirror Down (rotZ -60deg): horizontal mirror image (head ear on upper-left u=0..1.296, v=0..3.125)
  if (contour === 'clearingFlat') {
    const rotDeg = p.rotDeg ?? 0;
    const isMirrorDown = p.posture === 'mirror-down';
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w; // ~7.421"
    const D0 = isVert ? w : d; // ~6.125"

    const localPts: Array<[number, number]> = [];
    const r0 = 0.16;
    const mirrorW = Math.min(6.125, W0 - 1.15);
    const earH = Math.min(3.125, D0 - 1.5);
    const hasGrabs = fingerNotch !== 'none';
    const gripCx = mirrorW * 0.5;

    // Top-left corner -> top edge across mirror (with 1/2" finger grab) -> upper-right head/light ear
    pushArc(localPts, r0, r0, r0, Math.PI, Math.PI * 1.5, 4);
    if (hasGrabs) {
      localPts.push([gripCx - nr, 0]);
      pushArc(localPts, gripCx, 0, nr, Math.PI, Math.PI * 2, 10);
    }
    pushArc(localPts, W0 - r0, r0, r0, -Math.PI * 0.5, 0, 4);
    pushArc(localPts, W0 - r0, earH - r0, r0, 0, Math.PI * 0.5, 4);
    // Step inward from head ear down to right edge of 6"x6" mirror square
    localPts.push([mirrorW + 0.1, earH]);
    localPts.push([mirrorW, earH + 0.1]);
    pushArc(localPts, mirrorW - r0, D0 - r0, r0, 0, Math.PI * 0.5, 4);
    // Bottom edge of mirror right -> left (with opposing 1/2" finger grab)
    if (hasGrabs) {
      localPts.push([gripCx + nr, D0]);
      pushArc(localPts, gripCx, D0, nr, 0, Math.PI, 10);
    }
    pushArc(localPts, r0, D0 - r0, r0, Math.PI * 0.5, Math.PI, 4);

    // Mirror Down flips the upper-right ear to the upper-left (preserving clockwise winding)
    let oriented = isMirrorDown
      ? localPts.map(([u, v]): [number, number] => [W0 - u, v]).reverse()
      : localPts;

    // Apply exact top-down clockwise rotation (0 / 90 / 180 / 270 deg) matching 3D rotateY(-rotDeg)
    oriented = oriented.map(([u, v]): [number, number] => {
      if (rotDeg === 90) return [x + (D0 - v), y + u];
      if (rotDeg === 180) return [x + (W0 - u), y + (D0 - v)];
      if (rotDeg === 270) return [x + v, y + (W0 - u)];
      return [x + u, y + v];
    });

    return oriented;
  }

  // 1b) True asymmetric L-contour for the Vertical Flush Clearing Mirror Assembly (supports 0/90/180/270deg CW):
  //     Canonical (0deg): Left 5.02" = snug 0.38" vertical 6" mirror blade slot flush along front (+Y) edge;
  //     Right 2.39" = full 1.762" machined Clearing Head + Streamlight bay (with 2x 1/2" finger grabs on Layer 1, smooth on Layer 2 pass-through!)
  if (contour === 'clearingL') {
    const rotDeg = p.rotDeg ?? 0;
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w; // ~7.413"
    const D0 = isVert ? w : d; // ~1.762"

    const localPts: Array<[number, number]> = [];
    const r0 = Math.min(0.14, W0 * 0.12, D0 * 0.14);
    const bladeLen = Math.min(5.02, W0 - 2.35);
    const bladeSlotD = 0.38; // Exact 0.24" mirror blade + 1/16" each side
    const bladeTopY = D0 - bladeSlotD; // Flush along front (+Y) edge in default orientation
    const headStartX = bladeLen;
    const headLen = W0 - bladeLen;
    const hasGrabs = fingerNotch !== 'none';
    const gripCx = headStartX + headLen * 0.5;
    const safeCx = Math.max(headStartX + r0 + nr + 0.04, Math.min(W0 - r0 - nr - 0.04, gripCx));

    // Left snug mirror blade slot -> stepping up to right Clearing Head bay
    pushArc(localPts, 0.09, bladeTopY + 0.09, 0.09, Math.PI, Math.PI * 1.5, 4);
    localPts.push([headStartX - 0.08, bladeTopY]);
    localPts.push([headStartX, bladeTopY - 0.08]);

    // Top edge of right machined Clearing Head bay
    pushArc(localPts, headStartX + r0, r0, r0, Math.PI, Math.PI * 1.5, 4);
    if (hasGrabs) {
      localPts.push([safeCx - nr, 0]);
      pushArc(localPts, safeCx, 0, nr, Math.PI, Math.PI * 2, 10);
    }
    pushArc(localPts, W0 - r0, r0, r0, -Math.PI * 0.5, 0, 4);
    pushArc(localPts, W0 - r0, D0 - r0, r0, 0, Math.PI * 0.5, 4);

    // Continuous front (+Y) edge running right -> left
    if (hasGrabs) {
      localPts.push([safeCx + nr, D0]);
      pushArc(localPts, safeCx, D0, nr, 0, Math.PI, 10);
    }
    pushArc(localPts, 0.09, D0 - 0.09, 0.09, Math.PI * 0.5, Math.PI, 4);

    // Apply exact top-down clockwise rotation (0 / 90 / 180 / 270 deg) matching 3D rotateY(-rotDeg)
    return localPts.map(([u, v]): [number, number] => {
      if (rotDeg === 90) return [x + (D0 - v), y + u];
      if (rotDeg === 180) return [x + (W0 - u), y + (D0 - v)];
      if (rotDeg === 270) return [x + v, y + (W0 - u)];
      return [x + u, y + v];
    });
  }

  // 2) Stepped handle channel for FT-HD195BK (full 1.375" barrel + slightly narrower 1.18" right male spigot relief!)
  if (contour === 'handleStepped' && w > 12) {
    const spigotLen = 1.55;
    const spigotInset = 0.095;
    const shoulderX = x + w - spigotLen;
    const gripCx = x + w * notchPos;
    const safeCx = Math.max(x + r + nr + 0.2, Math.min(shoulderX - nr - 0.2, gripCx));

    pushArc(pts, x + r, y + r, r, Math.PI, Math.PI * 1.5, 4);
    pts.push([safeCx - nr, y]);
    // Top outward 1/2" half-circle finger grab (arcs toward -Y)
    pushArc(pts, safeCx, y, nr, Math.PI, Math.PI * 2, 10);
    pts.push([shoulderX - 0.06, y]);
    pts.push([shoulderX + 0.06, y + spigotInset]);
    pushArc(pts, x + w - r, y + spigotInset + r, r, -Math.PI * 0.5, 0, 4);
    pushArc(pts, x + w - r, y + d - spigotInset - r, r, 0, Math.PI * 0.5, 4);
    pts.push([shoulderX + 0.06, y + d - spigotInset]);
    pts.push([shoulderX - 0.06, y + d]);
    pts.push([safeCx + nr, y + d]);
    // Bottom outward 1/2" half-circle finger grab (arcs toward +Y)
    pushArc(pts, safeCx, y + d, nr, 0, Math.PI, 10);
    pushArc(pts, x + r, y + d - r, r, Math.PI * 0.5, Math.PI, 4);
    return pts;
  }

  // 3) Stepped T-contour for Brass Mortar Tamper / Stepped Bore Brush (narrow coupler shank on left, wide head on right)
  //    Supports all 4 CW rotations (0° / 90° / 180° / 270°; legacy rotated=true maps to 270°).
  if (contour === 'tamperT' || contour === 'brushStepped') {
    const rotDeg = resolveEffectiveRotDeg(p);
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w;
    const D0 = isVert ? w : d;
    if (W0 > 3.5 && D0 > 1.8) {
      const r0 = Math.min(0.14, W0 * 0.12, D0 * 0.14);
      const shankLen = contour === 'tamperT' ? 1.55 : 1.75;
      const shankD = 1.35;
      const sTop = (D0 - shankD) * 0.5;
      const sBot = sTop + shankD;
      const headU = shankLen;
      const gripCu = headU + (W0 - shankLen) * 0.5;
      const safeCu = Math.max(headU + r0 + nr + 0.06, Math.min(W0 - r0 - nr - 0.06, gripCu));
      const hasGrabs = fingerNotch !== 'none';
      const localPts: Array<[number, number]> = [];

      pushArc(localPts, r0, sTop + r0, r0, Math.PI, Math.PI * 1.5, 4);
      localPts.push([headU - 0.08, sTop]);
      localPts.push([headU, r0]);
      pushArc(localPts, headU + r0, r0, r0, Math.PI, Math.PI * 1.5, 4);
      if (hasGrabs) {
        localPts.push([safeCu - nr, 0]);
        pushArc(localPts, safeCu, 0, nr, Math.PI, Math.PI * 2, 10);
      }
      pushArc(localPts, W0 - r0, r0, r0, -Math.PI * 0.5, 0, 4);
      pushArc(localPts, W0 - r0, D0 - r0, r0, 0, Math.PI * 0.5, 4);
      if (hasGrabs) {
        localPts.push([safeCu + nr, D0]);
        pushArc(localPts, safeCu, D0, nr, 0, Math.PI, 10);
      }
      pushArc(localPts, headU + r0, D0 - r0, r0, Math.PI * 0.5, Math.PI, 4);
      localPts.push([headU - 0.08, sBot]);
      pushArc(localPts, r0, sBot - r0, r0, Math.PI * 0.5, Math.PI, 4);
      return applyFlipAndRotatePts(localPts, x, y, W0, D0, rotDeg, Boolean(p.flipY));
    }
  }

  // 3b) True 1:1 CAD contour for PYRO ALIGN V2 Large End Body (14.94" x 3.93" + 1/16" clearance, 6" ring detached)
  //     Supports rotDeg 0°/180° and flipY false/true (all 4 flat orientations; hex blocks are vertically symmetric 1.482").
  //     Rear (v=0) edge has hex support ring protrusion (u=2.93..4.20) and right hex coupler block (u=12.04..15.065),
  //     with an open recessed foam bay (u=4.20..12.04, v=1.43) and front angled taper (u=9.20..15.065).
  if (contour === 'alignLarge') {
    const rotDeg = resolveEffectiveRotDeg(p);
    const flipY = Boolean(p.flipY);
    const W0 = w; // ~15.065"
    const D0 = d; // ~4.054"
    const sx = W0 / 15.065;
    const sy = D0 / 4.054;
    const hasGrabs = fingerNotch !== 'none';
    const localPts: Array<[number, number]> = [];
    const r0 = 0.14;
    const rSharp = 0.08; // Crisp 1/16"+ clearance around hex support ring & coupler corners

    // Left upper arm rear edge -> hex support ring protrusion -> recessed center bay -> right hex coupler block
    pushArc(localPts, r0, 1.43 * sy + r0, r0, Math.PI, Math.PI * 1.5, 4);
    localPts.push([2.93 * sx, 1.43 * sy]);
    pushArc(localPts, 2.93 * sx + rSharp, rSharp, rSharp, Math.PI, Math.PI * 1.5, 4);
    pushArc(localPts, 4.20 * sx - rSharp, rSharp, rSharp, -Math.PI * 0.5, 0, 4);
    localPts.push([4.20 * sx, 1.43 * sy]);

    // Rear 1/2" finger grab inside recessed bay (u=6.00", clear of opposing interlocked hex support ring!)
    if (hasGrabs) {
      const rearCx = 6.0 * sx;
      localPts.push([rearCx - nr, 1.43 * sy]);
      pushArc(localPts, rearCx, 1.43 * sy, nr, Math.PI, Math.PI * 2, 10);
    }

    // Step up to right hex coupler block
    localPts.push([12.04 * sx, 1.43 * sy]);
    pushArc(localPts, 12.04 * sx + rSharp, rSharp, rSharp, Math.PI, Math.PI * 1.5, 4);
    pushArc(localPts, W0 - rSharp, rSharp, rSharp, -Math.PI * 0.5, 0, 4);
    // Right end down to tapered nose
    pushArc(localPts, W0 - rSharp, 2.04 * sy - rSharp, rSharp, 0, Math.PI * 0.35, 4);
    // Angled front taper along main block back to full-width cover plate
    localPts.push([10.3 * sx, 3.42 * sy]);
    localPts.push([9.2 * sx, D0]);

    // Front cover edge right -> left with opposing 1/2" finger grab centered at u=6.20"
    if (hasGrabs) {
      const frontCx = 6.2 * sx;
      localPts.push([frontCx + nr, D0]);
      pushArc(localPts, frontCx, D0, nr, 0, Math.PI, 10);
    }
    pushArc(localPts, r0, D0 - r0, r0, Math.PI * 0.5, Math.PI, 4);

    return applyFlipAndRotatePts(localPts, x, y, W0, D0, rotDeg, flipY);
  }

  // 3c) True 1:1 CAD contour for PYRO ALIGN V2 Small End Body (4.692" x 3.866" + 1/16" clearance, 6" ring detached)
  //     Supports all 4 CW rotations (0°/90°/180°/270°, legacy rotated=true = 270°) and flipY false/true.
  if (contour === 'alignSmall') {
    const rotDeg = resolveEffectiveRotDeg(p);
    const flipY = Boolean(p.flipY);
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w; // ~4.817"
    const D0 = isVert ? w : d; // ~3.991"
    const sx = W0 / 4.817;
    const sy = D0 / 3.991;
    const hasGrabs = fingerNotch !== 'none';
    const localPts: Array<[number, number]> = [];
    const r0 = 0.09; // Crisp corner fillet preserving full >= 1/16" clearance at CAD corners

    // Rear hex shank edge (v=0) with 1/2" finger grab -> stepped male spigot neck (v=0.18)
    pushArc(localPts, r0, r0, r0, Math.PI, Math.PI * 1.5, 4);
    if (hasGrabs) {
      const rearCx = 1.65 * sx;
      localPts.push([rearCx - nr, 0]);
      pushArc(localPts, rearCx, 0, nr, Math.PI, Math.PI * 2, 10);
    }
    localPts.push([3.14 * sx, 0]);
    localPts.push([3.22 * sx, 0.18 * sy]);
    pushArc(localPts, W0 - r0, 0.18 * sy + r0, r0, -Math.PI * 0.5, 0, 4);
    // Right male spigot tip -> stepped cover shoulder -> top cover plate
    pushArc(localPts, W0 - r0, 1.52 * sy - r0, r0, 0, Math.PI * 0.35, 4);
    localPts.push([4.56 * sx, 3.4 * sy]);
    pushArc(localPts, 4.38 * sx - r0, D0 - r0, r0, 0.15, Math.PI * 0.5, 4);

    // Front cover edge right -> left with opposing 1/2" finger grab
    if (hasGrabs) {
      const frontCx = 2.75 * sx;
      localPts.push([frontCx + nr, D0]);
      pushArc(localPts, frontCx, D0, nr, 0, Math.PI, 10);
    }
    // Chamfered left edge down to left-rear corner (full >= 1/16" clearance around front-left bevel)
    localPts.push([1.14 * sx, D0]);
    localPts.push([0, 2.26 * sy]);

    return applyFlipAndRotatePts(localPts, x, y, W0, D0, rotDeg, flipY);
  }

  // 3d) True 1:1 CAD contour for Stacked 6" Align Rings (canonical 10.887" W x 8.881" D)
  //     Supports all 4 flat orientations via flipY (false/true) x rotDeg (0°/180°):
  //       (0°, false) = stem right-rear; (0°, true) = stem right-front;
  //       (180°, false) = stem left-front; (180°, true) = stem left-rear.
  //     Solid circular center foam island generated by buildRingIslandPolygon via the exact same transform!
  if (contour === 'alignRing') {
    const rotDeg = resolveEffectiveRotDeg(p);
    const flipY = Boolean(p.flipY);
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w; // ~10.887" canonical width (ring + stem)
    const D0 = isVert ? w : d; // ~8.881" canonical height (ring OD)
    const su = D0 / 8.856;
    const sv = W0 / 10.862;
    const uc = D0 * 0.5; // ~4.4405"
    const vc = W0 - uc; // ~6.4465"
    const R = uc; // outer padded radius
    const hasGrabs = fingerNotch !== 'none';
    const preRotPts: Array<[number, number]> = [];

    // Sweep clockwise in Y-down (u_r, v_r) around the outer ring circle from stem-right (-1.04 rad) -> 0 -> PI -> PI+0.45
    const grabAng = Math.asin(Math.min(0.9, nr / R));
    const pushRingArc = (a0: number, a1: number, segs: number) => {
      for (let i = 0; i <= segs; i++) {
        const a = a0 + (a1 - a0) * (i / segs);
        preRotPts.push([uc + Math.cos(a) * R, vc + Math.sin(a) * R]);
      }
    };

    if (hasGrabs) {
      pushRingArc(-1.04, -grabAng, 14);
      // Outward 1/2" finger grab at u_r = D0 (becomes canonical bottom v = D0)
      pushArc(preRotPts, D0, vc, nr, -Math.PI * 0.5, Math.PI * 0.5, 10);
      pushRingArc(grabAng, Math.PI - grabAng, 40);
      // Outward 1/2" finger grab at u_r = 0 (becomes canonical top v = 0)
      pushArc(preRotPts, 0, vc, nr, Math.PI * 0.5, Math.PI * 1.5, 10);
      pushRingArc(Math.PI + grabAng, Math.PI + 0.45, 8);
    } else {
      pushRingArc(-1.04, Math.PI + 0.45, 56);
    }

    // Mounting stem extending toward v_r = 0 (maps to right +X in canonical frame, full >= 1/16" clearance around stem tab)
    preRotPts.push([0.8 * su, 2.06 * sv]);
    preRotPts.push([0.8 * su, 0.32 * sv]);
    pushArc(preRotPts, 1.12 * su, 0.32 * sv, 0.32 * su, Math.PI, Math.PI * 1.5, 5);
    pushArc(preRotPts, 2.04 * su, 0.34 * sv, 0.34 * su, -Math.PI * 0.5, 0, 5);
    preRotPts.push([2.70 * su, 0.54 * sv]);
    preRotPts.push([2.70 * su, 1.22 * sv]);
    preRotPts.push([4.36 * su, 1.36 * sv]);

    // Convert to canonical [0..W0] x [0..D0] (stem pointing right-rear), then apply flipY -> rotDeg
    const canonPts: Array<[number, number]> = preRotPts.map(([ur, vr]) => [W0 - vr, ur]);
    return applyFlipAndRotatePts(canonPts, x, y, W0, D0, rotDeg, flipY);
  }

  // 4) Clean rounded rectangle (with optional 2 opposing 1/2" half-circle finger grabs, or none for pins & end cap!)
  if (fingerNotch === 'none') {
    pushArc(pts, x + r, y + r, r, Math.PI, Math.PI * 1.5, 4);
    pushArc(pts, x + w - r, y + r, r, -Math.PI * 0.5, 0, 4);
    pushArc(pts, x + w - r, y + d - r, r, 0, Math.PI * 0.5, 4);
    pushArc(pts, x + r, y + d - r, r, Math.PI * 0.5, Math.PI, 4);
    return pts;
  }

  if (fingerNotch === 'top-bottom') {
    const cx = x + w * notchPos;
    const safeCx = Math.max(x + r + nr + 0.06, Math.min(x + w - r - nr - 0.06, cx));

    pushArc(pts, x + r, y + r, r, Math.PI, Math.PI * 1.5, 4);
    pts.push([safeCx - nr, y]);
    pushArc(pts, safeCx, y, nr, Math.PI, Math.PI * 2, 10);
    pushArc(pts, x + w - r, y + r, r, -Math.PI * 0.5, 0, 4);
    pushArc(pts, x + w - r, y + d - r, r, 0, Math.PI * 0.5, 4);
    pts.push([safeCx + nr, y + d]);
    pushArc(pts, safeCx, y + d, nr, 0, Math.PI, 10);
    pushArc(pts, x + r, y + d - r, r, Math.PI * 0.5, Math.PI, 4);
    return pts;
  }

  // 'sides': left and right opposing 1/2" half-circle finger grabs (prevents cutting into adjacent top/bottom handle ribs!)
  const cy = y + d * notchPos;
  const safeCy = Math.max(y + r + nr + 0.06, Math.min(y + d - r - nr - 0.06, cy));

  pushArc(pts, x + r, y + r, r, Math.PI, Math.PI * 1.5, 4);
  pushArc(pts, x + w - r, y + r, r, -Math.PI * 0.5, 0, 4);
  pts.push([x + w, safeCy - nr]);
  // Right outward 1/2" half-circle finger scoop (-PI/2 -> +PI/2)
  pushArc(pts, x + w, safeCy, nr, -Math.PI * 0.5, Math.PI * 0.5, 10);
  pushArc(pts, x + w - r, y + d - r, r, 0, Math.PI * 0.5, 4);
  pushArc(pts, x + r, y + d - r, r, Math.PI * 0.5, Math.PI, 4);
  pts.push([x, safeCy + nr]);
  // Left outward 1/2" half-circle finger scoop (+PI/2 -> 3*PI/2)
  pushArc(pts, x, safeCy, nr, Math.PI * 0.5, Math.PI * 1.5, 10);
  return pts;
}

interface Box2D {
  x: number;
  y: number;
  w: number;
  d: number;
}

function rectsOverlap(a: Box2D, b: Box2D): boolean {
  return a.x < b.x + b.w - 0.001 && a.x + a.w > b.x + 0.001 && a.y < b.y + b.d - 0.001 && a.y + a.d > b.y + 0.001;
}

function overlapsWheelWells(box: Box2D): boolean {
  const padX = 0.26;
  const padY = 0.22; // Sturdy ~1/4" solid Shadow Foam wall backed directly by the rigid molded Pelican wheel well
  for (const ww of PELICAN_1510.wheelWells) {
    const wy = ww.y === 0 ? 0 : ww.y - padY;
    const wd = ww.d + padY;
    if (rectsOverlap(box, { x: ww.x, y: wy, w: ww.w + padX, d: wd })) {
      return true;
    }
  }
  return false;
}

/**
 * Returns solid-foam keep-out rectangles around enabled tray lift hand holds so every pocket
 * maintains >= 0.42" of tear-proof surviving Shadow Foam behind the pull grip.
 */
function getHandHoldKeepOuts(mode: HandHoldMode): Box2D[] {
  const W = PELICAN_1510.interiorW; // 19.75"
  const D = PELICAN_1510.interiorD; // 11.00"
  if (mode === 'sides') {
    // Two opposing 3.20" x 0.72" hand pulls centered at Y=5.50" (well clear of wheel wells at 2.45" & 8.55")
    return [
      { x: 0, y: 3.55, w: 1.15, d: 3.9 },
      { x: W - 1.15, y: 3.55, w: 1.15, d: 3.9 },
    ];
  }
  if (mode === 'front-back') {
    // Two opposing 3.20" x 0.62" hand pulls centered at X=9.875" on rear (hinge) & front (latch) edges
    return [
      { x: W * 0.5 - 1.98, y: 0, w: 3.96, d: 1.05 },
      { x: W * 0.5 - 1.98, y: D - 1.05, w: 3.96, d: 1.05 },
    ];
  }
  return [];
}

function overlapsHandHolds(box: Box2D, mode: HandHoldMode): boolean {
  if (mode === 'none') return false;
  for (const ko of getHandHoldKeepOuts(mode)) {
    if (rectsOverlap(box, ko)) return true;
  }
  return false;
}

/**
 * Exact closed-lid keep-out bands for mounted Pelican 1510 Lid Handle Rack handles!
 * Measured directly from Pelican_1510_Protector_Case_-_lid_insert.step & Pelican_1510_Protector_Case.step:
 * - Interior floor = Y 0.709", Layer 2 bottom = Y 0.740", 6.000" vertical Clearing Head top = Y 6.740".
 * - Closed lid handles (OD 1.25", center Y 7.2244") reach down to Y 6.599" across svgY:
 *     Slot 0: [8.65..9.90"], Slot 1: [6.84..8.09"], Slot 2: [5.03..6.28"], Slot 3: [3.22..4.47"].
 * - Rear MOLLE strip (svgY = [0.00..3.22"]) has lid plate at Y 7.976" -> +1.236" vertical clearance!
 * - Any single-layer part (<= 6.266") clears closed lid handles everywhere (+0.333" clearance),
 *   while deep 6.000" vertical Clearing Heads (top 6.740") must stay clear of occupied lid handle svgY bands!
 */
const LID_HANDLE_SLOT_SVG_Y: Array<[number, number]> = [
  [8.6, 9.95], // Slot 0 (closest to front latches, 0.05" safety buffer)
  [6.79, 8.14], // Slot 1
  [4.98, 6.33], // Slot 2
  [3.17, 4.52], // Slot 3
];

function overlapsClosedLidHandles(box: Box2D, lidHandlesCount: number): boolean {
  const count = Math.min(4, Math.max(0, lidHandlesCount));
  for (let i = 0; i < count; i++) {
    const [y0, y1] = LID_HANDLE_SLOT_SVG_Y[i];
    if (box.y < y1 - 0.001 && box.y + box.d > y0 + 0.001) {
      return true;
    }
  }
  return false;
}

/**
 * Decomposes L-shaped pockets (clearingL and clearingFlat) into their exact 2 rectangular sub-boxes
 * so neighboring parts (like extra End Caps or Clip Wells) can pack cleanly into the open solid-foam bay
 * alongside the narrow 0.38" mirror blade while preserving full >= 0.625" ribs and zero 3D collisions!
 */
function getContourSubBoxes(p: {
  x: number;
  y: number;
  w: number;
  d: number;
  contour: ContourShapeKind;
  rotated?: boolean;
  rotDeg?: 0 | 90 | 180 | 270;
  flipY?: boolean;
  posture?: ClearingHeadPosture;
  /** True when the user has not manually locked this Clearing Head's rotation, allowing 0°/180° interlocking */
  autoOrientAllowed?: boolean;
}): Box2D[] {
  const { x, y, w, d, contour } = p;
  const rotDeg = resolveEffectiveRotDeg(p);
  const flipY = Boolean(p.flipY);

  const mapLocalBox = (
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    W0: number,
    D0: number,
    useFlipY = flipY
  ): Box2D => {
    const corners = [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ].map(([u, v]) => applyFlipAndRotatePt(u, v, x, y, W0, D0, rotDeg, useFlipY));
    const xs = corners.map((c) => c[0]);
    const ys = corners.map((c) => c[1]);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    return { x: minX, y: minY, w: Math.max(...xs) - minX, d: Math.max(...ys) - minY };
  };

  if (contour === 'clearingL') {
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w;
    const D0 = isVert ? w : d;
    const bladeLen = Math.min(5.02, W0 - 2.35);
    const bladeSlotD = 0.38;
    return [
      // 1) Snug 0.38" mirror blade slot along front (+v) edge
      mapLocalBox(0, D0 - bladeSlotD, bladeLen + 0.08, D0, W0, D0, false),
      // 2) Full-depth machined Clearing Head + Streamlight bay
      mapLocalBox(bladeLen, 0, W0, D0, W0, D0, false),
    ];
  }

  if (contour === 'clearingFlat') {
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w;
    const D0 = isVert ? w : d;
    const mirrorW = Math.min(6.125, W0 - 1.15);
    const earH = Math.min(3.125, D0 - 1.5);
    if (p.posture === 'mirror-down') {
      const mirrorStartU = W0 - mirrorW;
      return [
        mapLocalBox(mirrorStartU, 0, W0, D0, W0, D0, false),
        mapLocalBox(0, 0, mirrorStartU + 0.1, earH, W0, D0, false),
      ];
    }
    return [
      mapLocalBox(0, 0, mirrorW, D0, W0, D0, false),
      mapLocalBox(mirrorW - 0.1, 0, W0, earH, W0, D0, false),
    ];
  }

  if (contour === 'tamperT' || contour === 'brushStepped') {
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w;
    const D0 = isVert ? w : d;
    if (W0 > 3.5 && D0 > 1.8) {
      const shankLen = contour === 'tamperT' ? 1.55 : 1.75;
      const shankD = 1.35;
      const sTop = (D0 - shankD) * 0.5;
      return [
        mapLocalBox(0, sTop, shankLen + 0.05, sTop + shankD, W0, D0),
        mapLocalBox(shankLen - 0.05, 0, W0, D0, W0, D0),
      ];
    }
  }

  if (contour === 'alignLarge') {
    const sx = w / 15.065;
    const sy = d / 4.054;
    // Exact 10-box staircase matching the recessed rear bay (u=0..2.93 & 4.20..12.04, v=1.43),
    // rear hex support ring & coupler protrusions, and tapered front slope (9.20, 4.054) -> (10.30, 3.42) -> (15.065, 2.04).
    // Supports all 4 flat orientations (rotDeg 0°/180° x flipY false/true).
    return [
      mapLocalBox(0, 1.43 * sy, 9.25 * sx, d, w, d),
      mapLocalBox(2.93 * sx, 0, 4.2 * sx, 1.5 * sy, w, d),
      mapLocalBox(9.2 * sx, 1.43 * sy, 9.8 * sx, d, w, d),
      mapLocalBox(9.75 * sx, 1.43 * sy, 10.35 * sx, 3.75 * sy, w, d),
      mapLocalBox(10.3 * sx, 1.43 * sy, 11.2 * sx, 3.44 * sy, w, d),
      mapLocalBox(11.15 * sx, 1.43 * sy, 12.1 * sx, 3.2 * sy, w, d),
      mapLocalBox(12.04 * sx, 0, 12.8 * sx, 2.94 * sy, w, d),
      mapLocalBox(12.75 * sx, 0, 13.55 * sx, 2.73 * sy, w, d),
      mapLocalBox(13.5 * sx, 0, 14.3 * sx, 2.51 * sy, w, d),
      mapLocalBox(14.25 * sx, 0, w, 2.29 * sy, w, d),
    ];
  }

  if (contour === 'alignSmall') {
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w;
    const D0 = isVert ? w : d;
    const sx = W0 / 4.817;
    const sy = D0 / 3.991;
    // Exact 2-box cover trimming the front-left bevel corner (0, 2.26) -> (1.14, 3.991)
    return [
      mapLocalBox(0, 0, W0, 2.9 * sy, W0, D0),
      mapLocalBox(0.4 * sx, 2.85 * sy, W0, D0, W0, D0),
    ];
  }

  if (contour === 'alignRing') {
    const isVert = rotDeg === 90 || rotDeg === 270;
    const W0 = isVert ? d : w; // ~10.887"
    const D0 = isVert ? w : d; // ~8.881"
    const R = D0 * 0.5;
    const su = D0 / 8.856;
    const sv = W0 / 10.862;
    // 100% conservative 4-box symmetric circular staircase (trims all four ~1.30"x1.30" empty corners!)
    // so the round 8.88" rim tucks cleanly past wheel wells AND Clearing Head pass-through cutouts!
    const s22 = 0.3827; // sin(22.5°)
    const s45 = 0.7071; // sin(45°)
    const c22 = 0.9239; // cos(22.5°)
    return [
      // 1-4) Circular 8.88" OD ring (4 symmetric bands covering 100% of disk radius R)
      mapLocalBox(0, R * (1 - s22), 2 * R, R * (1 + s22), W0, D0),
      mapLocalBox(R * (1 - c22), R * (1 - s45), R * (1 + c22), R * (1 + s45), W0, D0),
      mapLocalBox(R * (1 - s45), R * (1 - c22), R * (1 + s45), R * (1 + c22), W0, D0),
      mapLocalBox(R * (1 - s22), 0, R * (1 + s22), 2 * R, W0, D0),
      // 5) Tapered mounting stem tip extending right at top-right (u=0.80..2.70")
      mapLocalBox(D0 - 0.35, 0.78 * su, W0, 2.76 * su, W0, D0),
      // 6) Stem-to-ring shoulder gusset (covers [4.36*su, 1.36*sv])
      mapLocalBox(D0 - 0.35, 2.65 * su, Math.max(D0, W0 - 1.32 * sv), 4.45 * su, W0, D0),
    ];
  }

  return [{ x, y, w, d }];
}

/**
 * Generates the solid full-height circular Shadow Foam center island inside the stacked 6" Align Ring pocket.
 * Real CAD inner ring radius = 3.498" -> minus 1/16" (0.0625") clearance = 3.435" solid foam center post!
 * Transforms circle center through the exact same flipY -> rotDeg contract as buildPocketPolygon.
 */
function buildRingIslandPolygon(p: {
  x: number;
  y: number;
  w: number;
  d: number;
  contour: ContourShapeKind;
  rotated?: boolean;
  rotDeg?: 0 | 90 | 180 | 270;
  flipY?: boolean;
}): Array<[number, number]> | undefined {
  if (p.contour !== 'alignRing') return undefined;
  const rotDeg = resolveEffectiveRotDeg(p);
  const flipY = Boolean(p.flipY);
  const isVert = rotDeg === 90 || rotDeg === 270;
  const W0 = isVert ? p.d : p.w;
  const D0 = isVert ? p.w : p.d;
  const [cx, cy] = applyFlipAndRotatePt(D0 * 0.5, D0 * 0.5, p.x, p.y, W0, D0, rotDeg, flipY);
  const innerR = Math.min(D0 * 0.44, 3.435);
  const pts: Array<[number, number]> = [];
  const segs = 36;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR]);
  }
  return pts;
}

/**
 * Generates the exact clockwise 2D outer perimeter polygon of a Pelican 1510 Shadow Foam tray
 * (19.75" x 11.00"), including Layer 2 corner wheel-well notches and optional sculpted lift hand holds.
 * Shared 1:1 between 2D CNC SVG export and 3D ExtrudeGeometry!
 */
export function buildTrayOuterPolygon(
  hasWheelWellNotches: boolean,
  handHolds: HandHoldMode
): Array<[number, number]> {
  const W = PELICAN_1510.interiorW; // 19.75"
  const D = PELICAN_1510.interiorD; // 11.00"
  const cr = 0.42; // Outer tray corner radius matching Pelican 1510 interior fillet
  const wwW = 2.58; // Wheel-well cutout width
  const wwD = 2.48; // Wheel-well cutout depth
  const pts: Array<[number, number]> = [];

  // Hand-hold dimensions (smooth rounded ergonomic pull cutouts)
  const fbHalfW = 1.6; // 3.20" wide front/rear hand hold
  const fbDepth = 0.62;
  const fbR = 0.24;
  const sideHalfW = 1.6; // 3.20" wide left/right hand hold
  const sideDepth = 0.72;
  const sideR = 0.26;
  const cx = W * 0.5;
  const cy = D * 0.5;

  // 1) Top-left start (after wheel-well cutout on Layer 2, or rounded corner on Layer 1)
  if (hasWheelWellNotches) {
    pts.push([wwW, 0]);
  } else {
    pushArc(pts, cr, cr, cr, Math.PI, Math.PI * 1.5, 6);
  }

  // 2) Top edge (Y = 0, left -> right) + optional rear hand hold
  if (handHolds === 'front-back') {
    pts.push([cx - fbHalfW - fbR, 0]);
    pushArc(pts, cx - fbHalfW - fbR, fbR, fbR, -Math.PI * 0.5, 0, 5);
    pushArc(pts, cx - fbHalfW + fbR, fbDepth - fbR, fbR, Math.PI, Math.PI * 0.5, 5);
    pushArc(pts, cx + fbHalfW - fbR, fbDepth - fbR, fbR, Math.PI * 0.5, 0, 5);
    pushArc(pts, cx + fbHalfW + fbR, fbR, fbR, Math.PI, Math.PI * 1.5, 5);
  }

  // 3) Top-right corner
  pushArc(pts, W - cr, cr, cr, -Math.PI * 0.5, 0, 6);

  // 4) Right edge (X = W, top -> bottom) + optional right side hand hold
  if (handHolds === 'sides') {
    pts.push([W, cy - sideHalfW - sideR]);
    pushArc(pts, W - sideR, cy - sideHalfW - sideR, sideR, 0, Math.PI * 0.5, 5);
    pushArc(pts, W - sideDepth + sideR, cy - sideHalfW + sideR, sideR, -Math.PI * 0.5, -Math.PI, 5);
    pushArc(pts, W - sideDepth + sideR, cy + sideHalfW - sideR, sideR, Math.PI, Math.PI * 0.5, 5);
    pushArc(pts, W - sideR, cy + sideHalfW + sideR, sideR, -Math.PI * 0.5, 0, 5);
  }

  // 5) Bottom-right corner
  pushArc(pts, W - cr, D - cr, cr, 0, Math.PI * 0.5, 6);

  // 6) Bottom edge (Y = D, right -> left) + optional front hand hold
  if (handHolds === 'front-back') {
    pts.push([cx + fbHalfW + fbR, D]);
    pushArc(pts, cx + fbHalfW + fbR, D - fbR, fbR, Math.PI * 0.5, Math.PI, 5);
    pushArc(pts, cx + fbHalfW - fbR, D - fbDepth + fbR, fbR, 0, -Math.PI * 0.5, 5);
    pushArc(pts, cx - fbHalfW + fbR, D - fbDepth + fbR, fbR, -Math.PI * 0.5, -Math.PI, 5);
    pushArc(pts, cx - fbHalfW - fbR, D - fbR, fbR, 0, Math.PI * 0.5, 5);
  }

  // 7) Bottom-left corner + left edge (X = 0, bottom -> top)
  if (hasWheelWellNotches) {
    pts.push([wwW, D]);
    pts.push([wwW, D - wwD]);
    pts.push([0, D - wwD]);
  } else {
    pushArc(pts, cr, D - cr, cr, Math.PI * 0.5, Math.PI, 6);
  }

  // Optional left side hand hold (fits cleanly between wheel wells at 2.48" and 8.52"!)
  if (handHolds === 'sides') {
    pts.push([0, cy + sideHalfW + sideR]);
    pushArc(pts, sideR, cy + sideHalfW + sideR, sideR, Math.PI, Math.PI * 1.5, 5);
    pushArc(pts, sideDepth - sideR, cy + sideHalfW - sideR, sideR, Math.PI * 0.5, 0, 5);
    pushArc(pts, sideDepth - sideR, cy - sideHalfW + sideR, sideR, 0, -Math.PI * 0.5, 5);
    pushArc(pts, sideR, cy - sideHalfW - sideR, sideR, Math.PI * 0.5, Math.PI, 5);
  }

  if (hasWheelWellNotches) {
    pts.push([0, wwD]);
    pts.push([wwW, wwD]);
  }

  return pts;
}

interface LayerPackOptions {
  alignDeep?: 'front' | 'rear';
  deepPreferSide?: 'right' | 'left';
  othersPreferSide?: 'left' | 'right';
  othersFirst?: boolean;
  maxAutoHandles?: number;
  lidHandlesCount?: number;
  interlockAlignLarge?: boolean;
  exhaustiveOrient?: boolean;
  sortOrder?: 'area-desc' | 'width-desc' | 'height-desc';
}

/**
 * Foam-aware 2D organizer respecting:
 * - 1/8" end bumper pads at +/-X for 19.50" handles
 * - >= 0.625" nominal foam ribs (>= 0.375" surviving wall behind every 1/2" finger scoop!)
 * - Real Pelican 1510 internal wheel-well keep-out zones for deep slots & Layer 2 lower tray
 * - Optional per-layer sculpted hand-hold lift grips (>= 0.42" surviving foam behind each grip!)
 * - Zero opposing finger scoops crashing into adjacent ribs!
 */
function packIntoFoamLayer(
  candidates: PackPartSpec[],
  layerIndex: number,
  passThroughFromAbove: PackedPocket[] = [],
  handHolds: HandHoldMode = 'none',
  opts: LayerPackOptions = {}
): { placed: PackedPocket[]; remaining: PackPartSpec[] } {
  const W = PELICAN_1510.interiorW; // 19.75"
  const D = PELICAN_1510.interiorD; // 11.00"
  const borderY = 0.52; // Outer top/bottom foam wall against rigid Pelican shell (>= 0.27" behind outer finger scoop)
  const borderXNonHandle = 0.5; // Sturdy 1/2" side foam wall for non-handle parts
  const rib = PELICAN_1510.minRibIn; // 0.625" nominal rib -> >= 0.375" surviving wall behind staggered 0.25" finger scoops!
  const alignDeep = opts.alignDeep ?? 'front';
  const deepPreferSide = opts.deepPreferSide ?? 'right';
  const othersPreferSide = opts.othersPreferSide ?? 'left';
  const othersFirst = Boolean(opts.othersFirst);
  const maxAutoHandles = opts.maxAutoHandles ?? Infinity;
  const lidHandlesCount = opts.lidHandlesCount ?? 0;
  const interlockAlignLarge = Boolean(opts.interlockAlignLarge);
  const exhaustiveOrient = Boolean(opts.exhaustiveOrient);
  const sortOrder = opts.sortOrder ?? 'area-desc';

  const placed: PackedPocket[] = [];
  const remaining: PackPartSpec[] = [];

  // 0) First reserve exact pass-through cutouts from deep vertical parts in Layer 1 (e.g. 6" Clearing Head mirrors)
  //    so NO Layer 2 components are ever placed underneath them AND Layer 2 receives the exact matching CNC cutout!
  for (let ptIdx = 0; ptIdx < passThroughFromAbove.length; ptIdx++) {
    const src = passThroughFromAbove[ptIdx];
    const ptBase: Omit<PackedPocket, 'polygon'> = {
      id: `L${layerIndex}-PT${ptIdx}-${src.type}`,
      type: src.type,
      sku: src.sku,
      label: `Pass-through slot for ${src.shortLabel} (from Layer 1)`,
      shortLabel: `Pass-through (${src.shortLabel})`,
      layer: layerIndex,
      x: src.x,
      y: src.y,
      w: src.w,
      d: src.d,
      rotated: src.rotated,
      rotDeg: src.rotDeg,
      flipY: src.flipY,
      posture: src.posture,
      pocketDepth: Math.round(SHADOW_FOAM_70MM.thicknessIn * 100) / 100, // Full 70 mm (2.76") through-cut for 6" vertical mirror
      deepZone: true,
      stackCount: 0, // Pass-through void only — does not double-count parts!
      contour: src.contour,
      fingerNotch: 'none', // Finger grabs live on Layer 1, not down inside Layer 2
      notchPos: src.notchPos,
      notchRadius: 0,
      isPassThrough: true,
    };
    placed.push({ ...ptBase, polygon: buildPocketPolygon(ptBase) });
  }

  // Separate full-length handles from other items
  const handles = candidates.filter((c) => c.type === 'handle');
  const others = candidates.filter((c) => c.type !== 'handle');

  // If the kit has deep vertical parts on Layer 1 (aligned to front), reserve bottom strip so handles can't starve them
  const maxDeepD =
    layerIndex === 0 && !othersFirst
      ? others.reduce((m, c) => (c.deepZone ? Math.max(m, c.d) : m), 0)
      : 0;
  const handleBottomLimitY =
    maxDeepD > 0 ? D - borderY - maxDeepD - rib : D - borderY;

  let handleIdx = 0;
  let autoHandlesPlaced = 0;
  const occupied: Box2D[] = placed.flatMap((p) => getContourSubBoxes(p));

  const placeHandlesPass = () => {
    const minScanY = layerIndex === 0 ? borderY : 2.68;
    const maxScanY =
      layerIndex === 0
        ? handleBottomLimitY - 1.375 + 0.02
        : D - 2.45 - 0.22 - 1.375 + 0.005;

    for (const h of handles) {
      // Respect maxAutoHandles cap on Layer 1 (never blocks handles explicitly locked to Layer 1!)
      if (layerIndex === 0 && h.lockedLayer === undefined && autoHandlesPlaced >= maxAutoHandles) {
        remaining.push(h);
        continue;
      }

      let placedY: number | null = null;
      const limitY =
        layerIndex === 0
          ? handleBottomLimitY - h.d + 0.02
          : Math.min(maxScanY, D - 2.45 - 0.22 - h.d + 0.005);

      for (let ty = minScanY; ty <= limitY; ty += 0.05) {
        const cand: Box2D = { x: PELICAN_1510.endBumperIn, y: ty, w: h.w, d: h.d };
        if (layerIndex === 1 && overlapsWheelWells(cand)) continue;
        if (overlapsHandHolds(cand, handHolds)) continue;
        let collides = false;
        for (const occ of occupied) {
          const inflated: Box2D = {
            x: occ.x - rib,
            y: occ.y - rib,
            w: occ.w + rib * 2,
            d: occ.d + rib * 2,
          };
          if (rectsOverlap(cand, inflated)) {
            collides = true;
            break;
          }
        }
        if (!collides) {
          placedY = ty;
          break;
        }
      }

      if (placedY !== null) {
        const pocketBase: Omit<PackedPocket, 'polygon'> = {
          id: `L${layerIndex}-H${handleIdx}`,
          type: h.type,
          sku: h.sku,
          label: h.label,
          shortLabel: h.shortLabel,
          layer: layerIndex,
          x: PELICAN_1510.endBumperIn, // 0.125" end bumper pad at left rigid Pelican wall
          y: Math.round(placedY * 1000) / 1000,
          w: h.w,
          d: h.d,
          rotated: false,
          pocketDepth: h.pocketDepth,
          deepZone: false,
          stackCount: h.stackCount,
          contour: h.contour,
          fingerNotch: 'top-bottom',
          notchPos: handleIdx % 2 === 0 ? 0.36 : 0.64, // Staggered finger grabs so ribs stay thick!
          notchRadius: FINGER_NOTCH_RADIUS,
          partKeys: h.partKeys,
        };
        placed.push({ ...pocketBase, polygon: buildPocketPolygon(pocketBase) });
        occupied.push({ x: pocketBase.x, y: pocketBase.y, w: pocketBase.w, d: pocketBase.d });
        handleIdx++;
        if (h.lockedLayer === undefined) autoHandlesPlaced++;
      } else {
        remaining.push(h);
      }
    }
  };

  const placeOthersPass = () => {
    // Sort: deep parts first, then by chosen bin-packing heuristic
    const sortedOthers = [...others].sort((a, b) => {
      if (a.deepZone !== b.deepZone) return a.deepZone ? -1 : 1;
      if (sortOrder === 'width-desc') return b.w - a.w || b.d - a.d;
      if (sortOrder === 'height-desc') return b.d - a.d || b.w - a.w;
      return b.w * b.d - a.w * a.d;
    });

    const stepX = 0.125;
    const stepY = 0.125;
    let alignLargePlacedCount = 0;

    for (let i = 0; i < sortedOthers.length; i++) {
      const part = sortedOthers[i];

      // CRITICAL 3D COLLISION RULE:
      // Any part deeper than a single 70 mm (2.76") tray (e.g., 6" vertical Clearing Head with deepZone: true)
      // spans BOTH trays vertically and can ONLY be placed on Layer 1 (where Layer 2 reserves a matching pass-through).
      if (layerIndex > 0 && (part.deepZone || part.pocketDepth > SHADOW_FOAM_70MM.thicknessIn + 0.01)) {
        remaining.push(part);
        continue;
      }

      const mustAvoidWheelWells = part.deepZone || layerIndex === 1;
      let bestPos: {
        x: number;
        y: number;
        w: number;
        d: number;
        rotated: boolean;
        rotDeg?: 0 | 90 | 180 | 270;
        flipY?: boolean;
        score: number;
      } | null = null;

      const orientations: Array<{
        w: number;
        d: number;
        rotated: boolean;
        rotDeg?: 0 | 90 | 180 | 270;
        flipY?: boolean;
        penalty: number;
      }> = [{ w: part.w, d: part.d, rotated: false, rotDeg: part.rotDeg, flipY: part.flipY, penalty: 0 }];

      if (part.contour === 'alignRing') {
        // All 4 flat orientations of 6" Align Rings (stem right-rear, right-front, left-front, left-rear)
        orientations.push(
          { w: part.w, d: part.d, rotated: false, rotDeg: 0, flipY: true, penalty: 0.4 },
          { w: part.w, d: part.d, rotated: false, rotDeg: 180, flipY: false, penalty: 0.6 },
          { w: part.w, d: part.d, rotated: false, rotDeg: 180, flipY: true, penalty: 0.8 }
        );
      } else if (part.contour === 'alignLarge') {
        // Head-to-tail 180° interlocking for PYRO ALIGN Large End bodies (+ face-down flipY in exhaustive overflow search)
        if (interlockAlignLarge && alignLargePlacedCount % 2 === 0) {
          orientations[0].penalty = 0.5;
          orientations.push({ w: part.w, d: part.d, rotated: false, rotDeg: 180, flipY: false, penalty: 0 });
        } else {
          orientations.push({ w: part.w, d: part.d, rotated: false, rotDeg: 180, flipY: false, penalty: 0.9 });
        }
        if (exhaustiveOrient) {
          orientations.push(
            { w: part.w, d: part.d, rotated: false, rotDeg: 0, flipY: true, penalty: 1.1 },
            { w: part.w, d: part.d, rotated: false, rotDeg: 180, flipY: true, penalty: 1.2 }
          );
        }
      } else if (part.contour === 'alignSmall') {
        orientations.push(
          { w: part.w, d: part.d, rotated: false, rotDeg: 180, flipY: false, penalty: 0.4 },
          { w: part.d, d: part.w, rotated: true, rotDeg: 270, flipY: false, penalty: 1.4 },
          { w: part.d, d: part.w, rotated: true, rotDeg: 90, flipY: false, penalty: 1.5 }
        );
        if (exhaustiveOrient) {
          orientations.push(
            { w: part.w, d: part.d, rotated: false, rotDeg: 0, flipY: true, penalty: 1.0 },
            { w: part.w, d: part.d, rotated: false, rotDeg: 180, flipY: true, penalty: 1.1 },
            { w: part.d, d: part.w, rotated: true, rotDeg: 270, flipY: true, penalty: 1.7 },
            { w: part.d, d: part.w, rotated: true, rotDeg: 90, flipY: true, penalty: 1.8 }
          );
        }
      } else if (part.contour === 'tamperT' || part.contour === 'brushStepped') {
        orientations.push(
          { w: part.w, d: part.d, rotated: false, rotDeg: 180, penalty: 0.4 },
          { w: part.d, d: part.w, rotated: true, rotDeg: 270, penalty: 1.4 },
          { w: part.d, d: part.w, rotated: true, rotDeg: 90, penalty: 1.5 }
        );
      } else {
        if (part.allowRotate && Math.abs(part.w - part.d) > 0.2) {
          orientations.push({ w: part.d, d: part.w, rotated: true, rotDeg: part.rotDeg, penalty: 1.5 });
        }
        // Allow auto-interlocking 180° flip (+ 90°/270° in exhaustive overflow search) for unlocked vertical Clearing Heads!
        if (part.contour === 'clearingL' && part.autoOrientAllowed) {
          orientations.push({ w: part.w, d: part.d, rotated: false, rotDeg: 180, penalty: 0.9 });
          if (exhaustiveOrient) {
            orientations.push(
              { w: part.d, d: part.w, rotated: false, rotDeg: 90, penalty: 1.6 },
              { w: part.d, d: part.w, rotated: false, rotDeg: 270, penalty: 1.7 }
            );
          }
        }
      }

      const borderYNoScoop = 0.33; // 1/3" solid Shadow Foam backed by rigid Pelican wall when no finger scoop faces +/-Y
      const handHoldKeepOuts = getHandHoldKeepOuts(handHolds);
      const wheelKeepOuts = mustAvoidWheelWells
        ? PELICAN_1510.wheelWells.map((ww) => ({
            x0: ww.x,
            y0: ww.y === 0 ? 0 : ww.y - 0.22,
            x1: ww.x + ww.w + 0.26,
            y1: (ww.y === 0 ? 0 : ww.y - 0.22) + ww.d + 0.22,
          }))
        : [];
      const lidBands =
        part.deepZone && lidHandlesCount > 0
          ? LID_HANDLE_SLOT_SVG_Y.slice(0, Math.min(4, lidHandlesCount))
          : [];
      const pushDeepFront = part.deepZone && alignDeep === 'front';
      const pushXRight = part.deepZone ? deepPreferSide === 'right' : othersPreferSide === 'right';
      const xWeight = part.deepZone ? 0.45 : 0.35;

      for (const o of orientations) {
        if (bestPos && o.penalty >= bestPos.score) continue;

        const isVertRot =
          part.contour === 'clearingL'
            ? o.rotDeg === 90 || o.rotDeg === 270
            : o.rotated || o.rotDeg === 90 || o.rotDeg === 270;
        const hasTopBotScoop =
          part.fingerNotch !== 'none' &&
          (isVertRot ? part.fingerNotch === 'sides' : part.fingerNotch === 'top-bottom');
        const hasSideScoop =
          part.fingerNotch !== 'none' &&
          (isVertRot ? part.fingerNotch === 'top-bottom' : part.fingerNotch === 'sides');
        const effectiveBorderY = hasTopBotScoop ? borderY : borderYNoScoop;
        const extraX =
          part.fingerNotch === 'sides' && !isVertRot
            ? 0.25
            : hasSideScoop
              ? 0.02
              : 0;
        const minX = borderXNonHandle + extraX;
        const maxX = W - borderXNonHandle - extraX - o.w;
        const minY = effectiveBorderY;
        const maxY = D - effectiveBorderY - o.d;
        if (maxX < minX - 0.001 || maxY < minY - 0.001) continue;

        // Precompute local sub-boxes ONCE per orientation (zero inner-loop allocation!)
        const localBoxes = getContourSubBoxes({
          x: 0,
          y: 0,
          w: o.w,
          d: o.d,
          contour: part.contour,
          rotated: o.rotated,
          rotDeg: o.rotDeg,
          flipY: o.flipY,
          posture: part.posture,
        });
        const padX = part.fingerNotch === 'sides' && !isVertRot ? rib + 0.25 : rib;
        const padY = rib;
        const occLen = occupied.length;
        const occX0 = new Float64Array(occLen);
        const occY0 = new Float64Array(occLen);
        const occX1 = new Float64Array(occLen);
        const occY1 = new Float64Array(occLen);
        for (let oi = 0; oi < occLen; oi++) {
          const occ = occupied[oi];
          occX0[oi] = occ.x - padX + 0.001;
          occY0[oi] = occ.y - padY + 0.001;
          occX1[oi] = occ.x + occ.w + padX - 0.001;
          occY1[oi] = occ.y + occ.d + padY - 0.001;
        }

        // Build deduplicated yCandidates sorted by ascending yScore (enables exact branch-and-bound pruning!)
        const ySet = new Set<number>();
        const yCandidates: number[] = [];
        const addY = (v: number) => {
          const k = Math.round(v * 1000);
          if (!ySet.has(k)) {
            ySet.add(k);
            yCandidates.push(v);
          }
        };
        for (let ty = minY; ty <= maxY - 0.02; ty += stepY) addY(ty);
        for (let oi = 0; oi < occLen; oi++) {
          const occ = occupied[oi];
          const snapY = Math.round((occ.y + occ.d + rib + 0.002) * 1000) / 1000;
          if (snapY >= minY - 0.001 && snapY <= maxY + 0.001) addY(snapY);
        }
        const centerY = (D - o.d) * 0.5;
        if (centerY >= minY - 0.001 && centerY <= maxY + 0.001) addY(centerY);
        addY(maxY);
        yCandidates.sort((a, b) => (pushDeepFront ? b - a : a - b));

        // Build xCandidates sorted by ascending preferX (first valid tx per row is guaranteed row-optimal!)
        const xCandidates: number[] = [];
        for (let tx = minX; tx <= maxX - 0.02; tx += stepX) xCandidates.push(tx);
        xCandidates.push(maxX);
        if (pushXRight) xCandidates.reverse();

        const lbLen = localBoxes.length;
        const hhLen = handHoldKeepOuts.length;
        const wwLen = wheelKeepOuts.length;
        const lidLen = lidBands.length;

        for (let yi = 0; yi < yCandidates.length; yi++) {
          const ty = yCandidates[yi];
          const yScore = pushDeepFront ? (maxY - ty) * 3.2 : ty * 3.0;
          // Exact branch-and-bound: since preferX >= 0 and yScore is non-decreasing, no later row can beat bestPos!
          if (bestPos && yScore + o.penalty >= bestPos.score) break;

          // Quick row-level closed-lid handle precheck (independent of tx!)
          if (lidLen > 0) {
            let hitsLid = false;
            for (let li = 0; li < lbLen && !hitsLid; li++) {
              const by0 = ty + localBoxes[li].y;
              const by1 = by0 + localBoxes[li].d;
              for (let bi = 0; bi < lidLen; bi++) {
                if (by0 < lidBands[bi][1] - 0.001 && by1 > lidBands[bi][0] + 0.001) {
                  hitsLid = true;
                  break;
                }
              }
            }
            if (hitsLid) continue;
          }

          for (let xi = 0; xi < xCandidates.length; xi++) {
            const tx = xCandidates[xi];
            const preferX = pushXRight ? (W - (tx + o.w)) * xWeight : tx * xWeight;
            const score = yScore + preferX + o.penalty;
            // Exact branch-and-bound within row: preferX is non-decreasing!
            if (bestPos && score >= bestPos.score) break;

            let blocked = false;
            for (let li = 0; li < lbLen; li++) {
              const lb = localBoxes[li];
              const bx0 = tx + lb.x;
              const by0 = ty + lb.y;
              const bx1 = bx0 + lb.w;
              const by1 = by0 + lb.d;

              for (let wi = 0; wi < wwLen; wi++) {
                const ww = wheelKeepOuts[wi];
                if (bx0 < ww.x1 - 0.001 && bx1 > ww.x0 + 0.001 && by0 < ww.y1 - 0.001 && by1 > ww.y0 + 0.001) {
                  blocked = true;
                  break;
                }
              }
              if (blocked) break;

              for (let hi = 0; hi < hhLen; hi++) {
                const ko = handHoldKeepOuts[hi];
                if (bx0 < ko.x + ko.w - 0.001 && bx1 > ko.x + 0.001 && by0 < ko.y + ko.d - 0.001 && by1 > ko.y + 0.001) {
                  blocked = true;
                  break;
                }
              }
              if (blocked) break;

              for (let oi = 0; oi < occLen; oi++) {
                if (bx0 < occX1[oi] && bx1 > occX0[oi] && by0 < occY1[oi] && by1 > occY0[oi]) {
                  blocked = true;
                  break;
                }
              }
              if (blocked) break;
            }
            if (blocked) continue;

            bestPos = {
              x: tx,
              y: ty,
              w: o.w,
              d: o.d,
              rotated: o.rotated,
              rotDeg: o.rotDeg,
              flipY: o.flipY,
              score,
            };
            // First valid tx in sorted xCandidates is strictly optimal for this row!
            break;
          }
        }
      }

      if (!bestPos) {
        remaining.push(part);
        continue;
      }

      const isVertBest =
        part.contour === 'clearingL'
          ? bestPos.rotDeg === 90 || bestPos.rotDeg === 270
          : bestPos.rotated || bestPos.rotDeg === 90 || bestPos.rotDeg === 270;
      const resolvedNotch: 'top-bottom' | 'sides' | 'none' =
        part.fingerNotch === 'none'
          ? 'none'
          : isVertBest
            ? part.fingerNotch === 'sides'
              ? 'top-bottom'
              : 'sides'
            : part.fingerNotch;

      const pocketBase: Omit<PackedPocket, 'polygon'> = {
        id: `L${layerIndex}-P${i}-${part.type}`,
        type: part.type,
        sku: part.sku,
        label: part.label,
        shortLabel: part.shortLabel,
        layer: layerIndex,
        x: Math.round(bestPos.x * 1000) / 1000,
        y: Math.round(bestPos.y * 1000) / 1000,
        w: Math.round(bestPos.w * 1000) / 1000,
        d: Math.round(bestPos.d * 1000) / 1000,
        rotated: bestPos.rotated,
        rotDeg: bestPos.rotDeg,
        flipY: bestPos.flipY,
        posture: part.posture,
        pocketDepth: part.pocketDepth,
        deepZone: part.deepZone,
        stackCount: part.stackCount,
        contour: part.contour,
        fingerNotch: resolvedNotch,
        notchPos: 0.5,
        notchRadius: FINGER_NOTCH_RADIUS,
        partKeys: part.partKeys,
      };

      placed.push({
        ...pocketBase,
        polygon: buildPocketPolygon(pocketBase),
        stepShelf: buildMirrorUpStepShelf(pocketBase),
        islandPolygon: buildRingIslandPolygon(pocketBase),
      });
      occupied.push(...getContourSubBoxes(pocketBase));
      if (part.contour === 'alignLarge') alignLargePlacedCount++;
    }
  };

  if (othersFirst) {
    placeOthersPass();
    placeHandlesPass();
  } else {
    placeHandlesPass();
    placeOthersPass();
  }

  // Gently center placed rows vertically inside 11.00" tray when there is spare vertical room
  // (Skip shifting when Layer 1 has front-aligned deep heads that leave Layer 2 corridor open, or on Layer 2 with locked pass-throughs!)
  const hasDeepFrontLocked =
    layerIndex === 0 && alignDeep === 'front' && placed.some((p) => p.deepZone);
  if (placed.length > 0 && passThroughFromAbove.length === 0 && !hasDeepFrontLocked) {
    const minY = Math.min(...placed.map((p) => p.y));
    const maxY = Math.max(...placed.map((p) => p.y + p.d));
    const spanY = maxY - minY;
    const idealStart = (D - spanY) * 0.5;
    const shift = idealStart - minY;
    if (Math.abs(shift) > 0.08 && minY + shift >= borderY && maxY + shift <= D - borderY) {
      const shiftSafe = placed.every((p) => {
        const shiftedBoxes = getContourSubBoxes({ ...p, y: p.y + shift });
        if (shiftedBoxes.some((b) => overlapsHandHolds(b, handHolds))) return false;
        if (
          p.deepZone &&
          lidHandlesCount > 0 &&
          shiftedBoxes.some((b) => overlapsClosedLidHandles(b, lidHandlesCount))
        ) {
          return false;
        }
        if (!p.deepZone && layerIndex === 0) return true;
        return !shiftedBoxes.some((b) => overlapsWheelWells(b));
      });
      if (shiftSafe) {
        for (const p of placed) {
          p.y = Math.round((p.y + shift) * 1000) / 1000;
          p.polygon = buildPocketPolygon(p);
          p.stepShelf = buildMirrorUpStepShelf(p);
          p.islandPolygon = buildRingIslandPolygon(p);
        }
      }
    }
  }

  return { placed, remaining };
}

function auditFoamSafety(layers: FoamLayerPlan[]): FoamSafetyAudit {
  let minRib = 1.5;
  let wheelWellsClear = true;
  let handlesUseEndBumpers = false;

  for (const layer of layers) {
    const pockets = layer.pockets;
    const pocketBoxes = pockets.map((p) => getContourSubBoxes(p));
    for (let i = 0; i < pockets.length; i++) {
      const a = pockets[i];
      const aBoxes = pocketBoxes[i];
      if (a.type === 'handle') handlesUseEndBumpers = true;
      if ((a.deepZone || layer.layerIndex === 1) && aBoxes.some((ab) => overlapsWheelWells(ab))) {
        wheelWellsClear = false;
      }
      for (let j = i + 1; j < pockets.length; j++) {
        const bBoxes = pocketBoxes[j];
        let pairMin = Infinity;
        for (const ab of aBoxes) {
          for (const bb of bBoxes) {
            const dx = Math.max(0, Math.max(ab.x - (bb.x + bb.w), bb.x - (ab.x + ab.w)));
            const dy = Math.max(0, Math.max(ab.y - (bb.y + bb.d), bb.y - (ab.y + ab.d)));
            const dist = Math.hypot(dx, dy);
            if (dist < pairMin) pairMin = dist;
          }
        }
        if (pairMin < minRib) {
          minRib = pairMin;
        }
      }
    }
  }

  const roundedRib = Math.round(minRib * 1000) / 1000;
  // Staggered scoops mean only one 0.25" scoop encroaches on a rib at any X coordinate
  const minBehindNotch = Math.max(0, Math.round((roundedRib - FINGER_NOTCH_RADIUS) * 1000) / 1000);
  const status: FoamSafetyAudit['status'] =
    !wheelWellsClear || minBehindNotch < 0.3 ? 'warn' : minBehindNotch < 0.36 ? 'tight' : 'pass';

  return {
    minRibIn: roundedRib,
    minBehindNotchIn: minBehindNotch,
    wheelWellsClear,
    handlesUseEndBumpers,
    status,
    summaryText:
      status === 'pass'
        ? `CNC safe · ${roundedRib.toFixed(2)}" ribs (${minBehindNotch.toFixed(2)}" behind finger scoops) · Wheel wells clear`
        : !wheelWellsClear
          ? 'Wheel-well interference detected'
          : `Tight foam web (${minBehindNotch.toFixed(2)}" behind scoops)`,
  };
}

/**
 * Strict 3D bounding-volume & cross-layer collision verifier.
 * Guarantees that ZERO placed parts overlap in 3D (within a tray or vertically across Layer 1 & Layer 2)
 * or clip Pelican 1510 interior walls/wheel wells. Any colliding pocket is excluded into overflow.
 */
function enforceZero3dCollisions(
  layers: FoamLayerPlan[],
  overflow: PackPartSpec[],
  lidHandlesCount = 0
): void {
  const trayH = SHADOW_FOAM_70MM.thicknessIn; // 2.756"
  const zSpan = (p: PackedPocket): [number, number] => {
    if (p.deepZone) return [0, trayH * 2]; // Spans full 2× 70 mm height
    return p.layer === 0 ? [trayH, trayH * 2] : [0, trayH];
  };

  interface AcceptedBox {
    pocket: PackedPocket;
    zMin: number;
    zMax: number;
  }

  const accepted: AcceptedBox[] = [];
  const rejectedDeepSources = new Set<string>();

  for (const layer of layers) {
    const kept: PackedPocket[] = [];
    for (const p of layer.pockets) {
      if (p.isPassThrough) {
        // Keep pass-through only if its Layer 1 source wasn't rejected
        const key = `${p.x.toFixed(3)}:${p.y.toFixed(3)}:${p.w.toFixed(3)}:${p.d.toFixed(3)}`;
        if (!rejectedDeepSources.has(key)) {
          kept.push(p);
        }
        continue;
      }

      const [zMin, zMax] = zSpan(p);
      const outOfBounds =
        p.x < -0.01 ||
        p.y < -0.01 ||
        p.x + p.w > PELICAN_1510.interiorW + 0.01 ||
        p.y + p.d > PELICAN_1510.interiorD + 0.01;
      const pBoxes = getContourSubBoxes(p);
      const hitsWheelWell =
        (p.deepZone || p.layer === 1) && pBoxes.some((b) => overlapsWheelWells(b));
      const hitsHandHold = pBoxes.some((b) => overlapsHandHolds(b, layer.handHolds));
      const hitsClosedLidHandle =
        p.deepZone &&
        lidHandlesCount > 0 &&
        pBoxes.some((b) => overlapsClosedLidHandles(b, lidHandlesCount));

      let collides3d = outOfBounds || hitsWheelWell || hitsHandHold || hitsClosedLidHandle;
      if (!collides3d) {
        for (const acc of accepted) {
          const zOverlap = zMin < acc.zMax - 0.01 && zMax > acc.zMin + 0.01;
          if (!zOverlap) continue;
          const accBoxes = getContourSubBoxes(acc.pocket);
          const xyOverlap = pBoxes.some((pb) => accBoxes.some((ab) => rectsOverlap(pb, ab)));
          if (xyOverlap) {
            collides3d = true;
            break;
          }
        }
      }

      if (collides3d) {
        if (p.deepZone) {
          rejectedDeepSources.add(
            `${p.x.toFixed(3)}:${p.y.toFixed(3)}:${p.w.toFixed(3)}:${p.d.toFixed(3)}`
          );
        }
        overflow.push({
          type: p.type,
          sku: p.sku,
          label: p.label,
          shortLabel: p.shortLabel,
          w: p.w,
          d: p.d,
          pocketDepth: p.pocketDepth,
          deepZone: p.deepZone,
          stackCount: p.stackCount,
          contour: p.contour,
          fingerNotch: p.fingerNotch,
          allowRotate: false,
          partKeys: p.partKeys,
        });
      } else {
        accepted.push({ pocket: p, zMin, zMax });
        kept.push(p);
      }
    }
    layer.pockets = kept;
  }
}

/**
 * Evaluates multiple zero-collision 2-layer packing strategies for a single Pelican 1510 case
 * (front-aligned vs rear-aligned deep heads, handles-first vs accessories-first on Layer 2,
 * and progressively offloading auto handles to Layer 2 to free Layer 1 for extra heads/large parts)
 * to maximize 1-case capacity before ever requiring a second case!
 */
function packSingleCaseOptimal(
  layer0Specs: PackPartSpec[],
  layer1ForcedSpecs: PackPartSpec[],
  l0HandHolds: HandHoldMode,
  l1HandHolds: HandHoldMode,
  titlePrefix: string,
  alwaysCreateLayer1: boolean,
  lidHandlesCount = 0
): { layers: FoamLayerPlan[]; overflow: PackPartSpec[] } {
  const trayArea = PELICAN_1510.interiorW * PELICAN_1510.interiorD;
  const autoL0HandleCount = layer0Specs.filter(
    (s) => s.type === 'handle' && s.lockedLayer === undefined
  ).length;
  const alignLargeCount =
    layer0Specs.filter((s) => s.type === 'pyroAlignLarge').length +
    layer1ForcedSpecs.filter((s) => s.type === 'pyroAlignLarge').length;
  const hasAlignLarge = alignLargeCount >= 1;
  const hasMultiAlignLarge = alignLargeCount >= 2;
  const hasAutoL1Rings = layer1ForcedSpecs.some(
    (s) => s.type === 'pyroAlignRing' && s.lockedLayer === undefined
  );

  interface CandidatePolicy {
    l0Align: 'front' | 'rear';
    l0OthersFirst: boolean;
    maxAutoL1Handles: number;
    l1OthersFirst: boolean;
    interlockAlignLarge?: boolean;
    deepPreferSide?: 'right' | 'left';
    l0PreferSide?: 'left' | 'right';
    l1PreferSide?: 'left' | 'right';
    ringOnLayer0?: boolean;
    exhaustiveOrient?: boolean;
    sortOrder?: 'area-desc' | 'width-desc' | 'height-desc';
    ergonomicBonus: number;
  }

  // Primary ergonomic strategies evaluated first (if any fits 100% of parts cleanly, we keep the neatest one!)
  // When lid rack handles are mounted, prefer rear-aligned vertical heads (under the empty rear MOLLE strip) so base handles stay neatly on Layer 1!
  const basePolicies: CandidatePolicy[] = [
    { l0Align: 'front', l0OthersFirst: false, maxAutoL1Handles: Infinity, l1OthersFirst: false, ergonomicBonus: 40 },
    { l0Align: 'front', l0OthersFirst: false, maxAutoL1Handles: Infinity, l1OthersFirst: true, ergonomicBonus: 35 },
    { l0Align: 'rear', l0OthersFirst: true, maxAutoL1Handles: Infinity, l1OthersFirst: false, ergonomicBonus: lidHandlesCount > 0 ? 46 : 25 },
    { l0Align: 'rear', l0OthersFirst: true, maxAutoL1Handles: Infinity, l1OthersFirst: true, ergonomicBonus: lidHandlesCount > 0 ? 44 : 20 },
  ];
  if (hasAlignLarge) {
    basePolicies.push(
      { l0Align: 'front', l0OthersFirst: false, maxAutoL1Handles: Infinity, l1OthersFirst: false, interlockAlignLarge: true, ergonomicBonus: 38 },
      { l0Align: 'front', l0OthersFirst: false, maxAutoL1Handles: Infinity, l1OthersFirst: true, interlockAlignLarge: true, ergonomicBonus: 34 },
      { l0Align: 'rear', l0OthersFirst: true, maxAutoL1Handles: Infinity, l1OthersFirst: false, interlockAlignLarge: true, ergonomicBonus: 24 }
    );
  }

  // Exhaustive single-case overflow optimizer: only invoked when primary ergonomic policies still overflow!
  // Explores handle offloading, left/right deep placement, Layer 1 vs Layer 2 placement for auto rings,
  // full 90°/270° vertical Clearing Head rotations + flipY orientations, and alternative bin-packing sort orders.
  const buildExhaustivePolicies = (): CandidatePolicy[] => {
    const out: CandidatePolicy[] = [];
    const handleCaps: number[] = [Infinity];
    for (let cap = Math.min(3, autoL0HandleCount - 1); cap >= 0; cap--) {
      handleCaps.push(cap);
    }
    const deepSides: Array<'right' | 'left'> = ['right', 'left'];
    const aligns: Array<'front' | 'rear'> = lidHandlesCount > 0 ? ['rear', 'front'] : ['front', 'rear'];
    const ringModes: boolean[] = hasAutoL1Rings ? [false, true] : [false];

    // Tier 1: exhaustive orientations + side flipping + handle offload (keep auto rings on Layer 2 first)
    for (const ringOnL0 of ringModes) {
      for (const cap of handleCaps) {
        for (const align of aligns) {
          for (const deepSide of deepSides) {
            const bonus = (ringOnL0 ? 0 : 10) + (cap === Infinity ? 8 : cap);
            out.push(
              {
                l0Align: align,
                l0OthersFirst: align === 'rear',
                maxAutoL1Handles: cap,
                l1OthersFirst: false,
                interlockAlignLarge: hasMultiAlignLarge,
                deepPreferSide: deepSide,
                l1PreferSide: deepSide === 'left' ? 'right' : 'left',
                ringOnLayer0: ringOnL0,
                exhaustiveOrient: true,
                ergonomicBonus: bonus + 3,
              },
              {
                l0Align: align,
                l0OthersFirst: align !== 'rear',
                maxAutoL1Handles: cap,
                l1OthersFirst: true,
                interlockAlignLarge: hasAlignLarge,
                deepPreferSide: deepSide,
                l0PreferSide: deepSide === 'right' ? 'left' : 'right',
                l1PreferSide: deepSide === 'left' ? 'right' : 'left',
                ringOnLayer0: ringOnL0,
                exhaustiveOrient: true,
                ergonomicBonus: bonus + 1,
              }
            );
          }
        }
      }
    }

    // Tier 2: alternative sort orders (width-desc / height-desc) if area-desc got stuck
    for (const sortOrder of ['width-desc', 'height-desc'] as const) {
      for (const ringOnL0 of ringModes) {
        for (const align of aligns) {
          out.push({
            l0Align: align,
            l0OthersFirst: align === 'rear',
            maxAutoL1Handles: autoL0HandleCount > 0 ? 0 : Infinity,
            l1OthersFirst: true,
            interlockAlignLarge: hasAlignLarge,
            deepPreferSide: 'left',
            l1PreferSide: 'right',
            ringOnLayer0: ringOnL0,
            exhaustiveOrient: true,
            sortOrder,
            ergonomicBonus: 2,
          });
        }
      }
    }
    return out;
  };

  const evaluatePolicy = (pol: CandidatePolicy) => {
    const autoRingsToL0 = pol.ringOnLayer0
      ? layer1ForcedSpecs.filter((s) => s.type === 'pyroAlignRing' && s.lockedLayer === undefined)
      : [];
    const effectiveL0Specs = autoRingsToL0.length > 0 ? [...layer0Specs, ...autoRingsToL0] : layer0Specs;
    const effectiveL1Forced =
      autoRingsToL0.length > 0
        ? layer1ForcedSpecs.filter((s) => !(s.type === 'pyroAlignRing' && s.lockedLayer === undefined))
        : layer1ForcedSpecs;

    const l0Res = packIntoFoamLayer(effectiveL0Specs, 0, [], l0HandHolds, {
      alignDeep: pol.l0Align,
      deepPreferSide: pol.deepPreferSide,
      othersPreferSide: pol.l0PreferSide,
      othersFirst: pol.l0OthersFirst,
      maxAutoHandles: pol.maxAutoL1Handles,
      lidHandlesCount,
      interlockAlignLarge: pol.interlockAlignLarge,
      exhaustiveOrient: pol.exhaustiveOrient,
      sortOrder: pol.sortOrder,
    });
    const l0DeepPockets = l0Res.placed.filter((p) => p.deepZone);
    const overflowFromL0Locked = l0Res.remaining.filter((p) => p.lockedLayer === 0);
    const spillToL1 = l0Res.remaining.filter((p) => p.lockedLayer !== 0);
    const l1Candidates = [...effectiveL1Forced, ...spillToL1];
    const needsLayer2 = l1Candidates.length > 0 || l0DeepPockets.length > 0;

    const layers: FoamLayerPlan[] = [];
    if (l0Res.placed.length > 0 || needsLayer2 || alwaysCreateLayer1) {
      layers.push({
        layerIndex: 0,
        title: `${titlePrefix}Layer 1: Upper 70 mm Shadow Foam Yellow tray (above wheel wells)`,
        foamThicknessIn: Math.round(SHADOW_FOAM_70MM.thicknessIn * 100) / 100,
        pockets: l0Res.placed,
        utilizationPct: Math.min(
          100,
          Math.round((l0Res.placed.reduce((acc, p) => acc + p.w * p.d, 0) / trayArea) * 100)
        ),
        hasWheelWellNotches: false,
        handHolds: l0HandHolds,
        outerPolygon: buildTrayOuterPolygon(false, l0HandHolds),
      });
    }

    let overflowFromL1: PackPartSpec[] = [];
    if (needsLayer2) {
      const l1Res = packIntoFoamLayer(l1Candidates, 1, l0DeepPockets, l1HandHolds, {
        othersFirst: pol.l1OthersFirst,
        othersPreferSide: pol.l1PreferSide,
        interlockAlignLarge: pol.interlockAlignLarge,
        exhaustiveOrient: pol.exhaustiveOrient,
        sortOrder: pol.sortOrder,
      });
      layers.push({
        layerIndex: 1,
        title: `${titlePrefix}Layer 2: Lower 70 mm Shadow Foam Yellow tray (notched for wheel wells)`,
        foamThicknessIn: Math.round(SHADOW_FOAM_70MM.thicknessIn * 100) / 100,
        pockets: l1Res.placed,
        utilizationPct: Math.min(
          100,
          Math.round((l1Res.placed.reduce((acc, p) => acc + p.w * p.d, 0) / trayArea) * 100)
        ),
        hasWheelWellNotches: true,
        handHolds: l1HandHolds,
        outerPolygon: buildTrayOuterPolygon(true, l1HandHolds),
      });
      overflowFromL1 = l1Res.remaining;
    }

    const overflow = [...overflowFromL0Locked, ...overflowFromL1];
    enforceZero3dCollisions(layers, overflow, lidHandlesCount);

    for (const l of layers) {
      const used = l.pockets.reduce((acc, p) => acc + p.w * p.d, 0);
      l.utilizationPct = Math.min(100, Math.round((used / trayArea) * 100));
    }

    const packedQty = layers.reduce(
      (acc, l) => acc + l.pockets.reduce((s, p) => s + p.stackCount, 0),
      0
    );
    const overflowQty = overflow.reduce((acc, o) => acc + o.stackCount, 0);
    const layer0Pockets = layers[0] ? layers[0].pockets.filter((p) => !p.isPassThrough).length : 0;
    // Score: maximize packed parts first (10000 per part!), minimize trays if all fit,
    // keep quick-grab parts on Layer 1 (+50 per Layer 1 pocket), and prefer clean ergonomic layouts!
    const score =
      packedQty * 10000 -
      overflowQty * 10000 -
      layers.length * 100 +
      layer0Pockets * 50 +
      pol.ergonomicBonus;

    return { layers, overflow, overflowQty, score };
  };

  let best = evaluatePolicy(basePolicies[0]);
  for (let i = 1; i < basePolicies.length; i++) {
    const res = evaluatePolicy(basePolicies[i]);
    if (res.score > best.score) best = res;
  }

  // If primary ergonomic strategies still have overflow, run exhaustive single-case search before ever recommending Case 2!
  if (best.overflowQty > 0) {
    const exhaustive = buildExhaustivePolicies();
    for (const pol of exhaustive) {
      const res = evaluatePolicy(pol);
      if (res.score > best.score) best = res;
      if (best.overflowQty === 0) break;
    }
  }

  return { layers: best.layers, overflow: best.overflow };
}

export function computePelican1510Pack(
  state: KitState,
  layoutMode: FoamLayoutMode = 'quick-grab',
  overrides: FoamPlacementOverrides = {},
  headOrientations: HeadOrientationOverrides = {},
  layerHandHolds: LayerHandHoldConfig = {}
): CasePackPlan {
  const {
    orderItems,
    lidHandlesCount,
    omittedPartCount,
    totalIndividualParts,
    layer0Specs,
    layer1ForcedSpecs,
    lidPartKeys,
    omittedPartKeys,
  } = collectKitPartSpecs(state, layoutMode, overrides, headOrientations);
  const trayArea = PELICAN_1510.interiorW * PELICAN_1510.interiorD;

  const l0HandHolds: HandHoldMode = layerHandHolds[0] ?? 'none';
  const l1HandHolds: HandHoldMode = layerHandHolds[1] ?? 'none';

  // Optimize Case 1 across all valid 2-layer arrangements to maximize single-case capacity before overflowing!
  const c1 = packSingleCaseOptimal(
    layer0Specs,
    layer1ForcedSpecs,
    l0HandHolds,
    l1HandHolds,
    '',
    orderItems.length > 0,
    lidHandlesCount
  );
  const layers = c1.layers;
  const case1Overflow = c1.overflow;

  const case1OverflowCount = case1Overflow.reduce((acc, o) => acc + o.stackCount, 0);
  const case1PackedInFoam = layers.reduce(
    (acc, l) => acc + l.pockets.reduce((s, p) => s + p.stackCount, 0),
    0
  );
  const case1Plan: CaseFoamPlan = {
    caseIndex: 0,
    title: 'Case 1 (Primary Pelican 1510)',
    layers,
    lidInsertEnabled: Boolean(state.includeHardCase && state.includeLidInsert),
    lidHandlesCount,
    packedParts: case1PackedInFoam + lidHandlesCount,
  };

  const cases: CaseFoamPlan[] = [case1Plan];
  let finalOverflow: PackPartSpec[] = case1Overflow;

  // Optional Case 2: packs all Case 1 overflow items cleanly into a second Pelican 1510 using the same optimizer!
  const secondCaseEnabled = Boolean(state.includeHardCase && state.includeSecondCase);
  const case2Layer0Keys = new Set<string>();
  const case2Layer1Keys = new Set<string>();

  if (secondCaseEnabled) {
    const c2L0HandHolds: HandHoldMode = layerHandHolds[2] ?? 'none';
    const c2L1HandHolds: HandHoldMode = layerHandHolds[3] ?? 'none';
    const c2Specs = case1Overflow.map((s) => ({ ...s, lockedLayer: undefined }));
    const c2 = packSingleCaseOptimal(
      c2Specs,
      [],
      c2L0HandHolds,
      c2L1HandHolds,
      'Case 2 · ',
      true
    );
    const c2Layers = c2.layers;
    const c2Overflow = c2.overflow;

    for (const l of c2Layers) {
      for (const p of l.pockets) {
        if (p.isPassThrough || !p.partKeys) continue;
        for (const k of p.partKeys) {
          if (l.layerIndex === 0) case2Layer0Keys.add(k);
          else case2Layer1Keys.add(k);
        }
      }
    }

    const c2Packed = c2Layers.reduce(
      (acc, l) => acc + l.pockets.reduce((s, p) => s + p.stackCount, 0),
      0
    );
    cases.push({
      caseIndex: 1,
      title: 'Case 2 (Second Pelican 1510)',
      layers: c2Layers,
      lidInsertEnabled: false,
      lidHandlesCount: 0,
      packedParts: c2Packed,
    });
    finalOverflow = c2Overflow;
  }

  // Recalculate utilization & resolve exact placement status for every individual order item
  const layer0Keys = new Set<string>();
  const layer1Keys = new Set<string>();
  for (const layer of layers) {
    const usedArea = layer.pockets.reduce((acc, p) => acc + p.w * p.d, 0);
    layer.utilizationPct = Math.min(100, Math.round((usedArea / trayArea) * 100));
    for (const p of layer.pockets) {
      if (p.isPassThrough || !p.partKeys) continue;
      for (const k of p.partKeys) {
        if (layer.layerIndex === 0) layer0Keys.add(k);
        else layer1Keys.add(k);
      }
    }
  }

  for (const item of orderItems) {
    if (omittedPartKeys.has(item.partKey)) item.resolved = 'omitted';
    else if (lidPartKeys.has(item.partKey)) item.resolved = 'lid';
    else if (layer0Keys.has(item.partKey)) item.resolved = 'layer1';
    else if (layer1Keys.has(item.partKey)) item.resolved = 'layer2';
    else if (case2Layer0Keys.has(item.partKey)) item.resolved = 'case2-layer1';
    else if (case2Layer1Keys.has(item.partKey)) item.resolved = 'case2-layer2';
    else item.resolved = 'overflow';
  }

  const allLayers = cases.flatMap((c) => c.layers);
  const packedParts = cases.reduce((acc, c) => acc + c.packedParts, 0);
  const overflowPartCount = finalOverflow.reduce((acc, o) => acc + o.stackCount, 0);
  const totalUsedArea = allLayers.reduce(
    (acc, l) => acc + l.pockets.reduce((s, p) => s + p.w * p.d, 0),
    0
  );
  const overallUtilizationPct = Math.min(
    100,
    Math.round((totalUsedArea / (trayArea * Math.max(1, allLayers.length))) * 100)
  );
  const safety = auditFoamSafety(allLayers);

  return {
    layoutMode,
    cases,
    layers,
    overflow: finalOverflow,
    overflowPartCount,
    case1OverflowCount,
    omittedPartCount,
    lidInsertEnabled: Boolean(state.includeHardCase && state.includeLidInsert),
    lidHandlesCount,
    secondCaseEnabled,
    orderItems,
    totalParts: totalIndividualParts,
    packedParts,
    overallUtilizationPct,
    fitsSingleCase: case1Overflow.length === 0,
    fitsConfiguredCases: finalOverflow.length === 0,
    safety,
  };
}

/**
 * Generates a 1:1 physical-scale (19.75in x 11.00in) CNC/waterjet foam routing SVG
 * with true contoured part polygons, 2x 1/2" finger grabs, Pelican 1510 wheel-well keep-outs,
 * and 1/8" end bumper pads.
 */
export function buildFoamInsertSvg(
  layer: FoamLayerPlan,
  mode: 'shadow' | 'charcoal' | 'blueprint',
  selectedPocketId: string | null = null,
  forExport = false
): string {
  const W = PELICAN_1510.interiorW;
  const D = PELICAN_1510.interiorD;
  const padTop = forExport ? 0 : 0.56;
  const padSide = forExport ? 0 : 0.82;
  const padBottom = forExport ? 0 : 0.45;
  const vbX = -0.35 * (forExport ? 0 : 1);
  const vbY = -padTop;
  const vbW = W + (forExport ? 0 : 0.35 + padSide);
  const vbH = D + padTop + padBottom;

  const isBlueprint = mode === 'blueprint' || forExport;
  const outerFill = isBlueprint ? '#ffffff' : '#141616';
  const outerStroke = isBlueprint ? '#111111' : '#3a3e3c';
  const pocketFill = isBlueprint
    ? 'none'
    : mode === 'shadow'
      ? '#f3c918' // Authentic Shadow Foam Yellow core revealed under black PE top skin
      : '#0f110f';
  const pocketStroke = isBlueprint
    ? '#cc0000'
    : mode === 'shadow'
      ? '#090a09'
      : '#3a4038';
  const textFill = isBlueprint
    ? '#111111'
    : mode === 'shadow'
      ? '#111210'
      : '#f3c918';

  // Pelican 1510 wheel-well keep-out zones on the left (-X) corners
  const wheelWellMarkup = PELICAN_1510.wheelWells
    .map((ww) => {
      const fill = layer.hasWheelWellNotches
        ? isBlueprint
          ? '#eeeeee'
          : '#090a09'
        : 'none';
      const stroke = isBlueprint ? '#666666' : '#586054';
      return `
        <g opacity="${layer.hasWheelWellNotches ? '0.95' : '0.6'}">
          <rect x="${ww.x}" y="${ww.y}" width="${ww.w}" height="${ww.d}" rx="0.25" fill="${fill}" stroke="${stroke}" stroke-width="0.04" stroke-dasharray="0.18 0.14" />
          <text x="${(ww.x + ww.w * 0.5).toFixed(2)}" y="${(ww.y + ww.d * 0.52).toFixed(2)}" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="0.24" fill="${isBlueprint ? '#555555' : '#80887c'}">${layer.hasWheelWellNotches ? 'WHEEL CUTOUT' : 'WHEEL WELL'}</text>
        </g>
      `;
    })
    .join('');

  // 1/8" end bumper pads along left & right walls when handles are present
  const hasHandles = layer.pockets.some((p) => p.type === 'handle');
  const bumperMarkup =
    hasHandles && !forExport
      ? `
      <rect x="0" y="0.4" width="0.125" height="${(D - 0.8).toFixed(2)}" fill="#464d43" opacity="0.85" />
      <rect x="${(W - 0.125).toFixed(3)}" y="0.4" width="0.125" height="${(D - 0.8).toFixed(2)}" fill="#464d43" opacity="0.85" />
    `
      : '';

  const pocketMarkup = layer.pockets
    .map((p) => {
      const isSelected = !forExport && selectedPocketId === p.id;
      const strokeW = isSelected ? 0.08 : isBlueprint ? 0.035 : 0.04;
      const strokeCol = isSelected
        ? '#ffffff'
        : p.isPassThrough && !isBlueprint
          ? '#f3c918'
          : pocketStroke;
      const fillCol =
        p.isPassThrough && !isBlueprint
          ? '#101310'
          : pocketFill;
      const dashAttr = p.isPassThrough ? ' stroke-dasharray="0.16 0.12"' : '';
      const labelColor =
        p.isPassThrough && !isBlueprint
          ? '#f3c918'
          : textFill;
      const pathD =
        p.polygon
          .map(([px, py], idx) => `${idx === 0 ? 'M' : 'L'} ${px.toFixed(3)} ${py.toFixed(3)}`)
          .join(' ') + ' Z';

      let cx = p.x + p.w * 0.5;
      let cy = p.y + p.d * 0.5;
      if (p.contour === 'alignRing') {
        const rot = resolveEffectiveRotDeg(p);
        const isVert = rot === 90 || rot === 270;
        const W0 = isVert ? p.d : p.w;
        const D0 = isVert ? p.w : p.d;
        [cx, cy] = applyFlipAndRotatePt(D0 * 0.5, D0 * 0.5, p.x, p.y, W0, D0, rot, Boolean(p.flipY));
      } else if (p.contour === 'alignLarge') {
        const rot = resolveEffectiveRotDeg(p);
        [cx, cy] = applyFlipAndRotatePt(p.w * 0.34, p.d * 0.66, p.x, p.y, p.w, p.d, rot, Boolean(p.flipY));
      } else if (p.contour === 'clearingL') {
        const rot = p.rotDeg ?? 0;
        const isVert = rot === 90 || rot === 270;
        const W0 = isVert ? p.d : p.w;
        const D0 = isVert ? p.w : p.d;
        const bladeLen = Math.min(5.02, W0 - 2.35);
        const u = bladeLen + (W0 - bladeLen) * 0.5;
        const v = D0 * 0.5;
        if (rot === 90) {
          cx = p.x + (D0 - v);
          cy = p.y + u;
        } else if (rot === 180) {
          cx = p.x + (W0 - u);
          cy = p.y + (D0 - v);
        } else if (rot === 270) {
          cx = p.x + v;
          cy = p.y + (W0 - u);
        } else {
          cx = p.x + u;
          cy = p.y + v;
        }
      }
      const fontSize = Math.min(0.36, Math.max(0.22, Math.min(p.w * 0.1, p.d * 0.28)));
      const subSize = fontSize * 0.72;
      const showSub = p.d >= 1.5 && p.w >= 3.2 && p.contour !== 'clearingL';

      // Optional 2-depth stepped sub-pocket markup (e.g. Flat Mirror Up: 0.3" mirror shelf + 1.7" head well)
      let stepMarkup = '';
      if (p.stepShelf) {
        const deepPathD =
          p.stepShelf.deepPolygon
            .map(([px, py], idx) => `${idx === 0 ? 'M' : 'L'} ${px.toFixed(3)} ${py.toFixed(3)}`)
            .join(' ') + ' Z';
        const dxs = p.stepShelf.deepPolygon.map(([px]) => px);
        const dys = p.stepShelf.deepPolygon.map(([, py]) => py);
        const dcx = (Math.min(...dxs) + Math.max(...dxs)) * 0.5;
        const dcy = (Math.min(...dys) + Math.max(...dys)) * 0.5;
        const stepFill = isBlueprint
          ? 'none'
          : mode === 'shadow'
            ? '#c79b06' // Deeper amber-yellow shading showing the recessed 1.70" head bay
            : '#080a08';
        const stepStroke = isBlueprint ? '#0055cc' : '#090a09';
        const stepTextCol = isBlueprint ? '#0055cc' : mode === 'shadow' ? '#111210' : '#f3c918';
        stepMarkup = `
          <path d="${deepPathD}" fill="${stepFill}" stroke="${stepStroke}" stroke-width="${isBlueprint ? 0.032 : 0.038}" stroke-dasharray="${isBlueprint ? '0.16 0.1' : '0.12 0.08'}" stroke-linejoin="round" />
          <text x="${dcx.toFixed(3)}" y="${(dcy - 0.1).toFixed(3)}" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="0.21" fill="${stepTextCol}">HEAD BAY</text>
          <text x="${dcx.toFixed(3)}" y="${(dcy + 0.18).toFixed(3)}" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="0.18" fill="${stepTextCol}" opacity="0.88">${p.stepShelf.deepDepthIn.toFixed(1)}" deep</text>
        `;
      }

      // Optional solid center foam island inside hollow pockets (e.g., 6" Align Ring center foam post)
      let islandMarkup = '';
      if (p.islandPolygon && p.islandPolygon.length > 2) {
        const islandD =
          p.islandPolygon
            .map(([px, py], idx) => `${idx === 0 ? 'M' : 'L'} ${px.toFixed(3)} ${py.toFixed(3)}`)
            .join(' ') + ' Z';
        const islandFill = isBlueprint ? '#ffffff' : outerFill;
        const islandStroke = isBlueprint ? '#cc0000' : strokeCol;
        islandMarkup = `
          <path d="${islandD}" fill="${islandFill}" stroke="${islandStroke}" stroke-width="${isBlueprint ? 0.035 : 0.04}" stroke-linejoin="round" />
        `;
      }

      const finalLabelColor =
        p.islandPolygon && !isBlueprint ? '#f3c918' : labelColor;

      const subText = p.stepShelf
        ? `Mirror shelf ${p.stepShelf.shelfDepthIn.toFixed(1)}" · Head ${p.stepShelf.deepDepthIn.toFixed(1)}" deep`
        : p.islandPolygon
          ? `Stacked ${p.stackCount}× · ${p.pocketDepth.toFixed(2)}" deep · Solid center foam island`
          : `${p.w.toFixed(2)}" × ${p.d.toFixed(2)}" · ${p.pocketDepth.toFixed(1)}" deep`;

      return `
        <g class="foam-pocket${isSelected ? ' is-selected' : ''}" data-pocket-id="${p.id}">
          <path d="${pathD}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${strokeW}"${dashAttr} stroke-linejoin="round" />
          ${stepMarkup}
          ${islandMarkup}
          <text x="${cx.toFixed(3)}" y="${(showSub ? cy - subSize * 0.42 : cy + fontSize * 0.34).toFixed(3)}" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="${fontSize.toFixed(3)}" fill="${finalLabelColor}">${p.isPassThrough ? 'PASS-THROUGH' : p.shortLabel}</text>
          ${
            showSub
              ? `<text x="${cx.toFixed(3)}" y="${(cy + subSize * 0.95).toFixed(3)}" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="${subSize.toFixed(3)}" fill="${finalLabelColor}" opacity="0.82">${subText}</text>`
              : ''
          }
        </g>
      `;
    })
    .join('');

  const dimAnnotations = forExport
    ? ''
    : `
      <text x="${(W * 0.5).toFixed(2)}" y="-0.16" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="0.32" fill="#989f94">Pelican 1510 Interior: 19.75 in × 11.00 in · Shadow Foam Yellow 70 mm (2.76") · SKU SFS-120/60/70Y</text>
      <text x="${(W + 0.34).toFixed(2)}" y="${(D * 0.5).toFixed(2)}" text-anchor="middle" transform="rotate(90 ${(W + 0.34).toFixed(2)} ${(D * 0.5).toFixed(2)})" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="0.33" fill="#989f94">11.00 in (279.4 mm)</text>
      <text x="0.2" y="${(D + 0.32).toFixed(2)}" text-anchor="start" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="0.27" fill="#7c8578">← Wheel / trolley end (2.5" deep corner wheel wells)</text>
      <text x="${(W - 0.2).toFixed(2)}" y="${(D + 0.32).toFixed(2)}" text-anchor="end" font-family="Manrope, Arial, sans-serif" font-weight="600" font-size="0.27" fill="#7c8578">2× 70 mm stack = 140 mm (5.51") inside 5.79" base →</text>
    `;

  const outerPathD =
    layer.outerPolygon
      .map(([px, py], idx) => `${idx === 0 ? 'M' : 'L'} ${px.toFixed(3)} ${py.toFixed(3)}`)
      .join(' ') + ' Z';

  // Subtle hand-hold callout labels in interactive preview (omitted from clean 1:1 CNC cut export)
  const handHoldLabels =
    forExport || layer.handHolds === 'none'
      ? ''
      : layer.handHolds === 'sides'
        ? `
          <text x="0.36" y="${(D * 0.5).toFixed(2)}" text-anchor="middle" transform="rotate(-90 0.36 ${(D * 0.5).toFixed(2)})" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="0.22" fill="#e4e72b" opacity="0.88">LIFT GRIP</text>
          <text x="${(W - 0.36).toFixed(2)}" y="${(D * 0.5).toFixed(2)}" text-anchor="middle" transform="rotate(90 ${(W - 0.36).toFixed(2)} ${(D * 0.5).toFixed(2)})" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="0.22" fill="#e4e72b" opacity="0.88">LIFT GRIP</text>
        `
        : `
          <text x="${(W * 0.5).toFixed(2)}" y="0.39" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="0.22" fill="#e4e72b" opacity="0.88">LIFT GRIP</text>
          <text x="${(W * 0.5).toFixed(2)}" y="${(D - 0.24).toFixed(2)}" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-weight="700" font-size="0.22" fill="#e4e72b" opacity="0.88">LIFT GRIP</text>
        `;

  const sizeAttrs = forExport
    ? `width="${W}in" height="${D}in"`
    : `width="100%" height="100%"`;

  return `<svg xmlns="http://www.w3.org/2000/svg" ${sizeAttrs} viewBox="${vbX.toFixed(3)} ${vbY.toFixed(3)} ${vbW.toFixed(3)} ${vbH.toFixed(3)}" role="img" aria-label="Pelican 1510 custom CNC foam insert layout">
    ${!forExport ? `<rect x="0" y="0" width="${W}" height="${D}" rx="0.42" fill="#090a09" stroke="#2c312b" stroke-width="0.03" stroke-dasharray="0.16 0.14" />` : ''}
    <path d="${outerPathD}" fill="${outerFill}" stroke="${outerStroke}" stroke-width="${isBlueprint ? 0.04 : 0.06}" stroke-linejoin="round" />
    ${wheelWellMarkup}
    ${bumperMarkup}
    ${pocketMarkup}
    ${handHoldLabels}
    ${dimAnnotations}
  </svg>`;
}
