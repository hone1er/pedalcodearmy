"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Wrench,
  MapPin,
  Calendar,
  Youtube,
  Instagram,
  Bike,
  ArrowUpRight,
  Gamepad2,
  Printer,
  Sliders,
  Phone,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const GARAGE_LINKS = [
  {
    href: "/stable",
    icon: Bike,
    tag: "Fleet Index",
    title: "The Stable",
    description:
      "Browse 27+ mopeds from our fleet. Filter by make, compare builds, and get inspired for your next project.",
    cta: "Explore Fleet",
  },
  {
    href: "/shop",
    icon: Printer,
    tag: "3D Printed",
    title: "Speed Shop",
    description:
      "Replacement parts for vintage mopeds manufacturers forgot about—with live inventory and interactive 3D part previews.",
    cta: "Browse Parts",
  },
  {
    href: "/members",
    icon: Sliders,
    tag: "The Crew",
    title: "The Dudes",
    description:
      "Meet the East Bay riders, wrenches, and international chapter members keeping two-stroke culture alive.",
    cta: "Meet the Crew",
  },
  {
    href: "/game",
    icon: Gamepad2,
    tag: "Simulator & Arcade",
    title: "Ran When Parked",
    description:
      "Diagnose real 2-stroke symptoms, tune carbs on East Bay shakedown rides, and dodge Oakland traffic in Street Runner mode.",
    cta: "Play Now",
  },
] as const;

const WEEKLY_ACTIVITIES = [
  {
    icon: Calendar,
    label: "Weekly Ride",
    title: "Moped Mondays",
    description:
      "Every Monday at some time in the evening at some place in the East Bay. Where we go? Nobody knows. Or maybe you know! BYO Moped (Borrowing is cool too).",
  },
  {
    icon: Wrench,
    label: "Garage Night",
    title: "Tinkerer's Paradise",
    description:
      "We'll help you fix that rattling noise. 60% of the time, it works every time! You gotta supply the parts though and maybe some beer. Let's get you rolling!",
  },
  {
    icon: MapPin,
    label: "Local Routes",
    title: "East Bay Explorer",
    description:
      "Discover hidden gems and the best taco trucks. Getting lost is half the fun! Which is good because we get lost a lot.",
  },
] as const;

