import {
  DEFAULT_STATE,
  EXTRA_ITEMS,
  ExtraItemId,
  KitState,
  LINE_META,
  ProductLineId,
  PyroHeadId,
  SignalMountId,
  TripodStanceId,
  computeKitSummary,
  formatMoney,
} from './catalog';
import { CameraPreset, FeritViewer3D, ImportedCadInfo } from './scene';
import {
  CasePackPlan,
  ClearingHeadOrientation,
  ClearingHeadPosture,
  FoamLayoutMode,
  FoamPlacementOverrides,
  HandHoldMode,
  HeadOrientationOverrides,
  LayerHandHoldConfig,
  PartPlacement,
  SHADOW_FOAM_70MM,
  buildFoamInsertSvg,
  computePelican1510Pack,
} from './casePacker';

const state: KitState = {
  ...DEFAULT_STATE,
  extras: { ...DEFAULT_STATE.extras },
};

const viewportEl = document.getElementById('viewport3d') as HTMLElement;
const viewer = new FeritViewer3D(viewportEl);

// DOM references
const lineTabs = document.querySelectorAll<HTMLButtonElement>('.line-tab');
const camButtons = document.querySelectorAll<HTMLButtonElement>('.cam-seg');
const stageTitle = document.getElementById('stageTitle')!;
const stageTagline = document.getElementById('stageTagline')!;
const specStrip = document.getElementById('specStrip')!;
const specLength = document.getElementById('specLength')!;
const specStowed = document.getElementById('specStowed')!;
const specWeight = document.getElementById('specWeight')!;
const specParts = document.getElementById('specParts')!;
const explodeControl = document.getElementById('explodeControl')!;
const explodeSlider = document.getElementById('explodeSlider') as HTMLInputElement;
const explodePct = document.getElementById('explodePct')!;

const kitControlsWrap = document.getElementById('kitControlsWrap')!;
const cadControlsWrap = document.getElementById('cadControlsWrap')!;
const reconPresetsBlock = document.getElementById('reconPresetsBlock')!;
const pyroHeadBlock = document.getElementById('pyroHeadBlock')!;
const signalMountBlock = document.getElementById('signalMountBlock')!;

const handleSectionsBlock = document.getElementById('handleSectionsBlock')!;
const handleSlider = document.getElementById('handleSlider') as HTMLInputElement;
const handleSliderLabel = document.getElementById('handleSliderLabel')!;
const handleCountVal = document.getElementById('handleCountVal')!;

const lightToggleRow = document.getElementById('lightToggleRow')!;
const lightToggle = document.getElementById('lightToggle') as HTMLInputElement;
const dualHeadRow = document.getElementById('dualHeadRow')!;
const dualHeadToggle = document.getElementById('dualHeadToggle') as HTMLInputElement;
const spareHeadsRow = document.getElementById('spareHeadsRow')!;
const spareHeadsToggle = document.getElementById('spareHeadsToggle') as HTMLInputElement;
const hardCaseToggle = document.getElementById('hardCaseToggle') as HTMLInputElement;
const lidInsertRow = document.getElementById('lidInsertRow')!;
const lidInsertToggle = document.getElementById('lidInsertToggle') as HTMLInputElement;
const secondCaseRow = document.getElementById('secondCaseRow')!;
const secondCaseToggle = document.getElementById('secondCaseToggle') as HTMLInputElement;

const extrasList = document.getElementById('extrasList')!;
const clearExtrasBtn = document.getElementById('clearExtrasBtn')!;

// Pelican 1510 Custom Foam Insert DOM
const caseModeBar = document.getElementById('caseModeBar')!;
const caseLayerBar = document.getElementById('caseLayerBar')!;
const caseViewButtons = document.querySelectorAll<HTMLButtonElement>('[data-case-view]');
const caseFoamSection = document.getElementById('case-foam-section')!;
const foamCaseBar = document.getElementById('foamCaseBar')!;
const foamLayerTabs = document.getElementById('foamLayerTabs')!;
const foamLayoutButtons = document.querySelectorAll<HTMLButtonElement>('[data-foam-layout]');
const foamStyleButtons = document.querySelectorAll<HTMLButtonElement>('[data-foam-style]');
const foamSvgFrame = document.getElementById('foamSvgFrame')!;
const foamFitStatus = document.getElementById('foamFitStatus')!;
const foamLayersUsed = document.getElementById('foamLayersUsed')!;
const foamUtilization = document.getElementById('foamUtilization')!;
const foamPartsPacked = document.getElementById('foamPartsPacked')!;
const foamManifestTitle = document.getElementById('foamManifestTitle')!;
const resetFoamOverridesBtn = document.getElementById('resetFoamOverridesBtn')!;
const foamHandHoldsList = document.getElementById('foamHandHoldsList')!;
const foamPartList = document.getElementById('foamPartList')!;
const foamOverflowBox = document.getElementById('foamOverflowBox')!;
const foamOverflowText = document.getElementById('foamOverflowText')!;
const foamAddSecondCaseBtn = document.getElementById('foamAddSecondCaseBtn') as HTMLButtonElement;
const caseOverflowBanner = document.getElementById('caseOverflowBanner')!;
const caseOverflowDetail = document.getElementById('caseOverflowDetail')!;
const bannerAddSecondCaseBtn = document.getElementById('bannerAddSecondCaseBtn') as HTMLButtonElement;
const toggleCaseVisBtn = document.getElementById('toggleCaseVisBtn') as HTMLButtonElement;
const toggleOpenCase3dBtn = document.getElementById('toggleOpenCase3dBtn')!;
const downloadFoamSvgBtn = document.getElementById('downloadFoamSvgBtn')!;

