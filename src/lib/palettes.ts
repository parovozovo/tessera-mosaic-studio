import { hexToRgb, rgbToLab } from './colorScience';
import { CurrencyCode, Locale, MaterialType, PaletteColor } from './types';

interface RawSwatch {
  code: string;
  name: string;
  nameUk: string;
  hex: string;
}

function hydratePalette(prefix: string, swatches: RawSwatch[]): PaletteColor[] {
  return swatches.map((s) => {
    const rgb = hexToRgb(s.hex);
    return {
      id: `${prefix}-${s.code}`,
      code: s.code,
      name: s.name,
      nameUk: s.nameUk,
      hex: s.hex.toUpperCase(),
      rgb,
      lab: rgbToLab(rgb[0], rgb[1], rgb[2]),
      enabled: true,
    };
  });
}

export function getColorName(color: PaletteColor, locale: Locale): string {
  return locale === 'uk' && color.nameUk ? color.nameUk : color.name;
}

// 1. Classical Glass Mosaic (common online 20×20 & 10×10 mm crystal/vitreous catalogs)
const GLASS_SWATCHES: RawSwatch[] = [
  { code: 'G01', name: 'Crystal White', nameUk: 'Білий кришталь', hex: '#F5F6F4' },
  { code: 'G02', name: 'Milk Opal', nameUk: 'Молочний опал', hex: '#EAE5DA' },
  { code: 'G03', name: 'Pearl Grey', nameUk: 'Перлинний сірий', hex: '#CBCED1' },
  { code: 'G04', name: 'Silver Mist', nameUk: 'Сріблястий туман', hex: '#9BA2A8' },
  { code: 'G05', name: 'Dark Graphite', nameUk: 'Графіт темний', hex: '#4B5056' },
  { code: 'G06', name: 'Black Onyx', nameUk: 'Чорний онікс', hex: '#1E2022' },
  { code: 'G07', name: 'Lemon Light', nameUk: 'Лимонний світлий', hex: '#F7E56B' },
  { code: 'G08', name: 'Cadmium Sun', nameUk: 'Сонячний кадмій', hex: '#F2C12E' },
  { code: 'G09', name: 'Golden Amber', nameUk: 'Золотий бурштин', hex: '#D9931E' },
  { code: 'G10', name: 'Tangerine', nameUk: 'Мандариновий', hex: '#E86F24' },
  { code: 'G11', name: 'Coral Red', nameUk: 'Коралово-червоний', hex: '#D94330' },
  { code: 'G12', name: 'Ruby Glass', nameUk: 'Рубіновий', hex: '#A61C24' },
  { code: 'G13', name: 'Aged Bordeaux', nameUk: 'Бордо витриманий', hex: '#681823' },
  { code: 'G14', name: 'Peach Cream', nameUk: 'Персиковий крем', hex: '#F2C7A8' },
  { code: 'G15', name: 'Warm Sand', nameUk: 'Пісочний беж', hex: '#D8B48A' },
  { code: 'G16', name: 'Warm Terracotta', nameUk: 'Теракота тепла', hex: '#B85D3B' },
  { code: 'G17', name: 'Walnut Caramel', nameUk: 'Горіховий карамель', hex: '#8C5230' },
  { code: 'G18', name: 'Dark Chocolate', nameUk: 'Шоколад гіркий', hex: '#4A2E1F' },
  { code: 'G19', name: 'Mint Ice', nameUk: 'М’ятний лід', hex: '#BEE3D8' },
  { code: 'G20', name: 'Lagoon Turquoise', nameUk: 'Бірюза лагуна', hex: '#38A3A5' },
  { code: 'G21', name: 'Sea Wave', nameUk: 'Морська хвиля', hex: '#197278' },
  { code: 'G22', name: 'Spring Lime', nameUk: 'Лайм весняний', hex: '#99C24D' },
  { code: 'G23', name: 'Emerald Leaf', nameUk: 'Смарагдовий лист', hex: '#3E8948' },
  { code: 'G24', name: 'Olive Grove', nameUk: 'Оливковий гай', hex: '#6A7B3B' },
  { code: 'G25', name: 'Deep Pine', nameUk: 'Хвойний темний', hex: '#234730' },
  { code: 'G26', name: 'Sky Blue', nameUk: 'Небесно-блакитний', hex: '#8AC4E8' },
  { code: 'G27', name: 'Blue Topaz', nameUk: 'Блакитний топаз', hex: '#428EC4' },
  { code: 'G28', name: 'Mediterranean Azure', nameUk: 'Лазур середземноморська', hex: '#1D63A6' },
  { code: 'G29', name: 'Royal Cobalt', nameUk: 'Кобальт королівський', hex: '#173F7A' },
  { code: 'G30', name: 'Midnight Indigo', nameUk: 'Нічний індиго', hex: '#122449' },
  { code: 'G31', name: 'Lavender Mist', nameUk: 'Лавандовий серпанок', hex: '#B8A8D4' },
  { code: 'G32', name: 'Amethyst', nameUk: 'Аметист', hex: '#6D4C94' },
];

