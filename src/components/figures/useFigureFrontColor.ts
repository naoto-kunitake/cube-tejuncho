import { useEffect, useState } from 'react';

import type { Preset } from '@/data/presets/catalog';
import { toCubingAlg } from '@/lib/cube/alg';
import { figureFrontColorOf } from '@/lib/cube/start-view';
import { FIGURE_FRAME } from '@/lib/cube/view';
import type { FrontColor } from '@/lib/figure/view';

type Result = { key: string; frontColor: FrontColor };

// 求めた色の控え。外すと、一覧や詳細を開くたびに、色の組が基本手順と違うパターンの図が
// プリセットの色で1回出てから切り替わる
const resolved = new Map<string, FrontColor>();

// PLLのパターンの図を、メイン手順を回し始める直前のキューブと同じ色の組で描くための前面の色。
// 求めるまでと、求められない手順 (読めない、パターンを揃えない) はプリセットの色のまま
export function useFigureFrontColor(preset: Preset, mainAlg: string): FrontColor {
  // 基本手順はプリセットの図と同じ色の組から始まる (プリセットのテストが保証する) ので、計算しない
  const isComputed = preset.category === 'pll' && mainAlg !== '' && mainAlg !== preset.standardAlg;
  const key = isComputed ? `${preset.id}\n${mainAlg}` : null;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (key === null || preset.category !== 'pll' || resolved.has(key)) {
      return;
    }
    const alg = toCubingAlg(mainAlg);
    if (!alg.ok) {
      return;
    }
    let isActive = true;
    figureFrontColorOf(alg.value, preset.view)
      .then((frontColor) => {
        const settled = frontColor ?? FIGURE_FRAME.frontColor;
        resolved.set(key, settled);
        if (isActive) {
          setResult({ key, frontColor: settled });
        }
      })
      .catch((error: unknown) => {
        // 図の色は手順の補助なので、求められなければ知らせずにプリセットの色で描く
        console.error('figure front color failed', error);
      });
    return () => {
      isActive = false;
    };
  }, [key, preset, mainAlg]);

  if (key === null) {
    return FIGURE_FRAME.frontColor;
  }
  if (result?.key === key) {
    return result.frontColor;
  }
  return resolved.get(key) ?? FIGURE_FRAME.frontColor;
}