let caseViewMode: 'assembled' | 'packed' = 'assembled';
let caseShellVisible = true;
let activeCaseIdx = 0;
let activeFoamLayer = 0;
let foamStyle: 'shadow' | 'charcoal' | 'blueprint' = 'shadow';
let foamLayoutMode: FoamLayoutMode = 'quick-grab';
let foamOverrides: FoamPlacementOverrides = {};
let headOrientations: HeadOrientationOverrides = {};
let layerHandHolds: LayerHandHoldConfig = {};
let latestPackPlan: CasePackPlan | null = null;
let lastPyroNonAlignHandleCount = 3;

const panelPrice = document.getElementById('panelPrice')!;
const panelSavings = document.getElementById('panelSavings')!;
const panelShipping = document.getElementById('panelShipping')!;

const bomBody = document.getElementById('bomBody')!;
const bomSubtotal = document.getElementById('bomSubtotal')!;
const bomSavingsLabel = document.getElementById('bomSavingsLabel')!;
const bomSavingsVal = document.getElementById('bomSavingsVal')!;
const bomGrandTotal = document.getElementById('bomGrandTotal')!;
const actionToast = document.getElementById('actionToast')!;

// CAD Import DOM
const dropZone = document.getElementById('dropZone')!;
const cadFileInput = document.getElementById('cadFileInput') as HTMLInputElement;
const loadSampleCadBtn = document.getElementById('loadSampleCadBtn')!;
const cadError = document.getElementById('cadError')!;
const cadFileName = document.getElementById('cadFileName')!;
const cadDimensions = document.getElementById('cadDimensions')!;
const cadTriangles = document.getElementById('cadTriangles')!;
const cadAttachToggle = document.getElementById('cadAttachToggle') as HTMLInputElement;
const cadSpinToggle = document.getElementById('cadSpinToggle') as HTMLInputElement;

let toastTimer: number | undefined;
function showToast(msg: string): void {
  actionToast.textContent = msg;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    actionToast.textContent = '';
  }, 4000);
}

function syncReconPresetRadios(): void {
  let matched: KitState['reconPreset'] = 'custom';
  if (state.handleCount === 2 && !state.dualHead) matched = 'sr';
  else if (state.handleCount === 4 && !state.dualHead) matched = 'xr';
  else if (state.handleCount === 6 && state.dualHead) matched = 'xr2';
  state.reconPreset = matched;

  document.querySelectorAll<HTMLInputElement>('input[name="reconPreset"]').forEach((r) => {
    r.checked = r.value === matched;
  });
}

function updateCadMetadataUI(info: ImportedCadInfo): void {
  cadError.classList.add('is-hidden');
  cadFileName.textContent = `${info.fileName} (${info.format})`;
  const inX = (info.sizeMm.x / 25.4).toFixed(2);
  const inY = (info.sizeMm.y / 25.4).toFixed(2);
  const inZ = (info.sizeMm.z / 25.4).toFixed(2);
  cadDimensions.textContent = `${info.sizeMm.x} x ${info.sizeMm.y} x ${info.sizeMm.z} mm (${inX}" x ${inY}" x ${inZ}")`;
  cadTriangles.textContent = `${info.triangles.toLocaleString()} triangles (${info.meshCount} meshes)`;
}

