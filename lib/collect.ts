export type DeviceInfo = {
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
  touch: boolean;
  referrer: string | null;
  page: string | null;
};

export type LocationInfo = {
  country: string | null;
  province: string | null;
  city: string | null;
  locality: string | null;
  neighbourhood: string | null;
  place_path: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  location_method: "gps" | "ip" | "unknown";
  ip: string | null;
};

type IpLookup = {
  success?: boolean;
  ip?: string;
  country?: string;
  region?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
};

type AdminArea = {
  name?: string;
  order?: number;
  adminLevel?: number;
};

type ReverseGeocode = {
  countryName?: string;
  principalSubdivision?: string;
  city?: string;
  locality?: string;
  localityInfo?: {
    administrative?: AdminArea[];
    informative?: AdminArea[];
  };
};

function detectBrowser(userAgent: string): string {
  if (/Edg\//.test(userAgent)) return "Edge";
  if (/OPR\/|Opera/.test(userAgent)) return "Opera";
  if (/Firefox\//.test(userAgent)) return "Firefox";
  if (/Chrome\//.test(userAgent)) return "Chrome";
  if (/Safari\//.test(userAgent)) return "Safari";
  return "Unknown";
}

function detectOs(userAgent: string): string {
  if (/Windows NT 10/.test(userAgent)) return "Windows 10/11";
  if (/Windows/.test(userAgent)) return "Windows";
  if (/Android/.test(userAgent)) return "Android";
  if (/iPhone|iPad|iPod/.test(userAgent)) return "iOS";
  if (/Mac OS X/.test(userAgent)) return "macOS";
  if (/Linux/.test(userAgent)) return "Linux";
  return "Unknown";
}

function detectDevice(userAgent: string): string {
  if (/iPad|Tablet/.test(userAgent)) return "Tablet";
  if (/Mobi|Android|iPhone/.test(userAgent)) return "Mobile";
  return "Desktop";
}

export function collectDeviceInfo(): DeviceInfo {
  const nav = navigator as Navigator & { deviceMemory?: number };

  return {
    user_agent: navigator.userAgent || null,
    browser: detectBrowser(navigator.userAgent || ""),
    os: detectOs(navigator.userAgent || ""),
    device: detectDevice(navigator.userAgent || ""),
    screen:
      typeof screen !== "undefined"
        ? `${screen.width}x${screen.height} @${window.devicePixelRatio || 1}x`
        : null,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    language: navigator.language || null,
    languages: navigator.languages?.join(", ") || null,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
    cpu_cores: navigator.hardwareConcurrency ?? null,
    device_memory: nav.deviceMemory ?? null,
    touch: navigator.maxTouchPoints > 0,
    referrer: document.referrer || null,
    page: window.location.pathname,
  };
}

async function lookupIp(): Promise<IpLookup | null> {
  try {
    const response = await fetch("https://ipwho.is/", { cache: "no-store" });
    if (!response.ok) return null;
    const data = (await response.json()) as IpLookup;
    return data.success === false ? null : data;
  } catch {
    return null;
  }
}

function getPosition(): Promise<GeolocationPosition | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
}

async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<ReverseGeocode | null> {
  try {
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=fr`,
      { cache: "no-store" }
    );
    if (!response.ok) return null;
    return (await response.json()) as ReverseGeocode;
  } catch {
    return null;
  }
}

export async function collectLocation(options: { requestGps?: boolean } = {}): Promise<LocationInfo> {
  const ip = await lookupIp();

  const ipFallback: LocationInfo = {
    country: ip?.country ?? null,
    province: ip?.region ?? null,
    city: ip?.city ?? null,
    locality: null,
    neighbourhood: null,
    place_path:
      [ip?.country, ip?.region, ip?.city].filter(Boolean).join(" / ") || null,
    latitude: typeof ip?.latitude === "number" ? ip.latitude : null,
    longitude: typeof ip?.longitude === "number" ? ip.longitude : null,
    accuracy: null,
    location_method: ip ? "ip" : "unknown",
    ip: ip?.ip ?? null,
  };

  if (!options.requestGps) return ipFallback;

  const position = await getPosition();
  if (!position) return ipFallback;

  const { latitude, longitude, accuracy } = position.coords;
  const geo = await reverseGeocode(latitude, longitude);

  if (!geo) {
    return {
      ...ipFallback,
      latitude,
      longitude,
      accuracy,
      location_method: "gps",
    };
  }

  const areas = (geo.localityInfo?.administrative ?? [])
    .filter((area) => Boolean(area.name))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const placePath =
    Array.from(new Set(areas.map((area) => area.name!.trim()))).join(" / ") ||
    ipFallback.place_path;

  const mostLocal =
    [...areas]
      .reverse()
      .find(
        (area) =>
          area.name && area.name !== geo.city && area.name !== geo.locality
      )?.name ?? null;

  return {
    country: geo.countryName ?? ipFallback.country,
    province: geo.principalSubdivision ?? ipFallback.province,
    city: geo.city ?? ipFallback.city,
    locality: geo.locality ?? null,
    neighbourhood: mostLocal ?? geo.locality ?? null,
    place_path: placePath,
    latitude,
    longitude,
    accuracy,
    location_method: "gps",
    ip: ipFallback.ip,
  };
}
