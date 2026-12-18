import { describe, expect, it } from 'vitest';

import { recolorView, type TopView, turnTopView } from '@/lib/figure/view';

import { cubingAlgOrThrow } from './alg.fixtures';
import { figureFrontColorOf, startViewOf } from './start-view';

const ALL_Y = ['Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y'] as const;

// 左にヘッドライト (赤)。右の角2つと、左と手前の辺が入れ替わる
const RB: TopView = { u: ALL_Y, f: ['G', 'R', 'O'], r: ['G', 'O', 'B'], b: ['B', 'B', 'O'], l: ['R', 'G', 'R'] };
const RB_ALG = "R' U2 R U2 R' F R U R' U' R' F' R2";

// 同じRbを奥にヘッドライトが来る側から見た図。側面の色は見る側の分だけ巡回する
const RB_FROM_BACK: TopView = {
  u: ALL_Y,
  f: ['O', 'G', 'R'],
  r: ['O', 'O', 'G'],
  b: ['B', 'R', 'B'],
  l: ['R', 'B', 'G'],
};

// 後ろに3連 (青)。残りの辺3つが巡回する
const UA: TopView = { u: ALL_Y, f: ['G', 'O', 'G'], r: ['O', 'R', 'O'], b: ['B', 'B', 'B'], l: ['R', 'G', 'R'] };

// 向かい合う辺が2組入れ替わる。どの向きから見ても同じ形
const H: TopView = { u: ALL_Y, f: ['G', 'B', 'G'], r: ['O', 'R', 'O'], b: ['B', 'G', 'B'], l: ['R', 'O', 'R'] };

// 上面の黄が左下の角と辺4つ (スーン)。残りの角3つの黄は手前・右・後ろを向く
const SUNE: TopView = {
  u: ['G', 'Y', 'R', 'Y', 'Y', 'Y', 'Y', 'Y', 'B'],
  f: ['R', 'G', 'Y'],
  r: ['Y', 'O', 'O'],
  b: ['Y', 'B', 'G'],
  l: ['O', 'R', 'B'],
};
const SUNE_ALG = "R U R' U R U2 R'";

const YELLOW_GREEN = { topColor: 'yellow', frontColor: 'green' } as const;

describe('startViewOf', () => {
  it('図の向きからそのまま回して揃う手順は、図と同じ上面図', async () => {
    expect(await startViewOf('pll', cubingAlgOrThrow("M2 U M U2 M' U M2"), UA, YELLOW_GREEN)).toEqual(UA);
  });

  it('上面の調整を省いた手順は、図を回した向きの上面図 (Rbは左のヘッドライトが手前に来る)', async () => {
    const view = await startViewOf('pll', cubingAlgOrThrow(RB_ALG), RB, YELLOW_GREEN);
    expect(view?.f).toEqual(['R', 'G', 'R']);
  });

  it("先頭にU'を書き足した手順は、図と同じ上面図", async () => {
    expect(await startViewOf('pll', cubingAlgOrThrow(`U' ${RB_ALG}`), RB, YELLOW_GREEN)).toEqual(RB);
  });

  it('図を別の側から見て側面の色が巡回していても、実際に回し始める状態の色で返す', async () => {
    const view = await startViewOf('pll', cubingAlgOrThrow(RB_ALG), RB_FROM_BACK, YELLOW_GREEN);
    expect(view?.f).toEqual(['R', 'G', 'R']);
  });

  it('上面と前面の色の設定で持った状態の色で返す', async () => {
    const view = await startViewOf('pll', cubingAlgOrThrow("M2 U M U2 M' U M2"), UA, {
      topColor: 'white',
      frontColor: 'green',
    });
    expect(view?.u[4]).toBe('W');
    expect(view?.f).toEqual(['G', 'R', 'G']);
  });

  it('OLLは側面の色が図と違っても、上面の色の位置が合えば返す', async () => {
    const view = await startViewOf('oll', cubingAlgOrThrow(SUNE_ALG), SUNE, YELLOW_GREEN);
    expect(view?.f).not.toEqual(SUNE.f);
    expect(view?.u.map((color) => color === 'Y')).toEqual(SUNE.u.map((color) => color === 'Y'));
  });

  it('どの向きから見ても同じ形のパターンは、上の層を回してから始める手順でも返す', async () => {
    expect(await startViewOf('pll', cubingAlgOrThrow('U M2 U M2 U2 M2 U M2'), H, YELLOW_GREEN)).not.toBeNull();
  });

  it('パターンを揃えない手順はnull', async () => {
    expect(await startViewOf('pll', cubingAlgOrThrow("R U R' U'"), UA, YELLOW_GREEN)).toBeNull();
  });

  it('OLLでも、上面を揃えない手順はnull', async () => {
    expect(await startViewOf('oll', cubingAlgOrThrow("R U R' U'"), SUNE, YELLOW_GREEN)).toBeNull();
  });

  it('xの持ち替えが残る手順はnull', async () => {
    expect(await startViewOf('pll', cubingAlgOrThrow("x M2 U M U2 M' U M2"), UA, YELLOW_GREEN)).toBeNull();
  });

  it('手順の先頭にyがあっても、形が合えば返す', async () => {
    expect(await startViewOf('pll', cubingAlgOrThrow("y M2 U M U2 M' U M2"), UA, YELLOW_GREEN)).not.toBeNull();
  });

  it('前面の色の設定が緑以外でも、形が合えば、その色で持った状態を返す', async () => {
    const view = await startViewOf('pll', cubingAlgOrThrow("M2 U M U2 M' U M2"), UA, {
      topColor: 'yellow',
      frontColor: 'red',
    });
    expect(view?.f).toEqual(['R', 'G', 'R']);
  });
});

describe('figureFrontColorOf', () => {
  it('図と同じ色の組から回し始める手順は緑', async () => {
    expect(await figureFrontColorOf(cubingAlgOrThrow("M2 U M U2 M' U M2"), UA)).toBe('green');
  });

  it('図と違う色の組から回し始める手順は、その分だけ巡回した色', async () => {
    expect(await figureFrontColorOf(cubingAlgOrThrow(RB_ALG), RB_FROM_BACK)).toBe('orange');
  });

  it('図をその色が前の色に付け替えると、始める向きの図を回した形と一致する', async () => {
    const alg = cubingAlgOrThrow(RB_ALG);
    const frontColor = await figureFrontColorOf(alg, RB_FROM_BACK);
    if (frontColor === null) {
      throw new Error('figureFrontColorOf returned null');
    }
    const recolored = recolorView(RB_FROM_BACK, { topColor: 'yellow', frontColor });
    const turned = [0, 1, 2, 3].map((count) => turnTopView(recolored, count));
    expect(turned).toContainEqual(await startViewOf('pll', alg, RB_FROM_BACK, YELLOW_GREEN));
  });

  it('手順の最後に上面の調整を足すと、その分だけ色が巡回する', async () => {
    expect(await figureFrontColorOf(cubingAlgOrThrow("M2 U M U2 M' U M2 U"), UA)).toBe('red');
  });

  it('どの色でも合う図は緑', async () => {
    expect(await figureFrontColorOf(cubingAlgOrThrow('M2 U M2 U2 M2 U M2'), H)).toBe('green');
  });

  it('パターンを揃えない手順はnull', async () => {
    expect(await figureFrontColorOf(cubingAlgOrThrow(SUNE_ALG), UA)).toBeNull();
  });
});
