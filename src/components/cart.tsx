"use client";

import {
  ShoppingCart,
  X,
  Plus,
  Minus,
  Trash2,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { useCart } from "./cart-context";
import Image from "next/image";

function parsePrice(price: string): number {
  const match = /\$?([\d.]+)/.exec(price);
  return match?.[1] ? parseFloat(match[1]) : 0;
}

function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function CartButton() {
  const { itemCount, setIsOpen, isLoading } = useCart();

  return (
    <button
      type="button"
      onClick={() => setIsOpen(true)}
      className="btn-amber fixed right-4 top-20 z-30"
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <ShoppingCart className="h-4 w-4" />
      )}
      <span>Cart ({itemCount})</span>
    </button>
  );
}

export function CartDrawer() {
  const {
    items,
    isOpen,
    setIsOpen,
    removeItem,
    updateQuantity,
    clearCart,
    checkoutUrl,
    isLoading,
    isShopifyCart,
  } = useCart();

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => {
    return sum + parsePrice(item.price) * item.quantity;
  }, 0);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-ink/60"
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Cart"
        className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l-2 border-ink bg-paper text-ink"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cream/15 bg-ink px-5 py-4 text-cream">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-amber">
              Your Cart ({items.length})
            </h2>
            {isShopifyCart && (
              <span className="rounded-[2px] border border-amber/40 bg-amber/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber">
                Synced
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close cart"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-cream/20 text-cream transition-colors hover:border-amber hover:text-amber"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-paper/85">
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
              <ShoppingCart className="mx-auto mb-4 h-12 w-12 text-ink/25" />
              <p className="font-display text-xl font-bold uppercase text-ink">
                Your cart is empty
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Add some 3D printed moped parts to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const itemTotal = parsePrice(item.price) * item.quantity;
                return (
                  <div
                    key={item.variantId}
                    className="rounded-[2px] border border-ink/25 bg-cream p-4"
                  >
                    <div className="mb-3 flex items-start gap-3">
                      {item.image && (
                        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-[2px] border border-ink/20 bg-paper">
                          <Image
                            src={item.image}
                            alt={item.name}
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
                        onClick={() => void removeItem(item.variantId)}
                        disabled={isLoading}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-rust/40 text-rust transition-colors hover:bg-rust hover:text-cream disabled:opacity-50"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between border-t border-ink/15 pt-3">
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() =>
                            void updateQuantity(
                              item.variantId,
                              item.quantity - 1,
                            )
                          }
                          disabled={isLoading}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-l-[2px] border border-ink bg-ink text-cream transition-colors hover:bg-amber hover:text-ink disabled:opacity-50"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="inline-flex h-8 w-10 items-center justify-center border-y border-ink bg-cream font-mono text-xs font-bold text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void updateQuantity(
                              item.variantId,
                              item.quantity + 1,
                            )
                          }
                          disabled={isLoading}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-r-[2px] border border-ink bg-ink text-cream transition-colors hover:bg-amber hover:text-ink disabled:opacity-50"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="font-mono text-base font-bold text-ink">
                        {formatPrice(itemTotal)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t-2 border-ink bg-cream p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="spec-label text-ink-muted">Subtotal</span>
              <span className="font-mono text-2xl font-bold text-ink">
                {formatPrice(subtotal)}
              </span>
            </div>
            <div className="spec-rule mb-4" aria-hidden="true" />
            <a
              href={checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn-amber mb-3 w-full py-3.5 ${
                isLoading || checkoutUrl === "#"
                  ? "pointer-events-none opacity-50"
                  : ""
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  Checkout on Shopify
                  <ExternalLink className="h-4 w-4" />
                </>
              )}
            </a>
            <button
              type="button"
              onClick={() => clearCart()}
              disabled={isLoading}
              className="w-full py-1.5 font-mono text-xs text-ink-muted underline underline-offset-4 transition-colors hover:text-rust disabled:opacity-50"
            >
              Clear Cart
            </button>
            {isShopifyCart && (
              <p className="mt-2 text-center font-mono text-[10px] text-ink-muted">
                Cart synced with Shopify across sessions.
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