function renderUI(rebuild3D = true, reframe = false): void {
  const isCad = state.line === 'cad';

  // Tab states
  lineTabs.forEach((btn) => {
    const active = btn.dataset.line === state.line;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  kitControlsWrap.classList.toggle('is-hidden', isCad);
  cadControlsWrap.classList.toggle('is-hidden', !isCad);
  specStrip.classList.toggle('is-hidden', isCad);
  explodeControl.classList.toggle('is-hidden', isCad);
  if (isCad) {
    caseModeBar.classList.add('is-hidden');
    caseLayerBar.classList.add('is-hidden');
    caseFoamSection.classList.add('is-hidden');
    caseOverflowBanner.classList.add('is-hidden');
  }

  if (isCad) {
    const meta = LINE_META.cad;
    stageTitle.textContent = meta.heading;
    stageTagline.textContent = meta.tagline;
    if (rebuild3D) {
      if (!viewer.getImportedInfo()) {
        void viewer
          .loadRealFeritCadPart()
          .then((info) => {
            updateCadMetadataUI(info);
            viewer.updateKit(state, true);
          })
          .catch(() => {
            const sample = viewer.loadSampleCadPart();
            updateCadMetadataUI(sample);
            viewer.updateKit(state, true);
          });
      }
      viewer.updateKit(state, reframe);
    }
    return;
  }

  // Toggle line-specific control blocks
  reconPresetsBlock.classList.toggle('is-hidden', state.line !== 'recon');
  pyroHeadBlock.classList.toggle('is-hidden', state.line !== 'pyro');
  signalMountBlock.classList.toggle('is-hidden', state.line !== 'signal');

  const hasLight =
    state.line === 'recon' ||
    (state.line === 'pyro' && state.pyroHead === 'mirror') ||
    (state.line === 'signal' && state.signalMount !== 'sensor');
  lightToggleRow.classList.toggle('is-hidden', !hasLight);

  dualHeadRow.classList.toggle('is-hidden', state.line !== 'recon');
  spareHeadsRow.classList.toggle('is-hidden', state.line !== 'pyro');

  const isPyroAlign = state.line === 'pyro' && state.pyroHead === 'align';
  if (isPyroAlign && state.handleCount !== 1) {
    state.handleCount = 1;
  }
  handleSectionsBlock.classList.toggle('is-hidden', isPyroAlign);

  handleSliderLabel.textContent =
    state.line === 'signal' ? 'Modular 18" mast extensions' : 'Modular 18" handle sections';
  handleSlider.value = String(state.handleCount);
  handleCountVal.textContent = `${state.handleCount} ${state.handleCount === 1 ? 'section' : 'sections'} (${state.handleCount * 18}" nominal)`;

  lightToggle.checked = state.lightOn;
  dualHeadToggle.checked = state.dualHead;
  spareHeadsToggle.checked = state.includeSpareHeads;
  hardCaseToggle.checked = state.includeHardCase;
  lidInsertRow.classList.toggle('is-hidden', !state.includeHardCase);
  lidInsertToggle.checked = state.includeLidInsert;

  renderExtrasControls();
  renderPelicanFoamSection();

  if (state.line === 'recon') {
    syncReconPresetRadios();
  }

  // Compute live BOM & specs
  const summary = computeKitSummary(state);

  stageTitle.textContent = summary.kitTitle;
  stageTagline.textContent = summary.subtitle;

  const cm = Math.round(summary.assembledLengthIn * 2.54);
  const kg = (summary.totalWeightLb * 0.4536).toFixed(1);
  specLength.textContent = `${summary.assembledLengthIn.toFixed(1)} in (${cm} cm)`;
  specStowed.textContent = `${summary.stowedLengthIn.toFixed(1)} in`;
  specWeight.textContent = `${summary.totalWeightLb.toFixed(1)} lb (${kg} kg)`;
  specParts.textContent = `${summary.partCount} parts`;

  panelPrice.textContent = formatMoney(summary.finalTotal);
  if (summary.bundleSavings > 0) {
    panelSavings.textContent = `Individual value ${formatMoney(summary.individualSubtotal)} · Save ${formatMoney(summary.bundleSavings)} (${summary.bundleSavingsPct.toFixed(1)}%)`;
  } else {
    panelSavings.textContent = 'Itemized modular pricing';
  }
  panelShipping.textContent = summary.shippingNote;

  // Render BOM table
  bomBody.innerHTML = summary.items
    .map(
      (item) => `
      <tr>
        <td class="bom-sku">${item.sku}</td>
        <td><strong>${item.name}</strong></td>
        <td class="bom-spec">${item.spec}</td>
        <td class="num-col">${item.qty}</td>
        <td class="num-col">${formatMoney(item.unitPrice)}</td>
        <td class="num-col">${formatMoney(item.lineTotal)}</td>
      </tr>
    `
    )
    .join('');

  bomSubtotal.textContent = formatMoney(summary.individualSubtotal);
  bomSavingsLabel.textContent =
    summary.bundleSavings > 0
      ? `Kit bundle savings (${summary.bundleSavingsPct.toFixed(1)}%)`
      : 'Kit bundle savings';
  bomSavingsVal.textContent =
    summary.bundleSavings > 0 ? `-${formatMoney(summary.bundleSavings)}` : '$0.00';
  bomGrandTotal.textContent = formatMoney(summary.finalTotal);

  if (rebuild3D) {
    viewer.setPackedCaseView(
      state.includeHardCase && caseViewMode === 'packed',
      activeFoamLayer,
      foamStyle,
      foamLayoutMode,
      foamOverrides,
      headOrientations,
      layerHandHolds
    );
    viewer.updateKit(state, reframe);
  }
}

// ==================== Pelican 1510 Custom Foam Insert Renderer ====================

function renderPelicanFoamSection(): void {
  const showCase = state.includeHardCase && state.line !== 'cad';
  caseFoamSection.classList.toggle('is-hidden', !showCase);
  caseModeBar.classList.toggle('is-hidden', !showCase);

  if (!showCase) {
    if (caseViewMode === 'packed') {
      caseViewMode = 'assembled';
    }
    caseLayerBar.classList.add('is-hidden');
    caseOverflowBanner.classList.add('is-hidden');
    secondCaseRow.classList.add('is-hidden');
    latestPackPlan = null;
    return;
  }

  caseViewButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.caseView === caseViewMode);
  });

  toggleOpenCase3dBtn.textContent =
    caseViewMode === 'packed' ? 'Return to assembled kit in 3D' : 'Open packed case in 3D';

  const plan = computePelican1510Pack(
    state,
    foamLayoutMode,
    foamOverrides,
    headOrientations,
    layerHandHolds
  );
  latestPackPlan = plan;

  // Show the 2nd Pelican 1510 toggle whenever a 2nd case is needed OR already enabled!
  const showSecondCaseToggle = state.includeSecondCase || plan.case1OverflowCount > 0;
  secondCaseRow.classList.toggle('is-hidden', !showSecondCaseToggle);
  secondCaseToggle.checked = state.includeSecondCase;

  if (activeCaseIdx >= plan.cases.length) {
    activeCaseIdx = Math.max(0, plan.cases.length - 1);
  }
  const activeCase = plan.cases[activeCaseIdx] ?? plan.cases[0];
  if (!activeCase) return;

  // Show Case 1 | Case 2 switcher bar when 2nd Pelican 1510 is enabled
  foamCaseBar.classList.toggle('is-hidden', plan.cases.length <= 1);
  if (plan.cases.length > 1) {
    foamCaseBar.innerHTML = plan.cases
      .map(
        (c) => `
        <button type="button" class="cam-seg${c.caseIndex === activeCaseIdx ? ' is-active' : ''}" data-foam-case="${c.caseIndex}">
          Case ${c.caseIndex + 1} (${c.packedParts})
        </button>
      `
      )
      .join('');
  }

  const activeLayers = activeCase.layers;
  if (activeFoamLayer >= activeLayers.length) {
    activeFoamLayer = Math.max(0, activeLayers.length - 1);
  }
  const layer = activeLayers[activeFoamLayer];
  if (!layer) return;

  foamLayerTabs.innerHTML = activeLayers
    .map((l) => {
      const partPockets = l.pockets.filter((p) => !p.isPassThrough).length;
      const ptCount = l.pockets.filter((p) => p.isPassThrough).length;
      const ptNote = ptCount > 0 ? ` + ${ptCount} pass-through` : '';
      return `
      <button type="button" class="foam-layer-tab${l.layerIndex === activeFoamLayer ? ' is-active' : ''}" role="tab" aria-selected="${l.layerIndex === activeFoamLayer}" data-layer-idx="${l.layerIndex}">
        Layer ${l.layerIndex + 1} (${partPockets} pockets${ptNote} · ${SHADOW_FOAM_70MM.thicknessMm} mm / ${l.foamThicknessIn}")
      </button>
    `;
    })
    .join('');

  // Mirror Layer 1 / Layer 2 buttons right inside the 3D HUD when packed view has multiple stacked trays
  const maxTrayCount = Math.max(...plan.cases.map((c) => c.layers.length));
  const show3dLayers = caseViewMode === 'packed' && maxTrayCount > 1;
  caseLayerBar.classList.toggle('is-hidden', !show3dLayers);
  if (show3dLayers) {
    caseLayerBar.innerHTML = Array.from({ length: maxTrayCount }, (_, idx) => `
        <button type="button" class="cam-seg${idx === activeFoamLayer ? ' is-active' : ''}" data-layer-idx="${idx}">
          Tray ${idx + 1}
        </button>
      `).join('');
  }

  foamSvgFrame.innerHTML = buildFoamInsertSvg(layer, foamStyle, null, false);

  const totalTrays = plan.cases.reduce((acc, c) => acc + c.layers.length, 0);
  foamFitStatus.textContent = plan.fitsConfiguredCases
    ? plan.secondCaseEnabled
      ? 'Fits 2 Pelican 1510 cases'
      : 'Fits 1 Pelican 1510'
    : plan.secondCaseEnabled
      ? `Exceeds 2 cases (${plan.overflowPartCount} excluded)`
      : `Another case needed (${plan.overflowPartCount} excluded)`;
  foamFitStatus.classList.toggle('is-accent', plan.fitsConfiguredCases);
  foamFitStatus.classList.toggle('is-warn', !plan.fitsConfiguredCases);

  foamLayersUsed.textContent = plan.secondCaseEnabled
    ? plan.lidInsertEnabled
      ? `2 cases · ${plan.lidHandlesCount}/4 lid · ${totalTrays} × 70 mm trays`
      : `2 cases · ${totalTrays} × 70 mm trays`
    : plan.lidInsertEnabled
      ? `${plan.lidHandlesCount}/4 in lid rack · ${plan.layers.length} × 70 mm trays`
      : `${plan.layers.length} × 70 mm trays (${plan.layers.length * 70} mm / ${(plan.layers.length * SHADOW_FOAM_70MM.thicknessIn).toFixed(2)}")`;
  foamUtilization.textContent = `${layer.utilizationPct}% active tray (${plan.overallUtilizationPct}% overall)`;
  foamPartsPacked.textContent =
    plan.omittedPartCount > 0
      ? `${plan.packedParts} / ${plan.totalParts} in case (${plan.omittedPartCount} omitted)`
      : `${plan.packedParts} / ${plan.totalParts} parts`;

  // Per-layer tray lift hand-hold controls for the active case (Off | Left & Right | Front & Rear)
  foamHandHoldsList.innerHTML = activeLayers
    .map((l) => {
      const hhKey = activeCase.caseIndex * 2 + l.layerIndex;
      const mode = l.handHolds;
      const opts: Array<{ val: HandHoldMode; label: string }> = [
        { val: 'none', label: 'Off' },
        { val: 'sides', label: 'Left & Right' },
        { val: 'front-back', label: 'Front & Rear' },
      ];
      const btns = opts
        .map(
          (o) =>
            `<button type="button" class="part-layer-btn${mode === o.val ? ' is-active' : ''}" data-hh-layer="${hhKey}" data-hh-mode="${o.val}">${o.label}</button>`
        )
        .join('');
      const rowPrefix = plan.cases.length > 1 ? `Case ${activeCase.caseIndex + 1} · ` : '';
      return `
      <div class="foam-handhold-row">
        <strong>${rowPrefix}Layer ${l.layerIndex + 1}</strong>
        <div class="foam-part-controls" role="group" aria-label="Hand holds for ${rowPrefix}Layer ${l.layerIndex + 1}">
          ${btns}
        </div>
      </div>
    `;
    })
    .join('');

  // Per-part interactive layer & omit controls (omitted items remain on the order BOM!)
  const hasManualOverride =
    plan.orderItems.some((item) => item.override !== 'auto') ||
    Object.values(headOrientations).some((o) => o.rotDeg !== 0 || o.posture !== 'vertical') ||
    Object.values(layerHandHolds).some((m) => m !== 'none');
  resetFoamOverridesBtn.classList.toggle('is-hidden', !hasManualOverride);
  foamManifestTitle.textContent = `Parts & layer assignment (${plan.orderItems.length})`;

  const resolvedLabel: Record<typeof plan.orderItems[number]['resolved'], string> = {
    lid: 'Lid rack',
    layer1: 'Layer 1',
    layer2: 'Layer 2',
    'case2-layer1': 'Case 2 · L1',
    'case2-layer2': 'Case 2 · L2',
    omitted: 'Omitted (on order)',
    overflow: 'Needs another case',
  };

  foamPartList.innerHTML = plan.orderItems
    .map((item) => {
      const l1Label = item.deepZone ? 'L1+L2' : 'L1';
      const badgeText =
        item.deepZone && item.resolved === 'layer1'
          ? 'Layer 1+2'
          : resolvedLabel[item.resolved];
      const opts: Array<{ val: PartPlacement; label: string; isOmit?: boolean }> = [
        { val: 'auto', label: 'Auto' },
      ];
      if (item.canUseLid) opts.push({ val: 'lid', label: 'Lid' });
      opts.push({ val: 'layer1', label: l1Label });
      if (item.canUseLayer2) opts.push({ val: 'layer2', label: 'L2' });
      opts.push({ val: 'omit', label: 'Omit', isOmit: true });

      const btns = opts
        .map(
          (o) =>
            `<button type="button" class="part-layer-btn${o.isOmit ? ' is-omit' : ''}${item.override === o.val ? ' is-active' : ''}" data-part-key="${item.partKey}" data-placement="${o.val}">${o.label}</button>`
        )
        .join('');

      const itemCls =
        item.resolved === 'omitted'
          ? ' is-omitted'
          : item.resolved === 'overflow'
            ? ' is-overflow'
            : '';

      // Orientation controls for Clearing Mirror Head:
      // - Posture: Vertical (default, 6" tall across L1+L2), Mirror up (flat in 1 layer), Mirror down (flat in 1 layer)
      // - Rotation: 90deg CCW / CW
      let orientMarkup = '';
      if (item.type === 'clearingHead' && item.orientation && item.resolved !== 'omitted') {
        const { rotDeg, posture } = item.orientation;
        const rotTxt = `${rotDeg}°`;
        const postureLabel =
          posture === 'vertical'
            ? 'Vertical (2 layers)'
            : posture === 'mirror-up'
              ? 'Flat · Mirror up (1 layer)'
              : 'Flat · Mirror down (1 layer)';
        orientMarkup = `
        <div class="foam-orient-row" role="group" aria-label="Orientation for ${item.label}">
          <span class="foam-orient-label">${rotTxt} · ${postureLabel}</span>
          <div class="foam-part-controls">
            <button type="button" class="part-layer-btn${posture === 'vertical' ? ' is-active' : ''}" data-orient-key="${item.partKey}" data-orient-posture="vertical" title="Standing vertical across Layer 1 & 2 (default)">Vertical</button>
            <button type="button" class="part-layer-btn${posture === 'mirror-up' ? ' is-active' : ''}" data-orient-key="${item.partKey}" data-orient-posture="mirror-up" title="Laying flat in 1 layer with mirror facing up">Mirror up</button>
            <button type="button" class="part-layer-btn${posture === 'mirror-down' ? ' is-active' : ''}" data-orient-key="${item.partKey}" data-orient-posture="mirror-down" title="Laying flat in 1 layer with mirror facing down">Mirror down</button>
            <button type="button" class="part-layer-btn" data-orient-key="${item.partKey}" data-orient-action="ccw" title="Rotate 90° counter-clockwise">↺ CCW</button>
            <button type="button" class="part-layer-btn" data-orient-key="${item.partKey}" data-orient-action="cw" title="Rotate 90° clockwise">↻ CW</button>
          </div>
        </div>
      `;
      }

      return `
      <li class="foam-part-item${itemCls}">
        <div class="foam-part-row-top">
          <strong>${item.label}</strong>
          <span class="foam-part-badge is-${item.resolved}">${badgeText}</span>
        </div>
        <div class="foam-part-controls" role="group" aria-label="Placement for ${item.label}">
          ${btns}
        </div>
        ${orientMarkup}
      </li>
    `;
    })
    .join('');

  if (plan.overflow.length > 0) {
    // Group overflow items cleanly by shortLabel so e.g. 2x Clearing Head reads cleanly
    const grouped = new Map<string, number>();
    for (const o of plan.overflow) {
      grouped.set(o.shortLabel, (grouped.get(o.shortLabel) ?? 0) + o.stackCount);
    }
    const excludedList = Array.from(grouped.entries())
      .map(([name, qty]) => (qty > 1 && !name.includes('×') ? `${qty}× ${name}` : name))
      .join(', ');
    const hasHandleOverflow =
      plan.layoutMode === 'quick-grab' && plan.overflow.some((o) => o.type === 'handle');
    const stackTip = hasHandleOverflow
      ? ' Tip: switch to Stacked handles (2-deep) to fit up to 8 handles in one case.'
      : '';
    const msg = `${plan.overflowPartCount} part${plan.overflowPartCount === 1 ? '' : 's'} excluded from foam to prevent collisions: ${excludedList}.${stackTip}`;
    const canOfferSecondCase = !plan.secondCaseEnabled;

    foamOverflowBox.classList.remove('is-hidden');
    foamOverflowText.textContent = plan.secondCaseEnabled
      ? `Exceeds 2 Pelican 1510 cases — ${msg}`
      : `Another Pelican 1510 case is needed — ${msg}`;
    foamAddSecondCaseBtn.classList.toggle('is-hidden', !canOfferSecondCase);

    caseOverflowBanner.classList.remove('is-hidden');
    caseOverflowDetail.textContent = msg;
    bannerAddSecondCaseBtn.classList.toggle('is-hidden', !canOfferSecondCase);
  } else {
    foamOverflowBox.classList.add('is-hidden');
    foamAddSecondCaseBtn.classList.add('is-hidden');
    caseOverflowBanner.classList.add('is-hidden');
    bannerAddSecondCaseBtn.classList.add('is-hidden');
  }
}

