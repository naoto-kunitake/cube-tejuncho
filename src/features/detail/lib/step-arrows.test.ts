import { describe, expect, it } from 'vitest';

import type { Move, MoveBase, MoveSuffix } from '@/lib/alg/parse';
import { moveFigureView } from '@/lib/figure/move';

import { stepArrowLinesOf, stepArrowsOf } from './step-arrows';

function move(base: MoveBase, suffix: MoveSuffix = '', isWide = false): Move {
  return { kind: 'move', base, isWide, suffix };
}

describe('stepArrowLinesOf', () => {
  it('Rは前面の右の列を下から上へ', () => {
    expect(stepArrowLinesOf(move('R'))).toEqual([{ face: 'f', from: 8, to: 2 }]);
  });

  it('Lは前面の左の列を上から下へ', () => {
    expect(stepArrowLinesOf(move('L'))).toEqual([{ face: 'f', from: 0, to: 6 }]);
  });

  it('Uは前面の上の行を右から左へ', () => {
    expect(stepArrowLinesOf(move('U'))).toEqual([{ face: 'f', from: 2, to: 0 }]);
  });

  it('Dは前面の下の行を左から右へ', () => {
    expect(stepArrowLinesOf(move('D'))).toEqual([{ face: 'f', from: 6, to: 8 }]);
  });

  it('Fは上面の手前の行を左から右へ', () => {
    expect(stepArrowLinesOf(move('F'))).toEqual([{ face: 'u', from: 6, to: 8 }]);
  });

  it('Bは上面の奥の行を右から左へ', () => {
    expect(stepArrowLinesOf(move('B'))).toEqual([{ face: 'u', from: 2, to: 0 }]);
  });

  it('MはLと同じ向きで前面の中の列', () => {
    expect(stepArrowLinesOf(move('M'))).toEqual([{ face: 'f', from: 1, to: 7 }]);
  });

  it('EはDと同じ向きで前面の中の行', () => {
    expect(stepArrowLinesOf(move('E'))).toEqual([{ face: 'f', from: 3, to: 5 }]);
  });

  it('SはFと同じ向きで上面の中の行', () => {
    expect(stepArrowLinesOf(move('S'))).toEqual([{ face: 'u', from: 3, to: 5 }]);
  });

  it("' が付くと逆向き", () => {
    expect(stepArrowLinesOf(move('R', "'"))).toEqual([{ face: 'f', from: 2, to: 8 }]);
  });

  it("2' も逆向き", () => {
    expect(stepArrowLinesOf(move('U', "2'"))).toEqual([{ face: 'f', from: 0, to: 2 }]);
  });

  it('Rの2層回しは、前面の右の列と中の列を上へ引く', () => {
    expect(stepArrowLinesOf(move('R', '', true))).toEqual([
      { face: 'f', from: 8, to: 2 },
      { face: 'f', from: 7, to: 1 },
    ]);
  });

  it('Lの2層回しは、前面の左の列と中の列を下へ引く', () => {
    expect(stepArrowLinesOf(move('L', '', true))).toEqual([
      { face: 'f', from: 0, to: 6 },
      { face: 'f', from: 1, to: 7 },
    ]);
  });

  it('Uの2層回しは、前面の上の行と中の行を左へ引く', () => {
    expect(stepArrowLinesOf(move('U', '', true))).toEqual([
      { face: 'f', from: 2, to: 0 },
      { face: 'f', from: 5, to: 3 },
    ]);
  });

  it('Dの2層回しは、前面の下の行と中の行を右へ引く', () => {
    expect(stepArrowLinesOf(move('D', '', true))).toEqual([
      { face: 'f', from: 6, to: 8 },
      { face: 'f', from: 3, to: 5 },
    ]);
  });

  it('Fの2層回しは、上面の手前の行と中の行を右へ引く', () => {
    expect(stepArrowLinesOf(move('F', '', true))).toEqual([
      { face: 'u', from: 6, to: 8 },
      { face: 'u', from: 3, to: 5 },
    ]);
  });

  it('Bの2層回しは、上面の奥の行と中の行を左へ引く', () => {
    expect(stepArrowLinesOf(move('B', '', true))).toEqual([
      { face: 'u', from: 2, to: 0 },
      { face: 'u', from: 5, to: 3 },
    ]);
  });

  it("2層回しに ' が付くと2本とも逆向き", () => {
    expect(stepArrowLinesOf(move('R', "'", true))).toEqual([
      { face: 'f', from: 2, to: 8 },
      { face: 'f', from: 1, to: 7 },
    ]);
  });

  it("持ち替えに ' が付くと3本とも逆向き", () => {
    expect(stepArrowLinesOf(move('x', "'"))).toEqual([
      { face: 'f', from: 2, to: 8 },
      { face: 'f', from: 1, to: 7 },
      { face: 'f', from: 0, to: 6 },
    ]);
  });

  it("z' はFと逆向きで、上面の3行すべてに引く", () => {
    expect(stepArrowLinesOf(move('z', "'"))).toEqual([
      { face: 'u', from: 8, to: 6 },
      { face: 'u', from: 5, to: 3 },
      { face: 'u', from: 2, to: 0 },
    ]);
  });

  it('xはRと同じ向きで、前面の3列すべてに引く', () => {
    expect(stepArrowLinesOf(move('x'))).toEqual([
      { face: 'f', from: 8, to: 2 },
      { face: 'f', from: 7, to: 1 },
      { face: 'f', from: 6, to: 0 },
    ]);
  });

  it('yはUと同じ向きで、前面の3行すべてに引く', () => {
    expect(stepArrowLinesOf(move('y'))).toEqual([
      { face: 'f', from: 2, to: 0 },
      { face: 'f', from: 5, to: 3 },
      { face: 'f', from: 8, to: 6 },
    ]);
  });

  it('zはFと同じ向きで、上面の3行すべてに引く', () => {
    expect(stepArrowLinesOf(move('z'))).toEqual([
      { face: 'u', from: 6, to: 8 },
      { face: 'u', from: 3, to: 5 },
      { face: 'u', from: 0, to: 2 },
    ]);
  });
});

