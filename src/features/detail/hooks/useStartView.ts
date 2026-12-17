import { useEffect, useState } from 'react';

import { toCubingAlg } from '@/lib/cube/alg';
import { startViewOf, type TopFigureCategory } from '@/lib/cube/start-view';
import type { FrontColor, TopColor, TopView } from '@/lib/figure/view';

type Result = { key: string; view: TopView | null };

// 計算が終わるまではpending、図を出せない手順 (読めない、パターンを揃えない) はnone
export type StartView = TopView | 'pending' | 'none';

// 手順を回し始める直前の上面図。
// 結果は入力の鍵と一緒に持つ。外すと、手順を変えた直後に、前の手順の図が1回出る
export function useStartView(
  text: string,
  patternId: string,
  category: TopFigureCategory,
  figure: TopView,
  topColor: TopColor,
  frontColor: FrontColor,
): StartView {
  const key = `${patternId}\n${topColor}\n${frontColor}\n${text}`;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const alg = toCubingAlg(text);
    if (!alg.ok) {
      return;
    }
    let isActive = true;
    startViewOf(category, alg.value, figure, { topColor, frontColor })
      .then((view) => {
        if (isActive) {
          setResult({ key, view });
        }
      })
      .catch((error: unknown) => {
        // 図は手順の文字の補助なので、出せなければ知らせずに図を出さない。
        // 結果を入れないと、計算中のまま空の枠と文字が残り続ける
        console.error('start figure failed', error);
        if (isActive) {
          setResult({ key, view: null });
        }
      });
    return () => {
      isActive = false;
    };
  }, [key, text, category, figure, topColor, frontColor]);

  if (!toCubingAlg(text).ok) {
    return 'none';
  }
  if (result?.key !== key) {
    return 'pending';
  }
  return result.view ?? 'none';
}
