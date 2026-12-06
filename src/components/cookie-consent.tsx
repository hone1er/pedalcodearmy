"use client";

import { useState, useEffect } from "react";
import { X, Cookie } from "lucide-react";
import Link from "next/link";

const COOKIE_CONSENT_KEY = "pca-cookie-consent";

export function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!consent) {
      const timer = setTimeout(() => setShowBanner(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
    document.cookie = `${COOKIE_CONSENT_KEY}=accepted; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    setShowBanner(false);
  };

  const handleDecline = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, "declined");
    document.cookie = `${COOKIE_CONSENT_KEY}=declined; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50">
      <div className="mx-auto max-w-3xl rounded-[3px] border-2 border-ink bg-cream text-ink">
        <div className="flex items-start gap-4 p-4 sm:p-5">
          <div className="hidden h-9 w-9 flex-shrink-0 items-center justify-center rounded-[2px] border border-ink/20 bg-putty text-ink sm:flex">
            <Cookie className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h3 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
              Cookie Notice
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">
              We use cookies to remember your shopping cart and improve your
              experience. We don&apos;t sell your data or use tracking cookies
              for advertising. By clicking &quot;Accept&quot;, you consent to
              our use of cookies.{" "}
              <Link
                href="/privacy"
                className="font-medium text-rust underline underline-offset-4 hover:text-rust-dark"
              >
                Learn more
              </Link>
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleAccept}
                className="btn-amber px-4 py-2"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={handleDecline}
                className="btn-outline px-4 py-2"
              >
                Decline
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDecline}
            className="flex-shrink-0 rounded-[2px] p-1 text-ink-muted transition-colors hover:bg-putty hover:text-ink"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function hasCookieConsent(): boolean {
  if (typeof window === "undefined") return false;
  const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
  return consent === "accepted";
}