// 2. Venetian / Byzantine Artistic Smalti
const SMALTI_SWATCHES: RawSwatch[] = [
  { code: 'S01', name: 'Bianco Antique', nameUk: 'Біанко антик', hex: '#EFECE4' },
  { code: 'S02', name: 'Ivory Cream', nameUk: 'Слонова кістка', hex: '#DFD4BE' },
  { code: 'S03', name: 'Warm Limestone', nameUk: 'Теплий вапняк', hex: '#C2B39B' },
  { code: 'S04', name: 'Vesuvius Ash', nameUk: 'Попіл Везувію', hex: '#86827B' },
  { code: 'S05', name: 'Black Basalt', nameUk: 'Чорний базальт', hex: '#242220' },
  { code: 'S06', name: 'Naples Yellow', nameUk: 'Неаполітанська жовта', hex: '#F3D778' },
  { code: 'S07', name: 'Byzantine Gold Yellow', nameUk: 'Жовта візантійська', hex: '#E5B536' },
  { code: 'S08', name: 'Golden Ochre', nameUk: 'Охра золота', hex: '#C88D2A' },
  { code: 'S09', name: 'Burnt Sienna', nameUk: 'Сієна палена', hex: '#A9522B' },
  { code: 'S10', name: 'Venetian Cinnabar', nameUk: 'Кіновар венеційська', hex: '#C93828' },
  { code: 'S11', name: 'Cardinal Crimson', nameUk: 'Пурпур кардинала', hex: '#881E28' },
  { code: 'S12', name: 'Rose Quartz', nameUk: 'Рожевий кварц', hex: '#DFA598' },
  { code: 'S13', name: 'Flesh Ochre', nameUk: 'Тілесна охра', hex: '#D19972' },
  { code: 'S14', name: 'Natural Umber', nameUk: 'Умбра натуральна', hex: '#6B4831' },
  { code: 'S15', name: 'Dark Sepia', nameUk: 'Сепія темна', hex: '#3B271C' },
  { code: 'S16', name: 'Light Sage', nameUk: 'Шавлія світла', hex: '#A9BEA3' },
  { code: 'S17', name: 'Veronese Green', nameUk: 'Веронезе зелений', hex: '#58946B' },
  { code: 'S18', name: 'Dark Malachite', nameUk: 'Малахіт темний', hex: '#266147' },
  { code: 'S19', name: 'Cypress Green', nameUk: 'Кипарис', hex: '#3E4F2C' },
  { code: 'S20', name: 'Moss Olive', nameUk: 'Болотний мох', hex: '#7C7E3B' },
  { code: 'S21', name: 'Adriatic Turquoise', nameUk: 'Адріатична бірюза', hex: '#43979E' },
  { code: 'S22', name: 'Deep Petrol', nameUk: 'Глибокий петроль', hex: '#1B525C' },
  { code: 'S23', name: 'Light Lapis', nameUk: 'Лазурит світлий', hex: '#6E9BC5' },
  { code: 'S24', name: 'Ravenna Ultramarine', nameUk: 'Ультрамарин Равенни', hex: '#26538C' },
  { code: 'S25', name: 'Byzantine Sapphire', nameUk: 'Сапфір візантійський', hex: '#19325C' },
  { code: 'S26', name: 'Evening Violet', nameUk: 'Фіалковий вечір', hex: '#7E6487' },
  { code: 'S27', name: 'Dark Aubergine', nameUk: 'Баклажан темний', hex: '#462B47' },
  { code: 'S28', name: 'Copper Gold', nameUk: 'Мідно-золотий', hex: '#B97236' },
];

