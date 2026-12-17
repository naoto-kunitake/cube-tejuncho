import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as TwistyExports from '@/components/player/twisty';
import { copy } from '@/copy';
import { type AlgEntry, createEmptyDocument } from '@/data/document';
import { useDocumentStore } from '@/data/store';
import * as StartView from '@/lib/cube/start-view';
import * as StepViews from '@/lib/cube/step-views';

import { DetailScreen } from './DetailScreen';

vi.mock('@/components/player/twisty', async (importOriginal) => {
  const original = await importOriginal<typeof TwistyExports>();
  return { ...original, loadTwisty: vi.fn(() => new Promise(() => undefined)) };
});

// 失敗の筋書きだけ差し替えられるように、本物を包んでおく
vi.mock('@/lib/cube/step-views', async (importOriginal) => {
  const original = await importOriginal<typeof StepViews>();
  return { ...original, stepViewsOf: vi.fn(original.stepViewsOf) };
});

vi.mock('@/lib/cube/start-view', async (importOriginal) => {
  const original = await importOriginal<typeof StartView>();
  return { ...original, startViewOf: vi.fn(original.startViewOf) };
});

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

function alg(text: string): AlgEntry {
  return { text, mnemonic: '', fingering: '' };
}

// 1手ごとの図は読み上げから外してあるので、役割では引けない。図の並びの1マスを数える
function stepFigureCells(container: HTMLElement): Element[] {
  return [...container.querySelectorAll('ol[aria-hidden="true"] > li')];
}

// 状態の計算が終わって、全部のマスに図が入るまで待つ
async function drawnStepFigureCells(container: HTMLElement): Promise<Element[]> {
  await waitFor(() => {
    const cells = stepFigureCells(container);
    expect(cells.length > 0 && cells.every((cell) => cell.querySelector('polygon') !== null)).toBe(true);
  });
  return stepFigureCells(container);
}

function registerMainAlg(text: string, altAlgs: AlgEntry[] = []) {
  useDocumentStore.getState().saveRegistration('pll-ua', { recognition: '', mainAlg: alg(text), altAlgs });
}

// 1マス目の図のステッカー (矢じりも多角形なので、ステッカーの27枚だけを取る)
function firstStickers(cells: Element[]): SVGPolygonElement[] {
  const [first] = cells;
  if (first === undefined) {
    throw new Error('no step figure');
  }
  return [...first.querySelectorAll('polygon')].slice(0, 27);
}

