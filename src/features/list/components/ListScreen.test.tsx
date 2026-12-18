import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useToastStore } from '@/components/toast/toast-store';
import { copy } from '@/copy';
import { createEmptyDocument } from '@/data/document';
import { HOME_SCREEN_BANNER, useDocumentStore } from '@/data/store';
import type { WideStyle } from '@/lib/alg/format';

import { ListScreen } from './ListScreen';

beforeEach(() => {
  useDocumentStore.setState({ document: createEmptyDocument() });
  useToastStore.getState().dismiss();
});

afterEach(cleanup);

function withCustomCategory(mainAlg = "R U R' U R U2 R'", wideStyle: WideStyle = 'r') {
  const document = createEmptyDocument();
  document.categories = [{ id: 'c1', name: 'COLL' }];
  document.settings.tabOrder = ['pll', 'c1'];
  document.settings.wideStyle = wideStyle;
  document.patterns = [{ id: 'p1', categoryId: 'c1', name: 'Sune', createdAt: '', updatedAt: '' }];
  document.registrations = [
    {
      patternId: 'p1',
      recognition: '',
      mainAlg: { text: mainAlg, mnemonic: '', fingering: '' },
      altAlgs: [],
      createdAt: '',
      updatedAt: '',
    },
  ];
  useDocumentStore.setState({ document });
}

function withTwoCustomPatterns() {
  const document = createEmptyDocument();
  document.categories = [{ id: 'c1', name: 'COLL' }];
  document.settings.tabOrder = ['pll', 'c1'];
  document.patterns = [
    { id: 'p1', categoryId: 'c1', name: 'Sune', createdAt: '', updatedAt: '' },
    { id: 'p2', categoryId: 'c1', name: 'Anti-Sune', createdAt: '', updatedAt: '' },
  ];
  useDocumentStore.setState({ document });
}

