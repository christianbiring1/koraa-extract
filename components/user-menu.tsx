"use client";

import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/actions/auth";
import { initials } from "@/lib/format";
import { normalizeTheme, THEME_COOKIE, type Theme } from "@/lib/theme";
import { useI18n } from "./i18n-provider";
import {
  CheckIcon,
  ChevronDownIcon,
  LogoutIcon,
  PaletteIcon,
} from "./icons";

const themeOptions: { value: Theme; labelKey: "light" | "system" | "dark" }[] = [
  { value: "light", labelKey: "light" },
  { value: "system", labelKey: "system" },
  { value: "dark", labelKey: "dark" },
];

export function UserMenu({
  name,
  isAdmin,
  theme: initialTheme,
  variant = "desktop",
}: {
  name: string;
  isAdmin: boolean;
  theme: Theme;
  variant?: "desktop" | "mobile";
}) {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(true);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setTheme(normalizeTheme(document.documentElement.dataset.theme));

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

  function chooseTheme(next: Theme) {
    setTheme(next);
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.dataset.theme = next;
  }

  const role = isAdmin ? m.nav.administrator : m.nav.member;

  return (
    <div className={`user-menu ${variant}`} ref={rootRef}>
      {variant === "desktop" ? (
        <button
          type="button"
          className="user-chip user-menu-trigger"
          onClick={() => setOpen((current) => !current)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={m.utility.openAccountMenu}
        >
          <span className="avatar">{initials(name)}</span>
          <span className="user-chip-text">
            <strong>{name}</strong>
            <span>{role}</span>
          </span>
          <ChevronDownIcon
            className={`user-menu-chevron ${open ? "is-open" : ""}`}
          />
        </button>
      ) : (
        <button
          type="button"
          className="mobile-avatar-trigger"
          onClick={() => setOpen((current) => !current)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={m.utility.openAccountMenu}
        >
          <span className="avatar avatar-sm">{initials(name)}</span>
        </button>
      )}

      {open && (
        <div className={`user-menu-panel is-${variant}`} role="menu">
          <div className="user-menu-identity">
            <span className="avatar">{initials(name)}</span>
            <span className="user-menu-identity-text">
              <strong>{name}</strong>
              <span>{role}</span>
            </span>
          </div>

          <div className="user-menu-section">
            <button
              type="button"
              className="user-menu-heading"
              onClick={() => setAppearanceOpen((current) => !current)}
              aria-expanded={appearanceOpen}
            >
              <PaletteIcon className="user-menu-heading-icon" />
              <span>{m.utility.appearance}</span>
              <ChevronDownIcon
                className={`user-menu-heading-chevron ${
                  appearanceOpen ? "" : "is-closed"
                }`}
              />
            </button>

            {appearanceOpen && (
              <div className="theme-options">
                {themeOptions.map((option) => {
                  const selected = theme === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      className={`theme-option ${selected ? "is-selected" : ""}`}
                      onClick={() => chooseTheme(option.value)}
                    >
                      <span>{m.utility[option.labelKey]}</span>
                      {selected && <CheckIcon className="theme-check" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="user-menu-divider" />

          <form action={logoutAction}>
            <button className="user-menu-logout" type="submit" role="menuitem">
              <LogoutIcon />
              <span>{m.nav.signOut}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
