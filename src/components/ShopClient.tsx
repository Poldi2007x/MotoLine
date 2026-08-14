"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { PlatePreview } from "@/components/PlatePreview";
import { CheckoutButtons } from "@/components/CheckoutButtons";
import { computeTotalEur, formatEur, MAX_QUANTITY, PLATE_PRICE_EUR, SHIPPING_FEE_EUR } from "@/lib/pricing";
import {
  MAX_LINE_LENGTH,
  sanitizePlateLine,
  validateCart,
  validateOrderConfig,
  validateShipping,
  type OrderConfig,
  type ShippingInfo,
} from "@/lib/validation";

type Step = "configure" | "checkout" | "success";

interface CartItem extends OrderConfig {
  id: string;
}

const EMPTY_SHIPPING: ShippingInfo = {
  fullName: "",
  email: "",
  street: "",
  houseNumber: "",
  zip: "",
  city: "",
  country: "Germany",
};

function createCartItemId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

export function ShopClient() {
  const [topText, setTopText] = useState("");
  const [bottomText, setBottomText] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [step, setStep] = useState<Step>("configure");
  const [shipping, setShipping] = useState<ShippingInfo>(EMPTY_SHIPPING);
  const [formError, setFormError] = useState<string | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [captureId, setCaptureId] = useState<string | undefined>();
  const [orderedItems, setOrderedItems] = useState<CartItem[]>([]);

  const cartTotalQuantity = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const total = useMemo(() => computeTotalEur(cartTotalQuantity), [cartTotalQuantity]);

  function handleAddToCart() {
    const draft = { topText, bottomText, quantity };
    const error = validateOrderConfig(draft);
    if (error) {
      setFormError(error);
      return;
    }
    setCart((prev) => [...prev, { ...draft, id: createCartItemId() }]);
    setTopText("");
    setBottomText("");
    setQuantity(1);
    setFormError(null);
  }

  function handleRemoveFromCart(id: string) {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }

  function handleCartQuantityChange(id: string, delta: number) {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.min(MAX_QUANTITY, Math.max(1, item.quantity + delta)) }
          : item
      )
    );
  }

  function handleContinueToCheckout() {
    const error = validateCart(cart);
    if (error) {
      setFormError(error);
      return;
    }
    setFormError(null);
    setStep("checkout");
  }

  function handleShippingField<K extends keyof ShippingInfo>(key: K, value: string) {
    setShipping((prev) => ({ ...prev, [key]: value }));
  }

  function handleShowPayment() {
    const error = validateShipping(shipping);
    if (error) {
      setFormError(error);
      setShowPayment(false);
      return;
    }
    setFormError(null);
    setShowPayment(true);
  }

  function handleSuccess(id: string | undefined) {
    setCaptureId(id);
    setOrderedItems(cart);
    setCart([]);
    setStep("success");
    setFormError(null);
  }

  function handleReset() {
    setTopText("");
    setBottomText("");
    setQuantity(1);
    setCart([]);
    setShipping(EMPTY_SHIPPING);
    setShowPayment(false);
    setCaptureId(undefined);
    setStep("configure");
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-16 px-4 py-12 sm:px-6 lg:px-8">
      <header className="flex flex-col items-center gap-2 text-center">
        <span className="text-lg font-extrabold tracking-widest text-amber-400 uppercase">
          Moto<span className="text-neutral-100">Line</span>
        </span>
        <span className="rounded-full bg-amber-400/10 px-3 py-1 text-xs font-semibold tracking-wide text-amber-300 uppercase">
          3D-printed in our own workshop
        </span>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Your custom German e-scooter license plate
        </h1>
        <p className="mx-auto max-w-2xl text-neutral-400">
          Design your plate with your own code, see it live in 3D, and order it directly.
          Printed at real size (approx. 52&nbsp;×&nbsp;64&nbsp;mm) and shipped to your door.
        </p>
      </header>

      {step === "configure" && (
        <section className="grid gap-10 lg:grid-cols-2 lg:items-start">
          <div className="order-2 flex flex-col gap-6 lg:order-1">
            <h2 className="text-xl font-semibold">1. Design</h2>

            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-2">
                <span className="text-sm text-neutral-400">Top line (max. 3 characters)</span>
                <input
                  value={topText}
                  onChange={(e) => setTopText(sanitizePlateLine(e.target.value))}
                  maxLength={MAX_LINE_LENGTH}
                  placeholder="123"
                  className="rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-center text-2xl font-bold tracking-widest uppercase focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-sm text-neutral-400">Bottom line (max. 3 characters)</span>
                <input
                  value={bottomText}
                  onChange={(e) => setBottomText(sanitizePlateLine(e.target.value))}
                  maxLength={MAX_LINE_LENGTH}
                  placeholder="ABC"
                  className="rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-center text-2xl font-bold tracking-widest uppercase focus:border-amber-400 focus:outline-none"
                />
              </label>
            </div>

            <p className="text-xs text-neutral-500">
              Tip: enter the code from your existing, valid German insurance plate
              (Versicherungskennzeichen). This plate is a sturdy 3D-printed replacement/holder for a
              plate you already hold and does not replace taking out vehicle insurance.
            </p>

            <label className="flex flex-col gap-2">
              <span className="text-sm text-neutral-400">Quantity of this design</span>
              <div className="flex w-fit items-center gap-3 rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="h-8 w-8 rounded-md text-lg font-semibold text-neutral-300 hover:bg-neutral-800"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="w-8 text-center text-lg font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
                  className="h-8 w-8 rounded-md text-lg font-semibold text-neutral-300 hover:bg-neutral-800"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </label>

            {formError && step === "configure" && <p className="text-sm text-red-400">{formError}</p>}

            <button
              type="button"
              onClick={handleAddToCart}
              className="w-fit rounded-lg border border-amber-400 px-6 py-3 font-semibold text-amber-300 transition hover:bg-amber-400/10"
            >
              Add plate to cart
            </button>

            <CartPanel
              cart={cart}
              onRemove={handleRemoveFromCart}
              onQuantityChange={handleCartQuantityChange}
              total={total}
            />

            <button
              type="button"
              onClick={handleContinueToCheckout}
              disabled={cart.length === 0}
              className="rounded-lg bg-amber-400 px-6 py-3 font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Proceed to checkout
            </button>
          </div>

          <div className="order-1 flex justify-center lg:order-2 lg:sticky lg:top-12">
            <PlatePreview topText={topText} bottomText={bottomText} className="w-56 sm:w-64" />
          </div>
        </section>
      )}

      {step === "checkout" && (
        <section className="grid gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <h2 className="text-xl font-semibold">2. Shipping address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Full name"
                value={shipping.fullName}
                onChange={(v) => handleShippingField("fullName", v)}
                className="sm:col-span-2"
                autoComplete="name"
              />
              <TextField
                label="Email"
                type="email"
                value={shipping.email}
                onChange={(v) => handleShippingField("email", v)}
                className="sm:col-span-2"
                autoComplete="email"
              />
              <TextField
                label="Street"
                value={shipping.street}
                onChange={(v) => handleShippingField("street", v)}
                autoComplete="address-line1"
              />
              <TextField
                label="House number"
                value={shipping.houseNumber}
                onChange={(v) => handleShippingField("houseNumber", v)}
                autoComplete="address-line2"
              />
              <TextField
                label="Postal code"
                value={shipping.zip}
                onChange={(v) => handleShippingField("zip", v)}
                autoComplete="postal-code"
              />
              <TextField
                label="City"
                value={shipping.city}
                onChange={(v) => handleShippingField("city", v)}
                autoComplete="address-level2"
              />
              <TextField
                label="Country"
                value={shipping.country}
                onChange={(v) => handleShippingField("country", v)}
                className="sm:col-span-2"
                autoComplete="country-name"
              />
            </div>

            {formError && <p className="text-sm text-red-400">{formError}</p>}

            {!showPayment ? (
              <button
                type="button"
                onClick={handleShowPayment}
                className="rounded-lg bg-amber-400 px-6 py-3 font-semibold text-neutral-950 transition hover:bg-amber-300"
              >
                Continue to payment
              </button>
            ) : (
              <div className="flex flex-col gap-3">
                <h2 className="text-xl font-semibold">3. Pay</h2>
                <p className="text-sm text-neutral-400">
                  Total: <span className="font-semibold text-neutral-100">{formatEur(total)}</span>
                </p>
                <CheckoutButtons
                  items={cart}
                  shipping={shipping}
                  onSuccess={handleSuccess}
                  onError={(msg) => setFormError(msg)}
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setStep("configure");
                setShowPayment(false);
              }}
              className="w-fit text-sm text-neutral-500 underline hover:text-neutral-300"
            >
              ← Back to design
            </button>
          </div>

          <div className="flex flex-col gap-4">
            <h2 className="text-xl font-semibold">Order summary</h2>
            <CartPanel cart={cart} total={total} readOnly />
          </div>
        </section>
      )}

      {step === "success" && (
        <section className="flex flex-col items-center gap-6 text-center">
          <div className="flex flex-wrap justify-center gap-4">
            {orderedItems.map((item) => (
              <PlatePreview key={item.id} topText={item.topText} bottomText={item.bottomText} className="w-32" />
            ))}
          </div>
          <h2 className="text-2xl font-bold">Thanks for your order! 🎉</h2>
          <p className="max-w-md text-neutral-400">
            Your payment was successful. We&apos;ll print{" "}
            {orderedItems.map((item, i) => (
              <span key={item.id}>
                {i > 0 && ", "}
                &ldquo;{item.topText} / {item.bottomText}&rdquo; ×{item.quantity}
              </span>
            ))}{" "}
            and email you once it ships.
            {captureId && (
              <>
                <br />
                <span className="text-xs text-neutral-600">Reference: {captureId}</span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-neutral-700 px-6 py-3 font-semibold text-neutral-100 hover:bg-neutral-900"
          >
            Order more plates
          </button>
        </section>
      )}

      <footer className="flex flex-col items-center gap-4 border-t border-neutral-900 pt-10 text-center text-xs text-neutral-600">
        <Image
          src="/photos/plate-render.png"
          alt="3D render of the license plate"
          width={160}
          height={196}
          className="opacity-70"
        />
        <p className="max-w-xl">
          Every plate is individually 3D-printed. Real size approx. 52&nbsp;×&nbsp;64&nbsp;mm. This
          product is a visual replacement/holder for an insurance plate (Versicherungskennzeichen) you
          already hold, and is not an official insurance confirmation.
        </p>
      </footer>
    </div>
  );
}

function CartPanel({
  cart,
  total,
  onRemove,
  onQuantityChange,
  readOnly = false,
}: {
  cart: CartItem[];
  total: number;
  onRemove?: (id: string) => void;
  onQuantityChange?: (id: string, delta: number) => void;
  readOnly?: boolean;
}) {
  if (cart.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-800 p-4 text-sm text-neutral-500">
        Your cart is empty. Design a plate above and add it to your cart - you can add several
        different plates to one order.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4">
      <span className="text-sm font-semibold text-neutral-300">Cart ({cart.length})</span>
      <ul className="flex flex-col gap-3">
        {cart.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <PlatePreview topText={item.topText} bottomText={item.bottomText} className="w-10 shrink-0" />
            <div className="flex flex-1 flex-col text-sm">
              <span className="font-semibold text-neutral-100">
                {item.topText} / {item.bottomText}
              </span>
              <span className="text-neutral-500">{formatEur(PLATE_PRICE_EUR * item.quantity)}</span>
            </div>
            {readOnly || !onQuantityChange ? (
              <span className="text-sm text-neutral-400">×{item.quantity}</span>
            ) : (
              <div className="flex items-center gap-2 rounded-md border border-neutral-700 px-1">
                <button
                  type="button"
                  onClick={() => onQuantityChange(item.id, -1)}
                  className="h-6 w-6 text-sm text-neutral-300 hover:text-amber-300"
                  aria-label={`Decrease quantity of ${item.topText} / ${item.bottomText}`}
                >
                  −
                </button>
                <span className="w-4 text-center text-sm">{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => onQuantityChange(item.id, 1)}
                  className="h-6 w-6 text-sm text-neutral-300 hover:text-amber-300"
                  aria-label={`Increase quantity of ${item.topText} / ${item.bottomText}`}
                >
                  +
                </button>
              </div>
            )}
            {!readOnly && onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                className="text-sm text-neutral-500 hover:text-red-400"
                aria-label={`Remove ${item.topText} / ${item.bottomText} from cart`}
              >
                ✕
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1 border-t border-neutral-800 pt-3 text-sm text-neutral-400">
        <div className="flex justify-between">
          <span>Shipping</span>
          <span>{formatEur(SHIPPING_FEE_EUR)}</span>
        </div>
        <div className="flex justify-between text-base font-semibold text-neutral-100">
          <span>Total</span>
          <span>{formatEur(total)}</span>
        </div>
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  className,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  className?: string;
  autoComplete?: string;
}) {
  return (
    <label className={`flex flex-col gap-2 ${className ?? ""}`}>
      <span className="text-sm text-neutral-400">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className="rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 focus:border-amber-400 focus:outline-none"
      />
    </label>
  );
}