// ==================== Event Listeners ====================

// Product line navigation tabs
lineTabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    const nextLine = btn.dataset.line as ProductLineId;
    if (nextLine === state.line) return;
    state.line = nextLine;

    // Smart defaults per product line
    if (nextLine === 'recon') {
      state.handleCount = 4;
      state.dualHead = false;
    } else if (nextLine === 'pyro') {
      state.handleCount = state.pyroHead === 'align' ? 1 : lastPyroNonAlignHandleCount;
    } else if (nextLine === 'signal') {
      state.handleCount = 2;
    }

    // Reset exploded view cleanly on line switch
    state.exploded = 0;
    explodeSlider.value = '0';
    explodePct.textContent = '0%';
    viewer.setExploded(0);

    setActiveCameraButton('iso');
    renderUI(true, true);
  });
});

function setActiveCameraButton(preset: CameraPreset): void {
  camButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === preset));
}

camButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = btn.dataset.cam as CameraPreset;
    setActiveCameraButton(preset);
    viewer.setCameraPreset(preset);
  });
});

// Double-click anywhere on the 3D viewport to smoothly snap to a crisp top-down view
viewportEl.addEventListener('dblclick', () => {
  camButtons.forEach((b) => b.classList.remove('is-active'));
  viewer.setCameraPreset('top');
});