describe('stepArrowsOf', () => {
  it('Rの矢印は図の上へ向かう', () => {
    expect(stepArrowsOf(move('R')).map((arrow) => arrow.to.y < arrow.from.y)).toEqual([true]);
  });

  it('1回しの矢じりは1つ', () => {
    expect(stepArrowsOf(move('R')).map((arrow) => arrow.heads.length)).toEqual([1]);
  });

  it('2回しは矢じりを2つ重ねる', () => {
    expect(stepArrowsOf(move('R', '2')).map((arrow) => arrow.heads.length)).toEqual([2]);
  });

  it("2' の矢じりは2つ", () => {
    expect(stepArrowsOf(move('R', "2'")).map((arrow) => arrow.heads.length)).toEqual([2]);
  });

  it('3回しの矢じりは1つ', () => {
    expect(stepArrowsOf(move('R', '3')).map((arrow) => arrow.heads.length)).toEqual([1]);
  });

  it('2層回しの2回しは、2本とも矢じりが2つ', () => {
    expect(stepArrowsOf(move('R', '2', true)).map((arrow) => arrow.heads.length)).toEqual([2, 2]);
  });
});

// 矢印の列の表と、薄くしない層の表 (moveFigureView) は別々に書かれている。片方だけ直すと、矢印が薄い層の上に乗る
describe('矢印の列と動く層', () => {
  const SETTINGS = { topColor: 'yellow', frontColor: 'green' } as const;
  const FACES = ['R', 'L', 'U', 'D', 'F', 'B'] as const;
  const SINGLE_ONLY = ['M', 'E', 'S', 'x', 'y', 'z'] as const;
  const CASES: { base: MoveBase; isWide: boolean }[] = [
    ...FACES.map((base) => ({ base, isWide: false })),
    ...FACES.map((base) => ({ base, isWide: true })),
    ...SINGLE_ONLY.map((base) => ({ base, isWide: false })),
  ];

  it.each(CASES)('$base (2層回し: $isWide) の矢印は、端から端まで動く層の上にある', ({ base, isWide }) => {
    const moving = moveFigureView({ base, isWide }, SETTINGS);
    const colors = stepArrowLinesOf(move(base, '', isWide)).flatMap(({ face, from, to }) => [
      moving[face][from],
      moving[face][(from + to) / 2],
      moving[face][to],
    ]);
    expect(colors).not.toContain('N');
    expect(colors).not.toContain(undefined);
  });
});