// 3. Glazed & Satin Ceramic Mosaic
const CERAMIC_SWATCHES: RawSwatch[] = [
  { code: 'C01', name: 'White Glaze', nameUk: 'Біла глазур', hex: '#F3F1EC' },
  { code: 'C02', name: 'Cream Linen', nameUk: 'Кремовий льон', hex: '#E3DACB' },
  { code: 'C03', name: 'Sandstone', nameUk: 'Пісковик', hex: '#CBB89D' },
  { code: 'C04', name: 'Light Concrete', nameUk: 'Світлий бетон', hex: '#B8B7B2' },
  { code: 'C05', name: 'Blue Slate', nameUk: 'Сизий сланець', hex: '#757B80' },
  { code: 'C06', name: 'Satin Anthracite', nameUk: 'Антрацит сатин', hex: '#2E3133' },
  { code: 'C07', name: 'Saffron Yellow', nameUk: 'Шафрановий', hex: '#E4B23B' },
  { code: 'C08', name: 'Warm Mustard', nameUk: 'Гірчичний теплий', hex: '#BD8B2E' },
  { code: 'C09', name: 'Tuscan Clay', nameUk: 'Глина тосканська', hex: '#C46845' },
  { code: 'C10', name: 'Clinker Red', nameUk: 'Клінкер червоний', hex: '#9A3D2C' },
  { code: 'C11', name: 'Dusty Terracotta', nameUk: 'Пудровий теракот', hex: '#DDA68F' },
  { code: 'C12', name: 'Cocoa Brown', nameUk: 'Какао', hex: '#7E5A47' },
  { code: 'C13', name: 'Wenge', nameUk: 'Венге', hex: '#433027' },
  { code: 'C14', name: 'Pistachio', nameUk: 'Фісташковий', hex: '#A8BD8E' },
  { code: 'C15', name: 'Eucalyptus', nameUk: 'Евкаліпт', hex: '#5D8773' },
  { code: 'C16', name: 'Bottle Green', nameUk: 'Пляшкове скло', hex: '#2A5442' },
  { code: 'C17', name: 'Ceramic Aquamarine', nameUk: 'Аквамарин керамік', hex: '#5AA1A6' },
  { code: 'C18', name: 'Nordic Blue', nameUk: 'Скандинавський блакитний', hex: '#7DA6C2' },
  { code: 'C19', name: 'Delft Blue', nameUk: 'Дельфтський синій', hex: '#2B5B8A' },
  { code: 'C20', name: 'Midnight Blue', nameUk: 'Опівнічний синій', hex: '#1B314D' },
];

// 4. Natural Stone & Marble (Classical Roman Palette)
const STONE_SWATCHES: RawSwatch[] = [
  { code: 'M01', name: 'Carrara Marble', nameUk: 'Мармур Каррара', hex: '#ECEAE4' },
  { code: 'M02', name: 'Light Travertine', nameUk: 'Травертин світлий', hex: '#DDD1BC' },
  { code: 'M03', name: 'Botticino Beige', nameUk: 'Боттічіно беж', hex: '#C8B496' },
  { code: 'M04', name: 'Giallo Siena', nameUk: 'Джалло Сієна (жовтий мармур)', hex: '#CFA052' },
  { code: 'M05', name: 'Golden Sandstone', nameUk: 'Золотий пісковик', hex: '#B38240' },
  { code: 'M06', name: 'Rosso Verona', nameUk: 'Россо Верона', hex: '#A64D3B' },
  { code: 'M07', name: 'Rosso Levanto', nameUk: 'Россо Леванто', hex: '#692926' },
  { code: 'M08', name: 'Pink Onyx', nameUk: 'Рожевий онікс', hex: '#D6A89A' },
  { code: 'M09', name: 'Light Emperador', nameUk: 'Емперадор світлий', hex: '#8A694F' },
  { code: 'M10', name: 'Dark Emperador', nameUk: 'Емперадор темний', hex: '#4E3829' },
  { code: 'M11', name: 'Verde Guatemala', nameUk: 'Верде Гватемала', hex: '#345846' },
  { code: 'M12', name: 'Verde Alpi', nameUk: 'Верде Альпі', hex: '#21382D' },
  { code: 'M13', name: 'Green Serpentinite', nameUk: 'Зелений серпентиніт', hex: '#687C62' },
  { code: 'M14', name: 'Azul Macaubas', nameUk: 'Азул Макаубас (блакитний кварцит)', hex: '#6886A3' },
  { code: 'M15', name: 'Bardiglio Blue-Grey', nameUk: 'Бардільйо сіро-синій', hex: '#5D6975' },
  { code: 'M16', name: 'Grey Granite', nameUk: 'Сірий граніт', hex: '#9A9892' },
  { code: 'M17', name: 'Dark Basalt', nameUk: 'Базальт темно-сірий', hex: '#454644' },
  { code: 'M18', name: 'Nero Marquina', nameUk: 'Неро Маркіна', hex: '#1F1F1E' },
];

