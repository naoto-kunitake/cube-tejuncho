import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { CubeFigureView, TopFace } from '@/lib/figure/view';

import { CubeFigure, type CubeFigureFade } from './CubeFigure';

const ALL_Y: TopFace<'Y'> = ['Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y'];
const VIEW: CubeFigureView = { u: ALL_Y, f: ALL_Y, r: ALL_Y };
const NONE: TopFace<boolean> = [false, false, false, false, false, false, false, false, false];
const ALL: TopFace<boolean> = [true, true, true, true, true, true, true, true, true];
const FADE_TOP: CubeFigureFade = { u: ALL, f: NONE, r: NONE };

// 描画の順は上面 → 前面 → 右面の9枚ずつ
function fadedFlags(container: HTMLElement): boolean[] {
  return [...container.querySelectorAll('polygon')].map((polygon) => polygon.style.fillOpacity !== '');
}

describe('CubeFigure', () => {
  it('名前を渡すと、その名前の図として読み上げる', () => {
    render(<CubeFigure view={VIEW} label="F2L 1" />);
    expect(screen.getByRole('img', { name: 'F2L 1' })).toBeInTheDocument();
  });

  it('名前を省くと読み上げから外す', () => {
    const { container } = render(<CubeFigure view={VIEW} />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('3面で27枚のステッカーを描く', () => {
    const { container } = render(<CubeFigure view={VIEW} />);
    expect(container.querySelectorAll('polygon')).toHaveLength(27);
  });

  it('薄くする指定がなければ、どのステッカーも薄くしない', () => {
    const { container } = render(<CubeFigure view={VIEW} />);
    expect(fadedFlags(container)).not.toContain(true);
  });

  it('薄くする指定のあるステッカーだけを薄くする', () => {
    const { container } = render(<CubeFigure view={VIEW} fade={FADE_TOP} />);
    expect(fadedFlags(container)).toEqual([...ALL, ...NONE, ...NONE]);
  });

  it('子の要素を図の上に重ねる', () => {
    const { container } = render(
      <CubeFigure view={VIEW}>
        <line x1={0} y1={0} x2={10} y2={10} />
      </CubeFigure>,
    );
    expect(container.querySelector('svg > line')).toBeInTheDocument();
  });
});
