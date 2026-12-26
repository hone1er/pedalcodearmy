import Link from "next/link";
import { Instagram, Phone, Youtube } from "lucide-react";

const DIRECTORY_LINKS = [
  { href: "/stable", label: "The Stable" },
  { href: "/shop", label: "Speed Shop" },
  { href: "/members", label: "The Dudes" },
  { href: "/game", label: "Arcade · Ran When Parked" },
  // A page of its own, outside the app, so it gets a plain link.
  { href: "/premix", label: "Arcade · PREMIX", plain: true },
  { href: "/privacy", label: "Privacy Policy" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-cream/15 bg-ink text-cream">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand & East Bay Lore */}
          <div className="space-y-4 md:col-span-5">
            <p className="spec-label text-amber">Oakland, CA</p>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-cream">
              Pedal Code Army
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-ink-muted-dark">
              Proudly puttering around the streets of East Bay since... recently.
              Founded by Joe. Blame him for this madness.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-xs">
              <a
                href="tel:+15103897975"
                className="inline-flex items-center gap-2 text-amber transition-colors duration-150 hover:text-cream"
              >
                <Phone className="h-3.5 w-3.5" />
                (510) 389-7975
              </a>
              <span className="text-cream/25" aria-hidden="true">
                /
              </span>
              <a
                href="https://www.instagram.com/pedalcodearmy"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-cream/80 transition-colors duration-150 hover:text-amber"
              >
                <Instagram className="h-3.5 w-3.5" />
                Instagram
              </a>
              <a
                href="https://www.youtube.com/@benalbuckets"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-cream/80 transition-colors duration-150 hover:text-amber"
              >
                <Youtube className="h-3.5 w-3.5" />
                YouTube
              </a>
            </div>
          </div>

          {/* Directory */}
          <div className="md:col-span-3">
            <p className="spec-label mb-3 text-ink-muted-dark">Directory</p>
            <ul className="space-y-2.5">
              {DIRECTORY_LINKS.map((link) => {
                const Anchor = link.plain ? "a" : Link;
                return (
                  <li key={link.href}>
                    <Anchor
                      href={link.href}
                      className="font-mono text-xs text-cream/85 transition-colors duration-150 hover:text-amber"
                    >
                      {link.label}
                    </Anchor>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Exact Verbatim Legal Disclaimer */}
          <div className="md:col-span-4">
            <div className="rounded-[2px] border border-cream/15 bg-graphite p-4">
              <p className="spec-label mb-2 text-amber">Legal Disclaimer</p>
              <p className="text-xs leading-relaxed text-ink-muted-dark">
                All products sold by Pedal Code Army, including 3D printed
                parts, are provided &quot;as is&quot; without warranty of any
                kind. Use at your own risk. Not responsible for injury, death,
                property damage, or mechanical failure. Parts are not safety
                tested or certified. For off-road and novelty use only.
                Professional installation recommended. By purchasing, you assume
                all risks and liabilities.
              </p>
            </div>
          </div>
        </div>

        <div className="spec-rule-dark my-8" aria-hidden="true" />

        <div className="flex flex-col items-center justify-between gap-2 text-center font-mono text-xs text-ink-muted-dark sm:flex-row sm:text-left">
          <p>
            &copy; {new Date().getFullYear()} Pedal Code Army. No rights
            reserved. Seriously, we don&apos;t even know what that means.
          </p>
        </div>
      </div>
    </footer>
  );
}
