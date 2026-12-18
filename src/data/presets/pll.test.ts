import { describe, expect, it } from 'vitest';

import { arrowPaths } from '@/lib/figure/arrows';

import { PLL_PRESETS, PLL_SHAPE_ORDER, type PllPreset } from './pll';
import {
  expectStandardAlgReadable,
  expectStandardAlgSolves,
  expectStandardAlgSolvesCase,
  expectViewMatchesStandardAlg,
  expectViewShape,
} from './preset.fixtures';

// ノートのAUF正規化で確定した置換の型 (位置: 0 UBL 1 UB 2 UBR / 3 UL 4中央5 UR / 6 UFL 7 UF 8 UFR)
const EXPECTED_ARROWS: Record<string, [number, number][]> = {
  Ua: [
    [3, 7],
    [7, 5],
    [5, 3],
  ],
  Ub: [
    [3, 5],
    [5, 7],
    [7, 3],
  ],
  H: [
    [1, 7],
    [7, 1],
    [3, 5],
    [5, 3],
  ],
  Z: [
    [1, 3],
    [3, 1],
    [5, 7],
    [7, 5],
  ],
  Aa: [
    [0, 2],
    [2, 8],
    [8, 0],
  ],
  Ab: [
    [0, 6],
    [2, 0],
    [6, 2],
  ],
  E: [
    [0, 6],
    [6, 0],
    [2, 8],
    [8, 2],
  ],
  T: [
    [1, 7],
    [6, 8],
    [7, 1],
    [8, 6],
  ],
  F: [
    [3, 5],
    [5, 3],
    [6, 8],
    [8, 6],
  ],
  Ja: [
    [5, 7],
    [6, 8],
    [7, 5],
    [8, 6],
  ],
  Jb: [
    [3, 7],
    [7, 3],
    [6, 8],
    [8, 6],
  ],
  Ra: [
    [1, 5],
    [5, 1],
    [6, 8],
    [8, 6],
  ],
  Rb: [
    [1, 3],
    [3, 1],
    [6, 8],
    [8, 6],
  ],
  Y: [
    [0, 8],
    [8, 0],
    [1, 3],
    [3, 1],
  ],
  V: [
    [2, 6],
    [6, 2],
    [5, 7],
    [7, 5],
  ],
  Na: [
    [2, 6],
    [6, 2],
    [3, 5],
    [5, 3],
  ],
  Nb: [
    [0, 8],
    [8, 0],
    [3, 5],
    [5, 3],
  ],
  Ga: [
    [0, 6],
    [6, 2],
    [2, 0],
    [3, 5],
    [5, 7],
    [7, 3],
  ],
  Gb: [
    [0, 6],
    [6, 2],
    [2, 0],
    [1, 5],
    [5, 3],
    [3, 1],
  ],
  Gc: [
    [0, 6],
    [6, 2],
    [2, 0],
    [1, 7],
    [7, 3],
    [3, 1],
  ],
  Gd: [
    [0, 6],
    [6, 2],
    [2, 0],
    [1, 5],
    [5, 7],
    [7, 1],
  ],
};

function sortedArrows(arrows: readonly (readonly [number, number])[]): string[] {
  return arrows.map(([from, to]) => `${from}>${to}`).sort();
}

type SideSticker = readonly ['f' | 'r' | 'b' | 'l', 0 | 1 | 2];

// 上面の位置ごとの、側面のステッカーの場所。角は上から見て右回りに先に来る面を先に書く (PLLは角がねじれないので、移っても順が保たれる)
const SIDE_STICKERS: Record<number, readonly SideSticker[]> = {
  0: [
    ['l', 0],
    ['b', 0],
  ],
  1: [['b', 1]],
  2: [
    ['b', 2],
    ['r', 0],
  ],
  3: [['l', 1]],
  5: [['r', 1]],
  6: [
    ['f', 0],
    ['l', 2],
  ],
  7: [['f', 1]],
  8: [
    ['r', 2],
    ['f', 2],
  ],
};

// 矢印どおりにパーツを移したあとの側面の色
function sidesAfterArrows(preset: PllPreset): Record<'f' | 'r' | 'b' | 'l', string[]> {
  const sides = { f: [...preset.view.f], r: [...preset.view.r], b: [...preset.view.b], l: [...preset.view.l] };
  for (const [from, to] of preset.arrows) {
    const sources = SIDE_STICKERS[from] ?? [];
    const targets = SIDE_STICKERS[to] ?? [];
    targets.forEach(([side, index], order) => {
      const source = sources[order];
      if (source === undefined) {
        throw new Error(`arrow ${String(from)} -> ${String(to)} joins a corner and an edge`);
      }
      sides[side][index] = preset.view[source[0]][source[1]];
    });
  }
  return sides;
}

