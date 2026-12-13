export type ProductLineId = 'recon' | 'pyro' | 'signal' | 'cad';

export type FinishId = 'black' | 'chartreuse' | 'raw' | 'olive';

export type PyroHeadId = 'brush' | 'tamper' | 'mirror' | 'align';
export type SignalMountId = 'beacon' | 'flood' | 'sensor';
export type TripodStanceId = 'narrow' | 'standard' | 'wide';
export type ExtraItemId =
  | 'handle'
  | 'pin'
  | 'clearingHead'
  | 'endCap'
  | 'pyroBrush'
  | 'pyroTamper'
  | 'pyroAlign';

export interface ExtraItemSpec {
  id: ExtraItemId;
  sku: string;
  name: string;
  spec: string;
  unitPrice: number;
  weightLb: number;
}

export const EXTRA_ITEMS: ExtraItemSpec[] = [
  {
    id: 'handle',
    sku: 'FT-HD195BK',
    name: 'Extra 18" Modular Handle',
    spec: '19.5" overall / 18" nominal mated length, Hardcoat Black (Add-on)',
    unitPrice: 134.99,
    weightLb: 0.78,
  },
  {
    id: 'pin',
    sku: 'FR-PIN-90978',
    name: 'Extra Retaining Clip (90978A200)',
    spec: '1/4" dia x 1-3/8" usable wire-retainer clip, zinc-yellow chromate (Add-on)',
    unitPrice: 15.0,
    weightLb: 0.08,
  },
  {
    id: 'clearingHead',
    sku: 'FR-HD-CLEAR',
    name: 'Extra Clearing Mirror Assembly',
    spec: 'Machined Clearing Head, 6" polished 304 SS mirror, Streamlight LED (Add-on)',
    unitPrice: 229.99,
    weightLb: 1.05,
  },
  {
    id: 'endCap',
    sku: 'FR-CAP-TETH',
    name: 'Extra End Cap & Wrist Tether',
    spec: 'Machined tail cap and braided wrist tether (Add-on)',
    unitPrice: 49.99,
    weightLb: 0.24,
  },
  {
    id: 'pyroBrush',
    sku: 'FP-HD-BRUSH',
    name: 'Extra Mortar Bore Brush',
    spec: 'Helical brass/nylon bristle brush with CNC coupler (Add-on)',
    unitPrice: 119.99,
    weightLb: 0.85,
  },
  {
    id: 'pyroTamper',
    sku: 'FP-HD-TAMP',
    name: 'Extra Brass Mortar Tamper',
    spec: 'Weighted C360 non-sparking machined brass head (Add-on)',
    unitPrice: 139.99,
    weightLb: 1.65,
  },
  {
    id: 'pyroAlign',
    sku: 'FP-HD-ALIGN',
    name: 'Extra PYRO ALIGN Gauge',
    spec: 'Notched aluminum rack spacing bar (Add-on)',
    unitPrice: 94.99,
    weightLb: 0.72,
  },
];

export interface FinishSpec {
  id: FinishId;
  name: string;
  swatch: string;
  bodyColor: number;
  bodyMetalness: number;
  bodyRoughness: number;
  collarColor: number;
  collarMetalness: number;
  collarRoughness: number;
  upcharge: number;
}

export interface KitState {
  line: ProductLineId;
  finish: FinishId;
  // Shared modular count (18-inch aluminum sections)
  handleCount: number;
  // RECON options
  reconPreset: 'sr' | 'xr' | 'xr2' | 'custom';
  dualHead: boolean;
  // PYRO options
  pyroHead: PyroHeadId;
  includeSpareHeads: boolean;
  // SIGNAL options
  signalMount: SignalMountId;
  tripodStance: TripodStanceId;
  // Accessories & interactive view states
  includeHardCase: boolean;
  includeLidInsert: boolean;
  includeSecondCase: boolean;
  lightOn: boolean;
  exploded: number; // 0 to 1
  // Individual spare / add-on items staged beside the main kit in 3D
  extras: Record<ExtraItemId, number>;
}

export interface BomItem {
  sku: string;
  name: string;
  spec: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  weightLb: number;
}

export interface KitSummary {
  kitTitle: string;
  kitCode: string;
  subtitle: string;
  items: BomItem[];
  individualSubtotal: number;
  bundleSavings: number;
  bundleSavingsPct: number;
  finalTotal: number;
  assembledLengthIn: number;
  stowedLengthIn: number;
  totalWeightLb: number;
  partCount: number;
  shippingNote: string;
}

