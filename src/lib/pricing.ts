export const CURRENCY = "EUR";
export const PLATE_PRICE_EUR = 9.99;
// DHL "2 kg - Paket" - the cheapest tier that includes tracking + liability cover.
export const SHIPPING_FEE_EUR = 6.19;
export const MAX_QUANTITY = 20;
export const MAX_CART_TOTAL_QUANTITY = 50;
// Discord allows at most 10 embeds per message (1 summary + one per plate design).
export const MAX_CART_ITEMS = 9;

// Shipping is charged once per order, so this takes the combined quantity
// across every cart item, not a single item's quantity.
export function computeTotalEur(totalQuantity: number): number {
  const total = PLATE_PRICE_EUR * totalQuantity + SHIPPING_FEE_EUR;
  return Math.round(total * 100) / 100;
}

export function formatEur(amount: number): string {
  return amount.toLocaleString("en-IE", {
    style: "currency",
    currency: CURRENCY,
  });
}
