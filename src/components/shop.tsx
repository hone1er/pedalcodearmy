"use client";

import { useState } from "react";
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
  Bike as Motorcycle,
  Instagram,
  Package,
  Bell,
  Check,
  ArrowUpRight,
} from "lucide-react";
import { ShopifyBuyButton } from "@/components/shopify-buy-button";
import {
  ProductImageCarousel,
  type CarouselMedia,
} from "@/components/product-image-carousel";
import Link from "next/link";
import Image from "next/image";

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

function PlaceholderImage({ label }: { label: string }) {
  return (
    <div className="relative flex aspect-square w-full items-center justify-center bg-putty">
      <div className="text-center text-ink-muted">
        <Package className="mx-auto mb-2 h-10 w-10 text-ink/40" />
        <p className="font-mono text-xs font-bold uppercase tracking-wider">
          {label}
        </p>
      </div>
    </div>
  );
}

function StatusBadge({
  children,
  variant = "ink",
}: {
  children: React.ReactNode;
  variant?: "amber" | "rust" | "ink";
}) {
  const styles = {
    amber: "border-ink bg-amber text-ink",
    rust: "border-rust bg-rust text-cream",
    ink: "border-ink bg-ink text-cream",
  };
  return (
    <span
      className={`inline-block rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] ${styles[variant]}`}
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");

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
        }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Failed to join waitlist");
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
    setTimeout(() => {
      setEmail("");
      setName("");
      setIsSuccess(false);
      setError("");
    }, 300);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-ink w-full py-3"
      >
        <Bell className="h-4 w-4" />
        Get Notified
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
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
            <div className="py-6 text-center">
              <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[2px] border-2 border-ink bg-amber text-ink">
                <Check className="h-5 w-5" />
              </div>
              <h3 className="font-display text-2xl font-extrabold uppercase text-ink">
                You&apos;re on the list
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                We&apos;ll email you when it&apos;s ready.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="btn-ink mt-5"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="spec-label mb-1.5 block text-ink">Name</label>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Your name"
                  className="bg-paper/60"
                />
              </div>
              <div>
                <label className="spec-label mb-1.5 block text-ink">
                  Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  className="bg-paper/60"
                />
              </div>

              {error && (
                <p className="text-sm font-semibold text-rust">{error}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-amber w-full py-3"
              >
                {isSubmitting ? "Joining..." : "Join Waitlist"}
              </button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

const PRINTED_PARTS = [
  {
    id: "side-covers",
    name: "Puch Magnum Side Covers",
    description:
      "3D printed side covers - plain or with your own custom embossed text. Preview your design before ordering.",
    price: "$50-$60",
    priceLabel: "per side",
    image: "/images/products/SideCoverRight.png",
    includes: [
      "3D printed Puch Magnum side cover",
      "Plain: $50 | Custom text: $60 per side",
      "Durable PETG material",
    ],
    availability: "Coming Soon",
    customizable: true,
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
    ] satisfies CarouselMedia[],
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
    ] satisfies CarouselMedia[],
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
      {
        type: "video",
        src: "/videos/products/headlightBracketPA50.mp4",
        poster: "/images/products/headlightBracketPA50.jpg",
      },
    ] satisfies CarouselMedia[],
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

export default function Shop() {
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
                Keeping vintage two-strokes alive since recently. Replacement
                parts for the mopeds manufacturers forgot about.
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
        <section className="mb-16">
          <div className="mb-8 flex items-center justify-between border-b border-ink/20 pb-4">
            <div className="flex items-center gap-3">
              <Printer className="h-6 w-6 text-rust" />
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-ink sm:text-4xl">
                3D Printed Parts
              </h2>
            </div>
            <span className="font-mono text-xs uppercase tracking-wider text-ink-muted">
              {PRINTED_PARTS.length} items
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PRINTED_PARTS.map((part) => (
              <article
                key={part.id}
                className="zine-card-interactive flex flex-col overflow-hidden"
              >
                {part.media && part.media.length > 0 ? (
                  <ProductImageCarousel media={part.media} alt={part.name} />
                ) : part.image ? (
                  <div className="relative aspect-square w-full bg-putty">
                    <Image
                      src={part.image}
                      alt={part.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <PlaceholderImage label="Product Photo" />
                )}

                <div className="flex flex-1 flex-col border-t border-ink/20 p-5">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <h3 className="font-display text-2xl font-extrabold uppercase leading-tight tracking-wide text-ink">
                      {part.name}
                    </h3>
                  </div>

                  <p className="mb-4 text-sm leading-relaxed text-ink-muted">
                    {part.description}
                  </p>

                  {part.includes && (
                    <div className="mb-4 rounded-[2px] border border-dashed border-ink/30 bg-paper p-3">
                      <p className="spec-label mb-1.5 text-ink">
                        What&apos;s in the box
                      </p>
                      <ul className="space-y-1 text-xs text-ink-muted">
                        {part.includes.map((item, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="font-mono font-bold text-rust">
                              +
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-auto border-t border-ink/15 pt-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-mono text-2xl font-bold text-ink">
                        {part.price}
                        {part.priceLabel && (
                          <span className="ml-1 text-xs font-normal text-ink-muted">
                            {part.priceLabel}
                          </span>
                        )}
                      </span>
                      <StatusBadge
                        variant={
                          part.availability === "In Stock" ? "amber" : "ink"
                        }
                      >
                        {part.availability}
                      </StatusBadge>
                    </div>

                    {part.customizable ? (
                      <>
                        <Link
                          href="/shop/side-covers"
                          className="btn-amber w-full py-3"
                        >
                          Customize Yours
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                        <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                          Preview your custom text before ordering
                        </p>
                      </>
                    ) : part.shopifyEnabled ? (
                      <>
                        <ShopifyBuyButton
                          productId={part.id}
                          productName={part.name}
                          price={part.price}
                          image={part.image ?? undefined}
                        />
                        <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                          Secure checkout via Shopify
                        </p>
                      </>
                    ) : (
                      <>
                        <WaitlistButton
                          productName={part.name}
                          productPrice={part.price}
                        />
                        <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                          No payment until it&apos;s ready to ship
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="spec-rule my-12" aria-hidden="true" />

        {/* Mopeds for Sale Section */}
        <section className="mb-16">
          <div className="mb-8 flex flex-col justify-between gap-2 border-b border-ink/20 pb-4 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3">
              <Motorcycle className="h-6 w-6 text-rust" />
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-ink sm:text-4xl">
                Mopeds for Sale
              </h2>
            </div>
            <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">
              Pre-mix perfection seeking new riders
            </p>
          </div>

          <div className="mx-auto max-w-3xl">
            {MOPEDS_FOR_SALE.map((moped) => (
              <article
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
                <div className="flex flex-col justify-between p-6 md:col-span-6">
                  <div>
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <h3 className="font-display text-3xl font-extrabold uppercase tracking-wide text-ink">
                        {moped.name}
                      </h3>
                      <StatusBadge variant="amber">For Sale</StatusBadge>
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
                    <Link
                      href="mailto:pedalcodearmy@gmail.com?subject=Interested in Puch Maxi N&body=Hi, I'm interested in the Puch Maxi N you have for sale. Is it still available?"
                      className="btn-amber w-full py-3"
                    >
                      Inquire About This Ride
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Custom Work & Questions Grid */}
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
              <Link
                href="mailto:pedalcodearmy@gmail.com?subject=Custom%203D%20Print%20Request"
                className="text-rust underline underline-offset-4 hover:text-rust-dark"
              >
                Hit us up for custom work.
              </Link>
            </p>
            <div className="flex flex-wrap items-center gap-5 border-t border-ink/15 pt-4 font-mono text-xs font-bold">
              <Link
                href="https://instagram.com/pedalcodearmy"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-ink transition-colors hover:text-rust"
              >
                <Instagram className="h-4 w-4" />
                @pedalcodearmy
              </Link>
              <Link
                href="https://tiktok.com/@pedal.code"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-ink transition-colors hover:text-rust"
              >
                <TikTokIcon className="h-4 w-4" />
                @pedal.code
              </Link>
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
                <Link
                  href="https://instagram.com/pedalcodearmy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber underline underline-offset-4 hover:text-cream"
                >
                  Instagram DMs
                </Link>{" "}
                or{" "}
                <Link
                  href="mailto:pedalcodearmy@gmail.com"
                  className="text-amber underline underline-offset-4 hover:text-cream"
                >
                  shoot us an email
                </Link>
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

        {/* Verbatim Important Safety Disclaimer */}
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