export const FINISHES: Record<FinishId, FinishSpec> = {
  black: {
    id: 'black',
    name: 'Hardcoat Black',
    swatch: '#222528',
    bodyColor: 0x1e2124,
    bodyMetalness: 0.78,
    bodyRoughness: 0.34,
    collarColor: 0xe4e72b,
    collarMetalness: 0.45,
    collarRoughness: 0.32,
    upcharge: 0,
  },
  chartreuse: {
    id: 'chartreuse',
    name: 'Hi-Vis Chartreuse',
    swatch: '#E4E72B',
    bodyColor: 0xc9d02c,
    bodyMetalness: 0.55,
    bodyRoughness: 0.3,
    collarColor: 0x1b1d1f,
    collarMetalness: 0.82,
    collarRoughness: 0.28,
    upcharge: 25,
  },
  raw: {
    id: 'raw',
    name: 'Machined 6061',
    swatch: '#B9C0C7',
    bodyColor: 0xc2c8ce,
    bodyMetalness: 0.92,
    bodyRoughness: 0.24,
    collarColor: 0xe4e72b,
    collarMetalness: 0.45,
    collarRoughness: 0.32,
    upcharge: 0,
  },
  olive: {
    id: 'olive',
    name: 'Field Olive',
    swatch: '#4B5546',
    bodyColor: 0x454f40,
    bodyMetalness: 0.65,
    bodyRoughness: 0.4,
    collarColor: 0x1f2224,
    collarMetalness: 0.8,
    collarRoughness: 0.3,
    upcharge: 25,
  },
};

export const DEFAULT_STATE: KitState = {
  line: 'recon',
  finish: 'black',
  handleCount: 4,
  reconPreset: 'xr',
  dualHead: false,
  pyroHead: 'brush',
  includeSpareHeads: false,
  signalMount: 'flood',
  tripodStance: 'standard',
  includeHardCase: false,
  includeLidInsert: false,
  includeSecondCase: false,
  lightOn: true,
  exploded: 0,
  extras: {
    handle: 0,
    pin: 0,
    clearingHead: 0,
    endCap: 0,
    pyroBrush: 0,
    pyroTamper: 0,
    pyroAlign: 0,
  },
};

export const LINE_META: Record<
  ProductLineId,
  {
    label: string;
    heading: string;
    tagline: string;
    availability: string;
  }
> = {
  recon: {
    label: 'RECON',
    heading: 'Modular inspection kits',
    tagline: 'Extend your vision. Limit your exposure.',
    availability: 'Official launch Jan 11, 2027',
  },
  pyro: {
    label: 'PYRO',
    heading: 'Pyrotechnic field tools',
    tagline: 'Mortar inspection, cleaning, tamping, and rack alignment.',
    availability: 'Prototype configurator preview',
  },
  signal: {
    label: 'SIGNAL',
    heading: 'Tripod stand systems',
    tagline: 'Rapid-deploy modular masts for beacons, lights, and sensors.',
    availability: 'Concept configurator preview',
  },
  cad: {
    label: 'CAD Import',
    heading: '3D CAD model viewer',
    tagline: 'Upload or drop a local .glb, .gltf, .stl, or .obj model to inspect it in 3D.',
    availability: 'Live local browser preview',
  },
};

export const PYRO_HEADS: Record<
  PyroHeadId,
  { name: string; sku: string; price: number; lengthIn: number; weightLb: number; desc: string }
> = {
  brush: {
    name: 'Mortar Bore Cleaning Brush',
    sku: 'FP-HD-BRUSH',
    price: 119.99,
    lengthIn: 7.5,
    weightLb: 0.85,
    desc: 'Heavy-duty helical bristle brush with CNC quick-lock collar.',
  },
  tamper: {
    name: 'Non-Sparking Mortar Tamper',
    sku: 'FP-HD-TAMP',
    price: 139.99,
    lengthIn: 5.0,
    weightLb: 1.65,
    desc: 'Weighted C360 machined brass face designed for safe mortar loading.',
  },
  mirror: {
    name: 'Illuminated Mortar Mirror',
    sku: 'FR-HD-MIRR',
    price: 229.99,
    lengthIn: 6.5,
    weightLb: 1.05,
    desc: 'Polished stainless steel mirror with integrated rechargeable LED.',
  },
  align: {
    name: 'PYRO ALIGN Rack Spacing Gauge',
    sku: 'FP-HD-ALIGN',
    price: 94.99,
    lengthIn: 9.0,
    weightLb: 0.72,
    desc: 'Machined multi-notch spacing bar for repeatable mortar rack alignment.',
  },
};

