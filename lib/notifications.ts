import { formatMoney, formatMonth, type Currency } from "./format";
import { interpolate, type Locale, type Messages } from "./i18n";

export type SavingsReminder = {
  id: string;
  month: string;
  amount: number;
  outstanding: number;
  nextMonth: string;
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  href: string;
};

export function isNotificationDay(date: Date = new Date()): boolean {
  return date.getUTCDay() === 1;
}

export function deriveSavingsReminders(
  months: { month: string }[],
  borrowings: {
    id: string;
    month: string;
    amount: number;
    outstanding: number;
  }[]
): SavingsReminder[] {
  const monthKeys = months.map((item) => item.month).sort();
  const reminders: SavingsReminder[] = [];

  for (const borrowing of borrowings) {
    if (borrowing.outstanding <= 0) continue;

    const nextMonth = monthKeys.find((key) => key > borrowing.month);
    if (!nextMonth) continue;

    reminders.push({
      id: borrowing.id,
      month: borrowing.month,
      amount: borrowing.amount,
      outstanding: borrowing.outstanding,
      nextMonth,
    });
  }

  return reminders;
}

export function buildSavingsNotifications(
  reminders: SavingsReminder[],
  messages: Messages,
  locale: Locale,
  currency: Currency,
  now: Date = new Date()
): AppNotification[] {
  if (!isNotificationDay(now)) return [];

  return reminders.map((reminder) => {
    const monthLabel = formatMonth(reminder.month, "long", locale);
    return {
      id: reminder.id,
      title: interpolate(messages.notifications.borrowReminderTitle, {
        month: monthLabel,
      }),
      body: interpolate(messages.notifications.borrowReminderBody, {
        amount: formatMoney(reminder.outstanding, currency, locale),
        month: monthLabel,
      }),
      href: `/savings?month=${reminder.nextMonth}`,
    };
  });
}
