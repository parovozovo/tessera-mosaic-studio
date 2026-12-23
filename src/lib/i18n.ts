import { DitherMode, Locale, TechniqueType, ViewingAnalysis } from './types';

export const DEFAULT_LOCALE: Locale = 'en';

export interface Copy {
  meta: {
    pageTitle: string;
  };
  header: {
    brandSubtitle: string;
    uploadPhoto: string;
    draftSaved: string;
    computing: string;
    viewMosaic: string;
    viewBlueprint: string;
    viewCompare: string;
    viewDistance: string;
    saveProjectTitle: string;
    loadProjectTitle: string;
    exportPngTitle: string;
    exportSvgTitle: string;
    exportCsvLabel: string;
    exportCsvTitle: string;
    export1to1Label: string;
    export1to1Title: string;
    exportPrintLabel: string;
    exportPrintTitle: string;
    langAriaLabel: string;
    viewModeAriaLabel: string;
  };
  left: {
    ariaLabel: string;
    tabScale: string;
    tabTechnique: string;
    tabImage: string;
    tabPalette: string;
    dimensionsSection: string;
    panelWidthLabel: string;
    widthPresets: { label: string; w: number }[];
    tileSizeLabel: string;
    groutSection: string;
    groutThicknessLabel: string;
    groutColorLabel: string;
    customGroutTitle: string;
    mirrorSection: string;
    mirrorLabel: string;
    mirrorHint: string;
    advisorSection: string;
    detailRetentionPrefix: string;
    verdicts: Record<ViewingAnalysis['detailVerdict'], string>;
    viewingDistanceLabel: string;
    fromPrefix: string;
    optPrefix: string;
    gridCellsLabel: string;
    areaWeightLabel: string;
    assemblyTimeLabel: string;
    hoursUnit: string;
    mUnit: string;
    cmUnit: string;
    mmUnit: string;
    kgUnit: string;
    gUnit: string;
    pcsUnit: string;
    openDistanceSim: string;
    applyRecommendedScale: (wCm: number, tileMm: number) => string;
    materialSection: string;
    buyingHintPrefix: (matLower: string) => string;
    techniqueSection: string;
    techniques: { id: TechniqueType; title: string; desc: string }[];
    splitCountLabel: string;
    quarterDetailLabel: string;
    quarterDetailValue: (lvl: number, count: number) => string;
    quarterDetailHint: string;
    ditherSection: string;
    ditherLabel: string;
    ditherModes: { id: DitherMode; label: string }[];
    despeckleLabel: string;
    despeckleLevel: (lvl: number) => string;
    despeckleHint: string;
    cropSection: string;
    aspectPresets: { id: string; label: string; ratio: number | null }[];
    cropZoomLabel: string;
    cropXLabel: string;
    cropYLabel: string;
    toneSection: string;
    resetBtn: string;
    resetTitle: string;
    smoothingLabel: string;
    smoothingHint: string;
    contrastLabel: string;
    saturationLabel: string;
    brightnessLabel: string;
    warmthLabel: string;
    aiSection: string;
    aiButton: string;
    aiFallbackMsg: string;
    paletteModeSection: string;
    catalogCardTitle: (matTitle: string) => string;
    catalogCardDesc: string;
    adaptiveCardTitle: string;
    adaptiveCardDesc: string;
    adaptiveCountLabel: string;
    colorsUnit: string;
    snapAdaptiveBtn: (matLower: string) => string;
    economySection: string;
    minTilesLabel: string;
    minTilesHint: string;
    activeColorsLabel: (enabled: number, total: number) => string;
    enableAllBtn: string;
    swatchInstructions: string;
    stockToggleTitle: (inStock: boolean) => string;
    customColorPlaceholder: string;
    customColorFallback: (hex: string) => string;
    addBtn: string;
  };
  workbench: {
    toolbarAriaLabel: string;
    toolInspect: string;
    toolInspectTitle: string;
    toolBrush: string;
    toolBrushTitle: string;
    toolSplit: string;
    toolSplitTitle: string;
    toolQuarter: string;
    toolQuarterTitle: string;
    toolBucket: string;
    toolBucketTitle: string;
    toolEyedropperTitle: string;
    toolRestoreTitle: string;
    toolPanHint: string;
    mirrorBadge: string;
    mirrorToggleTitle: string;
    resetEditsBtn: string;
    resetEditsTitle: string;
    activeColorTitle: string;
    undoTitle: string;
    redoTitle: string;
    cellCodesBtn: string;
    sectorsBtn: (n: number) => string;
    fitBtn: string;
    fitTitle: string;
    zoomOutTitle: string;
    zoomInTitle: string;
    compareOriginal: string;
    compareMosaic: string;
    statusHint: string;
    statusSector: string;
    statusRow: string;
    statusCol: string;
    statusSplitSuffix: string;
    statusQuarterSuffix: string;
    statusPanel: string;
    statusGrid: string;
    statusCells: string;
    statusDiagonalNote: (n: number) => string;
    statusQuarterNote: (n: number) => string;
    statusEdits: string;
    invalidProjectAlert: string;
  };
  bom: {
    ariaLabel: string;
    heading: string;
    showAllBtn: string;
    showAllTitle: string;
    statColors: string;
    statOrder: (pct: number) => string;
    statGrout: string;
    budgetTitle: string;
    budgetEstTotal: string;
    budgetPackPrice: string;
    budgetGlueGrout: string;
    budgetResetDefaultTitle: string;
    budgetHintEu: string;
    reserveLabel: string;
    reserveOptions: { value: number; label: string }[];
    packSizeLabel: string;
    packSizeOptions: { value: number; label: string }[];
    sectorSizeLabel: string;
    sectorSizeOptions: { value: number; label: string }[];
    highlightHintBefore: string;
    highlightHintBold: string;
    highlightHintAfter: string;
    markDoneTitle: string;
    inScheme: string;
    wholeShort: string;
    halfShort: string;
    quarterShort: string;
    packsShort: string;
    exportCsvBtn: string;
    exportCsvTitle: (packs: number) => string;
    export1to1Btn: string;
    exportPrintBtn: string;
  };
  distance: {
    humanTitle: string;
    tileWord: string;
    simulatorHeading: string;
    distanceReadout: (m: string) => string;
    presets: { label: string; d: number }[];
    verdictTooClose: string;
    verdictTransition: string;
    verdictIdeal: string;
    verdictFar: string;
  };
}