describe('DetailScreen', () => {
  it('判断の文章には読み上げ用の見出しが付く', () => {
    useDocumentStore.getState().saveRegistration('pll-ua', {
      recognition: '前に3連',
      mainAlg: { text: "M2 U M U2 M' U M2", mnemonic: '', fingering: '' },
      altAlgs: [],
    });
    renderDetail('/p/pll-ua');
    expect(screen.getByRole('heading', { name: copy.a11y.recognition })).toBeInTheDocument();
  });

  it('揃わない手順のカードだけに知らせが出る', async () => {
    useDocumentStore.getState().saveRegistration('pll-ua', {
      recognition: '',
      mainAlg: { text: "M2 U M U2 M' U M2", mnemonic: '', fingering: '' },
      altAlgs: [{ text: "R U R' U' R' F R2 U' R' U' R U R' F'", mnemonic: '', fingering: '' }],
    });
    renderDetail('/p/pll-ua');
    await screen.findByText(copy.detail.algMismatch);
    expect(screen.getAllByText(copy.detail.algMismatch)).toHaveLength(1);
  });

  it('自作のメイン手順は2層回しの表記の設定で出る', () => {
    const document = createEmptyDocument();
    document.categories = [{ id: 'c1', name: 'COLL' }];
    document.settings.wideStyle = 'Rw';
    document.patterns = [{ id: 'p1', categoryId: 'c1', name: 'Sune', createdAt: '', updatedAt: '' }];
    document.registrations = [
      {
        patternId: 'p1',
        recognition: '',
        mainAlg: { text: "r U R'", mnemonic: '', fingering: '' },
        altAlgs: [],
        createdAt: '',
        updatedAt: '',
      },
    ];
    useDocumentStore.setState({ document });
    renderDetail('/p/p1');
    expect(screen.getByText("Rw U R'")).toBeInTheDocument();
  });

  it('パターンの名前を見出しに出し、未登録なら基本手順を提案する', () => {
    renderDetail('/p/pll-ua');
    expect(screen.getByRole('heading', { level: 1, name: 'Ua' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy.detail.useThisAlg })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: copy.a11y.editPattern('Ua') })).toHaveAttribute('href', '/p/pll-ua/edit');
  });

  it('登録済みのプリセットは判断とほかの手順を並べる', () => {
    const document = createEmptyDocument();
    document.registrations = [
      {
        patternId: 'pll-ua',
        recognition: '前に3連',
        mainAlg: { text: "M2 U M U2 M' U M2", mnemonic: '', fingering: '' },
        altAlgs: [{ text: "R U' R U R U R U' R' U' R2", mnemonic: '', fingering: '' }],
        createdAt: '',
        updatedAt: '',
      },
    ];
    useDocumentStore.setState({ document });
    renderDetail('/p/pll-ua');
    expect(screen.getByText('前に3連')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: copy.detail.altAlgs })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: copy.detail.play })).toHaveLength(2);
  });

  it('登録済みの手順カードには編集の入口があり、メインとほかの手順で名前が違う', () => {
    const document = createEmptyDocument();
    document.registrations = [
      {
        patternId: 'pll-ua',
        recognition: '前に3連',
        mainAlg: { text: "M2 U M U2 M' U M2", mnemonic: '', fingering: '' },
        altAlgs: [{ text: "R U' R U R U R U' R' U' R2", mnemonic: '', fingering: '' }],
        createdAt: '',
        updatedAt: '',
      },
    ];
    useDocumentStore.setState({ document });
    renderDetail('/p/pll-ua');
    expect(screen.getByRole('link', { name: copy.a11y.editAlg(copy.edit.mainAlg) })).toHaveAttribute(
      'href',
      '/p/pll-ua/edit',
    );
    expect(screen.getByRole('link', { name: copy.a11y.editAlg(copy.edit.altAlg(2)) })).toHaveAttribute(
      'href',
      '/p/pll-ua/edit',
    );
  });

  it('登録済みでも判断が空なら空枠を出す', () => {
    const document = createEmptyDocument();
    document.registrations = [
      {
        patternId: 'pll-ua',
        recognition: '',
        mainAlg: { text: "M2 U M U2 M' U M2", mnemonic: '', fingering: '' },
        altAlgs: [],
        createdAt: '',
        updatedAt: '',
      },
    ];
    useDocumentStore.setState({ document });
    renderDetail('/p/pll-ua');
    expect(screen.getByRole('link', { name: copy.detail.writeRecognition })).toHaveAttribute('href', '/p/pll-ua/edit');
    expect(screen.queryByRole('heading', { level: 2, name: copy.detail.altAlgs })).not.toBeInTheDocument();
  });

  it('基本手順の再生を押すとシートが開く', async () => {
    renderDetail('/p/pll-ua');
    await userEvent.click(screen.getByRole('button', { name: copy.detail.play }));
    expect(screen.getByRole('dialog', { name: copy.a11y.playerSheet })).toBeInTheDocument();
  });

  it('PLL の詳細の図には入れ替えの矢印を描く', () => {
    renderDetail('/p/pll-ua');
    expect(screen.getByRole('img', { name: 'Ua' }).querySelectorAll('path').length).toBeGreaterThan(0);
  });

  it('PLL の詳細は全色の図と手がかりの図を2枚並べる', () => {
    renderDetail('/p/pll-ua');
    expect(screen.getByRole('img', { name: 'Ua' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: copy.a11y.cueFigure('Ua') })).toBeInTheDocument();
  });

  it('OLL の図は上面の色のステッカーだけ色があり、他は灰', () => {
    renderDetail('/p/oll-21');
    const stickers = [...screen.getByRole('img', { name: 'OLL 21' }).querySelectorAll('rect')];
    expect(stickers).toHaveLength(21);
    expect(stickers.filter((rect) => rect.style.fill === 'var(--sticker-none)')).toHaveLength(12);
  });

  it('OLL の詳細には手がかりの図を出さない', () => {
    renderDetail('/p/oll-21');
    expect(screen.getByRole('heading', { level: 1, name: 'OLL 21' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'OLL 21' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: copy.a11y.cueFigure('OLL 21') })).not.toBeInTheDocument();
  });

  it('F2L の詳細は 3 面の図 1 枚で、手がかりの図を出さない', () => {
    renderDetail('/p/f2l-1');
    expect(screen.getByRole('heading', { level: 1, name: 'F2L 1' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'F2L 1' }).querySelectorAll('polygon')).toHaveLength(27);
    expect(screen.queryByRole('img', { name: copy.a11y.cueFigure('F2L 1') })).not.toBeInTheDocument();
  });

  it('ピンを押すとピン留めされ、もう一度押すと外れる', async () => {
    renderDetail('/p/pll-ua');
    const pin = screen.getByRole('button', { name: copy.a11y.pin });
    expect(pin).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(pin);
    expect(pin).toHaveAttribute('aria-pressed', 'true');
    expect(useDocumentStore.getState().document.pinned).toEqual(['pll-ua']);
    await userEvent.click(pin);
    expect(useDocumentStore.getState().document.pinned).toEqual([]);
  });

  it('知らない id なら見つからないと出す', () => {
    renderDetail('/p/unknown');
    expect(screen.getByRole('heading', { level: 1, name: copy.detail.notFound })).toBeInTheDocument();
  });

  it('自作パターンは名前とメイン手順を出し、手順がなければ登録の空枠を出す', () => {
    const document = createEmptyDocument();
    document.categories = [{ id: 'c1', name: 'COLL' }];
    document.patterns = [
      { id: 'p1', categoryId: 'c1', name: 'Sune', createdAt: '', updatedAt: '' },
      { id: 'p2', categoryId: 'c1', name: 'Empty', createdAt: '', updatedAt: '' },
    ];
    document.registrations = [
      {
        patternId: 'p1',
        recognition: '',
        mainAlg: { text: "R U R' U R U2 R'", mnemonic: '', fingering: '' },
        altAlgs: [],
        createdAt: '',
        updatedAt: '',
      },
      {
        patternId: 'p2',
        recognition: '判断だけ',
        mainAlg: { text: '', mnemonic: '', fingering: '' },
        altAlgs: [],
        createdAt: '',
        updatedAt: '',
      },
    ];
    useDocumentStore.setState({ document });
    const { unmount } = renderDetail('/p/p1');
    expect(screen.getByRole('heading', { level: 1, name: 'Sune' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: copy.detail.useThisAlg })).not.toBeInTheDocument();
    expect(screen.getAllByText("R U R' U R U2 R'").length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: copy.detail.writeRecognition })).toBeInTheDocument();
    unmount();
    renderDetail('/p/p2');
    expect(screen.getByText('判断だけ')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: copy.detail.writeRecognition })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: copy.detail.registerAlg })).toHaveAttribute('href', '/p/p2/edit');
  });
});