// 5. Stained Glass / Softglas (Tiffany sheets & cut-friendly opalescent glass)
const STAINED_GLASS_SWATCHES: RawSwatch[] = [
  { code: 'T01', name: 'Opal Snow', nameUk: 'Опал сніжний', hex: '#F7F5EE' },
  { code: 'T02', name: 'Warm Cream Opal', nameUk: 'Кремовий опал', hex: '#EDE0C9' },
  { code: 'T03', name: 'Silver Cathedral', nameUk: 'Срібний вітраж', hex: '#B9C0C7' },
  { code: 'T04', name: 'Smoky Pewter', nameUk: 'Димчастий графіт', hex: '#545B63' },
  { code: 'T05', name: 'Obsidian Black', nameUk: 'Обсидіан чорний', hex: '#1B1C1F' },
  { code: 'T06', name: 'Sunlight Canary', nameUk: 'Сонячний канарковий', hex: '#FCE04B' },
  { code: 'T07', name: 'Honey Amber', nameUk: 'Медовий бурштин', hex: '#ECA824' },
  { code: 'T08', name: 'Flame Orange', nameUk: 'Вогняний помаранч', hex: '#E86220' },
  { code: 'T09', name: 'Scarlet Ruby', nameUk: 'Червоний рубін', hex: '#C62828' },
  { code: 'T10', name: 'Cranberry Wine', nameUk: 'Журавлиний бордо', hex: '#7A1A2B' },
  { code: 'T11', name: 'Blossom Pink', nameUk: 'Рожевий цвіт', hex: '#E89EB0' },
  { code: 'T12', name: 'Copper Caramel', nameUk: 'Мідна карамель', hex: '#B06738' },
  { code: 'T13', name: 'Espresso Glass', nameUk: 'Еспресо темний', hex: '#4B2F22' },
  { code: 'T14', name: 'Lime Cathedral', nameUk: 'Лайм вітражний', hex: '#A3CE46' },
  { code: 'T15', name: 'Leaf Emerald', nameUk: 'Смарагдовий лист', hex: '#2E8B57' },
  { code: 'T16', name: 'Forest Moss', nameUk: 'Лісовий мох', hex: '#21543A' },
  { code: 'T17', name: 'Aqua Pool', nameUk: 'Аквамарин', hex: '#58C4C6' },
  { code: 'T18', name: 'Deep Teal', nameUk: 'Глибока бірюза', hex: '#18757E' },
  { code: 'T19', name: 'Cerulean Sky', nameUk: 'Небесна лазур', hex: '#5AA9E6' },
  { code: 'T20', name: 'Cobalt Cathedral', nameUk: 'Кобальт вітражний', hex: '#1C54A8' },
  { code: 'T21', name: 'Night Sapphire', nameUk: 'Нічний сапфір', hex: '#152B63' },
  { code: 'T22', name: 'Iris Violet', nameUk: 'Ірис фіолетовий', hex: '#7B52AB' },
];

export const MATERIAL_CATALOGS: Record<MaterialType, PaletteColor[]> = {
  glass: hydratePalette('glass', GLASS_SWATCHES),
  stained_glass: hydratePalette('stained_glass', STAINED_GLASS_SWATCHES),
  smalti: hydratePalette('smalti', SMALTI_SWATCHES),
  ceramic: hydratePalette('ceramic', CERAMIC_SWATCHES),
  stone: hydratePalette('stone', STONE_SWATCHES),
};

export interface MaterialMeta {
  id: MaterialType;
  title: string;
  subtitle: string;
  thicknessMm: number;
  densityKgPerM2: number;
  commonTileSizesMm: number[];
  buyingHint: string;
}

