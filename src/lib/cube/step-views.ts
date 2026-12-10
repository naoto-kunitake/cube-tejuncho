import { Alg } from 'cubing/alg';

import { formatMove } from '@/lib/alg/format';
import type { Move } from '@/lib/alg/parse';
import type { CubeView, ViewSettings } from '@/lib/figure/view';

import { applyAlg } from './kpuzzle';
import { faceletsOf } from './stickers';
import { startStateOf } from './view';

// 各手を回す直前の状態を、3面 (上・前・右) の色で読む。最後の手を回すと揃う。
// cubeViewOfは使えない (途中の持ち替えで前の中心が側面の色でなくなると例外を投げる)。色を付け替えず、見えている色をそのまま返す
export async function stepViewsOf(moves: readonly Move[], settings: ViewSettings): Promise<CubeView[]> {
  // toCubingAlgと同じ表記でcubing.jsに渡す
  const steps = moves.map((move) => formatMove(move, 'r'));
  let state = await startStateOf(new Alg(steps.join(' ')), settings);
  const views: CubeView[] = [];
  for (const step of steps) {
    const { U, F, R } = faceletsOf(state);
    views.push({ u: U, f: F, r: R });
    state = applyAlg(state, step);
  }
  return views;
}
