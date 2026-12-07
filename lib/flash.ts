import type { Messages } from "./i18n";

export function okMessage(
  code: string | undefined,
  messages: Messages
): string | null {
  if (!code) return null;
  return (messages.flash.ok as Record<string, string>)[code] ?? null;
}

export function errorMessage(
  code: string | undefined,
  messages: Messages
): string | null {
  if (!code) return null;
  return (messages.flash.error as Record<string, string>)[code] ?? null;
}