export default function PedalCodeArmyLanding() {
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [inquiryName, setInquiryName] = useState("");
  const [inquiryType, setInquiryType] = useState("");

  const mailtoHref = `mailto:pedalcodearmy@gmail.com?subject=${encodeURIComponent(inquiryType || "Inquiry")}&body=${encodeURIComponent(`Hi, I'm ${inquiryName}.\n\n${inquiryMessage}`)}`;

  return (
    <div>
      {/* Hero Section */}
      <section className="relative isolate flex min-h-[78vh] items-end overflow-hidden border-b-2 border-ink bg-ink text-cream sm:min-h-[82vh]">
        <Image
          src="/images/mili-magnum-grizzly.JPG"
          alt="Pedal Code Army moped gang cruising through the East Bay"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_57%]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/20"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-14 pt-28 sm:px-6 sm:pb-20">
          <div className="max-w-2xl animate-reveal-up">
            <p className="spec-label mb-3 inline-block rounded-[2px] bg-amber px-2.5 py-1 text-ink">
              East Bay Moped Crew · Est. Recently
            </p>
            <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-cream sm:text-7xl">
              Welcome to Pedal Code Army
            </h1>
            <p className="mt-4 max-w-xl text-lg text-cream/85 sm:text-xl">
              East Bay&apos;s most entertaining moped gang. Riding together,
              skating together, and keeping vintage two-strokes on the road.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="#contact" className="btn-amber">
                Get in Touch
              </Link>
              <Link href="/stable" className="btn-outline-dark">
                Browse The Stable
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="border-b border-ink/20 bg-paper py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-[3px] border-2 border-ink bg-ink">
                <div className="relative aspect-[4/3] w-full">
                  <Image
                    src="/images/hone-derbi-grizzly.JPG"
                    alt="Founder Joe with his vintage mopeds in the East Bay"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex items-center justify-between border-t border-cream/15 bg-ink px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-ink-muted-dark">
                  <span>Fig. 01 — Founder&apos;s Derbi</span>
                  <span className="text-amber">Two-Stroke Club</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="spec-label mb-2 text-rust">The Backstory</p>
              <h2 className="font-display text-4xl font-extrabold uppercase tracking-tight text-ink sm:text-5xl">
                About Our Moped Madness
              </h2>
              <div className="spec-rule my-6" aria-hidden="true" />
              <div className="space-y-4 text-base leading-relaxed text-ink/90 sm:text-lg">
                <p>
                  Born from the streets of East Bay, Pedal Code Army was started
                  by Joe Villavicencio. We&apos;re a crew of skateboarders who
                  also fell in love with the thrill of riding mopeds.
                </p>
                <p>
                  Our mission? To cruise the streets, have a blast, and maybe
                  help you fix that moped you impulse-bought on Craigslist at 2
                  AM.
                </p>
                <p className="text-ink-muted">
                  Just good vibes, the sweet smell of two-stroke engines, and
                  occasionally getting lost in Oakland.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-ink/20 pt-6">
                <div>
                  <p className="font-display text-3xl font-extrabold text-ink">
                    27+
                  </p>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    Bikes in Fleet
                  </p>
                </div>
                <div>
                  <p className="font-display text-3xl font-extrabold text-ink">
                    50cc+
                  </p>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    Pre-Mix Only
                  </p>
                </div>
                <div>
                  <p className="font-display text-3xl font-extrabold text-ink">
                    100%
                  </p>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    Garage Built
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Garage Directory / Features Section */}
      <section className="border-b border-cream/15 bg-ink py-16 text-cream sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="spec-label mb-2 text-amber">Inside the Garage</p>
              <h2 className="font-display text-4xl font-extrabold uppercase tracking-tight text-cream sm:text-5xl">
                Tools, Parts &amp; Fleet
              </h2>
            </div>
            <p className="max-w-md text-sm text-ink-muted-dark">
              Everything we build, ride, and print—from custom PETG and PAHT-CF
              replacement parts to an endless runner through the East Bay.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GARAGE_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between rounded-[3px] border border-cream/20 bg-graphite p-6 transition-colors duration-150 hover:border-amber"
              >
                <div>
                  <div className="mb-5 flex items-center justify-between">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-cream/20 bg-ink text-amber transition-colors duration-150 group-hover:border-amber group-hover:bg-amber group-hover:text-ink">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted-dark">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-cream">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted-dark">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-cream/10 pt-4 font-mono text-xs font-bold uppercase tracking-wider text-amber">
                  <span>{item.cta}</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>

          {/* PREMIX is a page of its own, outside the app, so it gets a plain link. */}
          <a
            href="/premix"
            className="group mt-4 grid overflow-hidden rounded-[3px] border border-cream/20 bg-graphite transition-colors duration-150 hover:border-amber lg:grid-cols-2"
          >
            <div className="relative aspect-[40/21] border-b border-cream/20 lg:border-b-0 lg:border-r">
              <Image
                src="/images/premix.png"
                alt="PREMIX title screen: a rusty orange moped in a garage doorway, port cranes at sunset behind it and a grey dog beside it"
                fill
                sizes="(max-width: 1024px) 100vw, 552px"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                  <span className="spec-label text-amber">
                    New in the Arcade
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted-dark">
                    Phone or Computer
                  </span>
                </div>
                <h3 className="font-display text-4xl font-extrabold uppercase tracking-wide text-cream sm:text-5xl">
                  Premix
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted-dark sm:text-base">
                  An open-world moped game set around the Bay. Run pizzas, fix
                  up a Craigslist find, learn to wheelie, and when your bike
                  gets stolen, go find who took it. Plays in your browser, on a
                  phone or a computer.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-cream/10 pt-4 font-mono text-xs font-bold uppercase tracking-wider text-amber">
                <span>Go Ride</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </div>
            </div>
          </a>
        </div>
      </section>

      {/* Weekly Wobbles Section */}
      <section
        id="rides"
        className="border-b border-ink/20 bg-putty/55 py-16 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-12 max-w-2xl">
            <p className="spec-label mb-2 text-rust">How We Roll</p>
            <h2 className="font-display text-4xl font-extrabold uppercase tracking-tight text-ink sm:text-5xl">
              Weekly Wobbles
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {WEEKLY_ACTIVITIES.map((activity) => (
              <div
                key={activity.title}
                className="zine-card-interactive flex flex-col p-6"
              >
                <div className="mb-5 flex items-center justify-between">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-[2px] border-2 border-ink bg-amber text-ink">
                    <activity.icon className="h-5 w-5" />
                  </div>
                  <span className="spec-label text-ink-muted">
                    {activity.label}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                  {activity.title}
                </h3>
                <div className="spec-rule my-4" aria-hidden="true" />
                <p className="text-sm leading-relaxed text-ink-muted">
                  {activity.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact & Socials Section */}
      <section id="contact" className="bg-paper py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* Left column: Intro + Follow */}
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <p className="spec-label mb-2 text-rust">Hit Us Up</p>
                <h2 className="font-display text-4xl font-extrabold uppercase tracking-tight text-ink sm:text-5xl">
                  Contact Us
                </h2>
                <p className="mt-4 text-base leading-relaxed text-ink-muted">
                  Need 3D printed moped parts? Looking to buy or sell a moped?
                  Got a ride that needs some love? Drop us a line.
                </p>

                <div className="spec-rule my-8" aria-hidden="true" />

                <div className="space-y-4">
                  <p className="spec-label text-ink-muted">
                    Follow Our Misadventures
                  </p>
                  <p className="text-sm text-ink-muted">
                    Watch us attempt stunts, get lost, and occasionally make it
                    to our destination.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href="https://www.instagram.com/pedalcodearmy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline"
                    >
                      <Instagram className="h-4 w-4" />
                      Instagram
                    </a>
                    <a
                      href="https://www.youtube.com/@benalbuckets"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline"
                    >
                      <Youtube className="h-4 w-4" />
                      YouTube
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-8 rounded-[3px] border border-ink/20 bg-cream p-4">
                <p className="spec-label text-ink-muted">Direct Line</p>
                <a
                  href="tel:+15103897975"
                  className="mt-1 inline-flex items-center gap-2 font-mono text-base font-bold text-ink transition-colors hover:text-rust"
                >
                  <Phone className="h-4 w-4 text-rust" />
                  (510) 389-7975
                </a>
              </div>
            </div>

            {/* Right column: Inquiry Form */}
            <div className="lg:col-span-7">
              <div className="rounded-[3px] border-2 border-ink bg-cream p-6 sm:p-8">
                <div className="mb-6 flex items-center justify-between border-b border-ink/15 pb-4">
                  <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                    Send an Inquiry
                  </h3>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    pedalcodearmy@gmail.com
                  </span>
                </div>

                <form
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    window.location.href = mailtoHref;
                  }}
                >
                  <div>
                    <label
                      htmlFor="inquiry-name"
                      className="spec-label mb-1.5 block text-ink"
                    >
                      Your Name
                    </label>
                    <Input
                      id="inquiry-name"
                      type="text"
                      placeholder="Your Name"
                      className="h-11 bg-paper/50"
                      value={inquiryName}
                      onChange={(e) => setInquiryName(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-type"
                      className="spec-label mb-1.5 block text-ink"
                    >
                      Topic
                    </label>
                    <select
                      id="inquiry-type"
                      className="flex h-11 w-full rounded-[2px] border border-ink/30 bg-paper/50 px-3 py-2 text-sm text-ink transition-colors focus-visible:border-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink"
                      value={inquiryType}
                      onChange={(e) => setInquiryType(e.target.value)}
                    >
                      <option value="">What can we help you with?</option>
                      <option value="3D Printed Parts">
                        3D Printed Moped Parts
                      </option>
                      <option value="Moped Sales">Moped Sales</option>
                      <option value="Repairs">Moped Repairs</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-message"
                      className="spec-label mb-1.5 block text-ink"
                    >
                      Message
                    </label>
                    <Textarea
                      id="inquiry-message"
                      placeholder="Tell us more about what you need..."
                      className="bg-paper/50"
                      rows={4}
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                    />
                  </div>

                  <a href={mailtoHref} className="btn-ink w-full py-3.5">
                    Send Inquiry
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
