export type Visit = {
  id: string;
  created_at: string;
  country: string | null;
  province: string | null;
  city: string | null;
  locality: string | null;
  neighbourhood: string | null;
  place_path: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  location_method: string | null;
  ip: string | null;
  user_agent: string | null;
  browser: string | null;
  os: string | null;
  device: string | null;
  screen: string | null;
  viewport: string | null;
  language: string | null;
  languages: string | null;
  timezone: string | null;
  cpu_cores: number | null;
  device_memory: number | null;
  touch: boolean | null;
  referrer: string | null;
  page: string | null;
};

export type NewVisit = Omit<Visit, "id" | "created_at">;

export type SaveResult = {
  ok: boolean;
  demo?: boolean;
  error?: string;
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

function authHeaders(): Record<string, string> {
  return {
    apikey: supabaseKey ?? "",
    Authorization: `Bearer ${supabaseKey ?? ""}`,
  };
}

export async function saveVisit(visit: NewVisit): Promise<SaveResult> {
  if (!supabaseUrl || !supabaseKey) {
    console.info("[visit-tracker] Supabase not configured. Visit data:", visit);
    return { ok: false, demo: true };
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/visits`, {
      method: "POST",
      headers: {
        ...authHeaders(),
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(visit),
    });

    if (!response.ok) {
      return { ok: false, error: await response.text() };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Network error",
    };
  }
}

export async function fetchVisits(passcode: string): Promise<Visit[]> {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/get_visits`, {
    method: "POST",
    headers: {
      ...authHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ passcode }),
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // keep default message
    }
    if (/unauthorized/i.test(message)) message = "Wrong passcode.";
    throw new Error(message);
  }

  return (await response.json()) as Visit[];
}
