import { NextRequest, NextResponse } from "next/server";
import { createPayPalOrder } from "@/lib/paypal";
import { computeTotalEur, CURRENCY } from "@/lib/pricing";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";
import { isBodyTooLarge } from "@/lib/requestGuards";
import {
  encodeCartForPayPal,
  normalizeShipping,
  sanitizePlateLine,
  validateCart,
  validateShipping,
  type OrderConfig,
} from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    if (isBodyTooLarge(request)) {
      return NextResponse.json({ error: "Request too large." }, { status: 413 });
    }

    if (isRateLimited(`create-order:${getClientIp(request)}`, 10, 60_000)) {
      return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });
    }

    const body = await request.json();

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items: OrderConfig[] = rawItems.map((item: Record<string, unknown>) => ({
      topText: sanitizePlateLine(String(item?.topText ?? "")),
      bottomText: sanitizePlateLine(String(item?.bottomText ?? "")),
      quantity: Number(item?.quantity),
    }));

    const cartError = validateCart(items);
    if (cartError) {
      return NextResponse.json({ error: cartError }, { status: 400 });
    }

    const shipping = normalizeShipping(body.shipping ?? {});
    const shippingError = validateShipping(shipping);
    if (shippingError) {
      return NextResponse.json({ error: shippingError }, { status: 400 });
    }

    // Amount is computed server-side from validated cart items so a
    // tampered client-supplied price can never reach PayPal.
    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
    const amount = computeTotalEur(totalQuantity);

    const description = items
      .map((item) => `${item.topText}/${item.bottomText} x${item.quantity}`)
      .join(", ");

    const order = await createPayPalOrder({
      amount,
      currency: CURRENCY,
      description: `MotoLine plates: ${description}`,
      referenceId: `${items[0].topText}-${items[0].bottomText}-${Date.now()}`,
      // PayPal echoes this back on the capture response - it's what fulfillment
      // trusts later, not whatever the client sends to capture-order.
      customId: encodeCartForPayPal(items),
    });

    return NextResponse.json({ id: order.id, amount });
  } catch (error) {
    console.error("create-order error", error);
    return NextResponse.json(
      { error: "Could not create the order." },
      { status: 500 }
    );
  }
}