describe('ListScreen', () => {
  it('PLL 21 種のタイルを描く', () => {
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: copy.list.title })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /未登録$/ })).toHaveLength(21);
  });

  it('タブは選んだカテゴリの一覧を指す', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('tab', { name: copy.list.categories.oll }));
    expect(screen.getByRole('tabpanel', { name: copy.list.categories.oll })).toBeInTheDocument();
  });

  it('OLL のタブには 57 種のタイルが 15 の形の見出しで並ぶ', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('tab', { name: copy.list.categories.oll }));
    expect(screen.getAllByRole('link', { name: /未登録$/ })).toHaveLength(57);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(15);
    expect(screen.getByText(copy.list.registeredCount(0, 57))).toBeInTheDocument();
  });

  it('F2L のタブには 41 種の 3 面の図が 6 の群で並び、見出しは「白」で書かれる', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('tab', { name: copy.list.categories.f2l }));
    expect(screen.getAllByRole('link', { name: /未登録$/ })).toHaveLength(41);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(6);
    expect(screen.getByRole('heading', { level: 2, name: /両方上面・白が上/ })).toBeInTheDocument();
    expect(screen.getByText(copy.list.registeredCount(0, 41))).toBeInTheDocument();
  });

  it('OLL のタイルの見出しは番号だけで、読み上げ名にはカテゴリが付く', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('tab', { name: copy.list.categories.oll }));
    const tile = screen.getByRole('link', { name: copy.a11y.tile(copy.list.categories.oll, '21', false) });
    expect(tile).toHaveAttribute('href', '/p/oll-21');
    expect(tile).toHaveTextContent(/^21$/);
    expect(within(tile).getByRole('img', { name: '21' })).toBeInTheDocument();
  });

  it('登録したPLLの図は、メイン手順の始まりの色の組で描く (Uaの奥の3連が青から橙になる)', async () => {
    useDocumentStore.getState().saveRegistration('pll-ua', {
      recognition: '',
      mainAlg: { text: "M2 U M U2 M' U M2 U", mnemonic: '', fingering: '' },
      altAlgs: [],
    });
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    const figure = screen.getByRole('img', { name: 'Ua' });
    // 図のステッカーは上面9、後ろ3の順に並ぶ
    const backFills = () => [...figure.querySelectorAll('rect')].slice(9, 12).map((rect) => rect.style.fill);
    await waitFor(() => {
      expect(backFills()).toEqual(['var(--sticker-orange)', 'var(--sticker-orange)', 'var(--sticker-orange)']);
    });
  });

  it('一覧の図には入れ替えの矢印を描かない', () => {
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    const tile = screen.getByRole('link', { name: copy.a11y.tile(copy.list.categories.pll, 'Ua', false) });
    expect(within(tile).getByRole('img', { name: 'Ua' }).querySelector('path')).toBeNull();
  });

  it('右上のボタンでリスト表示に切り替わり、登録済みの行にだけ手順が出る', async () => {
    const user = userEvent.setup();
    useDocumentStore.getState().addRegistration('pll-ua', { text: "M2 U M U2 M' U M2", mnemonic: '', fingering: '' });
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: copy.a11y.switchToList }));
    expect(useDocumentStore.getState().document.settings.listView).toBe('list');
    const row = screen.getByRole('link', {
      name: copy.a11y.tile(copy.list.categories.pll, 'Ua', true, "M2 U M U2 M' U M2"),
    });
    expect(within(row).getByText('U2')).toBeInTheDocument();
    const unregistered = screen.getByRole('link', { name: copy.a11y.tile(copy.list.categories.pll, 'Ub', false) });
    expect(within(unregistered).queryByText('U2')).not.toBeInTheDocument();
  });

  it('グリッドのタイルの読み上げ名には手順を入れない', () => {
    useDocumentStore.getState().addRegistration('pll-ua', { text: "M2 U M U2 M' U M2", mnemonic: '', fingering: '' });
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    const tile = screen.getByRole('link', { name: copy.a11y.tile(copy.list.categories.pll, 'Ua', true) });
    expect(tile).toHaveTextContent(/^Ua$/);
  });

  it('リスト表示でもう一度押すとグリッドに戻る', async () => {
    const user = userEvent.setup();
    useDocumentStore.getState().setListView('list');
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: copy.a11y.switchToGrid }));
    expect(useDocumentStore.getState().document.settings.listView).toBe('grid');
    expect(screen.getByRole('button', { name: copy.a11y.switchToList })).toBeInTheDocument();
  });

  it('登録済みでも手順が空の行は「手順なし」と出す', () => {
    useDocumentStore.getState().saveRegistration('pll-ua', {
      recognition: '前に3連',
      mainAlg: { text: '', mnemonic: '', fingering: '' },
      altAlgs: [],
    });
    useDocumentStore.getState().setListView('list');
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    const row = screen.getByRole('link', { name: copy.a11y.tile(copy.list.categories.pll, 'Ua', true) });
    expect(within(row).getByText(copy.list.noAlg)).toBeInTheDocument();
  });

  it('利用者のカテゴリのリスト表示は名前と手順の行で、追加の行が末尾にある', async () => {
    const user = userEvent.setup();
    withCustomCategory();
    useDocumentStore.getState().setListView('list');
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('tab', { name: 'COLL' }));
    const row = screen.getByRole('link', { name: copy.a11y.customTile('Sune', "R U R' U R U2 R'") });
    expect(within(row).getByText('U2')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: copy.list.addPattern })).toBeInTheDocument();
  });

  it('ピン留めしたパターンは先頭の「ピン留め」の見出しの下に並び、元の群からは消える', () => {
    useDocumentStore.getState().togglePin('pll-h');
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    const headings = screen.getAllByRole('heading', { level: 2 });
    expect(headings[0]).toHaveTextContent(copy.list.pinned);
    expect(headings[0]).toHaveTextContent('1');
    expect(screen.getAllByRole('link', { name: copy.a11y.tile(copy.list.categories.pll, 'H', false) })).toHaveLength(1);
  });

  it('自作のカテゴリはピン留めがあるときだけ「ピン留め」と「その他」に分かれ、追加の行は末尾', async () => {
    const user = userEvent.setup();
    withCustomCategory();
    useDocumentStore.getState().togglePin('p1');
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('tab', { name: 'COLL' }));
    expect(screen.getByRole('heading', { level: 2, name: new RegExp(copy.list.pinned) })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: new RegExp(copy.list.others) })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: copy.list.addPattern })).toBeInTheDocument();
  });

  it('自作のカテゴリでピン留めと残りが両方あれば両方の見出しが出て、追加の行は「その他」の末尾', async () => {
    const user = userEvent.setup();
    withTwoCustomPatterns();
    useDocumentStore.getState().togglePin('p1');
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('tab', { name: 'COLL' }));
    const headings = screen.getAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual([`${copy.list.pinned}1`, `${copy.list.others}1`]);
    const others = headings[1]?.closest('section');
    if (!(others instanceof HTMLElement)) {
      throw new Error('others section not found');
    }
    expect(within(others).getByRole('link', { name: 'Anti-Sune' })).toBeInTheDocument();
    expect(within(others).getByRole('link', { name: copy.list.addPattern })).toBeInTheDocument();
  });

  it('登録が 0 件のタブには案内が出る', () => {
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    expect(screen.getByRole('region', { name: copy.a11y.firstRun })).toHaveTextContent(copy.list.emptyTitle);
  });

  it('1 件でも登録があれば案内は出ない', () => {
    useDocumentStore.getState().addRegistration('pll-ua', { text: "M2 U M U2 M' U M2", mnemonic: '', fingering: '' });
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('region', { name: copy.a11y.firstRun })).not.toBeInTheDocument();
  });

  it('案内を閉じるとそのタブだけ消え、他のタブでは出る', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: copy.list.dismissBanner }));
    expect(screen.queryByRole('region', { name: copy.a11y.firstRun })).not.toBeInTheDocument();
    expect(useDocumentStore.getState().document.settings.dismissedBanners).toEqual(['pll']);
    await user.click(screen.getByRole('tab', { name: copy.list.categories.oll }));
    expect(screen.getByRole('region', { name: copy.a11y.firstRun })).toBeInTheDocument();
  });

  it('基本手順を一括登録すると、そのタブの全件が登録され、トーストの元に戻すで戻る', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: copy.list.registerAll }));
    expect(useDocumentStore.getState().document.registrations).toHaveLength(21);
    expect(screen.getByText(copy.list.registeredCount(21, 21))).toBeInTheDocument();
    expect(useToastStore.getState().toast?.text).toBe(copy.list.registeredAll(21));
    useToastStore.getState().toast?.action?.run();
    expect(useDocumentStore.getState().document.registrations).toHaveLength(0);
  });

  it('自作のタイルの手順は2層回しの表記の設定で出る', async () => {
    const user = userEvent.setup();
    withCustomCategory("r U R'", 'Rw');
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('tab', { name: 'COLL' }));
    expect(screen.getByText("Rw U R'")).toBeInTheDocument();
  });

  it('利用者のカテゴリのタブには自作のタイルと追加のタイルが並ぶ', async () => {
    const user = userEvent.setup();
    withCustomCategory();
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('tab', { name: 'COLL' }));
    expect(screen.getByRole('link', { name: copy.a11y.customTile('Sune', "R U R' U R U2 R'") })).toHaveAttribute(
      'href',
      '/p/p1',
    );
    expect(screen.getByText("R U R' U R U2 R'")).toBeInTheDocument();
    expect(screen.getByRole('link', { name: copy.list.addPattern })).toHaveAttribute('href', '/p/new?category=c1');
    expect(screen.queryByText(/登録済み/)).not.toBeInTheDocument();
  });
});

