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
  overBy: number;
  borrowed: number;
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
  savingsAllocated: number;
  savingsBorrowed: number;
  savingsRepaid: number;
  savingsOutstanding: number;
  savingsAvailable: number;
  savingsBorrowedRemaining: number;
  spendingBudget: number;
  spendingSpent: number;
  budgetExceeded: boolean;
  budgetOverBy: number;
  buckets: BucketSummary[];
  categories: CategorySummary[];
};

export const BORROWED_CATEGORY = "borrowed";

export function isBorrowedCategory(subcategory: string): boolean {
  return subcategory === BORROWED_CATEGORY;
}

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
  transactions: { amount: number; subcategory: string }[],
  options: { repaid?: number } = {}
): MonthSummary {
  const spentByCategory = new Map<string, number>();
  let savingsBorrowed = 0;

  for (const transaction of transactions) {
    if (isBorrowedCategory(transaction.subcategory)) {
      savingsBorrowed = round2(savingsBorrowed + transaction.amount);
      continue;
    }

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
      overBy: round2(Math.max(0, spent - allocated)),
      borrowed: 0,
    };
  });

  const overCategories = categories.filter((category) => category.overBy > 0);
  const totalOverBy = round2(
    overCategories.reduce((sum, category) => sum + category.overBy, 0)
  );

  if (savingsBorrowed > 0 && totalOverBy > 0) {
    if (savingsBorrowed >= totalOverBy) {
      for (const category of overCategories) {
        category.borrowed = category.overBy;
      }
    } else {
      const poolCents = Math.round(savingsBorrowed * 100);
      const totalOverCents = Math.round(totalOverBy * 100);
      const shares = new Map<string, number>();
      let usedCents = 0;

      for (const category of overCategories) {
        const overCents = Math.round(category.overBy * 100);
        const share = Math.min(
          overCents,
          Math.floor((overCents * poolCents) / totalOverCents)
        );
        shares.set(category.key, share);
        usedCents += share;
      }

      let remainder = poolCents - usedCents;
      const ordered = [...overCategories].sort(
        (a, b) => b.overBy - a.overBy
      );
      let guard = 0;
      let index = 0;

      while (remainder > 0 && ordered.length > 0 && guard < 200000) {
        const category = ordered[index % ordered.length];
        const overCents = Math.round(category.overBy * 100);
        const current = shares.get(category.key) ?? 0;
        if (current < overCents) {
          shares.set(category.key, current + 1);
          remainder -= 1;
        }
        index += 1;
        guard += 1;
      }

      for (const category of overCategories) {
        category.borrowed = round2((shares.get(category.key) ?? 0) / 100);
      }
    }
  }

  const savingsBorrowedUsed = round2(
    categories.reduce((sum, category) => sum + category.borrowed, 0)
  );

  const savingsCategories = categories.filter(
    (category) => category.bucket === "savings"
  );
  const savingsAllocated = round2(
    savingsCategories.reduce((sum, category) => sum + category.allocated, 0)
  );
  const savingsCategorySpent = round2(
    savingsCategories.reduce((sum, category) => sum + category.spent, 0)
  );
  const savingsRepaid = round2(
    Math.min(savingsBorrowed, Math.max(0, options.repaid ?? 0))
  );
  const savingsOutstanding = round2(
    Math.max(0, savingsBorrowed - savingsRepaid)
  );
  const savingsAvailable = round2(
    Math.max(0, savingsAllocated - savingsOutstanding)
  );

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
  const totalRemaining = round2(salary + savingsOutstanding - totalSpent);
  const progress = salary > 0 ? (totalSpent / salary) * 100 : totalSpent > 0 ? 100 : 0;
  const savingsPlan = round2(Math.max(0, savingsAllocated - savingsOutstanding));
  const savingsBorrowedRemaining = round2(
    Math.max(0, savingsOutstanding - savingsBorrowedUsed)
  );
  const spendingCategories = categories.filter(
    (category) => category.bucket !== "savings"
  );
  const spendingBudget = round2(
    spendingCategories.reduce((sum, category) => sum + category.allocated, 0)
  );
  const spendingSpent = round2(
    spendingCategories.reduce((sum, category) => sum + category.spent, 0)
  );
  const budgetOverBy = round2(Math.max(0, spendingSpent - spendingBudget));
  const budgetExceeded = budgetOverBy > 0;

  return {
    salary,
    totalSpent,
    totalRemaining,
    progress,
    savingsPlan,
    savingsAllocated,
    savingsBorrowed,
    savingsRepaid,
    savingsOutstanding,
    savingsAvailable,
    savingsBorrowedRemaining,
    spendingBudget,
    spendingSpent,
    budgetExceeded,
    budgetOverBy,
    buckets,
    categories,
  };
}
