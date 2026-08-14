import { MAX_CART_ITEMS, MAX_CART_TOTAL_QUANTITY, MAX_QUANTITY } from "@/lib/pricing";

export const MAX_LINE_LENGTH = 3;
export const MAX_FIELD_LENGTH = 200;

export function sanitizePlateLine(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, MAX_LINE_LENGTH);
}

export interface ShippingInfo {
  fullName: string;
  email: string;
  street: string;
  houseNumber: string;
  zip: string;
  city: string;
  country: string;
}

export function normalizeShipping(input: Partial<Record<keyof ShippingInfo, unknown>>): ShippingInfo {
  const field = (value: unknown) => String(value ?? "").trim().slice(0, MAX_FIELD_LENGTH);
  return {
    fullName: field(input.fullName),
    email: field(input.email),
    street: field(input.street),
    houseNumber: field(input.houseNumber),
    zip: field(input.zip),
    city: field(input.city),
    country: field(input.country),
  };
}

export function validateShipping(shipping: ShippingInfo): string | null {
  if (shipping.fullName.length < 2) return "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shipping.email)) return "Please enter a valid email address.";
  if (shipping.street.length < 2) return "Please enter a valid street.";
  if (shipping.houseNumber.length < 1) return "Please enter a house number.";
  if (!/^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/.test(shipping.zip)) return "Please enter a valid postal code.";
  if (shipping.city.length < 2) return "Please enter a valid city.";
  if (shipping.country.length < 2) return "Please enter a country.";
  return null;
}

export interface OrderConfig {
  topText: string;
  bottomText: string;
  quantity: number;
}

export function validateOrderConfig(config: OrderConfig): string | null {
  if (config.topText.length < 1 || config.bottomText.length < 1) {
    return "Please enter at least one character on both the top and bottom line.";
  }
  if (config.topText.length > MAX_LINE_LENGTH || config.bottomText.length > MAX_LINE_LENGTH) {
    return "Maximum 3 characters per line.";
  }
  if (!/^[A-Z0-9]+$/.test(config.topText) || !/^[A-Z0-9]+$/.test(config.bottomText)) {
    return "Only letters A-Z and digits 0-9 are allowed.";
  }
  if (!Number.isInteger(config.quantity) || config.quantity < 1 || config.quantity > MAX_QUANTITY) {
    return "Invalid quantity.";
  }
  return null;
}

export function validateCart(items: OrderConfig[]): string | null {
  if (!items.length) {
    return "Your cart is empty.";
  }
  if (items.length > MAX_CART_ITEMS) {
    return `Maximum ${MAX_CART_ITEMS} different plate designs per order.`;
  }
  for (const item of items) {
    const error = validateOrderConfig(item);
    if (error) return error;
  }
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  if (totalQuantity > MAX_CART_TOTAL_QUANTITY) {
    return `Maximum ${MAX_CART_TOTAL_QUANTITY} plates per order.`;
  }
  return null;
}

// PayPal's custom_id (127 chars max) is the one piece of order data PayPal
// stores and echoes back on the capture response untouched by the client, so
// it's used as the source of truth for "what was actually paid for" instead
// of trusting a client-resent items array at capture time. With
// MAX_CART_ITEMS=9, MAX_LINE_LENGTH=3 and MAX_QUANTITY<=20 the encoded string
// is at most ~98 chars, comfortably inside the limit.
export function encodeCartForPayPal(items: OrderConfig[]): string {
  return items.map((item) => `${item.topText}/${item.bottomText}:${item.quantity}`).join(",");
}

export function decodeCartFromPayPal(customId: string | undefined | null): OrderConfig[] {
  if (!customId) return [];
  const items: OrderConfig[] = [];
  for (const part of customId.split(",")) {
    const match = /^([A-Z0-9]{1,3})\/([A-Z0-9]{1,3}):(\d{1,2})$/.exec(part.trim());
    if (!match) continue;
    const [, topText, bottomText, quantityStr] = match;
    const quantity = Number(quantityStr);
    if (quantity < 1 || quantity > MAX_QUANTITY) continue;
    items.push({ topText, bottomText, quantity });
  }
  return items;
}
