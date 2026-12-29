import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { MONTH_COOKIE } from "./format";
import {
  getMessages,
  LOCALE_COOKIE,
  normalizeLocale,
  type Locale,
} from "./i18n";
import { normalizeTheme, THEME_COOKIE, type Theme } from "./theme";

export const getLocale = cache(async (): Promise<Locale> => {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
});

export const getTheme = cache(async (): Promise<Theme> => {
  const store = await cookies();
  return normalizeTheme(store.get(THEME_COOKIE)?.value);
});

export const getRememberedMonth = cache(async (): Promise<string | null> => {
  const store = await cookies();
  return store.get(MONTH_COOKIE)?.value ?? null;
});

export const getI18n = cache(async () => {
  const locale = await getLocale();
  return { locale, m: getMessages(locale) };
});
