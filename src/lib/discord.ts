import type { ShippingInfo } from "@/lib/validation";
import { renderPlatePng } from "@/lib/plateImage";

// DHL has no public API for pre-filling a recipient address into a shipping-label
// purchase without a registered business shipping account, so this just links to
// their label tool - the address is printed right above it in the same message
// for quick copy/paste. Swap this for a deep link once a DHL Business Customer
// Portal (Geschäftskundenportal) API integration exists.
const DHL_SHIPPING_LABEL_URL = "https://www.dhl.de/de/privatkunden/pakete-versenden/online-frankieren.html";

// Discord allows at most 10 embeds per message: 1 summary + up to 9 plate images.
const MAX_PLATE_EMBEDS = 9;

export interface OrderNotificationItem {
  topText: string;
  bottomText: string;
  quantity: number;
}

export interface OrderNotificationDetails {
  orderId: string;
  captureId?: string;
  items: OrderNotificationItem[];
  amount: string;
  currency: string;
  shipping: ShippingInfo;
}

export async function sendDiscordOrderNotification(details: OrderNotificationDetails) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error(
      "DISCORD_WEBHOOK_URL ist nicht gesetzt - Bestellbenachrichtigung wird übersprungen."
    );
    return;
  }

  const { shipping, items } = details;
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const plateList = items
    .map((item) => `**${item.topText} / ${item.bottomText}** ×${item.quantity}`)
    .join("\n");
  const imageItems = items.slice(0, MAX_PLATE_EMBEDS);

  const summaryEmbed = {
    title: "🛒 Neue Bestellung",
    description: plateList,
    color: 0x22c55e,
    fields: [
      { name: "Gesamtmenge", value: String(totalQuantity), inline: true },
      { name: "Betrag", value: `${details.amount} ${details.currency}`, inline: true },
      { name: "Kunde", value: shipping.fullName || "-", inline: false },
      { name: "E-Mail", value: shipping.email || "-", inline: false },
      {
        name: "Lieferadresse",
        value: `${shipping.street} ${shipping.houseNumber}\n${shipping.zip} ${shipping.city}\n${shipping.country}`,
        inline: false,
      },
      {
        name: "Versand",
        value: `[DHL-Versandmarke kaufen ↗](${DHL_SHIPPING_LABEL_URL})\n(Adresse oben eintragen - DHL erlaubt kein automatisches Vorausfüllen ohne Geschäftskundenvertrag)`,
        inline: false,
      },
      { name: "PayPal Order ID", value: details.orderId, inline: false },
      ...(details.captureId ? [{ name: "Capture ID", value: details.captureId, inline: false }] : []),
    ],
    timestamp: new Date().toISOString(),
  };

  const plateEmbeds = imageItems.map((item, index) => ({
    title: `🔧 Drucken (${index + 1}/${imageItems.length}): ${item.topText} / ${item.bottomText}`,
    description: `Menge: **×${item.quantity}**`,
    color: 0xf59e0b,
    image: { url: `attachment://plate-${index}.png` },
  }));

  const payload = { embeds: [summaryEmbed, ...plateEmbeds] };

  try {
    const form = new FormData();
    form.append("payload_json", JSON.stringify(payload));
    for (const [index, item] of imageItems.entries()) {
      const png = await renderPlatePng(item.topText, item.bottomText);
      form.append(`files[${index}]`, new Blob([new Uint8Array(png)], { type: "image/png" }), `plate-${index}.png`);
    }

    const res = await fetch(webhookUrl, { method: "POST", body: form });
    if (!res.ok) {
      console.error(`Discord-Webhook fehlgeschlagen: ${res.status} ${await res.text()}`);
    }
  } catch (error) {
    console.error("Discord-Webhook Request fehlgeschlagen", error);
  }
}