// RECON presets
document.querySelectorAll<HTMLInputElement>('input[name="reconPreset"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    if (!radio.checked) return;
    if (radio.value === 'sr') {
      state.handleCount = 2;
      state.dualHead = false;
    } else if (radio.value === 'xr') {
      state.handleCount = 4;
      state.dualHead = false;
    } else if (radio.value === 'xr2') {
      state.handleCount = 6;
      state.dualHead = true;
    }
    renderUI(true, true);
  });
});

// PYRO heads
document.querySelectorAll<HTMLInputElement>('input[name="pyroHead"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    if (!radio.checked) return;
    const prevHead = state.pyroHead;
    state.pyroHead = radio.value as PyroHeadId;
    if (state.pyroHead === 'align') {
      if (prevHead !== 'align') {
        lastPyroNonAlignHandleCount = state.handleCount;
      }
      state.handleCount = 1;
    } else if (prevHead === 'align') {
      state.handleCount = lastPyroNonAlignHandleCount;
    }
    renderUI(true, true);
  });
});

// SIGNAL mount & tripod stance
document.querySelectorAll<HTMLInputElement>('input[name="signalMount"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    if (!radio.checked) return;
    state.signalMount = radio.value as SignalMountId;
    renderUI(true, false);
  });
});

document.querySelectorAll<HTMLInputElement>('input[name="tripodStance"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    if (!radio.checked) return;
    state.tripodStance = radio.value as TripodStanceId;
    renderUI(true, false);
  });
});