describe('DetailScreen の1手ごとの図', () => {
  it('メイン手順のカードに、手の数だけ図を並べる', async () => {
    registerMainAlg("R U R'");
    const { container } = renderDetail('/p/pll-ua');
    const cells = await drawnStepFigureCells(container);
    expect(cells.map((cell) => cell.textContent)).toEqual(['R', 'U', "R'"]);
  });

  it('各マスに3面のステッカーを描く', async () => {
    registerMainAlg('R');
    const { container } = renderDetail('/p/pll-ua');
    expect(firstStickers(await drawnStepFigureCells(container))).toHaveLength(27);
  });

  it('その手で動かない層のステッカーを薄くする (Rなら27枚のうち12枚)', async () => {
    registerMainAlg('R');
    const { container } = renderDetail('/p/pll-ua');
    const stickers = firstStickers(await drawnStepFigureCells(container));
    expect(stickers.filter((sticker) => sticker.style.fillOpacity !== '')).toHaveLength(12);
  });

  it('動く列に矢印を引く', async () => {
    registerMainAlg('R');
    const { container } = renderDetail('/p/pll-ua');
    const [cell] = await drawnStepFigureCells(container);
    expect(cell?.querySelectorAll('line').length).toBeGreaterThan(0);
  });

  it('上面の色の設定を変えると、図の色も変わる', async () => {
    registerMainAlg('R');
    const { container } = renderDetail('/p/pll-ua');
    const before = firstStickers(await drawnStepFigureCells(container)).map((sticker) => sticker.style.fill);
    act(() => {
      useDocumentStore.getState().updateSettings({ topColor: 'white' });
    });
    await waitFor(async () => {
      const after = firstStickers(await drawnStepFigureCells(container)).map((sticker) => sticker.style.fill);
      expect(after).not.toEqual(before);
    });
  });

  it('ほかの手順のカードには図を出さない', async () => {
    registerMainAlg("R U R'", [alg("L' U' L U")]);
    const { container } = renderDetail('/p/pll-ua');
    expect(await drawnStepFigureCells(container)).toHaveLength(3);
  });

  it('未登録なら基本手順のカードに図を出す', async () => {
    const { container } = renderDetail('/p/pll-ua');
    expect(screen.getByRole('button', { name: copy.detail.useThisAlg })).toBeInTheDocument();
    expect((await drawnStepFigureCells(container)).length).toBeGreaterThan(0);
  });

  it('図の記号は2層回しの表記の設定で出る', async () => {
    const document = createEmptyDocument();
    document.settings.wideStyle = 'Rw';
    useDocumentStore.setState({ document });
    registerMainAlg("r U r'");
    const { container } = renderDetail('/p/pll-ua');
    const cells = await drawnStepFigureCells(container);
    expect(cells.map((cell) => cell.textContent)).toEqual(['Rw', 'U', "Rw'"]);
  });

  it('括弧の塊は、最初と最後の手に括弧を添える', async () => {
    registerMainAlg("F (R U R') F'");
    const { container } = renderDetail('/p/pll-ua');
    const cells = await drawnStepFigureCells(container);
    expect(cells.map((cell) => cell.textContent)).toEqual(['F', '(R', 'U', "R')", "F'"]);
  });

  it('括弧の後ろに回数が付く手順には図を出さない', () => {
    registerMainAlg("(R U R' U')2");
    const { container } = renderDetail('/p/pll-ua');
    expect(stepFigureCells(container)).toHaveLength(0);
  });

  it('読めない手順には図を出さない', () => {
    registerMainAlg('R U Q');
    const { container } = renderDetail('/p/pll-ua');
    expect(stepFigureCells(container)).toHaveLength(0);
  });

  it('設定で切にすると図を出さない', () => {
    const document = createEmptyDocument();
    document.settings.showStepFigures = false;
    useDocumentStore.setState({ document });
    const { container } = renderDetail('/p/pll-ua');
    expect(stepFigureCells(container)).toHaveLength(0);
  });

  it('設定で切にしても、手順の文字と再生は残る', () => {
    const document = createEmptyDocument();
    document.settings.showStepFigures = false;
    useDocumentStore.setState({ document });
    renderDetail('/p/pll-ua');
    expect(screen.getByRole('button', { name: copy.detail.play })).toBeInTheDocument();
  });

  it('図の計算に失敗したら図だけを消し、再生は残す', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(StepViews.stepViewsOf).mockRejectedValueOnce(new Error('broken'));
    registerMainAlg("R U R'");
    const { container } = renderDetail('/p/pll-ua');
    await waitFor(() => {
      expect(stepFigureCells(container)).toHaveLength(0);
    });
    expect(screen.getByRole('button', { name: copy.detail.play })).toBeInTheDocument();
    logged.mockRestore();
  });

  it('自作のパターンのメイン手順にも図を出す', async () => {
    const document = createEmptyDocument();
    document.categories = [{ id: 'c1', name: 'COLL' }];
    document.patterns = [{ id: 'p1', categoryId: 'c1', name: 'Sune', createdAt: '', updatedAt: '' }];
    document.registrations = [
      { patternId: 'p1', recognition: '', mainAlg: alg("R U R' U R U2 R'"), altAlgs: [], createdAt: '', updatedAt: '' },
    ];
    useDocumentStore.setState({ document });
    const { container } = renderDetail('/p/p1');
    expect(await drawnStepFigureCells(container)).toHaveLength(7);
  });
});

