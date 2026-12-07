"use client";

import { useEffect, useId, useRef } from "react";
import {
  ShoppingCart,
  X,
  Plus,
  Minus,
  Trash2,
  Loader2,
  Lock,
  AlertTriangle,
} from "lucide-react";
import Image from "next/image";
import { useCart, parsePrice, formatMoney } from "./cart-context";

function busyClass(isBusy: boolean, idleHoverClass: string): string {
  return isBusy ? "cursor-not-allowed opacity-50" : idleHoverClass;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function CartDrawer() {
  const {
    items,
    totalItems,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    clearCart,
    checkoutUrl,
    isLoading,
    isShopifyConnected,
    error,
    clearError,
    subtotalAmount,
    currencyCode,
  } = useCart();

  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const guardBusy = (action: () => void) => () => {
    if (isLoading) return;
    action();
  };

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCart();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!dialogRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [isOpen, closeCart]);

  useEffect(() => {
    if (!isOpen) return;
    const active = document.activeElement;
    if (!active || active === document.body) {
      closeButtonRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen, isLoading, items]);

  if (!isOpen) return null;

  const canCheckout = Boolean(checkoutUrl) && !isLoading && items.length > 0;

  return (
    <div className="fixed inset-0 z-[60]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/60"
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={isLoading}
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l-2 border-ink bg-paper text-ink"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cream/15 bg-ink px-5 py-4 text-cream">
          <div className="flex items-center gap-2.5">
            <h2
              id={titleId}
              className="font-display text-2xl font-extrabold uppercase tracking-wide text-amber"
            >
              Your Cart ({totalItems})
            </h2>
            {isShopifyConnected && (
              <span className="rounded-[2px] border border-amber/40 bg-amber/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber">
                Synced
              </span>
            )}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-cream/20 text-cream transition-colors hover:border-amber hover:text-amber"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Screen-reader status announcements */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {isLoading ? "Updating cart…" : ""}
        </div>

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 border-b border-rust/40 bg-cream px-4 py-3 text-rust"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 flex-shrink-0"
              aria-hidden="true"
            />
            <p className="flex-1 text-xs font-semibold">{error}</p>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss cart message"
              className="rounded-[2px] border border-rust/40 p-0.5 transition-colors hover:bg-rust hover:text-cream"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="relative flex min-h-0 flex-1 flex-col">
          {/* Loading overlay */}
          {isLoading && (
            <div
              className="absolute inset-0 z-10 flex items-center justify-center bg-paper/85"
              aria-hidden="true"
            >
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-7 w-7 animate-spin text-ink" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Updating cart...
                </span>
              </div>
            </div>
          )}

          {/* Items */}
          <div className="flex-1 overflow-y-auto p-5">
            {items.length === 0 ? (
              <div className="py-14 text-center">
                <ShoppingCart
                  className="mx-auto mb-4 h-12 w-12 text-ink/25"
                  aria-hidden="true"
                />
                <p className="font-display text-xl font-bold uppercase text-ink">
                  Your cart is empty
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Add some 3D printed moped parts to get started.
                </p>
              </div>
            ) : (
              <ul className="space-y-4">
                {items.map((item) => {
                  const itemTotal = parsePrice(item.price) * item.quantity;
                  return (
                    <li
                      key={item.variantId}
                      className="rounded-[2px] border border-ink/25 bg-cream p-4"
                    >
                      <div className="mb-3 flex items-start gap-3">
                        {item.image && (
                          <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-[2px] border border-ink/20 bg-paper">
                            <Image
                              src={item.image}
                              alt=""
                              fill
                              sizes="64px"
                              className="object-contain"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-lg font-bold uppercase leading-tight text-ink">
                            {item.name}
                          </h3>
                          <p className="mt-0.5 font-mono text-xs text-ink-muted">
                            {item.price} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={guardBusy(
                            () => void removeItem(item.variantId),
                          )}
                          aria-disabled={isLoading}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-rust/40 text-rust transition-colors ${busyClass(isLoading, "hover:bg-rust hover:text-cream")}`}
                          aria-label={`Remove ${item.name} from cart`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between border-t border-ink/15 pt-3">
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={guardBusy(
                              () =>
                                void updateQuantity(
                                  item.variantId,
                                  item.quantity - 1,
                                ),
                            )}
                            aria-disabled={isLoading}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-l-[2px] border border-ink bg-ink text-cream transition-colors ${busyClass(isLoading, "hover:bg-amber hover:text-ink")}`}
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span
                            className="inline-flex h-8 w-10 items-center justify-center border-y border-ink bg-cream font-mono text-xs font-bold text-ink"
                            aria-label={`Quantity ${item.quantity}`}
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={guardBusy(
                              () =>
                                void updateQuantity(
                                  item.variantId,
                                  item.quantity + 1,
                                ),
                            )}
                            aria-disabled={isLoading}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-r-[2px] border border-ink bg-ink text-cream transition-colors ${busyClass(isLoading, "hover:bg-amber hover:text-ink")}`}
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <p className="font-mono text-base font-bold text-ink">
                          {formatMoney(itemTotal, currencyCode)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t-2 border-ink bg-cream p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="spec-label text-ink-muted">Subtotal</span>
              <span className="font-mono text-2xl font-bold text-ink">
                {formatMoney(subtotalAmount, currencyCode)}
              </span>
            </div>
            <div className="spec-rule mb-4" aria-hidden="true" />
            {canCheckout && checkoutUrl ? (
              <a href={checkoutUrl} className="btn-amber mb-3 w-full py-3.5">
                <Lock className="h-4 w-4" aria-hidden="true" />
                Checkout on Shopify
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="mb-3 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-[2px] border border-ink/25 bg-putty py-3.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-ink-muted"
              >
                {isLoading ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Processing...
                  </>
                ) : (
                  "Checkout unavailable"
                )}
              </button>
            )}
            <button
              type="button"
              onClick={guardBusy(clearCart)}
              aria-disabled={isLoading}
              className={`w-full py-1.5 font-mono text-xs text-ink-muted underline underline-offset-4 transition-colors ${busyClass(isLoading, "hover:text-rust")}`}
            >
              Clear Cart
            </button>
            {isShopifyConnected && (
              <p className="mt-2 text-center font-mono text-[10px] text-ink-muted">
                Synced with Shopify. Taxes and shipping calculated at checkout.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