// Modular handle slider
handleSlider.addEventListener('input', () => {
  if (state.line === 'pyro' && state.pyroHead === 'align') return;
  state.handleCount = Number(handleSlider.value);
  if (state.line === 'pyro') {
    lastPyroNonAlignHandleCount = state.handleCount;
  }
  renderUI(true, true);
});

// Exploded view slider
explodeSlider.addEventListener('input', () => {
  const val = Number(explodeSlider.value);
  state.exploded = val / 100;
  explodePct.textContent = `${val}%`;
  viewer.setExploded(state.exploded);
});

// Feature switches
lightToggle.addEventListener('change', () => {
  state.lightOn = lightToggle.checked;
  renderUI(true, false);
});

dualHeadToggle.addEventListener('change', () => {
  state.dualHead = dualHeadToggle.checked;
  if (state.dualHead && state.handleCount < 2) {
    state.handleCount = 2;
  }
  renderUI(true, true);
});

spareHeadsToggle.addEventListener('change', () => {
  state.includeSpareHeads = spareHeadsToggle.checked;
  renderUI(true, caseViewMode !== 'packed');
});

hardCaseToggle.addEventListener('change', () => {
  state.includeHardCase = hardCaseToggle.checked;
  if (!state.includeHardCase) {
    state.includeLidInsert = false;
    state.includeSecondCase = false;
    activeCaseIdx = 0;
    caseViewMode = 'assembled';
  }
  renderUI(true, true);
});

lidInsertToggle.addEventListener('change', () => {
  state.includeLidInsert = lidInsertToggle.checked;
  activeFoamLayer = 0;
  renderUI(true, false);
});

function setSecondCaseEnabled(enabled: boolean): void {
  if (!state.includeHardCase) return;
  state.includeSecondCase = enabled;
  if (!enabled) {
    activeCaseIdx = 0;
  }
  activeFoamLayer = 0;
  renderUI(true, true);
}

secondCaseToggle.addEventListener('change', () => {
  setSecondCaseEnabled(secondCaseToggle.checked);
});

bannerAddSecondCaseBtn.addEventListener('click', () => {
  setSecondCaseEnabled(true);
});

foamAddSecondCaseBtn.addEventListener('click', () => {
  setSecondCaseEnabled(true);
  activeCaseIdx = 1;
  renderPelicanFoamSection();
});

foamCaseBar.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-foam-case]');
  if (!btn) return;
  activeCaseIdx = Number(btn.dataset.foamCase);
  activeFoamLayer = 0;
  renderPelicanFoamSection();
});

// Case 3D view toggle (Assembled vs Open Packed Inside Pelican 1510)
function setCaseViewMode(mode: 'assembled' | 'packed'): void {
  if (!state.includeHardCase) return;
  caseViewMode = mode;
  setActiveCameraButton('iso');
  renderUI(true, true);
}

caseViewButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.caseView as 'assembled' | 'packed';
    setCaseViewMode(mode);
  });
});

toggleCaseVisBtn.addEventListener('click', () => {
  caseShellVisible = !caseShellVisible;
  toggleCaseVisBtn.textContent = caseShellVisible ? 'Case: Shown' : 'Case: Hidden';
  toggleCaseVisBtn.classList.toggle('is-active', caseShellVisible);
  toggleCaseVisBtn.setAttribute('aria-pressed', String(caseShellVisible));
  viewer.setCaseVisible(caseShellVisible);
});

toggleOpenCase3dBtn.addEventListener('click', () => {
  const next = caseViewMode === 'packed' ? 'assembled' : 'packed';
  setCaseViewMode(next);
  document.getElementById('builder')?.scrollIntoView({ behavior: 'smooth' });
});

