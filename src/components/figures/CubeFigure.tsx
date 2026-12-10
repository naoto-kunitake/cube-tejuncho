import type { ReactNode } from 'react';

import { type CubeFace, ISOMETRIC_STICKERS, ISOMETRIC_VIEW_BOX } from '@/lib/figure/isometric';
import type { CubeFigureView, FigureColor, TopFace } from '@/lib/figure/view';
import { cn } from '@/lib/utils';

import { STICKER_COLOR_VARIABLE } from './sticker-color';

// 添字は等角投影の表が0〜8しか出さないので、外れていたら表のバグ
function colorOf(view: CubeFigureView, face: CubeFace, index: number): FigureColor {
  const color = view[face][index];
  if (color === undefined) {
    throw new Error(`invalid sticker: ${face}${index}`);
  }
  return color;
}

export type CubeFigureFade = Record<CubeFace, TopFace<boolean>>;

// 塗りだけ薄くすると縁取りの濃い線が残り、薄くした面が動くステッカーと同じ強さに見える
const FADED_FILL_OPACITY = 0.25;
const FADED_STROKE_RATIO = 0.5;

type CubeFigureProps = {
  view: CubeFigureView;
  // 省くと読み上げから外す (同じ内容を文字で出している場所の図)
  label?: string;
  fade?: CubeFigureFade;
  className?: string;
  // viewBoxは図と同じ
  children?: ReactNode;
};

// 3面 (上・前・右) の等角投影の図。
// 白は真っ白にして縁取りだけ濃くする (上面図と同じ)
export function CubeFigure({ view, label, fade, className, children }: CubeFigureProps) {
  const labelProps = label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label };
  return (
    <svg viewBox={ISOMETRIC_VIEW_BOX} {...labelProps} className={cn('block aspect-square h-auto w-full', className)}>
      {ISOMETRIC_STICKERS.map(({ face, index, points }) => {
        const color = colorOf(view, face, index);
        const isWhite = color === 'W';
        const isFaded = fade?.[face][index] === true;
        return (
          <polygon
            key={`${face}${index}`}
            points={points}
            strokeLinejoin="round"
            style={{
              fill: STICKER_COLOR_VARIABLE[color],
              fillOpacity: isFaded ? FADED_FILL_OPACITY : undefined,
              stroke: 'var(--sticker-edge)',
              strokeOpacity: (isWhite ? 0.6 : 0.35) * (isFaded ? FADED_STROKE_RATIO : 1),
              strokeWidth: isWhite ? 0.45 : 0.3,
            }}
          />
        );
      })}
      {children}
    </svg>
  );
}