describe('DetailScreen の始める向きの図', () => {
  const RB_ALG = "R' U2 R U2 R' F R U R' U' R' F' R2";

  // 図のステッカーは上面9、後ろ3、手前3、左3、右3の順に並ぶ
  const frontStickers = (figure: HTMLElement): SVGRectElement[] => [...figure.querySelectorAll('rect')].slice(12, 15);

  it('登録した手順に、始める向きの図を出す', async () => {
    useDocumentStore.getState().saveRegistration('pll-rb', { recognition: '', mainAlg: alg(RB_ALG), altAlgs: [] });
    renderDetail('/p/pll-rb');
    expect(await screen.findByRole('img', { name: copy.detail.startFigure })).toBeInTheDocument();
  });

  it('始める向きの図は、手順を回し始める向きの図 (Rbは奥のヘッドライトが手前に来る)', async () => {
    useDocumentStore.getState().saveRegistration('pll-rb', { recognition: '', mainAlg: alg(RB_ALG), altAlgs: [] });
    renderDetail('/p/pll-rb');
    const [left, middle, right] = frontStickers(await screen.findByRole('img', { name: copy.detail.startFigure }));
    expect(left?.style.fill).toBe(right?.style.fill);
    expect(middle?.style.fill).not.toBe(left?.style.fill);
  });

  it('始める向きの図の手前の色は、1手ごとの図の1マス目の前面の上段と同じ', async () => {
    useDocumentStore.getState().saveRegistration('pll-rb', { recognition: '', mainAlg: alg(RB_ALG), altAlgs: [] });
    const { container } = renderDetail('/p/pll-rb');
    const front = frontStickers(await screen.findByRole('img', { name: copy.detail.startFigure }));
    // 3面の図のステッカーは上面9、前面9、右面9の順に並ぶ
    const stepFront = firstStickers(await drawnStepFigureCells(container)).slice(9, 12);
    expect(front.map((sticker) => sticker.style.fill)).toEqual(stepFront.map((sticker) => sticker.style.fill));
  });

  it('白上の設定でも、始める向きの図の手前の色は、1手ごとの図の1マス目の前面の上段と同じ', async () => {
    useDocumentStore.getState().updateSettings({ topColor: 'white' });
    useDocumentStore.getState().saveRegistration('pll-rb', { recognition: '', mainAlg: alg(RB_ALG), altAlgs: [] });
    const { container } = renderDetail('/p/pll-rb');
    const front = frontStickers(await screen.findByRole('img', { name: copy.detail.startFigure }));
    const stepFront = firstStickers(await drawnStepFigureCells(container)).slice(9, 12);
    expect(front.map((sticker) => sticker.style.fill)).toEqual(stepFront.map((sticker) => sticker.style.fill));
  });

  it('図と同じ向きから始める手順にも出す (メイン手順とほかの手順の両方)', async () => {
    registerMainAlg("M2 U M U2 M' U M2", [alg("R2 U' S' U2 S U' R2")]);
    renderDetail('/p/pll-ua');
    await waitFor(() => {
      expect(screen.getAllByRole('img', { name: copy.detail.startFigure })).toHaveLength(2);
    });
  });

  it('パターンを揃えない手順には出さない', async () => {
    registerMainAlg("R U R' U'");
    renderDetail('/p/pll-ua');
    // 計算中は文字だけ出ているので、消えるのを待てば計算の完了を待つことになる
    await waitFor(() => {
      expect(screen.queryByText(copy.detail.startFigure)).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('img', { name: copy.detail.startFigure })).not.toBeInTheDocument();
  });

  it('向きの計算に失敗したら、枠と文字を残さない', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(StartView.startViewOf).mockRejectedValueOnce(new Error('boom'));
    registerMainAlg("M2 U M U2 M' U M2");
    renderDetail('/p/pll-ua');
    await waitFor(() => {
      expect(screen.queryByText(copy.detail.startFigure)).not.toBeInTheDocument();
    });
    consoleError.mockRestore();
  });

  it('自作のパターンには出さない', () => {
    const document = createEmptyDocument();
    document.categories = [{ id: 'c1', name: 'COLL' }];
    document.patterns = [{ id: 'p1', categoryId: 'c1', name: 'Sune', createdAt: '', updatedAt: '' }];
    document.registrations = [
      { patternId: 'p1', recognition: '', mainAlg: alg("R U R' U R U2 R'"), altAlgs: [], createdAt: '', updatedAt: '' },
    ];
    useDocumentStore.setState({ document });
    renderDetail('/p/p1');
    expect(screen.queryByText(copy.detail.startFigure)).not.toBeInTheDocument();
  });

  it('未登録なら基本手順のカードに出す', async () => {
    renderDetail('/p/pll-rb');
    expect(await screen.findByRole('img', { name: copy.detail.startFigure })).toBeInTheDocument();
  });

  it('OLLの始める向きの図は、上面の色のステッカーだけ色がある', async () => {
    useDocumentStore
      .getState()
      .saveRegistration('oll-27', { recognition: '', mainAlg: alg("y R U R' U R U2 R'"), altAlgs: [] });
    renderDetail('/p/oll-27');
    const figure = await screen.findByRole('img', { name: copy.detail.startFigure });
    const stickers = [...figure.querySelectorAll('rect')];
    expect(stickers.filter((rect) => rect.style.fill !== 'var(--sticker-none)')).toHaveLength(9);
  });
});
