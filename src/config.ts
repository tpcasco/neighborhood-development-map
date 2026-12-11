import raw from "../area.config.json";

/** Everything area-specific lives in area.config.json. This file only gives it types and safe defaults. */
export type LngLat = [number, number];

export interface AreaChip {
  id: string;
  name: string;
  short: string;
  center: LngLat | null;
}

export interface LinkItem {
  label: string;
  url: string;
}

export interface AreaConfig {
  appName: string;
  shortName: string;
  areaName: string;
  areaDescription: string;
  tagline: string;
  description: string;
  siteUrl: string;
  timezone: string;
  units: "imperial" | "metric";
  map: { center: LngLat; zoom: number; pitch: number; bearing: number; bounds: [LngLat, LngLat]; maxBounds: [LngLat, LngLat] | null };
  boundary: string | null;
  boundaryCredit: string;
  areas: AreaChip[];
  timeline: { start: number; end: number };
  updates: string;
  sourceSteps: string[];
  sources: LinkItem[];
  alerts: LinkItem | null;
  share: { title: string; text: string };
  og: { title: string; description: string; image: string; imageAlt: string };
  madeBy: LinkItem | null;
  templateUrl: string;
}

const r = raw as unknown as Partial<AreaConfig> & { map?: Partial<AreaConfig["map"]> };
const center: LngLat = (r.map?.center as LngLat) || [0, 0];
const d = 0.08;

export const CONFIG: AreaConfig = {
  appName: r.appName || "Neighborhood development map",
  shortName: r.shortName || r.areaName || "Map",
  areaName: r.areaName || "your area",
  areaDescription: r.areaDescription || "",
  tagline: r.tagline || "What’s being built near you",
  description: r.description || "",
  siteUrl: r.siteUrl || "",
  timezone: r.timezone || "UTC",
  units: r.units === "metric" ? "metric" : "imperial",
  map: {
    center,
    zoom: r.map?.zoom ?? 14,
    pitch: r.map?.pitch ?? 50,
    bearing: r.map?.bearing ?? 0,
    bounds: (r.map?.bounds as [LngLat, LngLat]) || [
      [center[0] - d, center[1] - d],
      [center[0] + d, center[1] + d],
    ],
    maxBounds: (r.map?.maxBounds as [LngLat, LngLat]) || null,
  },
  boundary: r.boundary || null,
  boundaryCredit: r.boundaryCredit || "",
  areas: Array.isArray(r.areas) ? r.areas.map((a) => ({ id: a.id, name: a.name, short: a.short || a.name, center: (a.center as LngLat) || null })) : [],
  timeline: {
    start: r.timeline?.start ?? new Date().getFullYear(),
    end: Math.max(r.timeline?.end ?? new Date().getFullYear() + 4, (r.timeline?.start ?? new Date().getFullYear()) + 1),
  },
  updates: r.updates || "",
  sourceSteps: Array.isArray(r.sourceSteps) ? r.sourceSteps : [],
  sources: Array.isArray(r.sources) ? r.sources.filter((s) => s && /^https?:\/\//i.test(s.url)) : [],
  alerts: r.alerts && /^https?:\/\//i.test(r.alerts.url) ? r.alerts : null,
  share: { title: r.share?.title || r.appName || "", text: r.share?.text || r.description || "" },
  og: {
    title: r.og?.title || r.appName || "",
    description: r.og?.description || r.description || "",
    image: r.og?.image || "",
    imageAlt: r.og?.imageAlt || "",
  },
  madeBy: r.madeBy && /^https?:\/\//i.test(r.madeBy.url) ? r.madeBy : null,
  templateUrl: r.templateUrl || "https://github.com/tpcasco/neighborhood-development-map",
};

/** True when a point is inside the area's bounds, padded a little so edge neighborhoods still count. */
export function insideArea(lng: number, lat: number, pad = 0.02): boolean {
  const [[w, s], [e, n]] = CONFIG.map.bounds;
  return lng > w - pad && lng < e + pad && lat > s - pad && lat < n + pad;
}