// Foam layer switcher (syncs both 2D foam section tabs and 3D HUD tray buttons)
function syncPackedCase3d(): void {
  if (caseViewMode === 'packed') {
    viewer.setPackedCaseView(
      true,
      activeFoamLayer,
      foamStyle,
      foamLayoutMode,
      foamOverrides,
      headOrientations,
      layerHandHolds
    );
    viewer.updateKit(state, false);
  }
}

function switchFoamLayer(idx: number): void {
  activeFoamLayer = idx;
  renderPelicanFoamSection();
  syncPackedCase3d();
}

// Packing layout strategy switcher (Quick-Grab Single vs Max-Capacity Stacked Handles)
foamLayoutButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    foamLayoutMode = btn.dataset.foamLayout as FoamLayoutMode;
    foamLayoutButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
    activeFoamLayer = 0;
    renderPelicanFoamSection();
    syncPackedCase3d();
  });
});

foamLayerTabs.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.foam-layer-tab');
  if (!btn) return;
  switchFoamLayer(Number(btn.dataset.layerIdx));
});

caseLayerBar.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-layer-idx]');
  if (!btn) return;
  switchFoamLayer(Number(btn.dataset.layerIdx));
});

// Foam visual style switcher
foamStyleButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    foamStyle = btn.dataset.foamStyle as 'shadow' | 'charcoal' | 'blueprint';
    foamStyleButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
    renderPelicanFoamSection();
    syncPackedCase3d();
  });
});

// Per-layer tray lift hand-hold toggles (Off | Left & Right | Front & Rear)
foamHandHoldsList.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-hh-layer]');
  if (!btn) return;
  const layerIdx = Number(btn.dataset.hhLayer);
  const mode = btn.dataset.hhMode as HandHoldMode;
  if (mode === 'none') {
    delete layerHandHolds[layerIdx];
  } else {
    layerHandHolds[layerIdx] = mode;
  }
  renderPelicanFoamSection();
  syncPackedCase3d();
});

// Per-part manual layer placement, omit-from-foam, and Clearing Head orientation buttons
foamPartList.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.part-layer-btn');
  if (!btn) return;

  // Handle Clearing Head orientation controls (posture: vertical / mirror-up / mirror-down + rotate CCW / CW)
  const orientKey = btn.dataset.orientKey;
  const orientAction = btn.dataset.orientAction as 'cw' | 'ccw' | undefined;
  const orientPosture = btn.dataset.orientPosture as ClearingHeadPosture | undefined;
  if (orientKey && (orientAction || orientPosture)) {
    const cur: ClearingHeadOrientation = headOrientations[orientKey] ?? {
      rotDeg: 0,
      posture: 'vertical',
    };
    let nextRot = cur.rotDeg;
    let nextPosture: ClearingHeadPosture = cur.posture;
    if (orientAction === 'cw') {
      nextRot = (((cur.rotDeg + 90) % 360) as 0 | 90 | 180 | 270);
    } else if (orientAction === 'ccw') {
      nextRot = (((cur.rotDeg + 270) % 360) as 0 | 90 | 180 | 270);
    }
    if (orientPosture) {
      nextPosture = orientPosture;
    }

    if (nextRot === 0 && nextPosture === 'vertical') {
      delete headOrientations[orientKey];
    } else {
      headOrientations[orientKey] = { rotDeg: nextRot, posture: nextPosture };
    }

    renderPelicanFoamSection();
    syncPackedCase3d();
    return;
  }

  const key = btn.dataset.partKey;
  const placement = btn.dataset.placement as PartPlacement | undefined;
  if (!key || !placement) return;

  if (placement === 'auto') {
    delete foamOverrides[key];
  } else {
    foamOverrides[key] = placement;
  }

  renderPelicanFoamSection();
  syncPackedCase3d();
});

resetFoamOverridesBtn.addEventListener('click', () => {
  foamOverrides = {};
  headOrientations = {};
  layerHandHolds = {};
  renderPelicanFoamSection();
  syncPackedCase3d();
});

