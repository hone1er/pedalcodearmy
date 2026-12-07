import type { Metadata } from "next";
import FleetGallery from "@/components/fleet-gallery";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
  title: "The Stable",
  description:
    "Browse the complete Pedal Code Army fleet - 27+ mopeds across all members. Filter by make, owner, and explore detailed build specs. Puch, Honda, Derbi, Tomos, and more.",
  keywords: [
    "moped collection",
    "moped gallery",
    "Puch Maxi",
    "Puch Magnum",
    "Honda Hobbit",
    "Derbi Variant",
    "moped builds",
    "moped specs",
    "East Bay mopeds",
  ],
  openGraph: {
    title: "The Stable | Pedal Code Army",
    description:
      "Browse the complete Pedal Code Army fleet - 27+ mopeds with detailed build specs.",
    type: "website",
  },
};

export default function StablePage() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      {/* Hero Section */}
      <section className="border-b-2 border-ink bg-ink py-14 text-cream sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="spec-label mb-2 text-amber">Fleet Index · East Bay</p>
          <h1 className="font-display text-5xl font-extrabold uppercase tracking-tight text-cream sm:text-6xl">
            The Stable
          </h1>
          <p className="mt-3 max-w-2xl text-base text-ink-muted-dark sm:text-lg">
            Every moped in the Pedal Code Army fleet. Browse builds, compare
            specs, and get inspired for your next project.
          </p>
        </div>
      </section>

      {/* Gallery Section */}
      <section className="py-8">
        <FleetGallery />
      </section>

      {/* CTA Section */}
      <section className="border-t border-ink/20 bg-putty/55 py-14 text-center">
        <div className="mx-auto max-w-2xl px-4">
          <p className="spec-label mb-2 text-rust">Submit a Bike</p>
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-ink sm:text-4xl">
            Got a Moped to Add?
          </h2>
          <p className="mt-2 text-sm text-ink-muted sm:text-base">
            Want to see your moped in The Stable? Hit us up on Instagram.
          </p>
          <a
            href="https://www.instagram.com/pedalcodearmy"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ink mt-6"
          >
            @pedalcodearmy
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    </main>
  );
}