describe('ホーム画面の案内', () => {
  const IPHONE =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('iPhone のブラウザで登録があると案内が出て、閉じると設定に残って消える', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
    useDocumentStore.getState().registerStandardAlgs('pll');
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    const banner = screen.getByRole('region', { name: copy.a11y.homeScreenHint });
    expect(within(banner).getByText(copy.list.homeScreenTitle)).toBeInTheDocument();
    await user.click(within(banner).getByRole('button', { name: copy.list.dismissBanner }));
    expect(useDocumentStore.getState().document.settings.dismissedBanners).toContain(HOME_SCREEN_BANNER);
    expect(screen.queryByRole('region', { name: copy.a11y.homeScreenHint })).toBeNull();
  });

  it('登録が 1 件もないうちは、iPhone でも案内を出さない (初回の案内と重ねない)', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('region', { name: copy.a11y.homeScreenHint })).toBeNull();
    expect(screen.getByRole('region', { name: copy.a11y.firstRun })).toBeInTheDocument();
  });

  it('iPhone 以外では案内を出さない', () => {
    useDocumentStore.getState().registerStandardAlgs('pll');
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('region', { name: copy.a11y.homeScreenHint })).toBeNull();
  });
});

describe('タブのスワイプ', () => {
  const TOUCH = { pointerId: 1, pointerType: 'touch', isPrimary: true };

  const renderList = () => {
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    return screen.getByRole('tabpanel');
  };

  it('中身を左に流すと右隣のタブに移り、先頭に戻る', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo');
    const panel = renderList();
    fireEvent.pointerDown(panel, { ...TOUCH, clientX: 200, clientY: 100 });
    fireEvent.pointerUp(panel, { ...TOUCH, clientX: 100, clientY: 110 });
    expect(screen.getByRole('tabpanel', { name: copy.list.categories.oll })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: copy.list.categories.oll })).toHaveAttribute('aria-selected', 'true');
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockRestore();
  });

  it('2本目の指が先に離れても、1本目の指のスワイプは成立する', () => {
    const panel = renderList();
    const second = { pointerId: 2, pointerType: 'touch', isPrimary: false };
    fireEvent.pointerDown(panel, { ...TOUCH, clientX: 200, clientY: 100 });
    fireEvent.pointerDown(panel, { ...second, clientX: 220, clientY: 140 });
    fireEvent.pointerUp(panel, { ...second, clientX: 220, clientY: 140 });
    fireEvent.pointerUp(panel, { ...TOUCH, clientX: 100, clientY: 100 });
    expect(screen.getByRole('tabpanel', { name: copy.list.categories.oll })).toBeInTheDocument();
  });

  it('先頭のタブで右に流しても変わらない', () => {
    const panel = renderList();
    fireEvent.pointerDown(panel, { ...TOUCH, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(panel, { ...TOUCH, clientX: 200, clientY: 100 });
    expect(screen.getByRole('tabpanel', { name: copy.list.categories.pll })).toBeInTheDocument();
  });

  it('縦に流したスクロールでは切り替わらない', () => {
    const panel = renderList();
    fireEvent.pointerDown(panel, { ...TOUCH, clientX: 200, clientY: 100 });
    fireEvent.pointerUp(panel, { ...TOUCH, clientX: 140, clientY: 300 });
    expect(screen.getByRole('tabpanel', { name: copy.list.categories.pll })).toBeInTheDocument();
  });

  it('ブラウザがポインタを取り上げたら切り替わらない', () => {
    const panel = renderList();
    fireEvent.pointerDown(panel, { ...TOUCH, clientX: 200, clientY: 100 });
    fireEvent.pointerCancel(panel, { ...TOUCH, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(panel, { ...TOUCH, clientX: 100, clientY: 100 });
    expect(screen.getByRole('tabpanel', { name: copy.list.categories.pll })).toBeInTheDocument();
  });

  it('マウスのドラッグでは切り替わらない', () => {
    const panel = renderList();
    const mouse = { ...TOUCH, pointerType: 'mouse' };
    fireEvent.pointerDown(panel, { ...mouse, clientX: 200, clientY: 100 });
    fireEvent.pointerUp(panel, { ...mouse, clientX: 100, clientY: 100 });
    expect(screen.getByRole('tabpanel', { name: copy.list.categories.pll })).toBeInTheDocument();
  });
});

describe('タブの切り替えの向き', () => {
  const renderList = () => {
    render(
      <MemoryRouter>
        <ListScreen />
      </MemoryRouter>,
    );
    return screen.getByRole('tabpanel');
  };

  it('起動時の中身は動かさない', () => {
    const panel = renderList();
    expect(panel.querySelector('[class*="animate-slide-in"]')).toBeNull();
  });

  it('右のタブへ進むと中身は右から入る', async () => {
    const user = userEvent.setup();
    const panel = renderList();
    await user.click(screen.getByRole('tab', { name: copy.list.categories.oll }));
    expect(panel.querySelector('.animate-slide-in-forward')).not.toBeNull();
  });

  it('左のタブへ戻ると中身は左から入る', async () => {
    const user = userEvent.setup();
    const panel = renderList();
    await user.click(screen.getByRole('tab', { name: copy.list.categories.oll }));
    await user.click(screen.getByRole('tab', { name: copy.list.categories.pll }));
    expect(panel.querySelector('.animate-slide-in-backward')).not.toBeNull();
  });
});