// Export 1:1 physical-scale (19.75in x 11.00in) CNC foam cut SVG
downloadFoamSvgBtn.addEventListener('click', () => {
  if (!latestPackPlan) return;
  const activeCase = latestPackPlan.cases[activeCaseIdx] ?? latestPackPlan.cases[0];
  const layer = activeCase?.layers[activeFoamLayer];
  if (!layer || !activeCase) return;
  const svgStr = buildFoamInsertSvg(layer, 'blueprint', null, true);
  const blob = new Blob([svgStr], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    latestPackPlan.cases.length > 1
      ? `pelican-1510-case-${activeCase.caseIndex + 1}-layer-${layer.layerIndex + 1}-cnc-foam.svg`
      : `pelican-1510-layer-${layer.layerIndex + 1}-cnc-foam.svg`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Downloaded 1:1 scale CNC foam SVG (${layer.pockets.length} pockets, 19.75" × 11.00").`);
});

// ==================== Extra Individual Items Steppers ====================

function getExtrasTotalCount(): number {
  return (Object.values(state.extras) as number[]).reduce((sum, n) => sum + n, 0);
}

function renderExtrasControls(): void {
  const totalAdded = getExtrasTotalCount();
  clearExtrasBtn.classList.toggle('is-hidden', totalAdded === 0);

  extrasList.innerHTML = EXTRA_ITEMS.map((item) => {
    const qty = state.extras[item.id] || 0;
    return `
      <div class="extra-row${qty > 0 ? ' has-qty' : ''}" data-extra-id="${item.id}">
        <div class="extra-info">
          <span class="extra-name">${item.name}</span>
          <span class="extra-meta">${item.sku} · ${formatMoney(item.unitPrice)}</span>
        </div>
        <div class="stepper" role="group" aria-label="${item.name} quantity">
          <button type="button" class="stepper-btn" data-dir="-1" data-extra-id="${item.id}" ${qty <= 0 ? 'disabled' : ''} aria-label="Remove one ${item.name}">−</button>
          <span class="stepper-val">${qty}</span>
          <button type="button" class="stepper-btn" data-dir="1" data-extra-id="${item.id}" ${qty >= 6 ? 'disabled' : ''} aria-label="Add one ${item.name}">+</button>
        </div>
      </div>
    `;
  }).join('');
}

extrasList.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.stepper-btn');
  if (!btn || btn.disabled) return;
  const id = btn.dataset.extraId as ExtraItemId;
  const dir = Number(btn.dataset.dir);
  const prevTotal = getExtrasTotalCount();
  const nextQty = Math.max(0, Math.min(6, (state.extras[id] || 0) + dir));
  if (nextQty === state.extras[id]) return;

  state.extras[id] = nextQty;
  const nextTotal = getExtrasTotalCount();
  const shouldReframe = (prevTotal === 0 && nextTotal > 0) || (prevTotal > 0 && nextTotal === 0);
  renderUI(true, shouldReframe);
});

clearExtrasBtn.addEventListener('click', () => {
  for (const item of EXTRA_ITEMS) {
    state.extras[item.id] = 0;
  }
  renderUI(true, true);
});

// ==================== CAD File Import & Drag/Drop ====================

async function handleIncomingCadFile(file: File): Promise<void> {
  try {
    cadError.classList.add('is-hidden');
    if (state.line !== 'cad') {
      state.line = 'cad';
      renderUI(false, false);
    }
    const info = await viewer.loadCadFile(file);
    updateCadMetadataUI(info);
    viewer.updateKit(state, true);
    showToast(`Loaded ${file.name} locally into 3D viewer.`);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to parse 3D model file.';
    cadError.textContent = message;
    cadError.classList.remove('is-hidden');
  }
}

cadFileInput.addEventListener('change', () => {
  const file = cadFileInput.files?.[0];
  if (file) {
    void handleIncomingCadFile(file);
    cadFileInput.value = '';
  }
});

loadSampleCadBtn.addEventListener('click', () => {
  void viewer
    .loadRealFeritCadPart()
    .then((info) => {
      updateCadMetadataUI(info);
      viewer.updateKit(state, true);
    })
    .catch(() => {
      const info = viewer.loadSampleCadPart();
      updateCadMetadataUI(info);
      viewer.updateKit(state, true);
    });
});

document.querySelectorAll<HTMLInputElement>('input[name="cadMat"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    if (!radio.checked) return;
    viewer.setCadOptions({
      materialMode: radio.value as 'original' | 'aluminum' | 'black' | 'chartreuse' | 'wireframe',
    });
  });
});

cadAttachToggle.addEventListener('change', () => {
  viewer.setCadOptions({ attachToHandle: cadAttachToggle.checked });
  viewer.updateKit(state, true);
});

cadSpinToggle.addEventListener('change', () => {
  viewer.setCadOptions({ autoRotate: cadSpinToggle.checked });
});

// Drag & Drop directly onto the 3D viewport
['dragenter', 'dragover'].forEach((evt) => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.add('is-dragover');
  });
});

['dragleave', 'drop'].forEach((evt) => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.remove('is-dragover');
  });
});

dropZone.addEventListener('drop', (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) {
    void handleIncomingCadFile(file);
  }
});

// ==================== BOM Export & Print PDF Quote ====================

document.getElementById('copyBomBtn')!.addEventListener('click', async () => {
  const summary = computeKitSummary(state.line === 'cad' ? { ...state, line: 'recon' } : state);
  const lines = [
    `${summary.kitTitle} [${summary.kitCode}]`,
    `Assembled length: ${summary.assembledLengthIn.toFixed(1)} in | Est. weight: ${summary.totalWeightLb.toFixed(1)} lb`,
    '',
    'SKU | Component | Qty | Line Total',
    ...summary.items.map(
      (i) => `${i.sku} | ${i.name} (${i.spec}) | x${i.qty} | ${formatMoney(i.lineTotal)}`
    ),
    '',
    `Individual Value: ${formatMoney(summary.individualSubtotal)}`,
    `Bundle Savings: -${formatMoney(summary.bundleSavings)}`,
    `Estimated Kit Total: ${formatMoney(summary.finalTotal)}`,
  ];

  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast('Copied formatted BOM and pricing summary to clipboard.');
  } catch {
    showToast('Clipboard blocked by browser permissions. Use Export JSON or Print PDF instead.');
  }
});

document.getElementById('exportJsonBtn')!.addEventListener('click', () => {
  const activeState = state.line === 'cad' ? { ...state, line: 'recon' as const } : state;
  const summary = computeKitSummary(activeState);
  const payload = {
    generatedAt: new Date().toISOString(),
    manufacturer: 'Ward Fabrication, Inc. / FERIT Tools',
    configuration: activeState,
    summary,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${summary.kitCode.toLowerCase()}-spec.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Downloaded ${summary.kitCode.toLowerCase()}-spec.json.`);
});

document.getElementById('printQuoteBtn')!.addEventListener('click', () => {
  const activeState = state.line === 'cad' ? { ...state, line: 'recon' as const } : state;
  const summary = computeKitSummary(activeState);
  const snapshot = viewer.captureSnapshotDataUrl();

  const img = document.getElementById('printSnapshot') as HTMLImageElement;
  img.src = snapshot;
  document.getElementById('printSubtitle')!.textContent = `${summary.kitTitle} (${summary.assembledLengthIn.toFixed(1)}" nominal, ${summary.totalWeightLb.toFixed(1)} lb)`;
  document.getElementById('printQuoteDate')!.textContent = `Prepared: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`;
  document.getElementById('printKitCode')!.textContent = `Config ID: ${summary.kitCode}`;

  window.print();
});

// Initial render
renderUI(true, true);