const MATERIAL_META_EN: Record<MaterialType, MaterialMeta> = {
  glass: {
    id: 'glass',
    title: 'Glass Mosaic (Sinterglas)',
    subtitle: 'Glossy 15–20 mm squares (most widely stocked online)',
    thicknessMm: 4,
    densityKgPerM2: 7.2,
    commonTileSizesMm: [10, 15, 20, 25],
    buyingHint:
      'Sold on 30×30 cm mesh sheets or loose 100–250 g packs (~34 pcs per 100 g at 20×20 mm). Best for 1–3 crisp wheeled-nipper cuts.',
  },
  stained_glass: {
    id: 'stained_glass',
    title: 'Stained Glass (Softglas / Tiffany)',
    subtitle: 'Smooth 3 mm sheets & offcuts — cuts like butter into curves & petals',
    thicknessMm: 3,
    densityKgPerM2: 6.4,
    commonTileSizesMm: [15, 20, 25, 30],
    buyingHint:
      'In DE/EU look for "Tiffany-Glas Reste" or "Softglas" (sold per kg or 20×30 cm sheets). Ideal for 3–5 cuts, sharp petals, and fluid andamento.',
  },
  smalti: {
    id: 'smalti',
    title: 'Artistic Smalti',
    subtitle: 'Opaque hand-cleaved Venetian glass with lively facets',
    thicknessMm: 6,
    densityKgPerM2: 11.5,
    commonTileSizesMm: [10, 12, 15, 20],
    buyingHint:
      'Premium fine-art material. Slight shade variation and hand-cut relief catch the light richly; often laid with zero grout or a very narrow 0.5–1 mm dark joint.',
  },
  ceramic: {
    id: 'ceramic',
    title: 'Ceramic Mosaic',
    subtitle: 'Satin or glazed ceramic with softly rounded edges',
    thicknessMm: 5,
    densityKgPerM2: 9.8,
    commonTileSizesMm: [15, 20, 25, 30],
    buyingHint:
      'Ideal for interior wall panels, backsplashes, and tabletops. Holds diagonal cuts cleanly with tile nippers or a score-and-snap cutter.',
  },
  stone: {
    id: 'stone',
    title: 'Natural Stone',
    subtitle: 'Marble, travertine, and basalt in classical Roman tones',
    thicknessMm: 8,
    densityKgPerM2: 16.4,
    commonTileSizesMm: [10, 15, 20],
    buyingHint:
      'Restrained antique Roman palette. Seal after grouting with a color-enhancing ("wet look") stone sealer to deepen natural mineral tones.',
  },
};

const MATERIAL_META_UK: Record<MaterialType, MaterialMeta> = {
  glass: {
    id: 'glass',
    title: 'Скляна мозаїка (Sinterglas)',
    subtitle: 'Глянцеві квадрати 15–20 мм (найдоступніші онлайн)',
    thicknessMm: 4,
    densityKgPerM2: 7.2,
    commonTileSizesMm: [10, 15, 20, 25],
    buyingHint:
      'Продається листами 30×30 см або розсипом по 100–250 г (~34 шт. у 100 г для 20×20 мм). Чудово тримає 1–3 прямі різи роликовими кусачками.',
  },
  stained_glass: {
    id: 'stained_glass',
    title: 'Вітражне скло (Softglas / Tiffany)',
    subtitle: 'Гладке скло 3 мм — ріжеться як масло на пелюстки й вигини',
    thicknessMm: 3,
    densityKgPerM2: 6.4,
    commonTileSizesMm: [15, 20, 25, 30],
    buyingHint:
      'У Німеччині шукайте "Tiffany-Glas Reste" або "Softglas" (продається на вагу або листами 20×30 см). Ідеальне для 3–5 різів і плавного andamento.',
  },
  smalti: {
    id: 'smalti',
    title: 'Художня смальта',
    subtitle: 'Непрозоре глушене скло з багатим живим сколом',
    thicknessMm: 6,
    densityKgPerM2: 11.5,
    commonTileSizesMm: [10, 12, 15, 20],
    buyingHint:
      'Преміальний матеріал для художніх панно. Кожен шматочок має легку гру відтінку й мікрорельєф, тому часто укладається взагалі без затірки або з тонким темним швом 0.5–1 мм.',
  },
  ceramic: {
    id: 'ceramic',
    title: 'Керамічна мозаїка',
    subtitle: 'Сатинова або глазурована кераміка з м’яким краєм',
    thicknessMm: 5,
    densityKgPerM2: 9.8,
    commonTileSizesMm: [15, 20, 25, 30],
    buyingHint:
      'Чудово підходить для інтер’єрних панно, кухонних фартухів та стільниць. Добре тримає діагональний підріз плиткорізом або роликовими кусачками.',
  },
  stone: {
    id: 'stone',
    title: 'Натуральний камінь',
    subtitle: 'Мармур, травертин і базальт античної гами',
    thicknessMm: 8,
    densityKgPerM2: 16.4,
    commonTileSizesMm: [10, 15, 20],
    buyingHint:
      'Благородна стримана палітра античних римських мозаїк. Після укладки рекомендується покрити просоченням-гідрофобізатором із ефектом «мокрого каменю» для глибини кольору.',
  },
};

