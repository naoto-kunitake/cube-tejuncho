import { describe, expect, it } from 'vitest';

import { type AlgItem, parseAlg } from '@/lib/alg/parse';

import { stepsOf } from './steps';

function itemsOf(text: string): AlgItem[] {
  const parsed = parseAlg(text);
  if (!parsed.ok) {
    throw new Error(`unreadable alg: ${text}`);
  }
  return parsed.value;
}

describe('stepsOf', () => {
  it('手を書かれた順に1つずつ返す', () => {
    const steps = stepsOf(itemsOf("R U R'"));
    expect(steps?.map((step) => step.move.base + step.move.suffix)).toEqual(['R', 'U', "R'"]);
  });

  it('括弧のない手には括弧を添えない', () => {
    expect(stepsOf(itemsOf('R U'))?.every((step) => !step.hasOpen && !step.hasClose)).toBe(true);
  });

  it('括弧の塊は最初の手に開きを添える', () => {
    expect(stepsOf(itemsOf("F (R U R') F'"))?.map((step) => step.hasOpen)).toEqual([false, true, false, false, false]);
  });

  it('括弧の塊は最後の手に閉じを添える', () => {
    expect(stepsOf(itemsOf("F (R U R') F'"))?.map((step) => step.hasClose)).toEqual([false, false, false, true, false]);
  });

  it('1手だけの括弧は、その手に開きと閉じの両方を添える', () => {
    const steps = stepsOf(itemsOf('(R) U'));
    expect(steps?.map((step) => [step.hasOpen, step.hasClose])).toEqual([
      [true, true],
      [false, false],
    ]);
  });

  it('括弧の塊が2つあれば、それぞれの最初の手に開きを添える', () => {
    expect(stepsOf(itemsOf("(R U) (F R')"))?.map((step) => step.hasOpen)).toEqual([true, false, true, false]);
  });

  it('括弧の塊が2つあれば、それぞれの最後の手に閉じを添える', () => {
    expect(stepsOf(itemsOf("(R U) (F R')"))?.map((step) => step.hasClose)).toEqual([false, true, false, true]);
  });

  it('括弧の後ろに回数が付く手順は分けない', () => {
    expect(stepsOf(itemsOf("(R U R' U')2"))).toBeNull();
  });

  it("括弧の後ろに ' が付く手順は分けない", () => {
    expect(stepsOf(itemsOf("(R U R')' U"))).toBeNull();
  });

  it('手がなければ空', () => {
    expect(stepsOf([])).toEqual([]);
  });
});
