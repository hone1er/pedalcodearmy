"use client";

import { ShoppingCart, Check } from "lucide-react";
import { useState } from "react";
import { getShopifyVariantId } from "@/lib/shopify";
import { useCart } from "./cart-context";

interface ShopifyBuyButtonProps {
  productId: string;
  productName: string;
  price: string;
  image?: string;
}

export function ShopifyBuyButton({
  productId,
  productName,
  price,
  image,
}: ShopifyBuyButtonProps) {
  const [justAdded, setJustAdded] = useState(false);
  const { addItem } = useCart();
  const variantId = getShopifyVariantId(productId);

  if (!variantId) {
    return (
      <button
        type="button"
        disabled
        className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-[2px] border border-ink/25 bg-putty py-3 font-mono text-xs font-bold uppercase tracking-[0.1em] text-ink-muted"
      >
        Coming Soon
      </button>
    );
  }

  const handleAddToCart = () => {
    void addItem({
      variantId,
      productId,
      name: productName,
      price,
      image,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleAddToCart}
      disabled={justAdded}
      className={`flex w-full items-center justify-center gap-2 rounded-[2px] border-2 border-ink py-3 font-mono text-xs font-bold uppercase tracking-[0.1em] transition-colors duration-150 ${
        justAdded
          ? "bg-ink text-amber"
          : "bg-amber text-ink hover:bg-amber-bright active:translate-y-px"
      }`}
    >
      {justAdded ? (
        <>
          <Check className="h-4 w-4" />
          Added to Cart
        </>
      ) : (
        <>
          <ShoppingCart className="h-4 w-4" />
          Add to Cart
        </>
      )}
    </button>
  );
}