const EN_COPY: Copy = {
  meta: {
    pageTitle:
      'TESSACUT — Classical Mosaic Studio | Blueprints, 1:1 Templates & Material BOM',
  },
  header: {
    brandSubtitle: 'Classical Mosaic Studio',
    uploadPhoto: 'Upload Photo',
    draftSaved: 'Auto-saved',
    computing: 'Calculating…',
    viewMosaic: 'Mosaic',
    viewBlueprint: 'Blueprint',
    viewCompare: 'Compare',
    viewDistance: 'Wall View',
    saveProjectTitle: 'Save project file with manual edits (.mosaic.json)',
    loadProjectTitle: 'Open saved project (.mosaic.json)',
    exportPngTitle: 'Download high-resolution realistic mosaic render (.PNG)',
    exportSvgTitle: 'Download true 1:1 millimeter vector (.SVG for plotters or CNC)',
    exportCsvLabel: 'BOM CSV',
    exportCsvTitle: 'Download shopping order & budget spreadsheet (.CSV)',
    export1to1Label: '1:1 A4 Tiles',
    export1to1Title:
      'Print actual-size 1:1 tiled A4 sheets with alignment crosshairs to tape together under mesh',
    exportPrintLabel: 'A4 Guide',
    exportPrintTitle: 'Print Workshop Passport, BOM, and sector code tables',
    langAriaLabel: 'Interface language',
    viewModeAriaLabel: 'Viewport mode',
  },
  left: {
    ariaLabel: 'Mosaic settings',
    tabScale: 'Scale',
    tabTechnique: 'Technique',
    tabImage: 'Image',
    tabPalette: 'Palette',
    dimensionsSection: 'Physical Panel Dimensions',
    panelWidthLabel: 'Finished mosaic width',
    widthPresets: [
      { label: '35 cm (Small)', w: 35 },
      { label: '60 cm (Frame)', w: 60 },
      { label: '90 cm (Panel)', w: 90 },
      { label: '130 cm (Mural)', w: 130 },
    ],
    tileSizeLabel: 'Single tessera size',
    groutSection: 'Grout Joint & Color',
    groutThicknessLabel: 'Joint width',
    groutColorLabel: 'Grout color (strongly affects tone)',
    customGroutTitle: 'Custom grout color',
    mirrorSection: 'Mounting Method (Direct vs Indirect)',
    mirrorLabel: 'Mirror horizontally (Reverse / Indirect paper mount)',
    mirrorHint:
      'Enable when gluing tiles face-down onto kraft paper or sticky foil so the image flips right-way-round when mounted on the wall.',
    advisorSection: 'Scale & Viewing Distance Advisor',
    detailRetentionPrefix: 'Detail retention',
    verdicts: {
      excellent: 'High',
      good: 'Balanced',
      coarse: 'Coarse',
      too_coarse: 'Too coarse',
    },
    viewingDistanceLabel: 'Viewing distance',
    fromPrefix: 'from',
    optPrefix: 'opt.',
    gridCellsLabel: 'Pieces / Cells',
    areaWeightLabel: 'Area / Tile weight',
    assemblyTimeLabel: 'Est. hand assembly',
    hoursUnit: 'h',
    mUnit: 'm',
    cmUnit: 'cm',
    mmUnit: 'mm',
    kgUnit: 'kg',
    gUnit: 'g',
    pcsUnit: 'pcs',
    openDistanceSim: 'Preview on interior wall',
    applyRecommendedScale: (wCm, tileMm) =>
      `Apply recommended scale (${wCm} cm, ${tileMm} mm tile)`,
    materialSection: 'Mosaic Material',
    buyingHintPrefix: (matLower) => `Ordering ${matLower}:`,
    techniqueSection: 'Laying Technique',
    techniques: [
      {
        id: 'tessellatum',
        title: 'Opus Tessellatum (Grid)',
        desc: 'Straight matrix rows — fastest to assemble on 30×30 cm mesh sheets.',
      },
      {
        id: 'tessellatum_split',
        title: 'Grid + 1/2 & 1/4 Nipper Cuts',
        desc: 'Combines diagonal 1/2 triangles and optional 1/4 detail sub-tiles for razor-sharp contours.',
      },
      {
        id: 'regulatum',
        title: 'Opus Regulatum (Brick Bond)',
        desc: 'Alternating rows shift by half a tile with flush half-tile border caps.',
      },
      {
        id: 'vermiculatum',
        title: 'Opus Vermiculatum (Contour Chains)',
        desc: 'True Roman andamento: continuous tessera courses ("halos") wrapping around object contours.',
      },
      {
        id: 'palladianum',
        title: 'Opus Palladianum (Broken Tile / Voronoi)',
        desc: 'Organic polygonal shards of hand-broken tile with uniform mortar joints (use 1:1 A4 template).',
      },
    ],
    splitCountLabel: 'Diagonal 1/2 nipper cuts',
    quarterDetailLabel: 'Auto 1/4 detail subdivision (fine zones)',
    quarterDetailValue: (lvl, count) =>
      lvl === 0 ? `Off (${count} manual)` : `Lvl ${lvl} (${count} cells)`,
    quarterDetailHint:
      'Divides high-detail cells (eyes, fine stems) into four 1/4 sub-squares while keeping backgrounds fast. You can also paint 1/4 zones manually.',
    ditherSection: 'Tone Blending & Noise Cleanup',
    ditherLabel: 'Half-tone transition (Dithering)',
    ditherModes: [
      { id: 'none', label: 'Solid blocks' },
      { id: 'soft', label: 'Soft (Rec.)' },
      { id: 'atkinson', label: 'Atkinson' },
      { id: 'floyd', label: 'Photo grain' },
    ],
    despeckleLabel: 'Remove isolated tiles ("confetti")',
    despeckleLevel: (lvl) => `Level ${lvl}`,
    despeckleHint:
      'Merges stray single tiles into neighbors to make hand assembly faster and cleaner.',
    cropSection: 'Crop & Panel Aspect Ratio',
    aspectPresets: [
      { id: 'orig', label: 'Original', ratio: null },
      { id: '1:1', label: '1:1 Square', ratio: 1 },
      { id: '4:3', label: '4:3 Landscape', ratio: 4 / 3 },
      { id: '3:4', label: '3:4 Portrait', ratio: 3 / 4 },
      { id: '3:2', label: '3:2 Classic', ratio: 3 / 2 },
      { id: '16:9', label: '16:9 Wide', ratio: 16 / 9 },
    ],
    cropZoomLabel: 'Frame zoom (Close-up)',
    cropXLabel: 'Pan X',
    cropYLabel: 'Pan Y',
    toneSection: 'Tone Prep & Detail Simplification',
    resetBtn: 'Reset',
    resetTitle: 'Reset image adjustments',
    smoothingLabel: 'Noise simplification (Bilateral)',
    smoothingHint:
      'Smooths fine photo texture (foliage, grain, noise) while keeping main edges crisp.',
    contrastLabel: 'Contrast',
    saturationLabel: 'Saturation',
    brightnessLabel: 'Brightness',
    warmthLabel: 'Warmth',
    aiSection: 'Artistic Auto-Prep (AI Pipeline)',
    aiButton: 'Auto-prepare photo for classical mosaic',
    aiFallbackMsg:
      'Applied local artistic contour simplification (Bilateral smoothing + Despeckle).',
    paletteModeSection: 'Palette Matching Mode',
    catalogCardTitle: (matTitle) => `Material Catalog (${matTitle})`,
    catalogCardDesc:
      'Standard factory tile colors commonly available online in sheets or loose packs.',
    adaptiveCardTitle: 'Adaptive N-Color Extract (CIELAB)',
    adaptiveCardDesc:
      'Extracts optimal dominant tones directly from your photo within a color budget.',
    adaptiveCountLabel: 'Palette color count',
    colorsUnit: 'colors',
    snapAdaptiveBtn: (matLower) =>
      `Snap extracted tones to ${matLower} catalog`,
    economySection: 'Online Order Optimization',
    minTilesLabel: 'Merge rare colors below:',
    minTilesHint:
      'Replaces shades used only a few times so you avoid buying whole packs for 2–3 tiles.',
    activeColorsLabel: (enabled, total) =>
      `Active Colors (${enabled}/${total})`,
    enableAllBtn: 'Enable all',
    swatchInstructions:
      'Click swatch to pick brush color. Click the corner dot (or right-click) to toggle store availability.',
    stockToggleTitle: (inStock) =>
      inStock ? 'Mark out of stock (disable)' : 'Mark back in stock (enable)',
    customColorPlaceholder: 'Custom shade name...',
    customColorFallback: (hex) => `Custom ${hex}`,
    addBtn: 'Add',
  },
  workbench: {
    toolbarAriaLabel: 'Manual cell editing tools',
    toolInspect: 'Inspect',
    toolInspectTitle: 'Inspect coordinates (Space+Drag or middle-click to pan, Ctrl+Wheel to zoom)',
    toolBrush: 'Brush',
    toolBrushTitle: 'Paint individual cells/shards with active color',
    toolSplit: '1/2 Cut',
    toolSplitTitle: 'Toggle diagonal 1/2 nipper split (/ or \\) or restore whole tile',
    toolQuarter: '1/4 Detail',
    toolQuarterTitle:
      'Subdivide cell into four 1/4 detail sub-tiles sampled from high-res image (ideal for eyes & fine edges)',
    toolBucket: 'Fill',
    toolBucketTitle: 'Flood-fill connected cells of the same color',
    toolEyedropperTitle: 'Eyedropper: pick color from canvas',
    toolRestoreTitle: 'Restore auto-calculated cell state',
    toolPanHint: 'Space+Drag to pan • Ctrl+Wheel to zoom',
    mirrorBadge: 'MIRROR (Indirect)',
    mirrorToggleTitle: 'Toggle horizontal mirror for reverse-paper indirect mounting',
    resetEditsBtn: 'Reset Edits',
    resetEditsTitle: 'Clear all manual cell edits',
    activeColorTitle: 'Active brush color',
    undoTitle: 'Undo edit',
    redoTitle: 'Redo edit',
    cellCodesBtn: 'Cell Codes',
    sectorsBtn: (n) => `Sectors (${n}×${n})`,
    fitBtn: 'Fit',
    fitTitle: 'Auto-fit mosaic to viewport',
    zoomOutTitle: 'Zoom out canvas',
    zoomInTitle: 'Zoom in canvas (Ctrl + Mouse Wheel also zooms at cursor)',
    compareOriginal: 'Original',
    compareMosaic: 'Mosaic',
    statusHint:
      'Hover tile for coordinates • Space+Drag to pan • Ctrl+Wheel to zoom',
    statusSector: 'Sector',
    statusRow: 'Row',
    statusCol: 'Col',
    statusSplitSuffix: '(1/2 Diagonal)',
    statusQuarterSuffix: '(1/4 Detail ×4)',
    statusPanel: 'Panel',
    statusGrid: 'Grid',
    statusCells: 'pcs',
    statusDiagonalNote: (n) => `, ${n}×½`,
    statusQuarterNote: (n) => `, ${n}×¼`,
    statusEdits: 'Edits',
    invalidProjectAlert: 'Could not read the .mosaic.json project file.',
  },
  bom: {
    ariaLabel: 'Bill of materials, budget, and assembly checklist',
    heading: 'Materials & Budget',
    showAllBtn: 'All colors',
    showAllTitle: 'Clear single-color highlight',
    statColors: 'Colors',
    statOrder: (pct) => `Order (+${pct}%)`,
    statGrout: 'Grout',
    budgetTitle: 'Estimated Budget',
    budgetEstTotal: 'Est. Total',
    budgetPackPrice: 'Price / pack',
    budgetGlueGrout: 'Glue & grout',
    budgetResetDefaultTitle: 'Reset to avg EU/DE online reference price for this material',
    budgetHintEu:
      'Defaults reflect typical EU/DE DIY online mosaic shop prices — edit to match your store.',
    reserveLabel: 'Cutting waste reserve',
    reserveOptions: [
      { value: 5, label: '+5% (clean grid)' },
      { value: 10, label: '+10% (standard)' },
      { value: 15, label: '+15% (many cuts)' },
      { value: 20, label: '+20% (extra safe)' },
    ],
    packSizeLabel: 'Store pack size',
    packSizeOptions: [
      { value: 35, label: '~35 pcs (100g 20mm)' },
      { value: 50, label: 'Pack 50 pcs' },
      { value: 100, label: 'Pack 100 pcs' },
      { value: 135, label: '~135 pcs (100g 10mm)' },
      { value: 225, label: 'Mesh sheet 15×15 (225)' },
      { value: 324, label: 'Mesh sheet 18×18 (324)' },
    ],
    sectorSizeLabel: 'Assembly sectors (A4 / Mesh)',
    sectorSizeOptions: [
      { value: 10, label: '10 × 10 tiles (large A4 print)' },
      { value: 15, label: '15 × 15 tiles (30×30 cm @ 20mm)' },
      { value: 20, label: '20 × 20 tiles (30×30 cm @ 15mm)' },
      { value: 25, label: '25 × 25 tiles (fine 10mm tiles)' },
    ],
    highlightHintBefore: 'Click a row to ',
    highlightHintBold: 'isolate that color on the grid',
    highlightHintAfter: ' while laying tiles. Check off completed colors.',
    markDoneTitle: 'Mark color as laid',
    inScheme: 'Used',
    wholeShort: 'full',
    halfShort: '½',
    quarterShort: '¼',
    packsShort: 'pk',
    exportCsvBtn: 'Order (.CSV)',
    exportCsvTitle: (packs) => `Total packs to order: ${packs}`,
    export1to1Btn: '1:1 A4 Tiles',
    exportPrintBtn: 'A4 Guide',
  },
  distance: {
    humanTitle: 'Human scale reference (175 cm)',
    tileWord: 'Tile',
    simulatorHeading: 'Interior Viewing Distance Simulator',
    distanceReadout: (m) => `Distance: ${m} m`,
    presets: [
      { label: '0.6 m (Workbench)', d: 0.6 },
      { label: '1.5 m (Hallway / Bath)', d: 1.5 },
      { label: '2.5 m (Kitchen / Room)', d: 2.5 },
      { label: '4.0 m (Living Room)', d: 4.0 },
      { label: '5.5 m (Facade / Lobby)', d: 5.5 },
    ],
    verdictTooClose:
      'Close-up (workbench): individual tiles and grout lines dominate the view — this is how the panel looks on your table during assembly.',
    verdictTransition:
      'Transition zone: material texture and individual tesserae remain visible, while the overall image begins to unify.',
    verdictIdeal:
      'Ideal viewing zone: individual tesserae optically blend into a cohesive image while preserving lively light reflections across the tile faces.',
    verdictFar:
      'Far view: the mosaic reads smoothly like a painting with joints receding. If viewed solely from this distance, you can even use larger tiles (20–25 mm).',
  },
};

