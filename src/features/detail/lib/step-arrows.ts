import type { Move, MoveBase } from '@/lib/alg/parse';
import { type CubeFace, ISOMETRIC_STICKERS } from '@/lib/figure/isometric';

// 動く列の上で、ステッカーが進む向き。添字は3面の図 (等角投影) の各面の左上から行ごと
export type ArrowLine = { face: CubeFace; from: number; to: number };

type LayerBase = Exclude<MoveBase, 'x' | 'y' | 'z'>;

// 接尾辞のない手の向き。3面の図で見える面に置く: 左右の層は前面の列、上下の層は前面の行、前後の層は上面の行
const LAYER_LINES: Record<LayerBase, ArrowLine> = {
  R: { face: 'f', from: 8, to: 2 },
  L: { face: 'f', from: 0, to: 6 },
  M: { face: 'f', from: 1, to: 7 },
  U: { face: 'f', from: 2, to: 0 },
  D: { face: 'f', from: 6, to: 8 },
  E: { face: 'f', from: 3, to: 5 },
  F: { face: 'u', from: 6, to: 8 },
  S: { face: 'u', from: 3, to: 5 },
  B: { face: 'u', from: 2, to: 0 },
};

function reverse(line: ArrowLine): ArrowLine {
  return { face: line.face, from: line.to, to: line.from };
}

// 2層回しで面と一緒に動く中層の列。中層の記号はL・D・Fと同じ向きなので、R・U・Bでは逆にする
const WIDE_LINES: Record<Exclude<LayerBase, 'M' | 'E' | 'S'>, ArrowLine> = {
  R: reverse(LAYER_LINES.M),
  L: LAYER_LINES.M,
  U: reverse(LAYER_LINES.E),
  D: LAYER_LINES.E,
  F: LAYER_LINES.S,
  B: reverse(LAYER_LINES.S),
};

// 中の列を空けると、RとL'のような2つの面の回転に見える。中層の記号はL・D・Fと同じ向きなので、R・U・Fと同じ向きにするにはMとEだけ逆にする
const ROTATION_LINES: Record<'x' | 'y' | 'z', readonly ArrowLine[]> = {
  x: [LAYER_LINES.R, reverse(LAYER_LINES.M), reverse(LAYER_LINES.L)],
  y: [LAYER_LINES.U, reverse(LAYER_LINES.E), reverse(LAYER_LINES.D)],
  z: [LAYER_LINES.F, LAYER_LINES.S, reverse(LAYER_LINES.B)],
};

function plainLinesOf(base: MoveBase, isWide: boolean): readonly ArrowLine[] {
  if (base === 'x' || base === 'y' || base === 'z') {
    return ROTATION_LINES[base];
  }
  if (!isWide || base === 'M' || base === 'E' || base === 'S') {
    return [LAYER_LINES[base]];
  }
  return [LAYER_LINES[base], WIDE_LINES[base]];
}

export function stepArrowLinesOf(move: Move): ArrowLine[] {
  const lines = plainLinesOf(move.base, move.isWide);
  return move.suffix.includes("'") ? lines.map(reverse) : [...lines];
}

type Point = { x: number; y: number };

function centerOf(face: CubeFace, index: number): Point {
  const sticker = ISOMETRIC_STICKERS.find((entry) => entry.face === face && entry.index === index);
  if (sticker === undefined) {
    throw new Error(`no sticker: ${face}${index}`);
  }
  const corners = sticker.points.split(' ').map((pair) => {
    const [x, y] = pair.split(',').map(Number);
    if (x === undefined || y === undefined) {
      throw new Error(`broken sticker points: ${sticker.points}`);
    }
    return { x, y };
  });
  const sum = corners.reduce((total, corner) => ({ x: total.x + corner.x, y: total.y + corner.y }), { x: 0, y: 0 });
  return { x: sum.x / corners.length, y: sum.y / corners.length };
}

// 矢じりの長さと半幅、列の両端のステッカーの中心から外へ伸ばす割合 (図のviewBox 86に対する値)
const HEAD_LENGTH = 6;
const HEAD_HALF_WIDTH = 3.6;
const OVERHANG = 0.12;
// 2回しの2つ目の矢じりを1つ目から下げる量と、軸を矢じりの中で止める位置 (矢じりの長さに対する割合)
const SECOND_HEAD_OFFSET = 1.2;
const SHAFT_INSET = 0.6;

// 軸の両端と、矢じりの三角形 (SVGのpointsの形)。2回しは矢じりを2つ重ねる
export type StepArrow = { from: Point; to: Point; heads: string[] };

function arrowOf(line: ArrowLine, headCount: 1 | 2): StepArrow {
  const start = centerOf(line.face, line.from);
  const end = centerOf(line.face, line.to);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  const ux = dx / length;
  const uy = dy / length;
  const tip = { x: end.x + dx * OVERHANG, y: end.y + dy * OVERHANG };
  const headAt = (distance: number): string => {
    const point = { x: tip.x - ux * distance, y: tip.y - uy * distance };
    const back = { x: point.x - ux * HEAD_LENGTH, y: point.y - uy * HEAD_LENGTH };
    const corners = [
      point,
      { x: back.x - uy * HEAD_HALF_WIDTH, y: back.y + ux * HEAD_HALF_WIDTH },
      { x: back.x + uy * HEAD_HALF_WIDTH, y: back.y - ux * HEAD_HALF_WIDTH },
    ];
    return corners.map((corner) => `${corner.x.toFixed(2)},${corner.y.toFixed(2)}`).join(' ');
  };
  const heads = headCount === 2 ? [headAt(0), headAt(HEAD_LENGTH * SECOND_HEAD_OFFSET)] : [headAt(0)];
  return {
    from: { x: start.x - dx * OVERHANG, y: start.y - dy * OVERHANG },
    to: { x: tip.x - ux * HEAD_LENGTH * SHAFT_INSET, y: tip.y - uy * HEAD_LENGTH * SHAFT_INSET },
    heads,
  };
}

// その手で動く列に引く矢印。3回しは向きが同じ1回しと同じ形で出す (回数は図の下の記号が伝える)
export function stepArrowsOf(move: Move): StepArrow[] {
  const headCount = move.suffix.startsWith('2') ? 2 : 1;
  return stepArrowLinesOf(move).map((line) => arrowOf(line, headCount));
}
