import type { Alg } from 'cubing/alg';

import {
  type FigureView,
  FRONT_COLORS,
  type FrontColor,
  orientationView,
  recolorView,
  type TopView,
  turnTopView,
  type ViewSettings,
} from '@/lib/figure/view';

import type { StickeringCategory } from './stickering';
import { caseStartState, FIGURE_FRAME, startStateOf, topViewOf } from './view';

// 上面図で見分けるカテゴリ。F2Lは3面の図なので対象外
export type TopFigureCategory = Exclude<StickeringCategory, 'f2l'>;

const SIDES = ['u', 'f', 'r', 'b', 'l'] as const;
const QUARTER_TURNS = [0, 1, 2, 3] as const;

function isSameFigure(a: FigureView, b: FigureView): boolean {
  return SIDES.every((side) => a[side].every((color, index) => color === b[side][index]));
}

// PLLの側面の色は巡回を許して比べる。手順の最後の上面の調整や途中の持ち替えの分だけ、
// 入れ替わるパーツの色の組が図からずれるため。厳密に比べると、調整を省いた手順がすべてnullになる
function hasSameShape(category: TopFigureCategory, start: TopView, figure: TopView): boolean {
  if (category === 'oll') {
    const { topColor } = FIGURE_FRAME;
    return isSameFigure(orientationView(start, topColor), orientationView(figure, topColor));
  }
  return FRONT_COLORS.some((frontColor) =>
    isSameFigure(recolorView(start, { topColor: FIGURE_FRAME.topColor, frontColor }), figure),
  );
}

// 手順を回し始める直前の上面図。1手ごとの図や再生の最初の状態と同じ状態を読むので、色も同じになる
// (パターンの図を回して作ると、見る側の違いの分だけ側面の色が巡回して、すぐ下の1手ごとの図と食い違う)。
// パターンの図をどの向きに回しても形が合わなければnull (パターンを揃えない手順、xやzの持ち替えが残る手順)
export async function startViewOf(
  category: TopFigureCategory,
  alg: Alg,
  figure: TopView,
  settings: ViewSettings,
): Promise<TopView | null> {
  const start = topViewOf(await caseStartState(alg));
  if (!QUARTER_TURNS.some((count) => hasSameShape(category, start, turnTopView(figure, count)))) {
    return null;
  }
  return topViewOf(await startStateOf(alg, settings));
}

// PLLのパターンの図を、黄上で何色を前にした色の組で描くか。
// 付け替えずに図を描くと、最後の上面の調整が基本手順と違う手順で、
// パターンの図と始める向きの図の側面の色が食い違う。
// 緑から試すのは、HやZのように複数の色で合う図で、色を変えずに済ませるため。
// どの色でも合わなければnull (パターンを揃えない手順、xやzの持ち替えが残る手順)
export async function figureFrontColorOf(alg: Alg, figure: TopView): Promise<FrontColor | null> {
  const start = topViewOf(await caseStartState(alg));
  const { topColor } = FIGURE_FRAME;
  const matched = FRONT_COLORS.find((frontColor) => {
    const recolored = recolorView(figure, { topColor, frontColor });
    return QUARTER_TURNS.some((count) => isSameFigure(turnTopView(recolored, count), start));
  });
  return matched ?? null;
}