const UK_COPY: Copy = {
  meta: {
    pageTitle:
      'TESSACUT — Майстерня класичної мозаїки | Схеми, Шаблони 1:1 та Бюджет',
  },
  header: {
    brandSubtitle: 'Майстерня класичної мозаїки',
    uploadPhoto: 'Своє фото',
    draftSaved: 'Збережено',
    computing: 'Розрахунок…',
    viewMosaic: 'Мозаїка',
    viewBlueprint: 'Схема з кодами',
    viewCompare: 'До / Після',
    viewDistance: 'Відстань на стіні',
    saveProjectTitle: 'Зберегти проєкт із ручними правками (.mosaic.json)',
    loadProjectTitle: 'Відкрити збережений проєкт (.mosaic.json)',
    exportPngTitle: 'Завантажити реалістичний рендер високої роздільної здатності (.PNG)',
    exportSvgTitle: 'Завантажити вектор 1:1 у міліметрах (.SVG для плотера або ЧПУ)',
    exportCsvLabel: 'Закупівля',
    exportCsvTitle: 'Таблиця закупівлі та бюджету для інтернет-магазину (.CSV)',
    export1to1Label: 'Шаблон 1:1 A4',
    export1to1Title:
      'Роздрукувати реальний розмір 1:1 на листах A4 із мітками склейки під монтажну сітку',
    exportPrintLabel: 'Паспорт A4',
    exportPrintTitle: 'Паспорт проєкту, відомість закупівлі та таблиці секторів A4',
    langAriaLabel: 'Мова інтерфейсу',
    viewModeAriaLabel: 'Режим перегляду',
  },
  left: {
    ariaLabel: 'Налаштування мозаїки',
    tabScale: 'Розмір',
    tabTechnique: 'Техніка',
    tabImage: 'Ескіз',
    tabPalette: 'Кольори',
    dimensionsSection: 'Фізичні габарити панно',
    panelWidthLabel: 'Ширина готової мозаїки',
    widthPresets: [
      { label: '35 см (Мале)', w: 35 },
      { label: '60 см (Картина)', w: 60 },
      { label: '90 см (Панно)', w: 90 },
      { label: '130 см (Стіна)', w: 130 },
    ],
    tileSizeLabel: 'Розмір однієї плитки',
    groutSection: 'Міжплитковий шов і затірка',
    groutThicknessLabel: 'Товщина шва',
    groutColorLabel: 'Колір затірки (сильно впливає на тон!)',
    customGroutTitle: 'Власний колір затірки',
    mirrorSection: 'Спосіб набору (Прямий чи Зворотний)',
    mirrorLabel: 'Дзеркальна схема (під зворотний набір на папір / плівку)',
    mirrorHint:
      'Увімкніть, якщо клеїте плитку лицем донизу на папір або самоклейку — після перевертання на стіну зображення стане правильним.',
    advisorSection: 'Радник масштабу та відстані огляду',
    detailRetentionPrefix: 'Збереження деталей',
    verdicts: {
      excellent: 'Високе',
      good: 'Оптимальне',
      coarse: 'Укрупнене',
      too_coarse: 'Загрубе',
    },
    viewingDistanceLabel: 'Дивитись з відстані',
    fromPrefix: 'від',
    optPrefix: 'опт.',
    gridCellsLabel: 'Елементів / Ячеєк',
    areaWeightLabel: 'Площа / Вага плитки',
    assemblyTimeLabel: 'Час ручної викладки',
    hoursUnit: 'год',
    mUnit: 'м',
    cmUnit: 'см',
    mmUnit: 'мм',
    kgUnit: 'кг',
    gUnit: 'г',
    pcsUnit: 'шт',
    openDistanceSim: 'Перевірити на стіні в інтер’єрі',
    applyRecommendedScale: (wCm, tileMm) =>
      `Підігнати масштаб (${wCm} см, плитка ${tileMm} мм)`,
    materialSection: 'Матеріал мозаїки',
    buyingHintPrefix: (matLower) => `Як замовляти ${matLower}:`,
    techniqueSection: 'Техніка укладки',
    techniques: [
      {
        id: 'tessellatum',
        title: 'Класична сітка (Opus Tessellatum)',
        desc: 'Рівні матричні ряди — найлегше збирати вдома на сітці 30×30 см.',
      },
      {
        id: 'tessellatum_split',
        title: 'Сітка + Підріз 1/2 та 1/4 (Кусачки)',
        desc: 'Поєднує діагональні трикутники 1/2 та четвертинки 1/4 у дрібних деталях для максимальної чіткості.',
      },
      {
        id: 'regulatum',
        title: 'Цегляна перев’язка (Opus Regulatum)',
        desc: 'Непарні ряди зміщені на півплитки з рівними половинками по краях панно.',
      },
      {
        id: 'vermiculatum',
        title: 'Контурні ланцюжки (Opus Vermiculatum)',
        desc: 'Справжній римський andamento: неперервні доріжки-«німби» тессер огинають контури об’єктів.',
      },
      {
        id: 'palladianum',
        title: 'Колота плитка / Вороного (Opus Palladianum)',
        desc: 'Органічні полігональні осколки битої плитки з рівномірними швами (викладка по шаблону 1:1 A4).',
      },
    ],
    splitCountLabel: 'Діагональних підрізів 1/2',
    quarterDetailLabel: 'Авто-деталізація 1/4 (четвертинки на деталях)',
    quarterDetailValue: (lvl, count) =>
      lvl === 0 ? `Вимк. (${count} вручну)` : `Рів. ${lvl} (${count} ячеєк)`,
    quarterDetailHint:
      'Ділить складні клітинки (очі, тонкі контури) на 4 квадратики 1/4, залишаючи фон швидким. Також можна малювати інструментом «1/4 Деталь».',
    ditherSection: 'Змішування півтонів та чистка шуму',
    ditherLabel: 'Переходи відтінків (Dithering)',
    ditherModes: [
      { id: 'none', label: 'Чисті плями' },
      { id: 'soft', label: 'М’який (Реком.)' },
      { id: 'atkinson', label: 'Atkinson' },
      { id: 'floyd', label: 'Фото-зерно' },
    ],
    despeckleLabel: 'Прибрати поодинокі плитки («конфетті»)',
    despeckleLevel: (lvl) => `Рівень ${lvl}`,
    despeckleHint:
      'Групує випадкові одиночні клітинки з сусідніми, щоб викладати руками було в рази легше.',
    cropSection: 'Кадрування та пропорції панно',
    aspectPresets: [
      { id: 'orig', label: 'Оригінал', ratio: null },
      { id: '1:1', label: '1:1 Квадрат', ratio: 1 },
      { id: '4:3', label: '4:3 Альбом', ratio: 4 / 3 },
      { id: '3:4', label: '3:4 Портрет', ratio: 3 / 4 },
      { id: '3:2', label: '3:2 Класика', ratio: 3 / 2 },
      { id: '16:9', label: '16:9 Панорама', ratio: 16 / 9 },
    ],
    cropZoomLabel: 'Наближення кадру (Крупний план)',
    cropXLabel: 'Зсув X',
    cropYLabel: 'Зсув Y',
    toneSection: 'Підготовка тону та спрощення деталей',
    resetBtn: 'Скинути',
    resetTitle: 'Скинути корекцію',
    smoothingLabel: 'Узагальнення дрібного шуму (Bilateral)',
    smoothingHint:
      'Згладжує фото-текстуру (траву, шерсть, шум камери), але тримає головні контури чіткими.',
    contrastLabel: 'Контраст',
    saturationLabel: 'Насиченість',
    brightnessLabel: 'Яскравість',
    warmthLabel: 'Теплота відтінків',
    aiSection: 'Художня авто-підготовка (AI Pipeline)',
    aiButton: 'Авто-підготовка фото під класичну мозаїку',
    aiFallbackMsg:
      'Застосовано локальне художнє узагальнення контурів (Bilateral + Деспекл).',
    paletteModeSection: 'Режим підбору палітри',
    catalogCardTitle: (matTitle) => `Каталог матеріалу (${matTitle})`,
    catalogCardDesc:
      'Реальні заводські кольори плитки, які легко купити поштучно або листами.',
    adaptiveCardTitle: 'Автопідбір N кольорів під картинку (CIELAB)',
    adaptiveCardDesc:
      'Витягує точні домінантні тони вашого фото з обмеженням кількості кольорів.',
    adaptiveCountLabel: 'Кількість кольорів у палітрі',
    colorsUnit: 'кольорів',
    snapAdaptiveBtn: (matLower) =>
      `Прив’язати авто-кольори до реального каталогу ${matLower}`,
    economySection: 'Економія при замовленні онлайн',
    minTilesLabel: 'Прибрати рідкісні кольори менше ніж:',
    minTilesHint:
      'Автоматично замінює відтінки, яких у схемі всього кілька штук, щоб не купувати заради них цілу пачку!',
    activeColorsLabel: (enabled, total) =>
      `Активні кольори (${enabled}/${total})`,
    enableAllBtn: 'Увімкнути всі',
    swatchInstructions:
      'Лівий клік — обрати колір для пензля. Натисніть крапку в куті (або правий клік), щоб вимкнути колір з наявності.',
    stockToggleTitle: (inStock) =>
      inStock ? 'Позначити як відсутній (вимкнути)' : 'Повернути в наявність (увімкнути)',
    customColorPlaceholder: 'Назва свого відтінку...',
    customColorFallback: (hex) => `Власний ${hex}`,
    addBtn: 'Додати',
  },
  workbench: {
    toolbarAriaLabel: 'Інструменти ручної правки',
    toolInspect: 'Огляд',
    toolInspectTitle: 'Інспектор координат (Space+тягнути — рух полотна, Ctrl+колесо — зум)',
    toolBrush: 'Пензель',
    toolBrushTitle: 'Пензель: перефарбувати окремі ячейки/осколки обраним кольором',
    toolSplit: 'Підріз 1/2',
    toolSplitTitle:
      'Кусачки 1/2: розколоти плитку по діагоналі (/ або \\) чи повернути цілу',
    toolQuarter: '1/4 Деталь',
    toolQuarterTitle:
      'Розділити клітинку на 4 четвертинки 1/4 за оригіналом (ідеально для очей та дрібних контурів)',
    toolBucket: 'Заливка',
    toolBucketTitle: 'Заливка суміжної області одним кольором',
    toolEyedropperTitle: 'Піпетка: взяти колір із клітинки мозаїки',
    toolRestoreTitle: 'Повернути автопідібраний стан клітинки',
    toolPanHint: 'Space+Тягнути — панорама • Ctrl+Колесо — зум',
    mirrorBadge: 'ДЗЕРКАЛО (Зворотний)',
    mirrorToggleTitle: 'Увімкнути/вимкнути дзеркалення під зворотний набір на папір',
    resetEditsBtn: 'Скинути правки',
    resetEditsTitle: 'Очистити всі ручні правки клітинок',
    activeColorTitle: 'Активний колір пензля',
    undoTitle: 'Скасувати правку',
    redoTitle: 'Повторити правку',
    cellCodesBtn: 'Коди у клітинках',
    sectorsBtn: (n) => `Сектори (${n}×${n})`,
    fitBtn: 'Вписати',
    fitTitle: 'Вписати всю мозаїку в екран',
    zoomOutTitle: 'Зменшити масштаб полотна',
    zoomInTitle: 'Наблизити полотно (також працює Ctrl + колесо миші)',
    compareOriginal: 'Оригінал',
    compareMosaic: 'Мозаїка',
    statusHint:
      'Наведіть на плитку • Space+Тягнути — рух • Ctrl+Колесо — зум',
    statusSector: 'Сектор',
    statusRow: 'Ряд',
    statusCol: 'Кол',
    statusSplitSuffix: '(Діагональ 1/2)',
    statusQuarterSuffix: '(Деталь 1/4 ×4)',
    statusPanel: 'Панно',
    statusGrid: 'Сітка',
    statusCells: 'шт',
    statusDiagonalNote: (n) => `, ${n}×½`,
    statusQuarterNote: (n) => `, ${n}×¼`,
    statusEdits: 'Правок',
    invalidProjectAlert: 'Не вдалося прочитати файл проєкту .mosaic.json',
  },
  bom: {
    ariaLabel: 'Відомість закупівлі, бюджет та викладка',
    heading: 'Закупівля та Бюджет',
    showAllBtn: 'Усі кольори',
    showAllTitle: 'Зняти підсвітку одного кольору',
    statColors: 'Відтінків',
    statOrder: (pct) => `Замовити (+${pct}%)`,
    statGrout: 'Затірка',
    budgetTitle: 'Орієнтовний бюджет',
    budgetEstTotal: 'Разом',
    budgetPackPrice: 'Ціна / пачка',
    budgetGlueGrout: 'Клей + затірка',
    budgetResetDefaultTitle: 'Повернути середню онлайн-ціну по ЄС/Німеччині для цього матеріалу',
    budgetHintEu:
      'Базові ціни відповідають середнім онлайн-магазинам мозаїки в Німеччині/ЄС — підставте свою ціну.',
    reserveLabel: 'Запас на підріз/бій',
    reserveOptions: [
      { value: 5, label: '+5% (рівна сітка)' },
      { value: 10, label: '+10% (стандарт)' },
      { value: 15, label: '+15% (багато підрізки)' },
      { value: 20, label: '+20% (із запасом)' },
    ],
    packSizeLabel: 'Фасування магазину',
    packSizeOptions: [
      { value: 35, label: 'Пачка ~35 шт (100г 20мм)' },
      { value: 50, label: 'Пачка 50 шт' },
      { value: 100, label: 'Пачка 100 шт' },
      { value: 135, label: 'Пачка ~135 шт (100г 10мм)' },
      { value: 225, label: 'Лист сітки 15×15 (225 шт)' },
      { value: 324, label: 'Лист сітки 18×18 (324 шт)' },
    ],
    sectorSizeLabel: 'Монтажні сектори (друк A4 / сітка)',
    sectorSizeOptions: [
      { value: 10, label: '10 × 10 плиток (крупна схема A4)' },
      { value: 15, label: '15 × 15 плиток (сітка 30×30 см при 20мм)' },
      { value: 20, label: '20 × 20 плиток (сітка 30×30 см при 15мм)' },
      { value: 25, label: '25 × 25 плиток (під мілку плитку 10мм)' },
    ],
    highlightHintBefore: 'Натисніть на колір, щоб ',
    highlightHintBold: 'підсвітити його клітинки на схемі',
    highlightHintAfter: ' під час збірки вдома. Відмічайте галочкою вже викладені кольори.',
    markDoneTitle: 'Відмітити колір як викладений',
    inScheme: 'У схемі',
    wholeShort: 'ціл.',
    halfShort: '½',
    quarterShort: '¼',
    packsShort: 'пач.',
    exportCsvBtn: 'Список (.CSV)',
    exportCsvTitle: (packs) => `Усього пачок до замовлення: ${packs}`,
    export1to1Btn: '1:1 Шаблон A4',
    exportPrintBtn: 'Паспорт A4',
  },
  distance: {
    humanTitle: 'Масштаб людини (зріст 175 см)',
    tileWord: 'Плитка',
    simulatorHeading: 'Симулятор відстані огляду в приміщенні',
    distanceReadout: (m) => `Відстань: ${m} м`,
    presets: [
      { label: '0.6 м (За столом)', d: 0.6 },
      { label: '1.5 м (Вузенький коридор / ванна)', d: 1.5 },
      { label: '2.5 м (Кімната / кухня)', d: 2.5 },
      { label: '4.0 м (Вітальня / зал)', d: 4.0 },
      { label: '5.5 м (Фасад / хол)', d: 5.5 },
    ],
    verdictTooClose:
      'Дуже близько (впритул): око чітко бачить кожну окрему плитку й сітку швів, цілісний образ лише вгадується — саме так ви бачитимете роботу на столі під час викладки.',
    verdictTransition:
      'Перехідна зона: фактура матеріалу й окремі тессери добре помітні, але сюжет уже починає складатися в єдину форму.',
    verdictIdeal:
      'Ідеальна зона сприйняття! Окремі клітинки оптично зливаються у живий живописний образ, при цьому зберігається благородна мозаїчна гра світла на гранях плитки.',
    verdictFar:
      'Далекий план: мозаїка читається як цілісна картина без видимих швів. Якщо панно висітиме так далеко постійно, можна навіть брати більшу плитку (20–25 мм).',
  },
};

export function getCopy(locale: Locale): Copy {
  return locale === 'uk' ? UK_COPY : EN_COPY;
}
