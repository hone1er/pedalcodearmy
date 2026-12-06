"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Printer, ArrowLeft, Send, Type, Check } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import {
  Alfa_Slab_One,
  Anton,
  Bangers,
  Bebas_Neue,
  Black_Ops_One,
  Bungee,
  Lobster,
  Montserrat,
  Orbitron,
  Oswald,
  Pacifico,
  Permanent_Marker,
  Racing_Sans_One,
  Righteous,
  Roboto_Condensed,
  Russo_One,
  Teko,
} from "next/font/google";

const alfaSlabOne = Alfa_Slab_One({ subsets: ["latin"], weight: "400" });
const anton = Anton({ subsets: ["latin"], weight: "400" });
const bangers = Bangers({ subsets: ["latin"], weight: "400" });
const bebasNeue = Bebas_Neue({ subsets: ["latin"], weight: "400" });
const blackOpsOne = Black_Ops_One({ subsets: ["latin"], weight: "400" });
const bungee = Bungee({ subsets: ["latin"], weight: "400" });
const lobster = Lobster({ subsets: ["latin"], weight: "400" });
const montserrat = Montserrat({ subsets: ["latin"], weight: "700" });
const orbitron = Orbitron({ subsets: ["latin"], weight: "700" });
const oswald = Oswald({ subsets: ["latin"], weight: "700" });
const pacifico = Pacifico({ subsets: ["latin"], weight: "400" });
const permanentMarker = Permanent_Marker({ subsets: ["latin"], weight: "400" });
const racingSansOne = Racing_Sans_One({ subsets: ["latin"], weight: "400" });
const righteous = Righteous({ subsets: ["latin"], weight: "400" });
const robotoCondensed = Roboto_Condensed({ subsets: ["latin"], weight: "700" });
const russoOne = Russo_One({ subsets: ["latin"], weight: "400" });
const teko = Teko({ subsets: ["latin"], weight: "600" });

const FONT_CATEGORIES = [
  {
    label: "Bold & Blocky",
    fonts: [
      { value: bebasNeue.style.fontFamily, label: "Bebas Neue" },
      { value: "Impact, sans-serif", label: "Impact" },
      { value: anton.style.fontFamily, label: "Anton" },
      { value: blackOpsOne.style.fontFamily, label: "Black Ops One" },
    ],
  },
  {
    label: "Racing & Sport",
    fonts: [
      { value: racingSansOne.style.fontFamily, label: "Racing Sans One" },
      { value: russoOne.style.fontFamily, label: "Russo One" },
      { value: teko.style.fontFamily, label: "Teko" },
      { value: orbitron.style.fontFamily, label: "Orbitron" },
    ],
  },
  {
    label: "Classic Sans",
    fonts: [
      { value: "Arial, sans-serif", label: "Arial" },
      { value: oswald.style.fontFamily, label: "Oswald" },
      { value: montserrat.style.fontFamily, label: "Montserrat" },
      { value: robotoCondensed.style.fontFamily, label: "Roboto Condensed" },
    ],
  },
  {
    label: "Serif & Slab",
    fonts: [
      { value: "Georgia, serif", label: "Georgia" },
      { value: alfaSlabOne.style.fontFamily, label: "Alfa Slab One" },
      { value: righteous.style.fontFamily, label: "Righteous" },
      { value: bungee.style.fontFamily, label: "Bungee" },
    ],
  },
  {
    label: "Handwritten & Fun",
    fonts: [
      { value: permanentMarker.style.fontFamily, label: "Permanent Marker" },
      { value: bangers.style.fontFamily, label: "Bangers" },
      { value: lobster.style.fontFamily, label: "Lobster" },
      { value: pacifico.style.fontFamily, label: "Pacifico" },
    ],
  },
];

const FONTS = FONT_CATEGORIES.flatMap((category) => category.fonts);

const SIZE_OPTIONS = [
  { value: 20, label: "XS" },
  { value: 26, label: "S" },
  { value: 32, label: "M" },
  { value: 40, label: "L" },
  { value: 48, label: "XL" },
];

