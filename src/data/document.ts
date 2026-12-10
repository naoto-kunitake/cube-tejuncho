import { z } from 'zod';

import { WIDE_STYLES } from '@/lib/alg/format';
import { FRONT_COLORS, TOP_COLORS } from '@/lib/figure/view';
import { APPEARANCES, type HexColor, isHexColor } from '@/lib/theme/color';

import { PRESET_CATEGORY_IDS } from './presets/catalog';

export const DOCUMENT_VERSION = 1;

export const AlgEntrySchema = z.object({
  text: z.string(),
  mnemonic: z.string(),
  fingering: z.string(),
});
export type AlgEntry = z.infer<typeof AlgEntrySchema>;

const RegistrationSchema = z.object({
  patternId: z.string(),
  recognition: z.string(),
  mainAlg: AlgEntrySchema,
  altAlgs: z.array(AlgEntrySchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Registration = z.infer<typeof RegistrationSchema>;
// 編集画面が保存する部分 (idと日時は保存側が付ける)
export type RegistrationData = Pick<Registration, 'recognition' | 'mainAlg' | 'altAlgs'>;

const CategorySchema = z.object({
  id: z.string(),
  name: z.string(),
});
export type Category = z.infer<typeof CategorySchema>;

// 自作のパターン。プリセットはコードに持つので文書には入れない
const CustomPatternSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  name: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type CustomPattern = z.infer<typeof CustomPatternSchema>;

const SortOrderSchema = z.enum(['shape', 'standard']);
const SettingsSchema = z.object({
  topColor: z.enum(TOP_COLORS),
  frontColor: z.enum(FRONT_COLORS),
  showArrows: z.boolean(),
  showCueFigure: z.boolean(),
  // defaultを外すと、この項目ができる前に保存した文書と書き出したJSONが検証に落ち、壊れた文書として退避される
  showStepFigures: z.boolean().default(true),
  greyUnrelated: z.boolean(),
  playbackSpeed: z.enum(['slow', 'normal', 'fast']),
  wideStyle: z.enum(WIDE_STYLES),
  // 'ink'は墨 (ダークでは白)。それ以外は#rrggbb (型はlib/themeのHexColorに揃える)
  themeColor: z.union([
    z.literal('ink'),
    z.custom<HexColor>((value) => typeof value === 'string' && isHexColor(value)),
  ]),
  appearance: z.enum(APPEARANCES),
  sortOrder: z.object({ pll: SortOrderSchema, oll: SortOrderSchema, f2l: SortOrderSchema }),
  listView: z.enum(['grid', 'list']),
  tabOrder: z.array(z.string()),
  dismissedBanners: z.array(z.string()),
  lastTab: z.string(),
});
export type Settings = z.infer<typeof SettingsSchema>;

export const DocumentSchema = z.object({
  version: z.literal(DOCUMENT_VERSION),
  categories: z.array(CategorySchema),
  patterns: z.array(CustomPatternSchema),
  registrations: z.array(RegistrationSchema),
  pinned: z.array(z.string()),
  settings: SettingsSchema,
});
export type Document = z.infer<typeof DocumentSchema>;

function createDefaultSettings(): Settings {
  return {
    topColor: 'yellow',
    frontColor: 'green',
    showArrows: true,
    showCueFigure: true,
    showStepFigures: true,
    greyUnrelated: true,
    playbackSpeed: 'normal',
    wideStyle: 'r',
    themeColor: 'ink',
    appearance: 'auto',
    sortOrder: { pll: 'shape', oll: 'shape', f2l: 'shape' },
    listView: 'grid',
    tabOrder: [...PRESET_CATEGORY_IDS],
    dismissedBanners: [],
    lastTab: 'pll',
  };
}

export function createEmptyDocument(): Document {
  return {
    version: DOCUMENT_VERSION,
    categories: [],
    patterns: [],
    registrations: [],
    pinned: [],
    settings: createDefaultSettings(),
  };
}

export function findRegistration(registrations: readonly Registration[], patternId: string): Registration | undefined {
  return registrations.find((entry) => entry.patternId === patternId);
}

// 登録1件。日時はここで付ける (登録を作るactionごとに同じ組み立てを書かない)。
// 今の時刻を引数で受けるのは、1回の操作で複数の登録を作るとき (一括登録) に同じ値を入れるため
export function createRegistration(
  patternId: string,
  data: RegistrationData,
  now: string,
  existing?: Registration,
): Registration {
  return { patternId, ...data, createdAt: existing?.createdAt ?? now, updatedAt: now };
}

// 同じパターンの登録を置き換える (なければ足す)。置き換えた登録は末尾に移る
export function withRegistration(registrations: readonly Registration[], registration: Registration): Registration[] {
  return [...registrations.filter((entry) => entry.patternId !== registration.patternId), registration];
}

function uniqueBy<T>(entries: readonly T[], idOf: (entry: T) => string): T[] {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const id = idOf(entry);
    if (seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
}

// タブ順にないカテゴリはcategoryEntriesOfが辿れず、中のパターンに到達できない。末尾に補う
function withAllCategories(tabOrder: readonly string[], categories: readonly Category[]): string[] {
  const missing = categories.filter((category) => !tabOrder.includes(category.id));
  return [...tabOrder, ...missing.map((category) => category.id)];
}

// 読み込んだ文書を使える形にそろえる。同じidが2つある参照を落とし、タブ順の取りこぼしを補う
// (Zodは一意性も参照の整合も見ないので、手で書いたJSONが壊れた形を持ちうる)。
// 存在しないパターンやカテゴリへの参照は残す (画面側が無視するので害がなく、消すと取り戻せない)
export function normalizeDocument(document: Document): Document {
  const categories = uniqueBy(document.categories, (category) => category.id);
  return {
    ...document,
    categories,
    patterns: uniqueBy(document.patterns, (pattern) => pattern.id),
    registrations: uniqueBy(document.registrations, (entry) => entry.patternId),
    pinned: [...new Set(document.pinned)],
    settings: {
      ...document.settings,
      tabOrder: withAllCategories([...new Set(document.settings.tabOrder)], categories),
    },
  };
}
