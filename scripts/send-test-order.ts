// Sends a realistic-looking order notification to your Discord webhook using
// sample data, so you can check formatting/printing layout without a real
// PayPal purchase. Run with: npm run test:order
//
// This never talks to PayPal - it only calls the same Discord notification
// function real orders use, with made-up sample data.
import { sendDiscordOrderNotification } from "../src/lib/discord";

async function main() {
  if (!process.env.DISCORD_WEBHOOK_URL) {
    console.error("DISCORD_WEBHOOK_URL is not set (check .env.local).");
    process.exit(1);
  }

  await sendDiscordOrderNotification({
    orderId: "TEST-5O190127TN364715T",
    captureId: "TEST-3C679366HH908993F",
    items: [
      { topText: "B7X", bottomText: "M3K", quantity: 2 },
      { topText: "7Q", bottomText: "FF9", quantity: 1 },
      { topText: "412", bottomText: "WZL", quantity: 3 },
    ],
    amount: "65.93",
    currency: "EUR",
    shipping: {
      fullName: "Erika Musterfrau (TEST)",
      email: "erika@example.com",
      street: "Musterweg",
      houseNumber: "5",
      zip: "10115",
      city: "Berlin",
      country: "Germany",
    },
  });

  console.log("Test notification sent.");
}

main();
