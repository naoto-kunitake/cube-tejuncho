import { describe, expect, it } from 'vitest';

import type { Move, MoveBase, MoveSuffix } from '@/lib/alg/parse';
import type { CubeView, TopFace, ViewSettings } from '@/lib/figure/view';

import { stepViewsOf } from './step-views';

const SETTINGS = { topColor: 'yellow', frontColor: 'green' } as const;

function move(base: MoveBase, suffix: MoveSuffix = '', isWide = false): Move {
  return { kind: 'move', base, isWide, suffix };
}

async function viewAt(moves: readonly Move[], index: number, settings: ViewSettings = SETTINGS): Promise<CubeView> {
  const view = (await stepViewsOf(moves, settings))[index];
  if (view === undefined) {
    throw new Error(`no view at ${index}`);
  }
  return view;
}

function rightColumn<T>(face: TopFace<T>): T[] {
  return [face[2], face[5], face[8]];
}

function middleColumn<T>(face: TopFace<T>): T[] {
  return [face[1], face[4], face[7]];
}

function leftColumn<T>(face: TopFace<T>): T[] {
  return [face[0], face[3], face[6]];
}

function topRow<T>(face: TopFace<T>): T[] {
  return [face[0], face[1], face[2]];
}

const ALL_Y = ['Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y'];
const ALL_O = ['O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O'];

describe('stepViewsOf', () => {
  it('手がなければ図もない', async () => {
    expect(await stepViewsOf([], SETTINGS)).toEqual([]);
  });

  it('手の数だけ図を返す', async () => {
    expect(await stepViewsOf([move('R'), move('U'), move('R', "'")], SETTINGS)).toHaveLength(3);
  });

  it('1手目の図は、その手を回すと揃う状態 (Rなら前面の右の列が上面の色)', async () => {
    expect(rightColumn((await viewAt([move('R')], 0)).f)).toEqual(['Y', 'Y', 'Y']);
  });

  it('1手目の図で、その手で動かない列は揃ったまま', async () => {
    expect(leftColumn((await viewAt([move('R')], 0)).f)).toEqual(['G', 'G', 'G']);
  });

  it('1手目の図で、回す面そのものは1色のまま', async () => {
    expect((await viewAt([move('R')], 0)).r).toEqual(ALL_O);
  });

  it('2手目の図は、1手目を回した後の状態 (R Uなら上面は揃っている)', async () => {
    expect((await viewAt([move('R'), move('U')], 1)).u).toEqual(ALL_Y);
  });

  it('2手目の図は、残りの手の分だけ崩れている (R Uなら前面の上の行が左面の色)', async () => {
    expect(topRow((await viewAt([move('R'), move('U')], 1)).f)).toEqual(['R', 'R', 'R']);
  });

  it('2層回しは面の列も一緒に動いた状態から始まる', async () => {
    expect(rightColumn((await viewAt([move('R', '', true)], 0)).f)).toEqual(['Y', 'Y', 'Y']);
  });

  it('2層回しは中層の列も一緒に動いた状態から始まる', async () => {
    expect(middleColumn((await viewAt([move('R', '', true)], 0)).f)).toEqual(['Y', 'Y', 'Y']);
  });

  it('持ち替えの前の図は、持ち替える前の向きで出す', async () => {
    expect((await viewAt([move('x'), move('U')], 0)).f[4]).toBe('Y');
  });

  it('持ち替えの後の図は、設定の向きに戻る', async () => {
    expect((await viewAt([move('x'), move('U')], 1)).f[4]).toBe('G');
  });

  it('上面の色の設定に合わせる', async () => {
    expect((await viewAt([move('U')], 0, { topColor: 'white', frontColor: 'red' })).u[4]).toBe('W');
  });

  it('前面の色の設定に合わせる', async () => {
    expect((await viewAt([move('U')], 0, { topColor: 'white', frontColor: 'red' })).f[4]).toBe('R');
  });
});
