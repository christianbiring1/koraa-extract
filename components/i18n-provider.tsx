"use client";

import { createContext, useContext, type ReactNode } from "react";
import { defaultMessages, type Locale, type Messages } from "@/lib/i18n";

type I18nValue = {
  locale: Locale;
  m: Messages;
};

const I18nContext = createContext<I18nValue>({
  locale: "en",
  m: defaultMessages,
});

export function I18nProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Messages;
  children: ReactNode;
}) {
  return (
    <I18nContext.Provider value={{ locale, m: messages }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