export const MATERIAL_META = MATERIAL_META_EN;

export function getMaterialMeta(material: MaterialType, locale: Locale): MaterialMeta {
  return locale === 'uk' ? MATERIAL_META_UK[material] : MATERIAL_META_EN[material];
}

export interface GroutPreset {
  name: string;
  nameUk: string;
  hex: string;
}

export const GROUT_PRESETS: GroutPreset[] = [
  { name: 'Classic White', nameUk: 'Біла класична', hex: '#F0EEE9' },
  { name: 'Light Grey', nameUk: 'Світло-сіра', hex: '#C6C3BC' },
  { name: 'Cement Grey', nameUk: 'Сірий цемент', hex: '#88857E' },
  { name: 'Graphite (Universal)', nameUk: 'Графіт (універсальна)', hex: '#3B3B3D' },
  { name: 'Anthracite Black', nameUk: 'Антрацит чорна', hex: '#1B1B1D' },
  { name: 'Warm Jasmine / Beige', nameUk: 'Теплий жасмин / беж', hex: '#D6C7B2' },
  { name: 'Terracotta', nameUk: 'Теракотова', hex: '#8B5747' },
];

export interface SampleArtwork {
  id: string;
  title: string;
  titleUk: string;
  shortLabel: string;
  shortLabelUk: string;
  category: string;
  src: string;
  recommendedMaterial: MaterialType;
  recommendedTileMm: number;
  recommendedWidthCm: number;
}

export const SAMPLE_ARTWORKS: SampleArtwork[] = [
  {
    id: 'lemons',
    title: 'Mediterranean Lemons',
    titleUk: 'Середземноморські лимони',
    shortLabel: 'Lemons',
    shortLabelUk: 'Лимони',
    category: 'Classical still life',
    src: '/samples/lemons.jpg',
    recommendedMaterial: 'glass',
    recommendedTileMm: 15,
    recommendedWidthCm: 60,
  },
  {
    id: 'bird',
    title: 'Kingfisher on Branch',
    titleUk: 'Рибалочка на гілці',
    shortLabel: 'Kingfisher',
    shortLabelUk: 'Рибалочка',
    category: 'Crisp contour detail',
    src: '/samples/bird.jpg',
    recommendedMaterial: 'smalti',
    recommendedTileMm: 10,
    recommendedWidthCm: 50,
  },
  {
    id: 'carpathians',
    title: 'Carpathian Sunset',
    titleUk: 'Карпатський захід сонця',
    shortLabel: 'Mountains',
    shortLabelUk: 'Карпати',
    category: 'Decorative landscape',
    src: '/samples/carpathians.jpg',
    recommendedMaterial: 'stone',
    recommendedTileMm: 15,
    recommendedWidthCm: 75,
  },
];

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  EUR: '€',
  USD: '$',
  UAH: '₴',
};

// Typical German / EU online DIY mosaic shop reference prices per 100 tesserae (15mm baseline) in EUR
const BASE_EUR_PER_100_TILES: Record<MaterialType, number> = {
  glass: 3.9,
  stained_glass: 4.6,
  smalti: 11.5,
  ceramic: 5.8,
  stone: 7.4,
};

const FX_FROM_EUR: Record<CurrencyCode, number> = {
  EUR: 1,
  USD: 1.08,
  UAH: 45.0,
};

export function getReferenceBudgetDefaults(
  material: MaterialType,
  packSizeTiles: number,
  tileSizeMm: number,
  currency: CurrencyCode
): { pricePerPack: number; adhesiveGroutCost: number } {
  const fx = FX_FROM_EUR[currency];
  // Scale slightly by tile area relative to 15mm standard
  const sizeFactor = Math.max(0.55, Math.min(2.1, Math.pow(tileSizeMm / 15, 1.35)));
  const eurPerPack =
    BASE_EUR_PER_100_TILES[material] * (packSizeTiles / 100) * sizeFactor;
  const eurGlueGrout = 9.5; // Small DIY bag of flex tile adhesive + fine grout (e.g. Lugato / PCI / Mapei in DE)

  const roundPrice = (val: number) =>
    currency === 'UAH' ? Math.round(val / 5) * 5 : Number(val.toFixed(2));

  return {
    pricePerPack: roundPrice(eurPerPack * fx),
    adhesiveGroutCost: roundPrice(eurGlueGrout * fx),
  };
}