export const SIGNAL_MOUNTS: Record<
  SignalMountId,
  { name: string; sku: string; price: number; heightIn: number; weightLb: number; desc: string }
> = {
  beacon: {
    name: '360° Perimeter Beacon Mount',
    sku: 'FS-MT-BEAC',
    price: 164.99,
    heightIn: 6.0,
    weightLb: 1.15,
    desc: 'High-visibility amber/chartreuse optical beacon with quick-lock base.',
  },
  flood: {
    name: 'Dual LED Work Flood Crossbar',
    sku: 'FS-MT-FLOD',
    price: 249.99,
    heightIn: 7.5,
    weightLb: 1.95,
    desc: 'Twin articulated aluminum LED work heads for wide scene illumination.',
  },
  sensor: {
    name: 'Universal Instrument & Camera Plate',
    sku: 'FS-MT-SENS',
    price: 129.99,
    heightIn: 4.5,
    weightLb: 0.9,
    desc: 'Machined 1/4-20 and Arca-compatible field instrument deck.',
  },
};

export function computeKitSummary(state: KitState): KitSummary {
  const finish = FINISHES[state.finish];
  const items: BomItem[] = [];

  // Shared pricing anchors grounded in FERIT RECON published kit values:
  // SR (2 handles, 2 pins, 1 mirror head, 1 end cap): individual $579.96, kit $499.99
  // XR (4 handles, 4 pins, 1 mirror head, 1 end cap): individual $879.94, kit $799.99
  // XR2 (6 handles, 6 pins, 2 mirror heads, 2 end caps): individual $1,459.90, kit $1,299.99
  // Notice: +2 handles & +2 pins = +$299.98 => 1 handle ($134.99) + 1 retaining pin ($15.00) = $149.99!
  // And 1 mirror head ($229.99) + 1 end cap & tether kit ($49.99) = $279.98!
  // Check SR: 2*149.99 + 279.98 = 299.98 + 279.98 = $579.96! Exact match!
  // Check XR: 4*149.99 + 279.98 = 599.96 + 279.98 = $879.94! Exact match!
  // Check XR2: 6*149.99 + 2*279.98 = 899.94 + 559.96 = $1,459.90! Exact match!

  const HANDLE_PRICE = 134.99;
  const PIN_PRICE = 15.0;
  const MIRROR_HEAD_PRICE = 229.99;
  const ENDCAP_PRICE = 49.99;
  const HARD_CASE_PRICE = 269.95; // Pelican 1510 Protector Case (1510-000-110, Black w/ Foam)
  const LID_INSERT_PRICE = 149.99; // Custom Pelican 1510 Lid 4-Handle Rack Insert

  let kitTitle = '';
  let kitCode = '';
  let subtitle = '';
  let bundleSavings = 0;
  let assembledLengthIn = 0;
  let stowedLengthIn = 18;

  if (state.line === 'recon') {
    const headQty = state.dualHead ? 2 : 1;
    const endCapQty = state.dualHead ? 2 : 1;
    const pinQty = state.handleCount;

    const finishCode =
      state.finish === 'black'
        ? 'BK'
        : state.finish === 'raw'
          ? 'RW'
          : state.finish === 'chartreuse'
            ? 'HV'
            : 'OL';

    items.push({
      sku: `FT-HD195${finishCode}`,
      name: 'Modular Aluminum Handle Section (CAD: FT-HD195)',
      spec: `19.5" overall / 18" nominal mated length, 1.25" OD, ${finish.name}`,
      qty: state.handleCount,
      unitPrice: HANDLE_PRICE,
      lineTotal: HANDLE_PRICE * state.handleCount,
      weightLb: 0.78 * state.handleCount,
    });

    items.push({
      sku: 'FR-PIN-90978',
      name: 'Handle Retaining Clip (McMaster 90978A200)',
      spec: '1/4" dia x 1-3/8" usable wire-retainer clip, zinc-yellow chromate',
      qty: pinQty,
      unitPrice: PIN_PRICE,
      lineTotal: PIN_PRICE * pinQty,
      weightLb: 0.08 * pinQty,
    });

    items.push({
      sku: 'FR-HD-CLEAR',
      name: 'Illuminated Clearing Mirror Assembly (Real CAD)',
      spec: 'Machined Clearing Head, 6" polished 304 SS mirror, Streamlight Pocket Mate LED',
      qty: headQty,
      unitPrice: MIRROR_HEAD_PRICE,
      lineTotal: MIRROR_HEAD_PRICE * headQty,
      weightLb: 1.05 * headQty,
    });

    items.push({
      sku: 'FR-CAP-TETH',
      name: 'End Cap & Wrist Tether Kit',
      spec: 'Machined tail cap, braided wrist tether, and pin',
      qty: endCapQty,
      unitPrice: ENDCAP_PRICE,
      lineTotal: ENDCAP_PRICE * endCapQty,
      weightLb: 0.24 * endCapQty,
    });

    if (finish.upcharge > 0) {
      items.push({
        sku: `FR-FIN-${state.finish.slice(0, 3).toUpperCase()}`,
        name: `${finish.name} Anodize Upgrade`,
        spec: 'Custom batch finish across handle sections',
        qty: 1,
        unitPrice: finish.upcharge,
        lineTotal: finish.upcharge,
        weightLb: 0,
      });
    }

    if (state.includeHardCase) {
      const caseQty = state.includeSecondCase ? 2 : 1;
      items.push({
        sku: '1510-000-110',
        name: 'Pelican 1510 Protector Carry-On Case',
        spec: 'Black w/ foam · 22.0" x 13.81" x 9.0" ext (19.75" x 11.0" x 7.6" int)',
        qty: caseQty,
        unitPrice: HARD_CASE_PRICE,
        lineTotal: HARD_CASE_PRICE * caseQty,
        weightLb: 13.6 * caseQty,
      });
      if (state.includeLidInsert) {
        items.push({
          sku: 'FT-1510-LID4',
          name: 'Pelican 1510 Lid Handle Rack Insert (4-Handle)',
          spec: 'Custom lid plate w/ 3 clip rails & SS hardware · stores up to 4× FT-HD195BK in lid',
          qty: 1,
          unitPrice: LID_INSERT_PRICE,
          lineTotal: LID_INSERT_PRICE,
          weightLb: 1.85,
        });
      }
    }

    // Match exact FERIT RECON published bundle discounts when in SR / XR / XR2
    const isSR = state.handleCount === 2 && !state.dualHead;
    const isXR = state.handleCount === 4 && !state.dualHead;
    const isXR2 = state.handleCount === 6 && state.dualHead;

    if (isSR) {
      kitTitle = 'FERIT RECON SR (Standard Reach)';
      kitCode = 'RECON-SR';
      subtitle = 'Compact 36" nominal inspection kit for vehicle, structure, and rapid deployment.';
      bundleSavings = 79.97;
    } else if (isXR) {
      kitTitle = 'FERIT RECON XR (Extended Reach)';
      kitCode = 'RECON-XR';
      subtitle = 'Full 72" nominal inspection reach for elevated, confined, and hazardous areas.';
      bundleSavings = 79.95;
    } else if (isXR2) {
      kitTitle = 'FERIT RECON XR2 (Dual Inspection)';
      kitCode = 'RECON-XR2';
      subtitle = 'Up to 108" combined reach or split into two independent illuminated inspection tools.';
      bundleSavings = 159.91;
    } else {
      kitTitle = `FERIT RECON Custom (${state.handleCount * 18}" Reach)`;
      kitCode = `RECON-C${state.handleCount}${state.dualHead ? 'D' : ''}`;
      subtitle = 'Custom modular inspection assembly built to your team reach and head count.';
      bundleSavings = state.handleCount >= 4 ? 75.0 : state.handleCount >= 2 ? 45.0 : 0;
    }

    assembledLengthIn = state.handleCount * 17.87 + 5.5;
    stowedLengthIn = state.includeHardCase ? 22.0 : 19.5;
  } else if (state.line === 'pyro') {
    const activeHead = PYRO_HEADS[state.pyroHead];
    const pyroFinishCode =
      state.finish === 'black'
        ? 'BK'
        : state.finish === 'raw'
          ? 'RW'
          : state.finish === 'chartreuse'
            ? 'HV'
            : 'OL';

    items.push({
      sku: `FT-HD195${pyroFinishCode}`,
      name: 'Modular Aluminum Handle Section (CAD: FT-HD195)',
      spec: `19.5" overall / 18" nominal mated length, 1.25" OD, ${finish.name}`,
      qty: state.handleCount,
      unitPrice: HANDLE_PRICE,
      lineTotal: HANDLE_PRICE * state.handleCount,
      weightLb: 0.78 * state.handleCount,
    });

    items.push({
      sku: 'FR-PIN-90978',
      name: 'Handle Retaining Clip (McMaster 90978A200)',
      spec: '1/4" dia x 1-3/8" usable wire-retainer clip, zinc-yellow chromate',
      qty: state.handleCount,
      unitPrice: PIN_PRICE,
      lineTotal: PIN_PRICE * state.handleCount,
      weightLb: 0.08 * state.handleCount,
    });

    items.push({
      sku: activeHead.sku,
      name: activeHead.name,
      spec: activeHead.desc,
      qty: 1,
      unitPrice: activeHead.price,
      lineTotal: activeHead.price,
      weightLb: activeHead.weightLb,
    });

    if (state.includeSpareHeads) {
      (Object.keys(PYRO_HEADS) as PyroHeadId[])
        .filter((k) => k !== state.pyroHead)
        .forEach((k) => {
          const h = PYRO_HEADS[k];
          items.push({
            sku: h.sku,
            name: h.name,
            spec: 'Interchangeable quick-lock field attachment',
            qty: 1,
            unitPrice: h.price,
            lineTotal: h.price,
            weightLb: h.weightLb,
          });
        });
    }

    items.push({
      sku: 'FR-CAP-TETH',
      name: 'End Cap & Wrist Tether Kit',
      spec: 'Machined tail cap, braided tether, and retaining pin',
      qty: 1,
      unitPrice: ENDCAP_PRICE,
      lineTotal: ENDCAP_PRICE,
      weightLb: 0.24,
    });

    if (finish.upcharge > 0) {
      items.push({
        sku: `FP-FIN-${state.finish.slice(0, 3).toUpperCase()}`,
        name: `${finish.name} Anodize Upgrade`,
        spec: 'Custom finish across modular shafts',
        qty: 1,
        unitPrice: finish.upcharge,
        lineTotal: finish.upcharge,
        weightLb: 0,
      });
    }

    if (state.includeHardCase) {
      const caseQty = state.includeSecondCase ? 2 : 1;
      items.push({
        sku: '1510-000-110',
        name: 'Pelican 1510 Protector Carry-On Case',
        spec: 'Black w/ foam · 22.0" x 13.81" x 9.0" ext (19.75" x 11.0" x 7.6" int)',
        qty: caseQty,
        unitPrice: HARD_CASE_PRICE,
        lineTotal: HARD_CASE_PRICE * caseQty,
        weightLb: 13.6 * caseQty,
      });
      if (state.includeLidInsert) {
        items.push({
          sku: 'FT-1510-LID4',
          name: 'Pelican 1510 Lid Handle Rack Insert (4-Handle)',
          spec: 'Custom lid plate w/ 3 clip rails & SS hardware · stores up to 4× FT-HD195BK in lid',
          qty: 1,
          unitPrice: LID_INSERT_PRICE,
          lineTotal: LID_INSERT_PRICE,
          weightLb: 1.85,
        });
      }
    }

    kitTitle = state.includeSpareHeads
      ? `FERIT PYRO Full Crew Kit (${state.handleCount * 18}")`
      : `FERIT PYRO ${activeHead.name.split(' ').slice(-2).join(' ')} Kit`;
    kitCode = `PYRO-${state.handleCount}H-${state.pyroHead.toUpperCase()}`;
    subtitle = 'Interchangeable non-sparking mortar maintenance and inspection toolkit.';
    bundleSavings = state.includeSpareHeads ? 120.0 : state.handleCount >= 3 ? 65.0 : 35.0;
    assembledLengthIn = state.handleCount * 17.87 + activeHead.lengthIn;
    stowedLengthIn = state.includeHardCase ? 22.0 : 19.5;
  } else {
    // SIGNAL tripod stand system
    const mount = SIGNAL_MOUNTS[state.signalMount];
    const TRIPOD_BASE_PRICE = 289.99;

    items.push({
      sku: `FS-BASE-TRI-${state.finish.slice(0, 3).toUpperCase()}`,
      name: 'Machined Tripod Base & Locking Hub',
      spec: '3-stance collapsible field legs with central mast receiver',
      qty: 1,
      unitPrice: TRIPOD_BASE_PRICE,
      lineTotal: TRIPOD_BASE_PRICE,
      weightLb: 3.4,
    });

    const sigFinishCode =
      state.finish === 'black'
        ? 'BK'
        : state.finish === 'raw'
          ? 'RW'
          : state.finish === 'chartreuse'
            ? 'HV'
            : 'OL';

    items.push({
      sku: `FT-HD195${sigFinishCode}`,
      name: 'Modular Aluminum Mast / Handle Section (CAD: FT-HD195)',
      spec: `19.5" overall / 18" nominal mated riser, 1.25" OD, ${finish.name}`,
      qty: state.handleCount,
      unitPrice: HANDLE_PRICE,
      lineTotal: HANDLE_PRICE * state.handleCount,
      weightLb: 0.78 * state.handleCount,
    });

    items.push({
      sku: 'FR-PIN-90978',
      name: 'Mast Retaining Clip (McMaster 90978A200)',
      spec: '1/4" dia x 1-3/8" usable wire-retainer clip, zinc-yellow chromate',
      qty: state.handleCount + 1,
      unitPrice: PIN_PRICE,
      lineTotal: PIN_PRICE * (state.handleCount + 1),
      weightLb: 0.08 * (state.handleCount + 1),
    });

    items.push({
      sku: mount.sku,
      name: mount.name,
      spec: mount.desc,
      qty: 1,
      unitPrice: mount.price,
      lineTotal: mount.price,
      weightLb: mount.weightLb,
    });

    if (finish.upcharge > 0) {
      items.push({
        sku: `FS-FIN-${state.finish.slice(0, 3).toUpperCase()}`,
        name: `${finish.name} Anodize Upgrade`,
        spec: 'Custom finish across mast risers',
        qty: 1,
        unitPrice: finish.upcharge,
        lineTotal: finish.upcharge,
        weightLb: 0,
      });
    }

    if (state.includeHardCase) {
      const caseQty = state.includeSecondCase ? 2 : 1;
      items.push({
        sku: '1510-000-110',
        name: 'Pelican 1510 Protector Carry-On Case',
        spec: 'Black w/ foam · 22.0" x 13.81" x 9.0" ext (19.75" x 11.0" x 7.6" int)',
        qty: caseQty,
        unitPrice: HARD_CASE_PRICE,
        lineTotal: HARD_CASE_PRICE * caseQty,
        weightLb: 13.6 * caseQty,
      });
      if (state.includeLidInsert) {
        items.push({
          sku: 'FT-1510-LID4',
          name: 'Pelican 1510 Lid Handle Rack Insert (4-Handle)',
          spec: 'Custom lid plate w/ 3 clip rails & SS hardware · stores up to 4× FT-HD195BK in lid',
          qty: 1,
          unitPrice: LID_INSERT_PRICE,
          lineTotal: LID_INSERT_PRICE,
          weightLb: 1.85,
        });
      }
    }

    const baseHeight = state.tripodStance === 'narrow' ? 22 : state.tripodStance === 'wide' ? 14 : 18;
    kitTitle = `FERIT SIGNAL ${mount.name.split(' ')[0]} Mast System`;
    kitCode = `SIGNAL-${state.handleCount}M-${state.signalMount.toUpperCase()}`;
    subtitle = 'Collapsible machined tripod base with stackable 18" aluminum mast sections.';
    bundleSavings = state.handleCount >= 3 ? 95.0 : 55.0;
    assembledLengthIn = baseHeight + state.handleCount * 17.87 + mount.heightIn;
    stowedLengthIn = state.includeHardCase ? 22.0 : 21.0;
  }

  // Append any extra individual items added alongside the main kit
  for (const extra of EXTRA_ITEMS) {
    const qty = state.extras[extra.id] || 0;
    if (qty > 0) {
      items.push({
        sku: extra.sku,
        name: extra.name,
        spec: extra.spec,
        qty,
        unitPrice: extra.unitPrice,
        lineTotal: extra.unitPrice * qty,
        weightLb: extra.weightLb * qty,
      });
    }
  }

  const individualSubtotal = items.reduce((acc, item) => acc + item.lineTotal, 0);
  const finalTotal = Math.max(0, individualSubtotal - bundleSavings);
  const bundleSavingsPct = individualSubtotal > 0 ? (bundleSavings / individualSubtotal) * 100 : 0;
  const totalWeightLb = items.reduce((acc, item) => acc + item.weightLb, 0);
  const partCount = items.reduce((acc, item) => acc + item.qty, 0);

  return {
    kitTitle,
    kitCode,
    subtitle,
    items,
    individualSubtotal,
    bundleSavings,
    bundleSavingsPct,
    finalTotal,
    assembledLengthIn,
    stowedLengthIn,
    totalWeightLb,
    partCount,
    shippingNote: finalTotal >= 450 ? 'Free standard shipping included' : 'Standard ground shipping calculated at quote',
  };
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}
