"use client";

import React, { useState } from "react";
import { Instagram, Youtube, ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

type MemberMoped = {
  name: string;
  image: string;
  setup?: Record<string, string | undefined>;
};

const EUROPEAN_MEMBERS = [
  {
    name: "Driss",
    country: "France",
    image: "/images/euros/driss/driss.jpeg",
    instagram: "driss_blz",
    bio: "Our first French dude!",
    mopeds: [
      { name: "Maxi S", image: "/images/euros/driss/blue_maxi.jpeg" },
      { name: "Maxi", image: "/images/euros/driss/silver_maxi.jpeg" },
      { name: "Maxi", image: "/images/euros/driss/black_maxi.jpeg" },
      { name: "Maxi", image: "/images/euros/driss/grey_maxi.jpeg" },
      { name: "Puch Magnum", image: "/images/euros/driss/puch_magnum.jpeg" },
      { name: "Puch Magnum", image: "/images/euros/driss/red_magnum.jpeg" },
      { name: "X-10s", image: "/images/euros/driss/x_10s.jpeg" },
    ],
  },
  {
    name: "Nils Rösner",
    country: "Germany",
    image: "/images/euros/nils/nils.jpeg",
    instagram: "rosnernils",
    bio: "Representing Germany!",
    mopeds: [
      {
        name: "KTM Hobby & Piaggio Ciao",
        image: "/images/euros/nils/ktm_ciao.jpeg",
      },
      {
        name: "Zündapp Bergsteiger/434",
        image: "/images/euros/nils/zundapp.jpeg",
      },
    ],
  },
];

const members = [
  {
    name: "Joe Villavicencio",
    bio: "Founder, moped whisperer, and designated 'are we lost?' guy",
    mopeds: [
      {
        name: "Magnum II",
        image: "/images/honesMopeds/magnum.JPG",
        setup: {
          kit: "puch treat kit party - 70cc TCCD kit / CUSTOM cut head",
          carb: "Dellorto 15.15 SHA",
          pipe: "Black Pipe",
        },
      },
      {
        name: "Derbi Variant TT",
        image: "/images/honesMopeds/derbi.jpeg",
        setup: {
          kit: "stock",
          carb: "Dellorto 15.15 SHA",
          pipe: "Tecno Boss",
          variator: "Stock",
        },
      },
      {
        name: "Derbi Variant SL '79",
        image: "/images/honesMopeds/blackderbisl.jpeg",
        setup: {
          kit: "Autisa 65cc",
          carb: "Dellorto 15.15 SHA",
          pipe: "Estoril",
          variator: "Hobbit X-treme clutch bell w/ TJT",
        },
      },
      {
        name: "Derbi Variant SL '86",
        image: "/images/honesMopeds/whitederbisl.jpeg",
        setup: {
          kit: "stock",
          carb: "Dellorto 15.15 SHA",
          pipe: "Tecno Boss",
          variator: "Stock",
        },
      },
      {
        name: "Derbi RD 50",
        image: "/images/honesMopeds/rd50.jpeg",
        setup: {
          kit: "Metrakit 65cc",
          carb: "Dellorto 15.15 SHA",
          pipe: "Stock",
          variator: "TJT",
        },
      },
      {
        name: "Maxi N",
        image: "/images/honesMopeds/maxi_n.JPG",
        setup: {
          kit: "Mystery Kit",
          carb: "Dellorto 15.15 SHA",
          pipe: "Tecno Boss",
        },
      },
      {
        name: "Little Yellow Maxi",
        image: "/images/honesMopeds/maxi.JPG",
        setup: {
          kit: "Stock",
          carb: "Dellorto 14 SHA",
          pipe: "Tecno Boss",
        },
      },
      {
        name: "Hobbit PA 50I",
        image: "/images/honesMopeds/redracehobbit.jpeg",
        setup: {
          kit: "Polini 70cc",
          carb: "Mikuni VM20",
          pipe: "Custom Crank Pipes",
          variator: "Treats",
        },
      },
      {
        name: "Hobbit PA 50II",
        image: "/images/honesMopeds/yellowhobbit.jpeg",
        setup: {
          kit: "DR kit",
          carb: "Stock clone",
          pipe: "Stock pipe",
          variator: "Treats",
        },
      },
      {
        name: "Hobbit PA 50II (CRASHED - RIP)",
        image: "/images/honesMopeds/hobbit.jpeg",
        setup: {
          kit: "Stocko shocko",
          carb: "Mikuni VM20",
          pipe: "Proma",
          variator: "Treats Prototype",
        },
      },
      {
        name: "Garelli SSXL LTD",
        image: "/images/honesMopeds/ssxl.jpeg",
      },
    ],
    instagram: "hone1er",
    youtube: "https://www.youtube.com/@joevillavicencio4718",
    img: "hone.jpeg",
  },
  {
    name: "Joshua Willing",
    bio: "Early member, moped mechanic extraordinaire, and collector of 'spare parts'",
    mopeds: [
      {
        name: "Maxi",
        image: "/images/jdubsMopeds/maxi.JPG",
      },
    ],
    instagram: "femoresroom",
    youtube: "https://www.youtube.com/@benalbuckets",
    img: "jdub.jpg",
  },
  {
    name: "Isabel Muñoz",
    bio: "First lady of the group, moped rider, and snack provider",
    mopeds: [
      {
        name: "Hobbit",
        image: "/images/izzysMopeds/redhobbit.jpeg",
      },
    ],
    instagram: "isssssabel_m",
    youtube: "https://www.youtube.com/@benalbuckets",
    img: "izzy.jpeg",
  },
  {
    name: "Alex Baranda",
    bio: "Early member, another skater, and the researcher of moped mods",
    mopeds: [
      {
        name: "Dirt Hobbit",
        image: "/images/alexsMopeds/dirthobbit.jpeg",
      },
    ],
    instagram: "sensifunoner",
    youtube: "https://www.youtube.com/@benalbuckets",
    img: "alex.jpeg",
  },
  {
    name: "Lydia Vieyra",
    bio: "Hobbit enjoyer and the group's morale booster",
    mopeds: [
      {
        name: "Maxi",
        image: "/images/alexsMopeds/maxi.jpeg",
      },
    ],
    instagram: "lydia_deets_",
    youtube: "https://www.youtube.com/@benalbuckets",
    img: "lydia.jpeg",
  },
];

export default function MemberShowcase() {
  const [activeCollection, setActiveCollection] = useState<MemberMoped[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showSetup, setShowSetup] = useState(false);

  const selectedMoped =
    selectedIndex !== null ? (activeCollection[selectedIndex] ?? null) : null;

  const openLightbox = (collection: MemberMoped[], idx: number) => {
    setActiveCollection(collection);
    setSelectedIndex(idx);
    setShowSetup(false);
  };

  const closeLightbox = () => {
    setSelectedIndex(null);
    setShowSetup(false);
  };

  const stepMoped = (delta: number) => {
    if (selectedIndex === null || activeCollection.length === 0) return;
    setShowSetup(false);
    setSelectedIndex(
      (selectedIndex + delta + activeCollection.length) %
        activeCollection.length,
    );
  };

  return (
    <div>
      {/* Header Band */}
      <section className="border-b-2 border-ink bg-ink py-14 text-cream sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="spec-label mb-2 text-amber">The Roster · East Bay</p>
          <h1 className="font-display text-5xl font-extrabold uppercase tracking-tight text-cream sm:text-6xl">
            Meet the Pedal Code Army
          </h1>
          <p className="mt-3 max-w-2xl text-base text-ink-muted-dark sm:text-lg">
            The riders, mechanics, and vintage two-stroke collections keeping
            the crew moving.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        {/* Core Crew */}
        <div className="space-y-8" id="members">
          {members.map((member) => (
            <article
              key={member.name}
              className="rounded-[3px] border-2 border-ink bg-cream p-6"
            >
              <div className="grid gap-8 md:grid-cols-12">
                {/* Member Profile */}
                <div className="flex flex-col items-center text-center md:col-span-4 md:items-start md:border-r md:border-ink/15 md:pr-6 md:text-left">
                  <div className="relative mb-4 aspect-square w-40 overflow-hidden rounded-[3px] border-2 border-ink bg-putty md:w-full md:max-w-[220px]">
                    <Image
                      src={`/images/${member.img}`}
                      alt={member.name}
                      fill
                      sizes="220px"
                      className="object-cover"
                    />
                  </div>
                  <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-ink">
                    {member.name}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {member.bio}
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    <Link
                      href={`https://instagram.com/${member.instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${member.name} on Instagram`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-ink/25 bg-paper text-ink transition-colors hover:border-ink hover:bg-ink hover:text-amber"
                    >
                      <Instagram size={16} />
                    </Link>
                    <Link
                      href={member.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${member.name} on YouTube`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-ink/25 bg-paper text-ink transition-colors hover:border-ink hover:bg-ink hover:text-amber"
                    >
                      <Youtube size={16} />
                    </Link>
                  </div>
                </div>

                {/* Moped Collection */}
                <div className="md:col-span-8">
                  <div className="mb-4 flex items-center justify-between border-b border-ink/15 pb-2.5">
                    <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-ink">
                      Moped Collection
                    </h3>
                    <span className="font-mono text-xs text-ink-muted">
                      {member.mopeds.length}{" "}
                      {member.mopeds.length === 1 ? "bike" : "bikes"}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {member.mopeds.map((moped, mopedIndex) => (
                      <button
                        key={`${member.name}-${moped.name}-${mopedIndex}`}
                        type="button"
                        onClick={() => openLightbox(member.mopeds, mopedIndex)}
                        className="group overflow-hidden rounded-[3px] border border-ink/20 bg-paper text-left transition-colors duration-150 hover:border-ink"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-putty">
                          <Image
                            src={moped.image}
                            alt={moped.name}
                            fill
                            sizes="(max-width: 640px) 100vw, 33vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          {"setup" in moped && moped.setup && (
                            <span className="absolute right-2 top-2 rounded-[2px] border border-ink bg-amber px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
                              Specs
                            </span>
                          )}
                        </div>
                        <div className="border-t border-ink/15 px-3 py-2.5">
                          <p className="truncate font-display text-lg font-bold uppercase tracking-wide text-ink group-hover:text-rust">
                            {moped.name}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* European Division */}
        <section className="mt-16" id="european-members">
          <div className="mb-8 border-b border-ink/20 pb-4">
            <p className="spec-label mb-1 text-rust">International Chapters</p>
            <h2 className="font-display text-4xl font-extrabold uppercase tracking-tight text-ink">
              European Division
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Shoutout to our European members/pledges, bringing the moped love
              across the pond!
            </p>
          </div>

          <div className="space-y-8">
            {EUROPEAN_MEMBERS.map((member) => (
              <article
                key={member.name}
                className="rounded-[3px] border-2 border-ink bg-cream p-6"
              >
                <div className="grid gap-8 md:grid-cols-12">
                  <div className="flex flex-col items-center text-center md:col-span-4 md:items-start md:border-r md:border-ink/15 md:pr-6 md:text-left">
                    <div className="relative mb-4 aspect-square w-40 overflow-hidden rounded-[3px] border-2 border-ink bg-putty md:w-full md:max-w-[220px]">
                      <Image
                        src={member.image}
                        alt={member.name}
                        fill
                        sizes="220px"
                        className="object-cover object-top"
                      />
                    </div>
                    <span className="mb-1 inline-block rounded-[2px] border border-ink bg-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber">
                      {member.country}
                    </span>
                    <h3 className="font-display text-3xl font-extrabold uppercase tracking-wide text-ink">
                      {member.name}
                    </h3>
                    <p className="mt-1 text-sm text-ink-muted">{member.bio}</p>
                    <div className="mt-4">
                      <Link
                        href={`https://instagram.com/${member.instagram}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${member.name} on Instagram`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-ink/25 bg-paper text-ink transition-colors hover:border-ink hover:bg-ink hover:text-amber"
                      >
                        <Instagram size={16} />
                      </Link>
                    </div>
                  </div>

                  <div className="md:col-span-8">
                    <div className="mb-4 flex items-center justify-between border-b border-ink/15 pb-2.5">
                      <h4 className="font-display text-xl font-extrabold uppercase tracking-wide text-ink">
                        Moped Collection
                      </h4>
                      <span className="font-mono text-xs text-ink-muted">
                        {member.mopeds.length}{" "}
                        {member.mopeds.length === 1 ? "bike" : "bikes"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {member.mopeds.map((moped, mopedIndex) => (
                        <button
                          key={`${member.name}-${moped.name}-${mopedIndex}`}
                          type="button"
                          onClick={() => openLightbox(member.mopeds, mopedIndex)}
                          className="group overflow-hidden rounded-[3px] border border-ink/20 bg-paper text-left transition-colors duration-150 hover:border-ink"
                        >
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-putty">
                            <Image
                              src={moped.image}
                              alt={moped.name}
                              fill
                              sizes="(max-width: 640px) 100vw, 25vw"
                              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="border-t border-ink/15 px-3 py-2">
                            <p className="truncate font-display text-base font-bold uppercase tracking-wide text-ink group-hover:text-rust">
                              {moped.name}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Shared Lightbox Dialog */}
      <Dialog
        open={selectedMoped !== null}
        onOpenChange={(open) => !open && closeLightbox()}
      >
        {selectedMoped && (
          <DialogContent className="max-w-3xl rounded-[3px] border-2 border-ink bg-cream p-5 text-ink">
            {!showSetup ? (
              <DialogHeader>
                <DialogTitle className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                  {selectedMoped.name}
                </DialogTitle>
                <div className="relative mt-3 h-[65vh] w-full overflow-hidden rounded-[2px] border border-ink/20 bg-ink">
                  {activeCollection.length > 1 && (
                    <button
                      type="button"
                      onClick={() => stepMoped(-1)}
                      aria-label="Previous moped"
                      className="absolute left-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[2px] border border-cream/30 bg-ink/85 text-cream transition-colors hover:border-amber hover:text-amber"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                  )}
                  <Image
                    src={selectedMoped.image}
                    alt={selectedMoped.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 768px"
                    className="object-contain"
                  />
                  {activeCollection.length > 1 && (
                    <button
                      type="button"
                      onClick={() => stepMoped(1)}
                      aria-label="Next moped"
                      className="absolute right-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[2px] border border-cream/30 bg-ink/85 text-cream transition-colors hover:border-amber hover:text-amber"
                    >
                      <ArrowRight className="h-5 w-5" />
                    </button>
                  )}
                </div>
              </DialogHeader>
            ) : (
              <DialogHeader>
                <DialogTitle className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink">
                  {selectedMoped.name} — Setup
                </DialogTitle>
                <div className="spec-rule my-3" aria-hidden="true" />
                {selectedMoped.setup && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {Object.entries(selectedMoped.setup).map(([key, value]) => (
                      <div
                        key={key}
                        className="rounded-[2px] border border-ink/15 bg-paper p-3"
                      >
                        <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-rust">
                          {key}
                        </h4>
                        <p className="mt-1 text-sm font-medium text-ink">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </DialogHeader>
            )}
            <DialogFooter className="mt-4">
              {selectedMoped.setup && (
                <button
                  type="button"
                  onClick={() => setShowSetup((prev) => !prev)}
                  className="btn-amber"
                >
                  {showSetup ? "Back to Photo" : "View Build Setup"}
                </button>
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
