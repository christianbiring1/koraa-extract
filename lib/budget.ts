export type BucketKey = "essentials" | "family" | "debt" | "wants" | "savings";

export type Bucket = {
  key: BucketKey;
  name: string;
  rate: number;
  icon: string;
};

export type Category = {
  key: string;
  name: string;
  bucket: BucketKey;
  rate: number;
  emoji: string;
  suggested: string;
};

export type CategoryStatus = "on-track" | "watch" | "over";

export type CategorySummary = Category & {
  allocated: number;
  spent: number;
  remaining: number;
  progress: number;
  status: CategoryStatus;
};

export type BucketSummary = Bucket & {
  allocated: number;
  spent: number;
  remaining: number;
  progress: number;
};

export type MonthSummary = {
  salary: number;
  totalSpent: number;
  totalRemaining: number;
  progress: number;
  savingsPlan: number;
  buckets: BucketSummary[];
  categories: CategorySummary[];
};

export const BUCKETS: Bucket[] = [
  { key: "essentials", name: "Essentials", rate: 51, icon: "🛒" },
  { key: "family", name: "Family & Giving", rate: 16, icon: "🤝" },
  { key: "debt", name: "Debt", rate: 7, icon: "💳" },
  { key: "wants", name: "Wants", rate: 5, icon: "🎉" },
  { key: "savings", name: "Savings", rate: 21, icon: "🌱" },
];

export const CATEGORIES: Category[] = [
  { key: "rent", name: "Rent", bucket: "essentials", rate: 22.3, emoji: "🏠", suggested: "20–25%" },
  { key: "food", name: "Food & groceries", bucket: "essentials", rate: 16, emoji: "🍚", suggested: "14–17%" },
  { key: "transport", name: "Transport", bucket: "essentials", rate: 5.5, emoji: "🚗", suggested: "5–7%" },
  { key: "utilities", name: "Utilities", bucket: "essentials", rate: 3, emoji: "💡", suggested: "2.5–3.5%" },
  { key: "airtime", name: "Airtime & data", bucket: "essentials", rate: 1.5, emoji: "📶", suggested: "1–2%" },
  { key: "health", name: "Health", bucket: "essentials", rate: 1.5, emoji: "🏥", suggested: "1–2%" },
  { key: "household", name: "Household", bucket: "essentials", rate: 1.2, emoji: "🧹", suggested: "1–1.5%" },
  { key: "family-support", name: "Family support", bucket: "family", rate: 11.5, emoji: "👨‍👩‍👧", suggested: "10–12%" },
  { key: "church", name: "Church & giving", bucket: "family", rate: 4.5, emoji: "⛪", suggested: "4–5%" },
  { key: "debt", name: "Debt repayment", bucket: "debt", rate: 7, emoji: "💳", suggested: "7%" },
  { key: "eating-out", name: "Eating out & social", bucket: "wants", rate: 3, emoji: "🍽️", suggested: "2–3%" },
  { key: "entertainment", name: "Entertainment & personal", bucket: "wants", rate: 2, emoji: "🎬", suggested: "1.5–2.5%" },
  { key: "emergency-fund", name: "Emergency fund", bucket: "savings", rate: 14, emoji: "🛟", suggested: "13–15%" },
  { key: "goals", name: "Goals", bucket: "savings", rate: 7, emoji: "🎯", suggested: "6–8%" },
];

export const CATEGORY_KEYS = new Set(CATEGORIES.map((category) => category.key));

export const CATEGORY_BY_KEY = new Map(
  CATEGORIES.map((category) => [category.key, category])
);

export function categoriesForBucket(bucket: BucketKey): Category[] {
  return CATEGORIES.filter((category) => category.bucket === bucket);
}

export function rateLabel(rate: number): string {
  return `${Number.isInteger(rate) ? rate : rate.toFixed(1)}%`;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function buildMonthSummary(
  salary: number,
  transactions: { amount: number; subcategory: string }[]
): MonthSummary {
  const spentByCategory = new Map<string, number>();

  for (const transaction of transactions) {
    spentByCategory.set(
      transaction.subcategory,
      round2(
        (spentByCategory.get(transaction.subcategory) ?? 0) + transaction.amount
      )
    );
  }

  const categories: CategorySummary[] = CATEGORIES.map((category) => {
    const allocated = round2((salary * category.rate) / 100);
    const spent = round2(spentByCategory.get(category.key) ?? 0);
    const remaining = round2(allocated - spent);
    const progress = allocated > 0 ? (spent / allocated) * 100 : spent > 0 ? 100 : 0;
    const status: CategoryStatus =
      spent > allocated ? "over" : progress >= 80 ? "watch" : "on-track";

    return {
      ...category,
      allocated,
      spent,
      remaining,
      progress,
      status,
    };
  });

  const buckets: BucketSummary[] = BUCKETS.map((bucket) => {
    const bucketCategories = categories.filter(
      (category) => category.bucket === bucket.key
    );
    const allocated = round2(
      bucketCategories.reduce((sum, category) => sum + category.allocated, 0)
    );
    const spent = round2(
      bucketCategories.reduce((sum, category) => sum + category.spent, 0)
    );
    const remaining = round2(allocated - spent);
    const progress = allocated > 0 ? (spent / allocated) * 100 : spent > 0 ? 100 : 0;

    return { ...bucket, allocated, spent, remaining, progress };
  });

  const totalSpent = round2(
    categories.reduce((sum, category) => sum + category.spent, 0)
  );
  const totalRemaining = round2(salary - totalSpent);
  const progress = salary > 0 ? (totalSpent / salary) * 100 : totalSpent > 0 ? 100 : 0;
  const savingsPlan = buckets.find((bucket) => bucket.key === "savings")?.allocated ?? 0;

  return {
    salary,
    totalSpent,
    totalRemaining,
    progress,
    savingsPlan,
    buckets,
    categories,
  };
}
