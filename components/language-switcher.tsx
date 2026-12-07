"use client";

import { useEffect, useRef, useState } from "react";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n";
import { useI18n } from "./i18n-provider";
import { CheckIcon, ChevronDownIcon, GlobeIcon } from "./icons";

const options: { value: Locale; labelKey: "english" | "french" }[] = [
  { value: "en", labelKey: "english" },
  { value: "fr", labelKey: "french" },
];

export function LanguageSwitcher() {
  const { locale, m } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function choose(next: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  }

  const currentLabel =
    locale === "fr" ? m.utility.french : m.utility.english;

  return (
    <div className="language-switcher" ref={rootRef}>
      <button
        type="button"
        className="utility-pill"
        onClick={() => setOpen((current) => !current)}
        aria-label={m.utility.language}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <GlobeIcon className="utility-globe" />
        <span>{currentLabel}</span>
        <ChevronDownIcon className={`utility-chevron ${open ? "is-open" : ""}`} />
      </button>

      {open && (
        <div
          className="utility-popover language-popover"
          role="listbox"
          aria-label={m.utility.language}
        >
          {options.map((option) => {
            const selected = option.value === locale;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={`utility-option ${selected ? "is-selected" : ""}`}
                onClick={() => choose(option.value)}
              >
                <span>{m.utility[option.labelKey]}</span>
                {selected && <CheckIcon className="utility-check" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
