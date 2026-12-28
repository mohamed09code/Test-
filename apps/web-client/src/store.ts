export type Goods = 'parts' | 'electronics' | 'antiques';
export const MARKET: Record<Goods, { cost: number; price: number; risk: number }> = {
  parts: { cost: 400, price: 600, risk: 1 },
  electronics: { cost: 900, price: 1500, risk: 2 },
  antiques: { cost: 2500, price: 4800, risk: 3 },
};
export const state = { cash: 5000, heat: 0, stamina: 100, mode: 'story', outfit: 'casual', hair: 'short', owned: ['casual'], stash: { parts: 0, electronics: 0, antiques: 0 } };
export const wanted = () => Math.ceil(state.heat / 20); // 0..5 stars
const pay = (cost: number) => state.cash >= cost && ((state.cash -= cost), true);
export const buy = (g: Goods) => pay(MARKET[g].cost) && (state.stash[g]++, true);
export function sell(g: Goods, roll = Math.random()): 'sold' | 'busted' | 'empty' {
  if (!state.stash[g]) return 'empty';
  state.stash[g]--;
  const { price, risk } = MARKET[g];
  const busted = roll < risk * 0.12;
  state.heat = Math.min(100, state.heat + risk * (busted ? 25 : 5));
  if (!busted) state.cash += price;
  return busted ? 'busted' : 'sold';
}
export function wear(outfit: string, cost = 300) {
  if (!state.owned.includes(outfit)) { if (!pay(cost)) return false; state.owned.push(outfit); }
  state.outfit = outfit; return true;
}
export const haircut = (style: string, cost = 150) => pay(cost) && ((state.hair = style), true);
export const tick = (dt: number) => { state.heat = Math.max(0, state.heat - dt); };
export const save = (slot = 1) => { try { localStorage.setItem(`ac-save-${slot}`, JSON.stringify(state)); } catch {} };
export const load = (slot = 1) => { try { Object.assign(state, JSON.parse(localStorage.getItem(`ac-save-${slot}`) ?? '{}')); } catch {} };
