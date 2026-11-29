// "So'z Poygasi" ball hisobi (mijoz ham, server ham shu yerdan foydalanadi).
// Har to'g'ri ochilgan eshik uchun 50 ball; har 5-eshikda (5, 10, 15...) ball 2 baravar.
export const GATE_SCORE = 50;
export const BONUS_EVERY = 5;

// n ta to'g'ri ochilgan eshik uchun jami ball (masofasiz)
export function gatesScore(n: number): number {
  return n * GATE_SCORE + Math.floor(n / BONUS_EVERY) * GATE_SCORE;
}

// Keyingi to'g'ri javob (okCount+1-eshik) bonusli (×2) eshikmi?
export function isBonusGate(okCount: number): boolean {
  return (okCount + 1) % BONUS_EVERY === 0;
}

// Eshiklar bo'yicha hisobga qo'shiladigan ball (XP): har eshik uchun perGate, bonusli eshikda 2 baravar
export function gatesXp(n: number, perGate: number): number {
  return perGate * (n + Math.floor(n / BONUS_EVERY));
}
