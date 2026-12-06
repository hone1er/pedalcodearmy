import type { Metadata } from "next";
import BuildCalculator from "@/components/build-calculator";
import { Wrench, Cog, ShieldAlert, ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Build Calculator",
  description:
    "Plan your moped build with our interactive cost calculator. Get recommended parts lists for Puch, Honda, Derbi, and Tomos builds - from stock tune-ups to full kitted setups.",
  keywords: [
    "moped build calculator",
    "moped parts list",
    "Puch Maxi build",
    "Honda Hobbit kit",
    "moped performance parts",
    "moped upgrade guide",
    "2-stroke moped build",
    "moped speed upgrades",
    "Treatland parts",
    "moped exhaust",
    "moped carburetor",
  ],
  openGraph: {
    title: "Build Calculator | Pedal Code Army",
    description:
      "Plan your moped build with recommended parts lists and cost estimates for every performance tier.",
    type: "website",
  },
};

const BUILD_WISDOM = [
  {
    icon: Wrench,
    title: "Start Stock",
    body: "Always dial in your stock setup before adding performance parts. A clean carb beats a dirty kit every time.",
  },
  {
    icon: Cog,
    title: "Match Your Parts",
    body: "Pipe needs bigger jets. Kit needs bigger carb. Everything works together—plan your full setup, not just one part.",
  },
  {
    icon: ShieldAlert,
    title: "Brakes First",
    body: "Going fast is fun. Stopping is mandatory. Upgrade your brakes before you upgrade your speed.",
  },
] as const;

export default function BuildCalculatorPage() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      {/* Hero Section */}
      <section className="border-b-2 border-ink bg-ink py-14 text-cream sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="spec-label mb-2 text-amber">Workshop Planner</p>
          <h1 className="font-display text-5xl font-extrabold uppercase tracking-tight text-cream sm:text-6xl">
            Build Calculator
          </h1>
          <p className="mt-3 max-w-2xl text-base text-ink-muted-dark sm:text-lg">
            Planning your next build? Select your moped and performance tier to
            get a recommended parts list with cost estimates.
          </p>
        </div>
      </section>

      {/* Calculator Section */}
      <section className="py-8">
        <BuildCalculator />
      </section>

      {/* Build Wisdom Section */}
      <section className="border-t border-cream/15 bg-ink py-16 text-cream">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="spec-label mb-2 text-center text-amber">
            Shop Floor Rules
          </p>
          <h2 className="mb-10 text-center font-display text-3xl font-extrabold uppercase tracking-tight text-cream sm:text-4xl">
            Build Wisdom
          </h2>
          <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-3">
            {BUILD_WISDOM.map((item) => (
              <div
                key={item.title}
                className="rounded-[3px] border border-cream/20 bg-graphite p-6"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-amber/40 bg-ink text-amber">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-cream">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted-dark">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trusted Vendors Section */}
      <section className="border-t border-ink/20 bg-putty/55 py-14 text-center">
        <div className="mx-auto max-w-3xl px-4">
          <p className="spec-label mb-2 text-rust">Parts Sources</p>
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-ink sm:text-4xl">
            Trusted Vendors
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-muted sm:text-base">
            These are the shops we trust for quality moped parts. Support the
            community—buy from moped specialists.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href="https://www.treatland.tv"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-amber"
            >
              Treatland
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://www.1977mopeds.com"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline"
            >
              1977 Mopeds
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://www.myronsmopeds.com"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline"
            >
              Myron&apos;s Mopeds
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
