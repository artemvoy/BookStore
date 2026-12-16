// Features shown in the demo. Those switched off have no backend yet, so their buttons and badges are
// hidden instead of promising an action that does nothing. Turn one on once its API is ready
// (contracts in docs/backend-api-requests.md).
export const FEATURES = {
  // YOUкоїни: "x2 YOUкоїнів" badges, "буде нараховано" lines and the cabinet balance. No bonus API.
  bonuses: true,
  // Promo code box at checkout. No promo code API.
  promoCodes: true,
  // /gift-cards page and the cabinet section. Needs POST/GET /api/gift-cards.
  giftCards: true,
  // "Електронні книги" in the cabinet. No e-book API.
  ebooks: true,
};
