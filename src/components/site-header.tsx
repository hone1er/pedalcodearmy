"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Loader2, Menu, ShoppingCart, X } from "lucide-react";
import { useCart } from "@/components/cart-context";

const NAV_ITEMS = [
  { href: "/stable", label: "The Stable" },
  { href: "/shop", label: "Shop" },
  { href: "/members", label: "The Dudes" },
  { href: "/build-calculator", label: "Build Calc" },
  { href: "/game", label: "City Runner" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { itemCount, setIsOpen: setCartOpen, isLoading } = useCart();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-cream/15 border-t-2 border-t-amber bg-ink text-cream">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand lockup */}
        <Link
          href="/"
          className="group flex items-center gap-3 focus-visible:rounded-[2px]"
          aria-label="Pedal Code Army Home"
        >
          <div className="relative h-9 w-9 overflow-hidden rounded-[2px] border border-cream/25 bg-graphite transition-transform duration-150 group-hover:-rotate-2">
            <Image
              src="/images/pedalcode.jpeg"
              alt="Pedal Code Army emblem"
              fill
              sizes="36px"
              className="object-cover"
              priority
            />
          </div>
          <span className="font-display text-2xl font-extrabold uppercase tracking-wide text-cream transition-colors duration-150 group-hover:text-amber">
            Pedal Code Army
          </span>
        </Link>

        {/* Desktop Nav + Cart */}
        <div className="hidden h-full items-center gap-6 md:flex">
          <nav
            aria-label="Primary navigation"
            className="flex h-full items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-full items-center px-3 font-mono text-xs uppercase tracking-[0.12em] transition-colors duration-150 ${
                    active
                      ? "text-amber"
                      : "text-cream/80 hover:text-cream"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-3 bottom-0 h-[2px] bg-amber"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping cart (${itemCount} items)`}
            className="inline-flex h-9 items-center gap-2 rounded-[2px] border border-cream/25 bg-graphite px-3 font-mono text-xs font-bold uppercase tracking-[0.1em] text-cream transition-colors duration-150 hover:border-amber hover:bg-amber hover:text-ink"
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ShoppingCart className="h-3.5 w-3.5" />
            )}
            <span>Cart</span>
            <span
              className={`inline-flex min-w-[1.25rem] items-center justify-center rounded-[2px] px-1 py-0.5 text-[10px] font-bold leading-none ${
                itemCount > 0
                  ? "bg-amber text-ink"
                  : "bg-cream/15 text-cream/80"
              }`}
            >
              {itemCount}
            </span>
          </button>
        </div>

        {/* Mobile Actions: Persistent Cart + Menu Trigger */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping cart (${itemCount} items)`}
            className="relative inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-cream/25 bg-graphite px-3 font-mono text-xs font-bold text-cream transition-colors duration-150 hover:border-amber hover:text-amber"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShoppingCart className="h-4 w-4" />
            )}
            <span
              className={`inline-flex min-w-[1.15rem] items-center justify-center rounded-[2px] px-1 py-0.5 text-[10px] font-bold leading-none ${
                itemCount > 0
                  ? "bg-amber text-ink"
                  : "bg-cream/15 text-cream/80"
              }`}
            >
              {itemCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-cream/25 bg-graphite text-cream transition-colors duration-150 hover:border-amber hover:text-amber"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        id="mobile-nav-drawer"
        hidden={!mobileOpen}
        className="border-t border-cream/15 bg-ink px-4 pb-6 pt-3 md:hidden"
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[44px] items-center justify-between rounded-[2px] border px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] transition-colors duration-150 ${
                  active
                    ? "border-amber bg-amber text-ink"
                    : "border-transparent text-cream/85 hover:border-cream/20 hover:bg-graphite"
                }`}
              >
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-4 flex items-center justify-between border-t border-cream/15 pt-4 font-mono text-xs text-ink-muted-dark">
          <span>Oakland, CA</span>
          <a
            href="tel:+15103897975"
            className="text-amber transition-colors hover:text-cream"
          >
            (510) 389-7975
          </a>
        </div>
      </div>
    </header>
  );
}
