import { useEffect, useState } from 'react';

import { CubeFigure } from '@/components/figures/CubeFigure';
import { useDocumentStore } from '@/data/store';
import { formatMove, type WideStyle } from '@/lib/alg/format';
import { type Move, parseAlg } from '@/lib/alg/parse';
import { stepViewsOf } from '@/lib/cube/step-views';
import { moveFigureView } from '@/lib/figure/move';
import {
  type CubeView,
  type FigureColor,
  type FrontColor,
  mapFace,
  type TopColor,
  type ViewSettings,
} from '@/lib/figure/view';

import { type StepArrow, stepArrowsOf } from '../lib/step-arrows';
import { type Step, stepsOf } from '../lib/steps';

const EDGE = 'var(--sticker-edge)';
// 矢印を白で縁取る。外すと、濃い色のステッカーの上で矢印の墨が読めない
const HALO = 'var(--sticker-white)';
// 矢印の軸と縁取りの太さ (図のviewBox 86に対する値)
const SHAFT_WIDTH = 2.1;
const HALO_WIDTH = 4.6;
const HEAD_HALO_WIDTH = 1.8;

type ArrowLayerProps = { arrows: readonly StepArrow[]; color: string; shaftWidth: number; headWidth: number };

function ArrowLayer({ arrows, color, shaftWidth, headWidth }: ArrowLayerProps) {
  return (
    <g style={{ stroke: color, fill: color }} strokeLinejoin="round" strokeLinecap="round">
      {arrows.map(({ from, to, heads }) => (
        <g key={heads.join(' ')}>
          <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeWidth={shaftWidth} />
          {heads.map((points) => (
            <polygon key={points} points={points} strokeWidth={headWidth} />
          ))}
        </g>
      ))}
    </g>
  );
}

function isStill(color: FigureColor): boolean {
  return color === 'N';
}

type StepFigureProps = { view: CubeView | undefined; move: Move; settings: ViewSettings };

function StepFigure({ view, move, settings }: StepFigureProps) {
  if (view === undefined) {
    // 枠を先に出す。外すと、計算が終わって図が入った時点で下の内容が押し下げられる
    return <span className="block aspect-square w-full" />;
  }
  // 動く層は回転記号の図と同じ表から取る (動かないステッカーがN)
  const moving = moveFigureView({ base: move.base, isWide: move.isWide }, settings);
  const fade = { u: mapFace(moving.u, isStill), f: mapFace(moving.f, isStill), r: mapFace(moving.r, isStill) };
  const arrows = stepArrowsOf(move);
  return (
    <CubeFigure view={view} fade={fade}>
      <ArrowLayer arrows={arrows} color={HALO} shaftWidth={HALO_WIDTH} headWidth={HEAD_HALO_WIDTH} />
      <ArrowLayer arrows={arrows} color={EDGE} shaftWidth={SHAFT_WIDTH} headWidth={0} />
    </CubeFigure>
  );
}

type Views = { key: string; views: CubeView[] | 'failed' };

// 結果は入力の鍵と一緒に持つ。外すと、色や手順を変えた直後に、前の入力の図が1回出る
function useStepViews(text: string, topColor: TopColor, frontColor: FrontColor): CubeView[] | 'failed' | null {
  const key = `${topColor}\n${frontColor}\n${text}`;
  const [result, setResult] = useState<Views | null>(null);

  useEffect(() => {
    const parsed = parseAlg(text);
    const steps = parsed.ok ? stepsOf(parsed.value) : null;
    if (steps === null) {
      return;
    }
    let isActive = true;
    stepViewsOf(
      steps.map((step) => step.move),
      { topColor, frontColor },
    )
      .then((views) => {
        if (isActive) {
          setResult({ key, views });
        }
      })
      .catch((error: unknown) => {
        // 図は手順の文字の補助なので、出せなければ知らせずに図だけを消す
        console.error('step figures failed', error);
        if (isActive) {
          setResult({ key, views: 'failed' });
        }
      });
    return () => {
      isActive = false;
    };
  }, [key, text, topColor, frontColor]);

  return result !== null && result.key === key ? result.views : null;
}

type StepFigureGridProps = { text: string; steps: readonly Step[]; wideStyle: WideStyle; settings: ViewSettings };

function StepFigureGrid({ text, steps, wideStyle, settings }: StepFigureGridProps) {
  const views = useStepViews(text, settings.topColor, settings.frontColor);
  if (views === 'failed') {
    return null;
  }
  return (
    // 上の手順の文字が同じ記号を読み上げるので、図の並びは読み上げから外す。
    // mt-5を外すと、直前のボタンと図の1段目の間 (見た目で約16px) が図の段どうしの間 (約30px) より狭くなり、1段目がボタンの側に付いて見える
    <ol aria-hidden="true" className="mt-5 grid w-full grid-cols-4 gap-x-1 gap-y-5">
      {steps.map(({ move, hasOpen, hasClose }, index) => (
        <li key={index} className="flex min-w-0 flex-col items-center gap-0.5">
          <StepFigure view={views?.[index]} move={move} settings={settings} />
          <span className="font-mono text-alg-compact leading-snug font-semibold whitespace-nowrap text-ink-strong">
            {hasOpen && <span className="font-normal text-muted">(</span>}
            {formatMove(move, wideStyle)}
            {hasClose && <span className="font-normal text-muted">)</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

type StepFiguresProps = { text: string; wideStyle: WideStyle };

export function StepFigures({ text, wideStyle }: StepFiguresProps) {
  const showStepFigures = useDocumentStore((state) => state.document.settings.showStepFigures);
  const topColor = useDocumentStore((state) => state.document.settings.topColor);
  const frontColor = useDocumentStore((state) => state.document.settings.frontColor);
  if (!showStepFigures) {
    return null;
  }
  const parsed = parseAlg(text);
  const steps = parsed.ok ? stepsOf(parsed.value) : null;
  if (steps === null || steps.length === 0) {
    return null;
  }
  return <StepFigureGrid text={text} steps={steps} wideStyle={wideStyle} settings={{ topColor, frontColor }} />;
}