const LETTER_SPACING_OPTIONS = [
  { value: "0", label: "Tight" },
  { value: "0.05em", label: "Normal" },
  { value: "0.15em", label: "Wide" },
  { value: "0.25em", label: "Extra Wide" },
];

const TEXT_CASE_OPTIONS = [
  { value: "none", label: "As Typed" },
  { value: "uppercase", label: "UPPERCASE" },
  { value: "lowercase", label: "lowercase" },
];

type SideOption = "left" | "right" | "both";

function SideCoverPreview({
  side,
  text,
  font,
  fontSize,
  letterSpacing,
  textCase,
}: {
  side: "left" | "right";
  text: string;
  font: string;
  fontSize: number;
  letterSpacing: string;
  textCase: string;
}) {
  const isLeft = side === "left";

  const displayText =
    textCase === "uppercase"
      ? text.toUpperCase()
      : textCase === "lowercase"
        ? text.toLowerCase()
        : text;

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-[2px] border border-ink/25 bg-paper">
      <Image
        src="/images/products/SideCoverRight.png"
        alt={`Puch Magnum ${side} Side Cover`}
        fill
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="object-contain"
        style={isLeft ? { transform: "scaleX(-1)" } : undefined}
        priority
      />
      {text && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{
            paddingTop: "15%",
            paddingLeft: isLeft ? "0" : "5%",
            paddingRight: isLeft ? "5%" : "0",
          }}
        >
          <span
            className="select-none"
            style={{
              fontFamily: font,
              fontSize: `${fontSize}px`,
              fontWeight: "bold",
              color: "rgba(40, 40, 40, 0.85)",
              textShadow: `
                1px 1px 1px rgba(255,255,255,0.15),
                -1px -1px 1px rgba(0,0,0,0.35),
                0px 0px 2px rgba(0,0,0,0.2)
              `,
              letterSpacing: letterSpacing,
            }}
          >
            {displayText}
          </span>
        </div>
      )}
      <div className="absolute bottom-2 left-2 rounded-[2px] border border-ink bg-cream px-2 py-0.5">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
          {side} Side
        </span>
      </div>
    </div>
  );
}

