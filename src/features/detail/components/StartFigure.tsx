import { TopFigure } from '@/components/figures/TopFigure';
import { copy } from '@/copy';
import type { Preset } from '@/data/presets/catalog';
import { useDocumentStore } from '@/data/store';
import type { TopFigureCategory } from '@/lib/cube/start-view';
import { orientationView, type TopView, type ViewSettings } from '@/lib/figure/view';

import { useStartView } from '../hooks/useStartView';

type StartViewFigureProps = {
  text: string;
  patternId: string;
  category: TopFigureCategory;
  figure: TopView;
  settings: ViewSettings;
};

function StartViewFigure({ text, patternId, category, figure, settings }: StartViewFigureProps) {
  const view = useStartView(text, patternId, category, figure, settings.topColor, settings.frontColor);
  if (view === 'none') {
    return null;
  }
  return (
    <div className="flex items-center gap-3">
      {/* 計算が終わるまでは図の枠だけ取る。外すと、図が出た瞬間に下の再生のボタンが動く */}
      {view === 'pending' ? (
        <span className="block aspect-square w-14 flex-none" />
      ) : (
        <TopFigure
          view={category === 'oll' ? orientationView(view, settings.topColor) : view}
          label={copy.detail.startFigure}
          className="w-14 flex-none"
        />
      )}
      {/* 図の読み上げ名と同じ文なので、文字の側は読み上げから外す */}
      <span aria-hidden="true" className="text-label text-muted">
        {copy.detail.startFigure}
      </span>
    </div>
  );
}

type StartFigureProps = {
  text: string;
  // 自作のパターンは図がないのでundefined
  preset: Preset | undefined;
};

// 手順を始める向きの図。その手順を回し始める直前の状態を、上から見た図で出す。
// 図と同じ向きの手順にも出す (手順によって出たり出なかったりすると、見る場所を毎回探すことになる)。
// F2Lは3面の図で、上面図を回す形にならないので出さない
export function StartFigure({ text, preset }: StartFigureProps) {
  const topColor = useDocumentStore((state) => state.document.settings.topColor);
  const frontColor = useDocumentStore((state) => state.document.settings.frontColor);
  if (preset === undefined || preset.category === 'f2l') {
    return null;
  }
  return (
    <StartViewFigure
      text={text}
      patternId={preset.id}
      category={preset.category}
      figure={preset.view}
      settings={{ topColor, frontColor }}
    />
  );
}
