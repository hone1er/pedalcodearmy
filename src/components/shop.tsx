"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Printer,
  BikeIcon as Motorcycle,
  Instagram,
  Package,
  Bell,
  Check,
  RefreshCw,
} from "lucide-react";
import { ShopifyBuyButton } from "@/components/shopify-buy-button";
import {
  ProductImageCarousel,
  type CarouselMedia,
} from "@/components/product-image-carousel";
import {
  SHOPIFY_VARIANT_IDS,
  extractNumericVariantId,
  fetchStorefrontProducts,
  type StorefrontProduct,
  type StorefrontVariant,
} from "@/lib/shopify";
import Image from "next/image";

const CONTACT_EMAIL = "pedalcodearmy@gmail.com";
const CARD_IMAGE_SIZES = "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw";

function mailtoHref(subject: string, body?: string): string {
  const params = [`subject=${encodeURIComponent(subject)}`];
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${CONTACT_EMAIL}?${params.join("&")}`;
}

/** Read an API error message without assuming the response body is JSON. */
async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const text = await response.text();
    try {
      const data = JSON.parse(text) as { error?: unknown };
      if (typeof data.error === "string" && data.error.trim()) {
        return data.error;
      }
    } catch {
      // Not JSON (e.g. an HTML error page) — fall through.
    }
  } catch {
    // Body unreadable — fall through.
  }
  return fallback;
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

function PlaceholderImage({ label }: { label: string }) {
  return (
    <div className="relative flex aspect-square w-full items-center justify-center bg-putty">
      <div className="text-center text-ink-muted">
        <Package className="mx-auto mb-2 h-10 w-10 text-ink/40" aria-hidden="true" />
        <p className="font-mono text-xs font-bold uppercase tracking-wider">{label}</p>
      </div>
    </div>
  );
}

function RetroStripe() {
  return <div className="spec-rule my-12" aria-hidden="true" />;
}

function RetroBadge({
  children,
  color = "orange",
}: {
  children: React.ReactNode;
  color?: "orange" | "gold" | "black";
}) {
  const colors = {
    orange: "border-rust bg-rust text-cream",
    gold: "border-ink bg-amber text-ink",
    black: "border-ink bg-ink text-cream",
  };
  return (
    <span
      className={`inline-block rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] ${colors[color]}`}
    >
      {children}
    </span>
  );
}

function WaitlistButton({
  productName,
  productPrice,
}: {
  productName: string;
  productPrice: string;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [hpCheck, setHpCheck] = useState(""); // honeypot
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");
  const fieldId = useId();
  const nameId = `${fieldId}-name`;
  const emailId = `${fieldId}-email`;
  const hpCheckId = `${fieldId}-hp-check`;
  const errorId = `${fieldId}-error`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: productName,
          customerName: name,
          customerEmail: email,
          quantity: 1,
          estimatedPrice: productPrice,
          isCustom: false,
          hpCheck,
        }),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Failed to join waitlist"));
      }

      setIsSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    // Reset form after the close animation
    setTimeout(() => {
      setEmail("");
      setName("");
      setHpCheck("");
      setIsSuccess(false);
      setError("");
    }, 300);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="btn-ink w-full py-3"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        Get Notified
      </button>

      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : handleClose())}>
        <DialogContent className="rounded-[3px] border-2 border-ink bg-cream text-ink">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
              Join the Waitlist
            </DialogTitle>
            <DialogDescription className="text-ink-muted">
              Get notified when{" "}
              <span className="font-semibold text-ink">{productName}</span> is
              available.
            </DialogDescription>
          </DialogHeader>

          {isSuccess ? (
            <div className="py-6 text-center" role="status">
              <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[2px] border-2 border-ink bg-amber text-ink">
                <Check className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mb-1 font-display text-2xl font-extrabold uppercase text-ink">
                You&apos;re on the list!
              </h3>
              <p className="text-sm text-ink-muted">
                We&apos;ll email you when it&apos;s ready.
              </p>
              <Button onClick={handleClose} variant="outline" className="mt-5">
                Close
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor={nameId} className="spec-label mb-1.5 block text-ink">
                  Name
                </label>
                <Input
                  id={nameId}
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Your name"
                  className="bg-paper/60"
                />
              </div>
              <div>
                <label htmlFor={emailId} className="spec-label mb-1.5 block text-ink">
                  Email
                </label>
                <Input
                  id={emailId}
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  aria-describedby={error ? errorId : undefined}
                  className="bg-paper/60"
                />
              </div>

              <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
                <label htmlFor={hpCheckId}>Leave this field empty</label>
                <input
                  id={hpCheckId}
                  name="hpCheck"
                  type="text"
                  tabIndex={-1}
                  autoComplete="new-password"
                  value={hpCheck}
                  onChange={(e) => setHpCheck(e.target.value)}
                />
              </div>

              {error && (
                <p id={errorId} role="alert" className="text-sm font-semibold text-rust">
                  {error}
                </p>
              )}

              <Button type="submit" disabled={isSubmitting} className="w-full py-3">
                {isSubmitting ? "Joining..." : "Join Waitlist"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

interface ShopPart {
  id: string;
  name: string;
  description: string;
  price: string;
  priceLabel?: string;
  image: string | null;
  imageFlipX?: boolean;
  media?: CarouselMedia[];
  includes: string[] | null;
  includesTitle?: string;
  availability: string;
  shopifyEnabled?: boolean;
  /** Always render the Get Notified waitlist button instead of Shopify checkout. */
  waitlistOnly?: boolean;
  shopifyVariantId?: string;
  availableForSale?: boolean;
  /** Present only when the Shopify product has more than one variant. */
  variants?: PartVariant[];
  /** Shopify handle, used as the card's anchor so JSON-LD product URLs resolve. */
  anchorId?: string;
}

interface PartVariant {
  id: string;
  title: string;
  price: string;
  availableForSale: boolean;
}

const PRINTED_PARTS: ShopPart[] = [
  {
    id: "puch-magnum-side-cover-left",
    name: "Puch Magnum Side Cover (Left)",
    description:
      "3D printed left-side replacement cover for Puch Magnum mopeds. Direct fit in durable PETG.",
    price: "$50",
    image: null,
    includes: [
      "1x 3D printed Puch Magnum left side cover",
      "Durable PETG material",
      "Direct fit for Puch Magnum models",
    ],
    availability: "Coming Soon",
    waitlistOnly: true,
  },
  {
    id: "puch-magnum-side-cover-right",
    name: "Puch Magnum Side Cover (Right)",
    description:
      "3D printed right-side replacement cover for Puch Magnum mopeds. Direct fit in durable PETG.",
    price: "$50",
    image: null,
    includes: [
      "1x 3D printed Puch Magnum right side cover",
      "Durable PETG material",
      "Direct fit for Puch Magnum models",
    ],
    availability: "Coming Soon",
  },
  {
    id: "fork-spacers",
    name: "Honda Hobbit Fork Spacers",
    description:
      "Increases the rake/trail of the forks, creating a more stable bike. Essential upgrade for anyone pushing their Hobbit harder.",
    price: "$25",
    image: "/images/products/forkSpacers.JPG",
    media: [
      { type: "image", src: "/images/products/forkSpacers.JPG" },
      {
        type: "video",
        src: "/videos/products/hobbit_fork_extensions.mp4",
        poster: "/images/products/forkSpacers.JPG",
      },
    ],
    includes: [
      "2x 3D printed fork spacers",
      "2x M10x1.25x60mm bolts",
      "2x Concave spring washers",
    ],
    availability: "In Stock",
    shopifyEnabled: true,
  },
  {
    id: "chain-tensioner",
    name: "Honda Hobbit Chain Tensioner",
    description:
      "Cheap replacement for the original tensioner. Keeps your pedal chain tight and your pedals spinning smooth.",
    price: "$20",
    image: "/images/products/chainTensioner.JPG",
    media: [
      { type: "image", src: "/images/products/chainTensioner.JPG" },
      {
        type: "video",
        src: "/videos/products/hobbit_chain_tensioner.mp4",
        poster: "/images/products/chainTensioner.JPG",
      },
    ],
    includes: [
      "3D printed chain tensioner parts",
      "2x M5x22mm bolt",
      "2x M5 washers",
    ],
    availability: "In Stock",
    shopifyEnabled: true,
  },
  {
    id: "headlight-bracket-pa50",
    name: 'Honda PA50 4.5" Headlight Bracket',
    description:
      'Mount a 4.5" Euro-style headlight on your Honda PA50, with an integrated mount for a Trail Tech temp gauge. 3D printed from PAHT-CF for stiffness and heat resistance.',
    price: "$20",
    image: "/images/products/headlightBracketPA50.jpg",
    media: [
      { type: "image", src: "/images/products/headlightBracketPA50.jpg" },
      { type: "image", src: "/images/products/headlightBracketPA50_2.jpg" },
      { type: "image", src: "/images/products/headlightBracketPA50_3.jpg" },
      { type: "image", src: "/images/products/headlightBracketPA50_4.jpg" },
      { type: "image", src: "/images/products/headlightBracketPA50_5.jpg" },
      { type: "image", src: "/images/products/headlightBracketPA50_6.jpg" },
    ],
    includes: [
      "3D printed PAHT-CF headlight bracket",
      'Fits 4.5" Euro-style headlights',
      "Trail Tech temp gauge mount",
    ],
    availability: "In Stock",
    shopifyEnabled: true,
  },
  {
    id: "ram-airbox",
    name: "Racing Airbox for Mopeds (RAM)",
    description:
      "Tunable airbox designed to maximize your moped's power. Bonus: it makes your moped slightly quieter too.",
    price: "TBD",
    image: null,
    includes: null,
    availability: "Coming Soon",
  },
];

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  times: "×",
  deg: "°",
  bull: "•",
  hellip: "…",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
};

function decodeHtmlEntities(input: string): string {
  return input.replace(
    /&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g,
    (match, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        const codePoint = Number.parseInt(entity.slice(2), 16);
        return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
      }
      if (entity.startsWith("#")) {
        const codePoint = Number.parseInt(entity.slice(1), 10);
        return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
      }
      return NAMED_HTML_ENTITIES[entity.toLowerCase()] ?? match;
    },
  );
}

function stripHtmlTags(input: string): string {
  return decodeHtmlEntities(
    input.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function parseShopifyDescription(
  descriptionHtml: string,
  fallbackDescription: string,
): { description: string; includes: string[] | null } {
  const listItems: string[] = [];
  const liRegex = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
  let liMatch: RegExpExecArray | null;
  while ((liMatch = liRegex.exec(descriptionHtml)) !== null) {
    const cleaned = stripHtmlTags(liMatch[1] ?? "");
    if (cleaned) {
      listItems.push(cleaned);
    }
  }

  const paragraphs: string[] = [];
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let pMatch: RegExpExecArray | null;
  while ((pMatch = pRegex.exec(descriptionHtml)) !== null) {
    const cleaned = stripHtmlTags(pMatch[1] ?? "");
    if (cleaned) {
      paragraphs.push(cleaned);
    }
  }

  let description = paragraphs.join(" ").trim();
  if (!description && descriptionHtml) {
    const withoutLists = descriptionHtml
      .replace(/<ul\b[^>]*>[\s\S]*?<\/ul>/gi, " ")
      .replace(/<ol\b[^>]*>[\s\S]*?<\/ol>/gi, " ");
    description = stripHtmlTags(withoutLists);
  }
  if (!description) {
    description = fallbackDescription.trim();
  }

  return {
    description,
    includes: listItems.length > 0 ? listItems : null,
  };
}

function formatShopifyPrice(amount: string, currencyCode = "USD"): string {
  const numeric = Number.parseFloat(amount);
  if (Number.isNaN(numeric)) return amount;
  const symbol = currencyCode === "USD" ? "$" : `${currencyCode} `;
  const fixed = numeric.toFixed(2);
  return fixed.endsWith(".00")
    ? `${symbol}${fixed.slice(0, -3)}`
    : `${symbol}${fixed}`;
}

function toPartVariants(product: StorefrontProduct): PartVariant[] | undefined {
  if (product.variants.length < 2) return undefined;
  return product.variants.map((variant: StorefrontVariant) => ({
    id: variant.id,
    title: variant.title,
    price: formatShopifyPrice(variant.price.amount, variant.price.currencyCode),
    availableForSale: product.availableForSale && variant.availableForSale,
  }));
}

function extractStorefrontMedia(product: StorefrontProduct): {
  media: CarouselMedia[];
  model3dSlides: CarouselMedia[];
  primaryImage: string | null;
} {
  const images: CarouselMedia[] = [];
  const videos: CarouselMedia[] = [];
  const model3dSlides: CarouselMedia[] = [];

  for (const item of product.media) {
    if (item.mediaContentType === "IMAGE" && item.image?.url) {
      images.push({
        type: "image",
        src: item.image.url,
        alt: item.image.altText ?? item.alt ?? product.title,
      });
    } else if (item.mediaContentType === "VIDEO") {
      const source =
        item.sources.find((s) => s.mimeType.toLowerCase().includes("mp4")) ??
        item.sources[0];
      if (source?.url) {
        videos.push({
          type: "video",
          src: source.url,
          poster: item.previewImage?.url ?? undefined,
        });
      }
    } else if (item.mediaContentType === "MODEL_3D") {
      const glbSource = item.sources.find((s) => {
        const cleanUrl = s.url.toLowerCase().split("?")[0] ?? "";
        return (
          s.format.toLowerCase() === "glb" ||
          s.mimeType.toLowerCase() === "model/gltf-binary" ||
          cleanUrl.endsWith(".glb")
        );
      });
      if (glbSource?.url) {
        const usdzSource = item.sources.find((s) => {
          const cleanUrl = s.url.toLowerCase().split("?")[0] ?? "";
          return (
            s.format.toLowerCase() === "usdz" ||
            s.mimeType.toLowerCase() === "model/vnd.usdz+zip" ||
            cleanUrl.endsWith(".usdz")
          );
        });
        model3dSlides.push({
          type: "model3d",
          src: glbSource.url,
          poster: item.previewImage?.url ?? undefined,
          usdzSrc: usdzSource?.url,
          alt: item.alt ?? `${product.title} 3D model`,
        });
      }
    }
  }

  const firstImage = images[0]?.src ?? null;
  const firstModelPoster =
    model3dSlides[0]?.type === "model3d"
      ? (model3dSlides[0].poster ?? null)
      : null;
  const firstVideoPoster =
    videos[0]?.type === "video" ? (videos[0].poster ?? null) : null;

  return {
    media: [...images, ...videos, ...model3dSlides],
    model3dSlides,
    primaryImage: firstImage ?? firstModelPoster ?? firstVideoPoster,
  };
}

const HARDCODED_VARIANT_TO_PART_ID = new Map<string, string>(
  Object.entries(SHOPIFY_VARIANT_IDS).map(([partId, variantId]) => [
    extractNumericVariantId(variantId),
    partId,
  ]),
);

function matchHardcodedPartId(product: StorefrontProduct): string | null {
  for (const variant of product.variants) {
    const numericId = extractNumericVariantId(variant.id);
    const matchedPartId = HARDCODED_VARIANT_TO_PART_ID.get(numericId);
    if (matchedPartId) {
      return matchedPartId;
    }
  }

  const handle = product.handle.toLowerCase();
  const title = product.title.toLowerCase();
  const combined = `${handle} ${title}`;

  if (
    handle === "puch-magnum-side-cover-left" ||
    (combined.includes("magnum") &&
      combined.includes("side") &&
      combined.includes("cover") &&
      combined.includes("left"))
  ) {
    return "puch-magnum-side-cover-left";
  }

  if (
    handle === "puch-magnum-side-cover-right" ||
    (combined.includes("magnum") &&
      combined.includes("side") &&
      combined.includes("cover") &&
      combined.includes("right"))
  ) {
    return "puch-magnum-side-cover-right";
  }

  if (
    handle.includes("ram-airbox") ||
    title.includes("ram-airbox") ||
    handle.includes("racing-airbox") ||
    title.includes("racing airbox")
  ) {
    return "ram-airbox";
  }

  if (PRINTED_PARTS.some((part) => part.id === handle)) {
    return handle;
  }

  return null;
}

function mergeCatalog(shopifyProducts: StorefrontProduct[]): ShopPart[] {
  const matchedByPartId = new Map<string, StorefrontProduct>();
  const dynamicProducts: StorefrontProduct[] = [];

  for (const product of shopifyProducts) {
    const matchedId = matchHardcodedPartId(product);
    if (matchedId) {
      if (!matchedByPartId.has(matchedId)) {
        matchedByPartId.set(matchedId, product);
      }
    } else {
      dynamicProducts.push(product);
    }
  }

  const mergedHardcoded: ShopPart[] = PRINTED_PARTS.map((part) => {
    const matched = matchedByPartId.get(part.id);
    if (!matched) return part;
    const anchorId = matched.handle || undefined;

    const { media: shopifyMedia, model3dSlides, primaryImage } =
      extractStorefrontMedia(matched);

    let mergedMedia = part.media ? [...part.media] : undefined;
    if (model3dSlides.length > 0 && (mergedMedia || part.image)) {
      const baseMedia: CarouselMedia[] =
        mergedMedia ?? (part.image ? [{ type: "image", src: part.image }] : []);
      const existingSrcs = new Set(baseMedia.map((item) => item.src));
      const newModels = model3dSlides.filter(
        (slide) => !existingSrcs.has(slide.src),
      );
      mergedMedia = [...baseMedia, ...newModels];
    }

    if (part.waitlistOnly) {
      return {
        ...part,
        image: part.image ?? primaryImage,
        media:
          mergedMedia && mergedMedia.length > 0
            ? mergedMedia
            : shopifyMedia.length > 0
              ? shopifyMedia
              : undefined,
        availability: "Coming Soon",
        shopifyEnabled: false,
        anchorId,
      };
    }

    if (
      part.id === "ram-airbox" ||
      part.id === "puch-magnum-side-cover-right"
    ) {
      const primaryVariant =
        matched.variants.find((v) => v.availableForSale) ?? matched.variants[0];
      if (primaryVariant) {
        const isAvailable =
          matched.availableForSale && primaryVariant.availableForSale;
        const parsed = parseShopifyDescription(
          matched.descriptionHtml,
          matched.description,
        );
        return {
          ...part,
          price: formatShopifyPrice(
            primaryVariant.price.amount,
            primaryVariant.price.currencyCode,
          ),
          image: part.image ?? primaryImage,
          media:
            mergedMedia && mergedMedia.length > 0
              ? mergedMedia
              : shopifyMedia.length > 0
                ? shopifyMedia
                : undefined,
          includes: part.includes ?? parsed.includes,
          includesTitle: part.includes
            ? part.includesTitle
            : parsed.includes
              ? "Specs / Details:"
              : undefined,
          availability: isAvailable ? "In Stock" : "Sold Out",
          shopifyEnabled: true,
          shopifyVariantId: primaryVariant.id,
          availableForSale: isAvailable,
          variants: toPartVariants(matched),
          anchorId,
        };
      }
    }

    if (part.shopifyEnabled) {
      const hardcodedVariantId = SHOPIFY_VARIANT_IDS[part.id];
      const hardcodedNumericId = hardcodedVariantId
        ? extractNumericVariantId(hardcodedVariantId)
        : null;
      const primaryVariant =
        (hardcodedNumericId
          ? matched.variants.find(
              (v) => extractNumericVariantId(v.id) === hardcodedNumericId,
            )
          : undefined) ??
        matched.variants.find((v) => v.availableForSale) ??
        matched.variants[0];

      if (primaryVariant) {
        const isAvailable =
          matched.availableForSale && primaryVariant.availableForSale;
        return {
          ...part,
          media: mergedMedia,
          price: formatShopifyPrice(
            primaryVariant.price.amount,
            primaryVariant.price.currencyCode,
          ),
          availability: isAvailable ? "In Stock" : "Sold Out",
          shopifyVariantId: primaryVariant.id,
          availableForSale: isAvailable,
          variants: toPartVariants(matched),
          anchorId,
        };
      }
    }

    return {
      ...part,
      image: part.image ?? primaryImage,
      media:
        mergedMedia && mergedMedia.length > 0
          ? mergedMedia
          : shopifyMedia.length > 0
            ? shopifyMedia
            : undefined,
      anchorId,
    };
  });

  const dynamicParts: ShopPart[] = dynamicProducts.map((product) => {
    const primaryVariant =
      product.variants.find((v) => v.availableForSale) ?? product.variants[0];
    const { media, primaryImage } = extractStorefrontMedia(product);
    const { description, includes } = parseShopifyDescription(
      product.descriptionHtml,
      product.description,
    );
    const isAvailable =
      product.availableForSale && (primaryVariant?.availableForSale ?? false);

    return {
      id: product.handle || product.id,
      name: product.title,
      description,
      price: primaryVariant
        ? formatShopifyPrice(
            primaryVariant.price.amount,
            primaryVariant.price.currencyCode,
          )
        : "TBD",
      image: primaryImage,
      media: media.length > 0 ? media : undefined,
      includes,
      includesTitle: "Specs / Details:",
      availability: isAvailable ? "In Stock" : "Sold Out",
      shopifyEnabled: Boolean(primaryVariant),
      shopifyVariantId: primaryVariant?.id,
      availableForSale: isAvailable,
      variants: toPartVariants(product),
    };
  });

  return [...mergedHardcoded, ...dynamicParts];
}

const MOPEDS_FOR_SALE = [
  {
    name: "Puch Maxi N",
    specs: "White Frame | Kitted | Custom Seat",
    price: "$800",
    description:
      "Clean white Puch Maxi N with a performance kit installed and a custom seat. Ready to rip or make it your own project. Classic Austrian engineering meets California streets.",
    image: "/images/honesMopeds/maxi_n.JPG",
  },
];

function ProductCard({ part, isPriorityCard }: { part: ShopPart; isPriorityCard: boolean }) {
  const selectId = useId();
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    part.shopifyVariantId,
  );

  // Keep the selection valid if the catalog refreshes underneath us.
  const selectedVariant =
    part.variants?.find((variant) => variant.id === selectedVariantId) ??
    part.variants?.find((variant) => variant.id === part.shopifyVariantId);

  const price = selectedVariant?.price ?? part.price;
  const availableForSale = selectedVariant
    ? selectedVariant.availableForSale
    : part.availableForSale;
  const availability = selectedVariant
    ? selectedVariant.availableForSale
      ? "In Stock"
      : "Sold Out"
    : part.availability;
  const variantId = selectedVariant?.id ?? part.shopifyVariantId;
  const productName = selectedVariant ? `${part.name} — ${selectedVariant.title}` : part.name;

  return (
    <Card
      id={part.anchorId ?? part.id}
      className="zine-card-interactive flex scroll-mt-24 flex-col overflow-hidden"
    >
      {part.media && part.media.length > 0 ? (
        <ProductImageCarousel
          media={part.media}
          alt={part.name}
          isPriorityCard={isPriorityCard}
        />
      ) : part.image ? (
        <div className="relative aspect-square w-full bg-putty">
          <Image
            src={part.image}
            alt={part.name}
            fill
            sizes={CARD_IMAGE_SIZES}
            priority={isPriorityCard}
            className={`object-cover ${part.imageFlipX ? "-scale-x-100" : ""}`}
          />
        </div>
      ) : (
        <PlaceholderImage label="Product Photo" />
      )}
      <CardContent className="flex flex-1 flex-col border-t border-ink/20 p-5">
        <h3 className="mb-2 font-display text-2xl font-extrabold uppercase leading-tight tracking-wide text-ink">
          {part.name}
        </h3>

        {part.description && (
          <p className="mb-4 text-sm leading-relaxed text-ink-muted">
            {part.description}
          </p>
        )}

        {part.includes && part.includes.length > 0 && (
          <div className="mb-4 rounded-[2px] border border-dashed border-ink/30 bg-paper p-3">
            <p className="spec-label mb-1.5 text-ink">
              {part.includesTitle ?? "What's in the box"}
            </p>
            <ul className="space-y-1 text-xs text-ink-muted">
              {part.includes.map((item, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="font-mono font-bold text-rust" aria-hidden="true">
                    +
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto border-t border-ink/15 pt-4">
          {part.variants && part.variants.length > 1 && (
            <div className="mb-3">
              <label
                htmlFor={selectId}
                className="spec-label mb-1.5 block text-ink"
              >
                Option
              </label>
              <select
                id={selectId}
                value={selectedVariant?.id ?? ""}
                onChange={(e) => setSelectedVariantId(e.target.value)}
                className="h-10 w-full rounded-[2px] border border-ink/30 bg-paper/60 px-3 text-sm font-medium text-ink focus:border-ink focus:outline-none"
              >
                {part.variants.map((variant) => (
                  <option key={variant.id} value={variant.id}>
                    {variant.title} — {variant.price}
                    {variant.availableForSale ? "" : " (Sold out)"}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-2xl font-bold text-ink">
              {price}
              {part.priceLabel && (
                <span className="ml-1 text-xs font-normal text-ink-muted">
                  {part.priceLabel}
                </span>
              )}
            </span>
            <RetroBadge color={availability === "In Stock" ? "gold" : "black"}>
              {availability}
            </RetroBadge>
          </div>
          {part.shopifyEnabled && !part.waitlistOnly ? (
            <>
              <ShopifyBuyButton
                productId={part.id}
                productName={productName}
                price={price}
                image={part.image ?? undefined}
                variantId={variantId}
                availableForSale={availableForSale}
              />
              <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Secure checkout via Shopify
              </p>
            </>
          ) : (
            <>
              <WaitlistButton productName={part.name} productPrice={part.price} />
              <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                No payment until it&apos;s ready to ship
              </p>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface ShopProps {
  initialShopifyProducts?: StorefrontProduct[];
  initialLoadFailed?: boolean;
}

export default function Shop({
  initialShopifyProducts = [],
  initialLoadFailed = false,
}: ShopProps) {
  const [shopifyProducts, setShopifyProducts] = useState<StorefrontProduct[]>(
    initialShopifyProducts,
  );
  const [loadState, setLoadState] = useState<"ok" | "loading" | "failed">(
    initialLoadFailed ? "loading" : "ok",
  );

  const loadProducts = useCallback(async () => {
    setLoadState("loading");
    try {
      const products = await fetchStorefrontProducts({ throwOnError: true });
      setShopifyProducts(products);
      setLoadState("ok");
    } catch (error) {
      console.error("Failed to load live Shopify products:", error);
      setLoadState("failed");
    }
  }, []);

  useEffect(() => {
    if (initialLoadFailed) {
      void loadProducts();
    }
  }, [initialLoadFailed, loadProducts]);

  const catalogParts = useMemo(
    () => mergeCatalog(shopifyProducts),
    [shopifyProducts],
  );

  const inquiryHref = mailtoHref(
    "Interested in Puch Maxi N",
    "Hi, I'm interested in the Puch Maxi N you have for sale. Is it still available?",
  );

  return (
    <div>
      {/* Hero Band */}
      <section className="border-b-2 border-ink bg-ink py-14 text-cream sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="spec-label mb-2 text-amber">
                3D Printed Parts &amp; Vintage Rides
              </p>
              <h1 className="font-display text-5xl font-extrabold uppercase tracking-tight text-cream sm:text-6xl">
                Pedal Code Speed Shop
              </h1>
              <p className="mt-3 max-w-xl text-base text-ink-muted-dark sm:text-lg">
                Keeping vintage two-strokes alive since recently. Live Shopify
                inventory with interactive 3D part previews.
              </p>
            </div>
            <div className="inline-flex items-center rounded-[2px] border border-amber bg-amber px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-ink">
              Free Shipping on Orders Over $99
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        {/* 3D Printed Parts Section */}
        <section className="mb-16" aria-labelledby="printed-parts-heading">
          <div className="mb-8 flex items-center justify-between border-b border-ink/20 pb-4">
            <div className="flex items-center gap-3">
              <Printer className="h-6 w-6 text-rust" aria-hidden="true" />
              <h2
                id="printed-parts-heading"
                className="font-display text-3xl font-extrabold uppercase tracking-tight text-ink sm:text-4xl"
              >
                3D Printed Parts
              </h2>
            </div>
            <span className="font-mono text-xs uppercase tracking-wider text-ink-muted">
              {catalogParts.length} items
            </span>
          </div>

          <div aria-live="polite">
            {loadState === "loading" && (
              <p className="mx-auto mb-6 max-w-md rounded-[2px] border border-ink/25 bg-cream px-4 py-2.5 text-center font-mono text-xs font-bold uppercase tracking-wider text-ink">
                Loading live prices and availability…
              </p>
            )}
            {loadState === "failed" && (
              <div
                role="alert"
                className="mb-6 flex flex-col items-center gap-3 rounded-[3px] border-2 border-ink bg-cream p-4 text-center text-ink sm:flex-row sm:text-left"
              >
                <p className="flex-1 text-sm font-medium">
                  We couldn&apos;t load live prices and stock from Shopify.
                  Prices shown may be out of date.
                </p>
                <button
                  type="button"
                  onClick={() => void loadProducts()}
                  className="btn-amber px-4 py-2"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {catalogParts.map((part, index) => (
              <ProductCard key={part.id} part={part} isPriorityCard={index === 0} />
            ))}
          </div>
        </section>

        <RetroStripe />

        {/* Mopeds for Sale Section */}
        <section className="mb-16" aria-labelledby="mopeds-heading">
          <div className="mb-8 flex flex-col justify-between gap-2 border-b border-ink/20 pb-4 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3">
              <Motorcycle className="h-6 w-6 text-rust" aria-hidden="true" />
              <h2
                id="mopeds-heading"
                className="font-display text-3xl font-extrabold uppercase tracking-tight text-ink sm:text-4xl"
              >
                Mopeds for Sale
              </h2>
            </div>
            <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">
              Pre-mix perfection seeking new riders
            </p>
          </div>

          <div className="mx-auto max-w-3xl">
            {MOPEDS_FOR_SALE.map((moped) => (
              <Card
                key={moped.name}
                className="overflow-hidden rounded-[3px] border-2 border-ink bg-cream md:grid md:grid-cols-12"
              >
                <div className="relative aspect-square w-full bg-putty md:col-span-6 md:aspect-auto">
                  {moped.image ? (
                    <Image
                      src={moped.image}
                      alt={moped.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  ) : (
                    <PlaceholderImage label="Moped Photo" />
                  )}
                </div>
                <CardContent className="flex flex-col justify-between p-6 md:col-span-6">
                  <div>
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <h3 className="font-display text-3xl font-extrabold uppercase tracking-wide text-ink">
                        {moped.name}
                      </h3>
                      <RetroBadge color="gold">For Sale</RetroBadge>
                    </div>
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-rust">
                      {moped.specs}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                      {moped.description}
                    </p>
                  </div>
                  <div className="mt-6 border-t border-ink/15 pt-4">
                    <div className="mb-4 flex items-baseline justify-between">
                      <span className="spec-label text-ink-muted">Asking</span>
                      <span className="font-mono text-3xl font-bold text-ink">
                        {moped.price}
                      </span>
                    </div>
                    <a href={inquiryHref} className="btn-amber w-full py-3">
                      Inquire About This Ride
                    </a>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Custom Work & Direct Support */}
        <section className="mb-16 grid gap-6 md:grid-cols-2">
          <div className="rounded-[3px] border-2 border-ink bg-cream p-6">
            <p className="spec-label mb-2 text-rust">Custom Fabrication</p>
            <p className="mb-4 text-sm leading-relaxed text-ink">
              We design and print parts for the mopeds manufacturers forgot
              about. Hobbits, Variants, Ciaos—if it&apos;s broken and out of
              production, we can probably print it.
            </p>
            <p className="mb-5 text-sm font-semibold text-ink">
              Got a part that doesn&apos;t exist anymore?{" "}
              <a
                href={mailtoHref("Custom 3D Print Request")}
                className="text-rust underline underline-offset-4 hover:text-rust-dark"
              >
                Hit us up for custom work.
              </a>
            </p>
            <div className="flex flex-wrap items-center gap-5 border-t border-ink/15 pt-4 font-mono text-xs font-bold">
              <a
                href="https://instagram.com/pedalcodearmy"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-ink transition-colors hover:text-rust"
              >
                <Instagram className="h-4 w-4" aria-hidden="true" />
                <span>@pedalcodearmy</span>
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <a
                href="https://tiktok.com/@pedal.code"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-ink transition-colors hover:text-rust"
              >
                <TikTokIcon className="h-4 w-4" />
                <span>@pedal.code</span>
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[3px] border-2 border-ink bg-ink p-6 text-cream">
            <div>
              <p className="spec-label mb-2 text-amber">Direct Support</p>
              <h3 className="font-display text-3xl font-extrabold uppercase tracking-wide text-cream">
                Questions?
              </h3>
              <p className="mt-2 text-sm text-ink-muted-dark">
                Slide into our{" "}
                <a
                  href="https://instagram.com/pedalcodearmy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber underline underline-offset-4 hover:text-cream"
                >
                  Instagram DMs
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>{" "}
                or{" "}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="text-amber underline underline-offset-4 hover:text-cream"
                >
                  shoot us an email
                </a>
                .
              </p>
            </div>
            <p className="mt-6 border-t border-cream/15 pt-4 font-mono text-sm text-cream">
              Or call us:{" "}
              <a
                href="tel:+15103897975"
                className="font-bold text-amber underline underline-offset-4 hover:text-cream"
              >
                (510) 389-7975
              </a>
            </p>
          </div>
        </section>

        {/* Verbatim Legal Disclaimer */}
        <section>
          <div className="rounded-[3px] border-2 border-rust bg-cream p-6">
            <h3 className="mb-4 font-display text-xl font-extrabold uppercase tracking-wide text-rust">
              Important Safety Disclaimer
            </h3>
            <div className="space-y-3 text-xs leading-relaxed text-ink-muted sm:text-sm">
              <p>
                <strong className="text-ink">USE AT YOUR OWN RISK:</strong> All
                3D printed parts sold by Pedal Code Army are provided &quot;as
                is&quot; without any warranty, express or implied. These parts
                are not safety tested, certified, or approved by any regulatory
                agency.
              </p>
              <p>
                <strong className="text-ink">ASSUMPTION OF RISK:</strong> By
                purchasing and installing these parts, you acknowledge and
                accept full responsibility for any and all risks associated with
                their use, including but not limited to personal injury, death,
                property damage, or mechanical failure.
              </p>
              <p>
                <strong className="text-ink">NOT FOR STREET USE:</strong> These
                parts are intended for off-road, display, or novelty purposes
                only. Use on public roads is at your own risk and may not comply
                with local vehicle safety regulations.
              </p>
              <p>
                <strong className="text-ink">
                  PROFESSIONAL INSTALLATION RECOMMENDED:
                </strong>{" "}
                We strongly recommend having all parts inspected and installed
                by a qualified mechanic. Improper installation may result in
                part failure, accidents, or injury.
              </p>
              <p>
                <strong className="text-ink">NO LIABILITY:</strong> Pedal Code
                Army, its owners, employees, and affiliates shall not be held
                liable for any damages, injuries, or losses resulting from the
                use, misuse, or failure of any products sold. This includes
                direct, indirect, incidental, punitive, and consequential
                damages.
              </p>
              <p>
                <strong className="text-ink">WARRANTY DISCLAIMER:</strong>{" "}
                Installing aftermarket parts may void your vehicle&apos;s
                manufacturer warranty. Pedal Code Army is not responsible for
                any warranty claims denied as a result of using our products.
              </p>
              <p className="border-t border-rust/25 pt-3 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-rust">
                By completing a purchase, you agree to these terms and
                conditions.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
