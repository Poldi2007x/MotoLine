import { NextRequest, NextResponse } from "next/server";
import { capturePayPalOrder } from "@/lib/paypal";
import { sendDiscordOrderNotification } from "@/lib/discord";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";
import { isBodyTooLarge } from "@/lib/requestGuards";
import { decodeCartFromPayPal, normalizeShipping, sanitizePlateLine } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    if (isBodyTooLarge(request)) {
      return NextResponse.json({ error: "Request too large." }, { status: 413 });
    }

    if (isRateLimited(`capture-order:${getClientIp(request)}`, 10, 60_000)) {
      return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });
    }

    const body = await request.json();
    const orderID = String(body.orderID ?? "");
    if (!orderID) {
      return NextResponse.json({ error: "Missing order ID." }, { status: 400 });
    }

    const shipping = normalizeShipping(body.shipping ?? {});

    // The charged amount was already fixed server-side when the order was
    // created (see create-order); PayPal will not let this capture succeed
    // for anything else, so we only need to confirm the resulting status here.
    const captureData = await capturePayPalOrder(orderID);

    if (captureData.status !== "COMPLETED") {
      return NextResponse.json(
        { error: `Payment not completed (status: ${captureData.status})` },
        { status: 400 }
      );
    }

    const capture = captureData.purchase_units?.[0]?.payments?.captures?.[0];

    // Fulfillment (what gets printed/shipped) comes from PayPal's own
    // custom_id set at create-order time, not from this request's body - a
    // client could otherwise pay for one cheap plate and then claim a much
    // bigger order at capture time and get it printed for free.
    const items = decodeCartFromPayPal(capture?.custom_id);
    if (items.length === 0) {
      console.error("capture-order: could not decode items from PayPal custom_id", capture?.custom_id);
      const rawItems = Array.isArray(body.items) ? body.items : [];
      items.push(
        ...rawItems.map((item: Record<string, unknown>) => ({
          topText: sanitizePlateLine(String(item?.topText ?? "")),
          bottomText: sanitizePlateLine(String(item?.bottomText ?? "")),
          quantity: Number(item?.quantity) || 1,
        }))
      );
    }

    await sendDiscordOrderNotification({
      orderId: orderID,
      captureId: capture?.id,
      items,
      amount: capture?.amount?.value ?? "?",
      currency: capture?.amount?.currency_code ?? "EUR",
      shipping,
    });

    return NextResponse.json({ status: "COMPLETED", captureId: capture?.id });
  } catch (error) {
    console.error("capture-order error", error);
    return NextResponse.json(
      { error: "Could not complete the payment." },
      { status: 500 }
    );
  }
}