describe('PLL_PRESETS', () => {
  it('21 種ある', () => {
    expect(PLL_PRESETS).toHaveLength(21);
  });

  it('id と名前が重複しない', () => {
    expect(new Set(PLL_PRESETS.map((preset) => preset.id)).size).toBe(21);
    expect(new Set(PLL_PRESETS.map((preset) => preset.name)).size).toBe(21);
  });

  it.each(PLL_PRESETS.map((preset) => [preset.name, preset] as const))('%s の基本手順が読める', (_, preset) => {
    expectStandardAlgReadable(preset.standardAlg);
  });

  // 先頭にyがあると、始める向きの図が示す向きからさらに持ち替えることになり、1手ごとの図と再生に持ち替えの1手が余る
  it.each(PLL_PRESETS.map((preset) => [preset.name, preset] as const))(
    '%s の基本手順は y の持ち替えから始まらない',
    (_, preset) => {
      expect(preset.standardAlg).not.toMatch(/^y/);
    },
  );

  it.each(PLL_PRESETS.map((preset) => [preset.name, preset] as const))(
    '%s の矢印が確定した置換の型と一致する',
    (name, preset) => {
      expect(sortedArrows(preset.arrows)).toEqual(sortedArrows(EXPECTED_ARROWS[name] ?? []));
    },
  );

  it.each(PLL_PRESETS.map((preset) => [preset.name, preset] as const))('%s の図は上面 9 と側面 3 ずつ', (_, preset) => {
    expectViewShape(preset.view);
  });

  it.each(PLL_PRESETS.map((preset) => [preset.name, preset] as const))('%s の矢印は図として描ける', (_, preset) => {
    const paths = arrowPaths(preset.arrows);
    expect(paths.length).toBeGreaterThan(0);
    expect(paths.every((d) => !d.includes('NaN'))).toBe(true);
  });

  it('上面はすべて黄で揃っている', () => {
    for (const preset of PLL_PRESETS) {
      expect(preset.view.u.every((color) => color === 'Y')).toBe(true);
    }
  });

  // 図の色は基本手順を回し始める直前の色なので、揃ったあとに前に来る色はパターンごとに違う。
  // 矢印か色のどちらかを取り違えると、面が1色にならないか、色の並びが崩れる
  it.each(PLL_PRESETS.map((preset) => [preset.name, preset] as const))(
    '%s は矢印どおりに入れ替えると、側面が1色ずつに揃い、緑 橙 青 赤 の順に並ぶ',
    (_, preset) => {
      const sides = sidesAfterArrows(preset);
      const order = [sides.f, sides.r, sides.b, sides.l].map((side) => [...new Set(side)].join(''));
      expect(['GOBR', 'OBRG', 'BRGO', 'RGOB']).toContain(order.join(''));
    },
  );

  it.each(
    PLL_PRESETS.filter((preset) => preset.shape === 'headlights1').map((preset) => [preset.name, preset] as const),
  )('%s はヘッドライトが奥にある', (_, preset) => {
    const [left, middle, right] = preset.view.b;
    expect(left).toBe(right);
    expect(middle).not.toBe(left);
  });

  it.each(
    PLL_PRESETS.filter((preset) => preset.shape === 'bar1' || preset.shape === 'barAndHeadlights3').map(
      (preset) => [preset.name, preset] as const,
    ),
  )('%s は3連が奥にある', (_, preset) => {
    expect(new Set(preset.view.b).size).toBe(1);
  });

  it('形の分類は並び順の表にあるものだけ', () => {
    for (const preset of PLL_PRESETS) {
      expect(PLL_SHAPE_ORDER).toContain(preset.shape);
    }
  });
});

describe('PLL のプリセット', () => {
  it.each(PLL_PRESETS.map((preset) => [preset.name, preset] as const))(
    '%s の基本手順を開始状態に回すと揃う',
    async (_, preset) => {
      await expectStandardAlgSolves(preset.standardAlg);
    },
  );

  it.each(PLL_PRESETS.map((preset) => [preset.name, preset] as const))(
    '%s の基本手順は判定でも揃う',
    async (_, preset) => {
      await expectStandardAlgSolvesCase('pll', preset.standardAlg);
    },
  );

  it.each(PLL_PRESETS.map((preset) => [preset.name, preset] as const))(
    '%s の図の配置は手順から計算した状態と一致する (上面の向きは 4 通りのどれか)',
    async (_, preset) => {
      await expectViewMatchesStandardAlg(preset.standardAlg, preset.view);
    },
  );
});
