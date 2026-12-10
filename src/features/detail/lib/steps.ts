import type { AlgItem, Move } from '@/lib/alg/parse';

// 1手ごとの図の1マス。括弧の塊は最初と最後の手に括弧を添えて、塊の範囲を残す
export type Step = { move: Move; hasOpen: boolean; hasClose: boolean };

// 手順を書かれた順の1手ずつに分ける。
// 括弧の後ろに数字や ' が付く手順は、書かれた手の並びと実際に回す手の並びが合わないので分けない (null)
export function stepsOf(items: readonly AlgItem[]): Step[] | null {
  const steps: Step[] = [];
  for (const item of items) {
    if (item.kind === 'move') {
      steps.push({ move: item, hasOpen: false, hasClose: false });
      continue;
    }
    if (item.suffix !== '') {
      return null;
    }
    const last = item.moves.length - 1;
    item.moves.forEach((move, index) => {
      steps.push({ move, hasOpen: index === 0, hasClose: index === last });
    });
  }
  return steps;
}