export default function SideCoverCustomizer() {
  const [selectedSide, setSelectedSide] = useState<SideOption>("right");
  const [leftText, setLeftText] = useState("");
  const [rightText, setRightText] = useState("");
  const [selectedFont, setSelectedFont] = useState(bebasNeue.style.fontFamily);
  const [fontSize, setFontSize] = useState(32);
  const [letterSpacing, setLetterSpacing] = useState("0.05em");
  const [textCase, setTextCase] = useState("uppercase");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const handleTextChange = (side: "left" | "right", value: string) => {
    if (value.length <= 15) {
      if (side === "left") {
        setLeftText(value);
      } else {
        setRightText(value);
      }
    }
  };

  const hasCustomText = () => {
    if (selectedSide === "left") return leftText.length > 0;
    if (selectedSide === "right") return rightText.length > 0;
    return leftText.length > 0 || rightText.length > 0;
  };

  const getPrice = () => {
    const basePrice = hasCustomText() ? 60 : 50;
    return selectedSide === "both" ? `$${basePrice * 2}` : `$${basePrice}`;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError("");

    const isCustom = hasCustomText();
    const quantity = selectedSide === "both" ? 2 : 1;

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: "Puch Magnum Side Cover",
          customerName: formData.name,
          customerEmail: formData.email,
          quantity,
          sideOption: selectedSide,
          leftText: leftText || null,
          rightText: rightText || null,
          font:
            FONTS.find((f) => f.value === selectedFont)?.label ?? "Bebas Neue",
          textSize:
            SIZE_OPTIONS.find((s) => s.value === fontSize)?.label ?? "M",
          letterSpacing:
            LETTER_SPACING_OPTIONS.find((s) => s.value === letterSpacing)
              ?.label ?? "Normal",
          textCase:
            TEXT_CASE_OPTIONS.find((c) => c.value === textCase)?.label ??
            "UPPERCASE",
          isCustom,
          estimatedPrice: getPrice(),
          notes: formData.message || null,
        }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Failed to submit order");
      }

      setFormSubmitted(true);
    } catch (error) {
      console.error("Error submitting order:", error);
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Failed to submit. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      {/* Header Band */}
      <section className="border-b-2 border-ink bg-ink py-12 text-cream">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Link
            href="/shop"
            className="mb-5 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-ink-muted-dark transition-colors hover:text-amber"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Speed Shop
          </Link>

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="spec-label mb-2 text-amber">
                3D Printed PETG · Coming Soon
              </p>
              <h1 className="font-display text-5xl font-extrabold uppercase tracking-tight text-cream sm:text-6xl">
                Puch Magnum Side Covers
              </h1>
              <p className="mt-2 text-sm text-ink-muted-dark sm:text-base">
                Plain or with custom embossed text. Preview your lettering live
                before joining the waitlist.
              </p>
            </div>

            <div className="rounded-[2px] border border-cream/20 bg-graphite p-4 font-mono text-xs">
              <div className="flex items-center justify-between gap-8 border-b border-cream/15 pb-2">
                <span className="text-ink-muted-dark">Plain (no text)</span>
                <span className="font-bold text-cream">$50</span>
              </div>
              <div className="flex items-center justify-between gap-8 pt-2">
                <span className="text-ink-muted-dark">Custom Text</span>
                <span className="font-bold text-amber">$60</span>
              </div>
              <p className="mt-2 text-[10px] uppercase tracking-wider text-ink-muted-dark">
                Per cover · Free shipping over $99
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {/* Side Selection */}
        <div className="mx-auto mb-8 max-w-md">
          <p className="spec-label mb-2.5 text-center text-ink-muted">
            Which Side(s)?
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(["left", "right", "both"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setSelectedSide(option)}
                className={`rounded-[2px] border-2 border-ink px-3 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors duration-150 ${
                  selectedSide === option
                    ? "bg-ink text-amber"
                    : "bg-cream text-ink hover:bg-putty"
                }`}
              >
                {option === "both" ? "Both Sides" : `${option} Only`}
              </button>
            ))}
          </div>
        </div>

        {/* Preview + Controls */}
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Preview Panel */}
          <div className="overflow-hidden rounded-[3px] border-2 border-ink bg-cream">
            <div className="flex items-center gap-2 border-b border-ink/20 bg-putty px-4 py-3">
              <Type className="h-4 w-4 text-rust" />
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-ink">
                Live Preview
              </h2>
            </div>
            <div className="p-5">
              {selectedSide === "both" ? (
                <div className="grid grid-cols-2 gap-4">
                  <SideCoverPreview
                    side="left"
                    text={leftText}
                    font={selectedFont}
                    fontSize={fontSize * 0.7}
                    letterSpacing={letterSpacing}
                    textCase={textCase}
                  />
                  <SideCoverPreview
                    side="right"
                    text={rightText}
                    font={selectedFont}
                    fontSize={fontSize * 0.7}
                    letterSpacing={letterSpacing}
                    textCase={textCase}
                  />
                </div>
              ) : (
                <SideCoverPreview
                  side={selectedSide}
                  text={selectedSide === "left" ? leftText : rightText}
                  font={selectedFont}
                  fontSize={fontSize}
                  letterSpacing={letterSpacing}
                  textCase={textCase}
                />
              )}
              {!hasCustomText() && (
                <p className="mt-3 text-center font-mono text-xs text-ink-muted">
                  Add custom text to preview embossing, or order plain ($50 /
                  cover).
                </p>
              )}
            </div>
          </div>

          {/* Controls Panel */}
          <div className="overflow-hidden rounded-[3px] border-2 border-ink bg-cream">
            <div className="flex items-center gap-2 border-b border-ink/20 bg-putty px-4 py-3">
              <Printer className="h-4 w-4 text-rust" />
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-ink">
                Customize
              </h2>
            </div>
            <div className="space-y-5 p-5">
              {(selectedSide === "left" || selectedSide === "both") && (
                <div>
                  <label className="spec-label mb-1.5 block text-ink">
                    Left Side Text
                  </label>
                  <Input
                    type="text"
                    value={leftText}
                    onChange={(e) => handleTextChange("left", e.target.value)}
                    placeholder="e.g., PEDAL CODE"
                    maxLength={15}
                    className="bg-paper/60"
                  />
                  <p className="mt-1 font-mono text-[11px] text-ink-muted">
                    {leftText.length}/15 characters
                  </p>
                </div>
              )}

              {(selectedSide === "right" || selectedSide === "both") && (
                <div>
                  <label className="spec-label mb-1.5 block text-ink">
                    Right Side Text
                  </label>
                  <Input
                    type="text"
                    value={rightText}
                    onChange={(e) => handleTextChange("right", e.target.value)}
                    placeholder="e.g., ARMY"
                    maxLength={15}
                    className="bg-paper/60"
                  />
                  <p className="mt-1 font-mono text-[11px] text-ink-muted">
                    {rightText.length}/15 characters
                  </p>
                </div>
              )}

              {/* Font Selection */}
              <div>
                <label className="spec-label mb-1.5 block text-ink">
                  Font Style
                </label>
                <select
                  value={selectedFont}
                  onChange={(e) => setSelectedFont(e.target.value)}
                  className="h-10 w-full rounded-[2px] border border-ink/30 bg-paper/60 px-3 text-sm text-ink focus:border-ink focus:outline-none"
                  style={{ fontFamily: selectedFont }}
                >
                  {FONT_CATEGORIES.map((category) => (
                    <optgroup key={category.label} label={category.label}>
                      {category.fonts.map((font) => (
                        <option
                          key={font.label}
                          value={font.value}
                          style={{ fontFamily: font.value }}
                        >
                          {font.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <div
                  className="mt-2 rounded-[2px] border border-ink/15 bg-paper px-3 py-2 text-center text-lg text-ink"
                  style={{ fontFamily: selectedFont }}
                >
                  {FONTS.find((f) => f.value === selectedFont)?.label ??
                    "Preview"}
                </div>
              </div>

              {/* Text Size */}
              <div>
                <label className="spec-label mb-1.5 block text-ink">
                  Text Size
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {SIZE_OPTIONS.map((size) => (
                    <button
                      key={size.value}
                      type="button"
                      onClick={() => setFontSize(size.value)}
                      className={`rounded-[2px] border border-ink py-2 font-mono text-xs font-bold uppercase transition-colors ${
                        fontSize === size.value
                          ? "bg-ink text-amber"
                          : "bg-paper text-ink hover:bg-putty"
                      }`}
                    >
                      {size.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Letter Spacing */}
              <div>
                <label className="spec-label mb-1.5 block text-ink">
                  Letter Spacing
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {LETTER_SPACING_OPTIONS.map((spacing) => (
                    <button
                      key={spacing.value}
                      type="button"
                      onClick={() => setLetterSpacing(spacing.value)}
                      className={`rounded-[2px] border border-ink py-2 font-mono text-[11px] font-bold uppercase transition-colors ${
                        letterSpacing === spacing.value
                          ? "bg-ink text-amber"
                          : "bg-paper text-ink hover:bg-putty"
                      }`}
                    >
                      {spacing.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Text Case */}
              <div>
                <label className="spec-label mb-1.5 block text-ink">
                  Text Case
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {TEXT_CASE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setTextCase(option.value)}
                      className={`rounded-[2px] border border-ink py-2 font-mono text-xs font-bold transition-colors ${
                        textCase === option.value
                          ? "bg-ink text-amber"
                          : "bg-paper text-ink hover:bg-putty"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Specs */}
              <div className="rounded-[2px] border border-dashed border-ink/30 bg-paper p-3.5">
                <p className="spec-label mb-2 text-ink">What You Get</p>
                <ul className="space-y-1 text-xs text-ink-muted">
                  <li className="flex items-start gap-1.5">
                    <span className="font-mono font-bold text-rust">+</span>
                    {selectedSide === "both"
                      ? "2x 3D printed Puch Magnum side covers (left & right)"
                      : `1x 3D printed Puch Magnum ${selectedSide} side cover`}
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="font-mono font-bold text-rust">+</span>
                    Custom embossed text of your choice
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="font-mono font-bold text-rust">+</span>
                    Durable PETG material
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="font-mono font-bold text-rust">+</span>
                    Direct fit for Puch Magnum models
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="spec-rule my-12" aria-hidden="true" />

        {/* Waitlist Form */}
        <div className="mx-auto max-w-2xl">
          <div className="overflow-hidden rounded-[3px] border-2 border-ink bg-cream">
            <div className="border-b-2 border-ink bg-amber px-5 py-3.5 text-center">
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                Get Notified When Available
              </h2>
            </div>
            <div className="p-6">
              {formSubmitted ? (
                <div className="py-4 text-center">
                  <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[2px] border-2 border-ink bg-amber text-ink">
                    <Check className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-2xl font-extrabold uppercase text-ink">
                    You&apos;re on the list!
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    We&apos;ll notify you as soon as side covers are ready to
                    print and ship.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFormSubmitted(false)}
                    className="btn-ink mt-5"
                  >
                    Customize Another
                  </button>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="spec-label mb-1.5 block text-ink">
                        Name
                      </label>
                      <Input
                        type="text"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        required
                        className="bg-paper/60"
                      />
                    </div>
                    <div>
                      <label className="spec-label mb-1.5 block text-ink">
                        Email
                      </label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        required
                        className="bg-paper/60"
                      />
                    </div>
                  </div>

                  {/* Order Summary */}
                  <div className="rounded-[2px] border border-ink/25 bg-paper p-4">
                    <p className="spec-label mb-1 text-ink-muted">
                      Your Configuration
                    </p>
                    <p className="text-sm font-semibold text-ink">
                      {selectedSide === "both"
                        ? "Both Sides"
                        : `${selectedSide.charAt(0).toUpperCase() + selectedSide.slice(1)} Side Only`}
                      {" · "}
                      {hasCustomText() ? "Custom" : "Plain"}
                    </p>
                    {hasCustomText() && (
                      <div className="mt-1 space-y-0.5 font-mono text-xs text-ink-muted">
                        {(selectedSide === "left" || selectedSide === "both") &&
                          leftText && <p>Left: &quot;{leftText}&quot;</p>}
                        {(selectedSide === "right" ||
                          selectedSide === "both") &&
                          rightText && <p>Right: &quot;{rightText}&quot;</p>}
                        <p>
                          Font:{" "}
                          {FONTS.find((f) => f.value === selectedFont)?.label} |
                          Size:{" "}
                          {SIZE_OPTIONS.find((s) => s.value === fontSize)?.label}{" "}
                          | Spacing:{" "}
                          {
                            LETTER_SPACING_OPTIONS.find(
                              (s) => s.value === letterSpacing,
                            )?.label
                          }{" "}
                          | Case:{" "}
                          {
                            TEXT_CASE_OPTIONS.find((c) => c.value === textCase)
                              ?.label
                          }
                        </p>
                      </div>
                    )}
                    <p className="mt-2 font-mono text-lg font-bold text-ink">
                      Estimated Total: {getPrice()}
                    </p>
                  </div>

                  <div>
                    <label className="spec-label mb-1.5 block text-ink">
                      Additional Notes (Optional)
                    </label>
                    <Textarea
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      placeholder="Any special requests, color preferences, questions, etc."
                      rows={3}
                      className="bg-paper/60"
                    />
                  </div>

                  {submitError && (
                    <div className="rounded-[2px] border border-rust bg-rust/10 p-3 text-center">
                      <p className="text-sm font-semibold text-rust">
                        {submitError}
                      </p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-amber w-full py-3.5 text-sm"
                  >
                    {isSubmitting ? (
                      "Submitting..."
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Join Waitlist
                      </>
                    )}
                  </button>

                  <p className="text-center font-mono text-[11px] text-ink-muted">
                    We&apos;ll notify you when side covers are ready to order.
                  </p>
                </form>
              )}
            </div>
          </div>

          <div className="mt-6 rounded-[3px] border border-cream/20 bg-ink p-5 text-center text-cream">
            <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-amber">
              About 3D Printing
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted-dark">
              Each cover is printed on demand using high-quality PETG filament.
              Please allow 3–5 business days for production. The embossed text
              is printed as part of the cover for a clean, integrated look.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
