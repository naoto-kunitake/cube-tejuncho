import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';

import { copy } from '@/copy';
import { createEmptyDocument } from '@/data/document';
import { useDocumentStore } from '@/data/store';

import { DetailScreen } from './DetailScreen';

function renderDetail(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/p/:id" element={<DetailScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useDocumentStore.setState({ document: createEmptyDocument() });
});

function registerMainAlg(text: string) {
  useDocumentStore
    .getState()
    .saveRegistration('pll-ua', { recognition: '', mainAlg: { text, mnemonic: '', fingering: '' }, altAlgs: [] });
}

describe('DetailScreen のパターンの図の色', () => {
  // Uaの基本手順の最後に、上面の調整を足した手順
  const UA_WITH_ADJUST = "M2 U M U2 M' U M2 U";

  // 図のステッカーは上面9、後ろ3、手前3、左3、右3の順に並ぶ。1色に揃った側面 (3連) の色を返す
  const barColorOf = (figure: HTMLElement): string | undefined => {
    const fills = [...figure.querySelectorAll('rect')].map((rect) => rect.style.fill);
    const sides = [fills.slice(9, 12), fills.slice(12, 15), fills.slice(15, 18), fills.slice(18, 21)];
    return sides.find((side) => new Set(side).size === 1)?.[0];
  };

  it('未登録なら、プリセットの色で描く (Uaの3連は青)', () => {
    renderDetail('/p/pll-ua');
    expect(barColorOf(screen.getByRole('img', { name: 'Ua' }))).toBe('var(--sticker-blue)');
  });

  it('基本手順と同じ手順を登録しても、プリセットの色で描く', async () => {
    registerMainAlg("M2 U M U2 M' U M2");
    renderDetail('/p/pll-ua');
    // 始める向きの図が出るのを待てば、手順の計算の完了を待つことになる
    await screen.findByRole('img', { name: copy.detail.startFigure });
    expect(barColorOf(screen.getByRole('img', { name: 'Ua' }))).toBe('var(--sticker-blue)');
  });

  it('メイン手順の始まりの色の組がプリセットと違うとき、パターンの図を始める向きの図と同じ色の組で描く', async () => {
    registerMainAlg(UA_WITH_ADJUST);
    renderDetail('/p/pll-ua');
    const startBar = barColorOf(await screen.findByRole('img', { name: copy.detail.startFigure }));
    await waitFor(() => {
      expect(barColorOf(screen.getByRole('img', { name: 'Ua' }))).toBe(startBar);
    });
    expect(startBar).not.toBe('var(--sticker-blue)');
  });

  it.each([
    ['white', 'green'],
    ['white', 'red'],
    ['yellow', 'blue'],
  ] as const)(
    '上面を%s、前面を%sにしても、パターンの図を始める向きの図と同じ色の組で描く',
    async (topColor, frontColor) => {
      useDocumentStore.getState().updateSettings({ topColor, frontColor });
      registerMainAlg(UA_WITH_ADJUST);
      renderDetail('/p/pll-ua');
      const startBar = barColorOf(await screen.findByRole('img', { name: copy.detail.startFigure }));
      expect(startBar).toBeDefined();
      await waitFor(() => {
        expect(barColorOf(screen.getByRole('img', { name: 'Ua' }))).toBe(startBar);
      });
    },
  );

  it('判断の手がかりの図も、同じ色の組で描く', async () => {
    registerMainAlg(UA_WITH_ADJUST);
    renderDetail('/p/pll-ua');
    const startBar = barColorOf(await screen.findByRole('img', { name: copy.detail.startFigure }));
    await waitFor(() => {
      expect(barColorOf(screen.getByRole('img', { name: copy.a11y.cueFigure('Ua') }))).toBe(startBar);
    });
  });

  it('パターンを揃えない手順なら、プリセットの色のまま', async () => {
    registerMainAlg("R U R' U'");
    renderDetail('/p/pll-ua');
    // 始める向きの図の文字が消えるのを待てば、手順の計算の完了を待つことになる
    await waitFor(() => {
      expect(screen.queryByText(copy.detail.startFigure)).not.toBeInTheDocument();
    });
    expect(barColorOf(screen.getByRole('img', { name: 'Ua' }))).toBe('var(--sticker-blue)');
  });
});
