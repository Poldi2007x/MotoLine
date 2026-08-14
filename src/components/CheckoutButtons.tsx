"use client";

import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import type { OrderConfig, ShippingInfo } from "@/lib/validation";

interface CheckoutButtonsProps {
  items: OrderConfig[];
  shipping: ShippingInfo;
  onSuccess: (captureId: string | undefined) => void;
  onError: (message: string) => void;
}

const paypalClientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;

export function CheckoutButtons({ items, shipping, onSuccess, onError }: CheckoutButtonsProps) {
  if (!paypalClientId) {
    return (
      <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
        PayPal is not configured yet. Set <code className="font-mono">NEXT_PUBLIC_PAYPAL_CLIENT_ID</code>{" "}
        (and the server-side PayPal variables), see README.
      </div>
    );
  }

  return (
    <PayPalScriptProvider
      options={{
        clientId: paypalClientId,
        currency: "EUR",
        intent: "capture",
        locale: "en_US",
      }}
    >
      <PayPalButtons
        style={{ layout: "vertical", color: "gold", shape: "rect", label: "pay" }}
        createOrder={async () => {
          const res = await fetch("/api/paypal/create-order", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items, shipping }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error ?? "Could not create the order.");
          }
          return data.id as string;
        }}
        onApprove={async (data) => {
          const res = await fetch("/api/paypal/capture-order", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderID: data.orderID, items, shipping }),
          });
          const result = await res.json();
          if (!res.ok) {
            onError(result.error ?? "Could not complete the payment.");
            return;
          }
          onSuccess(result.captureId);
        }}
        onError={(err) => {
          console.error("PayPal error", err);
          onError("Something went wrong during payment. Please try again.");
        }}
        onCancel={() => {
          onError("Payment cancelled.");
        }}
      />
    </PayPalScriptProvider>
  );
}
