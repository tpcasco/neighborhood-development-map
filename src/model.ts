import type { FeatureCollection, Polygon } from "geojson";
import { CONFIG } from "./config";

export interface Project {
  id: string;
  type: string;
  category: string;
  name: string;
  area: string;
  location: string;
  lat: number | null;
  lng: number | null;
  coords_approx: boolean;
  parcel_ids: string[];
  developer: string | null;
  builder: string | null;
  tenants: string | null;
  product: string | null;
  units: number | null;
  size: string | null;
  price: string | null;
  membership: string | null;
  status: string;
  status_detail: string | null;
  case_numbers: string[];
  filed: string | null;
  approved: string | null;
  expected_start: string | null;
  expected_finish: string | null;
  expected_open: string | null;
  info_date: string;
  sources: string[];
  notes: string | null;
  area_group: string;
  logo: string | null;
  icon: string | null;
  /** Optional, only shown when a real source supplies them. */
  events: { title: string; date: string; url: string | null }[];
  waitlist_url: string | null;
  /** Sample rows shipped with the template. The app shows a banner while any are present. */
  example: boolean;
}

export type Group = "plan" | "ok" | "build" | "open" | "no";
export type Stage = Group | "none";
export type Kind = "all" | "biz" | "homes" | "soon" | "new" | "food" | "retail" | "fit" | "other";
export type Bucket = "food" | "retail" | "fit" | "homes" | "other";

export const BUCKETS: { id: Bucket; label: string; sub: string; icon: string }[] = [
  { id: "food", label: "Food & drink", sub: "Restaurants, bars, coffee", icon: "food" },
  { id: "retail", label: "Grocery & retail", sub: "Grocery, big-box, shops", icon: "grocery" },
  { id: "fit", label: "Gyms & fitness", sub: "Gyms, clubs, surf park", icon: "gym" },
  { id: "homes", label: "Homes & neighborhoods", sub: "Builders, prices, communities", icon: "house" },
  { id: "other", label: "Everything else", sub: "Medical, schools, churches, roads, parks", icon: "flag" },
];

export function bucketOf(p: { type: string; icon: string | null }): Bucket {
  if (p.type === "residential") return "homes";
  const i = p.icon || "";
  if (i === "food" || i === "bar" || i === "coffee") return "food";
  if (i === "grocery" || i === "retail") return "retail";
  if (i === "gym" || i === "fun") return "fit";
  return "other";
}

export type Interest = "food" | "fun" | "shop" | "homes" | "health" | "community" | "roads";

export const INTERESTS: { id: Interest; label: string; sub: string; icon: string }[] = [
  { id: "food", label: "Food & drink", sub: "Restaurants, coffee, bars", icon: "food" },
  { id: "fun", label: "Things to do", sub: "Gyms, fitness, parks, trails, spa", icon: "gym" },
  { id: "shop", label: "Shopping", sub: "Grocery, stores, bank, car wash, hotel", icon: "retail" },
  { id: "homes", label: "New homes", sub: "Neighborhoods, builders, prices", icon: "house" },
  { id: "health", label: "Health", sub: "Doctors, dentists, vets", icon: "medical" },
  { id: "community", label: "Schools & community", sub: "Schools, churches, fire station", icon: "school" },
  { id: "roads", label: "Roads", sub: "Widenings, new roads, toll road", icon: "road" },
];

export function interestOf(p: { type: string; icon: string | null }): Interest {
  if (p.type === "residential") return "homes";
  const i = p.icon || "";
  if (i === "food" || i === "bar" || i === "coffee") return "food";
  if (i === "gym" || i === "fun" || i === "spa" || i === "park" || i === "trail") return "fun";
  if (i === "medical") return "health";
  if (i === "school" || i === "church" || i === "fire") return "community";
  if (i === "road" || p.type === "infrastructure") return "roads";
  if (p.type === "civic") return "community";
  return "shop";
}

/** Plain-English stage steps used on detail cards. */
export const STEP_LABEL = ["Filed", "Approved", "Under construction", "Open"];
export const STEP_OF_GROUP: Record<Group, number> = { plan: 0, ok: 1, build: 2, open: 3, no: 0 };

export interface Area {
  id: string;
  name: string;
  short: string;
  fallback: [number, number] | null;
}

export const AREAS: Area[] = [
  ...CONFIG.areas.map((a) => ({ id: a.id, name: a.name, short: a.short, fallback: a.center })),
  { id: "tbd", name: "Location TBD", short: "Location TBD", fallback: null },
];

export const AREA_BY_ID: Record<string, Area> = Object.fromEntries(AREAS.map((a) => [a.id, a]));

export const GROUP_COLOR: Record<Group, string> = {
  plan: "#b69cff",
  ok: "#ffd23f",
  build: "#ff8a3d",
  open: "#3ee08f",
  no: "#ff6b6b",
};

export const GROUP_LABEL: Record<Group, string> = {
  plan: "Planned",
  ok: "Approved",
  build: "Building",
  open: "Open",
  no: "Denied",
};

export const LEGEND: [string, string][] = [
  ["Planned", GROUP_COLOR.plan],
  ["Approved", GROUP_COLOR.ok],
  ["Building", GROUP_COLOR.build],
  ["Open / selling", GROUP_COLOR.open],
];

const STAGE_GROUP: Record<string, Group> = {
  rumored: "plan",
  "land sale": "plan",
  announced: "plan",
  filed: "plan",
  "in review": "plan",
  approved: "ok",
  permitted: "ok",
  "under construction": "build",
  selling: "open",
  opening: "open",
  open: "open",
  denied: "no",
};

export const STAGE_LABEL: Record<string, string> = {
  rumored: "Rumored",
  "land sale": "Land sold",
  announced: "Announced",
  filed: "Filed",
  "in review": "In review",
  approved: "Approved",
  permitted: "Permitted",
  "under construction": "Building",
  selling: "Selling now",
  opening: "Opening",
  open: "Open",
  denied: "Denied",
};

const GROUP_RANK: Record<Group, number> = { open: 5, build: 4, ok: 3, plan: 2, no: 0 };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface Item {
  p: Project;
  mapped: boolean;
  approx: boolean;
  soft: boolean;
  lng: number | null;
  lat: number | null;
  short: string;
  when: string;
  group: Group;
  isNew: boolean;
  openY: number;
  filedY: number;
  apprY: number;
  area: string;
  hay: string;
  pri: number;
  bucket: Bucket;
  recentY: number;
  recentTime: number;
  recentLabel: string;
  recentNew: boolean;
  near: number;
  interest: Interest;
  newsTime: number;
  newsLabel: string;
  stepIdx: number;
}

export interface Dataset {
  generated: string;
  /** ISO timestamp of the last data refresh, when the file has one. */
  generatedAt: string | null;
  hasExample: boolean;
  asOfLabel: string;
  todayY: number;
  asOfYear: number;
  items: Item[];
  byId: Record<string, Item>;
  areaPoint: Record<string, [number, number] | null>;
}

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] || c);
}

function str(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s ? s : null;
}

function numOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function strList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => String(x)).filter(Boolean);
}

export function normalizeProject(raw: unknown): Project | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const id = str(o.id);
  const name = str(o.name);
  if (!id || !name) return null;
  const lat = numOrNull(o.lat);
  const lng = numOrNull(o.lng);
  return {
    id,
    type: str(o.type) || "commercial",
    category: str(o.category) || "Project",
    name,
    area: str(o.area) || "",
    location: str(o.location) || "",
    lat,
    lng,
    coords_approx: o.coords_approx === true,
    parcel_ids: strList(o.parcel_ids),
    developer: str(o.developer),
    builder: str(o.builder),
    tenants: str(o.tenants),
    product: str(o.product),
    units: numOrNull(o.units),
    size: str(o.size),
    price: str(o.price),
    membership: str(o.membership),
    status: str(o.status) || "announced",
    status_detail: str(o.status_detail),
    case_numbers: strList(o.case_numbers),
    filed: str(o.filed),
    approved: str(o.approved),
    expected_start: str(o.expected_start),
    expected_finish: str(o.expected_finish),
    expected_open: str(o.expected_open),
    info_date: str(o.info_date) || "",
    sources: strList(o.sources).filter((u) => /^https?:\/\//i.test(u)),
    notes: str(o.notes),
    area_group: str(o.area_group) || "tbd",
    logo: str(o.logo),
    icon: str(o.icon),
    events: eventList(o.events),
    example: o.example === true,
    waitlist_url: (() => {
      const u = str(o.waitlist_url);
      return u && /^https?:\/\//i.test(u) ? u : null;
    })(),
  };
}

function eventList(v: unknown): { title: string; date: string; url: string | null }[] {
  if (!Array.isArray(v)) return [];
  const out: { title: string; date: string; url: string | null }[] = [];
  for (const e of v) {
    if (!e || typeof e !== "object") continue;
    const r = e as Record<string, unknown>;
    const title = str(r.title);
    const date = str(r.date);
    if (!title || !date || !/^20\d\d-\d\d-\d\d/.test(date)) continue;
    const url = str(r.url);
    out.push({ title, date, url: url && /^https?:\/\//i.test(url) ? url : null });
  }
  return out;
}

export function filedDate(f: string | null): Date | null {
  if (!f) return null;
  const m = f.match(/^(20\d\d)-(\d\d)(?:-(\d\d))?/);
  if (!m) return null;
  return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, m[3] ? parseInt(m[3], 10) : 15);
}

function yearOf(d: Date | null): number {
  if (!d) return 0;
  return d.getFullYear() + (d.getMonth() + d.getDate() / 31) / 12;
}

export function monthLabel(y: number): string {
  const yr = Math.floor(y + 1e-6);
  const m = Math.min(11, Math.max(0, Math.floor((y - yr) * 12 + 1e-6)));
  return MONTHS[m] + " " + yr;
}

export function shortDate(s: string): string {
  const m = s.match(/^(20\d\d)-(\d\d)(?:-(\d\d))?/);
  if (!m) return s;
  const mo = MONTHS[parseInt(m[2], 10) - 1] || m[2];
  return m[3] ? `${mo} ${parseInt(m[3], 10)}, ${m[1]}` : `${mo} ${m[1]}`;
}

export function formatLooseDate(s: string | null): string {
  if (!s) return "";
  const m = s.match(/^(20\d\d)-(\d\d)(?:-(\d\d))?\s*(.*)$/);
  if (!m) return s;
  const mo = MONTHS[parseInt(m[2], 10) - 1] || m[2];
  const main = m[3] ? `${mo} ${parseInt(m[3], 10)}, ${m[1]}` : `${mo} ${m[1]}`;
  const rest = (m[4] || "").trim();
  return rest ? `${main} ${rest}` : main;
}

function seasonWord(raw: string): string {
  const t = raw.toLowerCase();
  if (/^q[1-4]$/.test(t)) return t.toUpperCase();
  if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|easter)/.test(t)) return t.charAt(0).toUpperCase() + t.slice(1);
  return t;
}

export function whenText(p: Project, asOfYear: number): string {
  if (p.status === "selling") return "Selling now";
  if (p.status === "open") return "Open now";
  if (p.status === "denied") return "Denied";
  const src = [p.expected_open, p.expected_finish].find((x) => {
    if (!x || /^unknown/i.test(x) || !/20\d\d/.test(x)) return false;
    return parseInt((x.match(/20\d\d/) as RegExpMatchArray)[0], 10) >= asOfYear;
  });
  const verb = p.type === "infrastructure" ? "Done " : "Opens ";
  if (src) {
    const m = src.match(
      /(spring|summer|fall|winter|early|mid|late|end of|q[1-4]|jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*|easter)?[\s-]*(20\d\d)/i,
    );
    if (m) {
      const w = m[1] ? seasonWord(m[1]) + " " : "";
      return verb + w + m[2];
    }
  }
  return "Timing not announced";
}

export function whenKey(w: string): number {
  const m = w.match(/(20\d\d)/);
  if (!m) return 9999;
  const yr = parseInt(m[1], 10);
  const t = w.toLowerCase();
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  let f = 0.6;
  months.forEach((mo, i) => {
    if (t.includes(" " + mo)) f = i / 12;
  });
  if (/q1|early|easter|spring/.test(t)) f = 0.2;
  else if (/q2/.test(t)) f = 0.4;
  else if (/mid|summer|q3/.test(t)) f = 0.55;
  else if (/late|fall|q4/.test(t)) f = 0.8;
  else if (/end of/.test(t)) f = 0.95;
  return yr + f;
}

export function stageAt(it: Item, D: number, todayY: number): Stage {
  const g0 = it.group;
  if (D <= todayY + 0.01) {
    if (it.filedY && D < it.filedY) return "none";
    if ((g0 === "ok" || g0 === "build" || g0 === "open") && it.apprY && D < it.apprY) return "plan";
    return g0;
  }
  if (g0 === "open" || g0 === "no") return g0;
  if (!it.openY) return g0;
  if (D >= it.openY) return "open";
  const buildLead = it.p.type === "residential" ? 1.1 : 0.9;
  if (D >= it.openY - buildLead) return "build";
  if (g0 === "plan" && D >= it.openY - 1.6) return "ok";
  return g0;
}

export function shortName(n: string): string {
  return n.split(/ \(| – | — | - /)[0];
}

function useful(s: string | null | undefined): string {
  if (!s) return "";
  const t = s.trim();
  if (!t || /^(unknown|not announced|none|n\/a|null)$/i.test(t)) return "";
  return t;
}

function firstClause(s: string): string {
  const c = s.split(/; |\s\(|, (?=[A-Za-z])/)[0].trim();
  return c.length > 78 ? c.slice(0, 76) + "…" : c;
}

export function baseLine(it: Item): string {
  const p = it.p;
  if (p.type === "residential") {
    const who = firstClause(useful(p.builder) || useful(p.developer));
    const price = firstClause(useful(p.price));
    const parts = [who, price].filter(Boolean);
    if (parts.length) return parts.join(" · ");
    const prod = useful(p.product);
    if (prod) return firstClause(prod);
    return "Use not disclosed yet";
  }
  const cat = /^unknown/i.test(p.category) ? "Use not disclosed yet" : p.category;
  const size = useful(p.size);
  if (size) return cat + " · " + firstClause(size);
  const ten = useful(p.tenants);
  if (ten && ten.toLowerCase() !== p.name.toLowerCase()) return cat + " · " + firstClause(ten);
  return cat;
}

export function matchSnippet(it: Item, q: string): string {
  if (!q) return "";
  const ql = q.toLowerCase();
  const fields = [
    it.p.tenants,
    it.p.product,
    it.p.size,
    it.p.location,
    it.p.developer,
    it.p.builder,
    it.p.price,
    it.p.membership,
    it.p.status_detail,
    it.p.notes,
    it.p.case_numbers.join(" "),
    it.p.category,
    it.p.name,
  ];
  for (const f of fields) {
    if (!f) continue;
    const i = f.toLowerCase().indexOf(ql);
    if (i >= 0) {
      const a = Math.max(0, i - 24);
      const b = Math.min(f.length, i + q.length + 42);
      return (a > 0 ? "…" : "") + f.slice(a, b) + (b < f.length ? "…" : "");
    }
  }
  return "";
}

export function cardLine(it: Item, q: string): string {
  const line = baseLine(it);
  if (!q) return line;
  const ql = q.toLowerCase();
  if (line.toLowerCase().includes(ql) || it.short.toLowerCase().includes(ql) || it.p.name.toLowerCase().includes(ql)) return line;
  return matchSnippet(it, q) || line;
}

export function highlight(text: string, q: string): string {
  if (!q) return esc(text);
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
}

export function passesKind(it: Item, kind: Kind): boolean {
  if (kind === "biz") return it.p.type === "commercial" || it.p.type === "civic";
  if (kind === "homes") return it.p.type === "residential";
  if (kind === "soon") return it.openY > 0 && it.p.status !== "selling" && it.p.status !== "open" && it.p.status !== "denied";
  if (kind === "new") return it.recentY > 0;
  if (kind === "food" || kind === "retail" || kind === "fit" || kind === "other") return it.bucket === kind;
  return true;
}

export function typeName(t: string): string {
  if (t === "residential") return "Homes";
  if (t === "civic") return "Civic";
  if (t === "infrastructure") return "Roads & parks";
  return "Business";
}

export function statusLabel(status: string): string {
  return STAGE_LABEL[status] || status.charAt(0).toUpperCase() + status.slice(1);
}

export function hostOf(u: string): string {
  try {
    return new URL(u).host.replace(/^www\./, "");
  } catch {
    return u;
  }
}

function shiftEast(lng: number, lat: number, meters: number): number {
  return lng + meters / (111320 * Math.cos((lat * Math.PI) / 180));
}

function haystack(p: Project): string {
  return [
    p.name,
    p.category,
    p.area,
    p.location,
    p.developer,
    p.builder,
    p.tenants,
    p.product,
    p.size,
    p.price,
    p.membership,
    p.status,
    p.status_detail,
    p.notes,
    p.expected_open,
    p.expected_finish,
    p.expected_start,
    p.filed,
    p.approved,
    p.case_numbers.join(" "),
    p.parcel_ids.join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function buildDataset(raw: unknown): Dataset {
  const root = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const generatedAt = str(root.generated_at);
  const genAtDate = generatedAt ? new Date(generatedAt) : null;
  const genAtOk = !!genAtDate && !Number.isNaN(genAtDate.getTime());
  const generated =
    str(root.generated) ||
    (genAtOk ? new Intl.DateTimeFormat("en-CA", { timeZone: CONFIG.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(genAtDate!) : "") ||
    new Date().toISOString().slice(0, 10);
  const asOf = new Date(generated + "T12:00:00");
  const asOfYear = asOf.getFullYear();
  const todayY = asOfYear + (asOf.getMonth() + asOf.getDate() / 31) / 12;
  const projects = Array.isArray(root.projects) ? root.projects : [];
  const items: Item[] = [];
  for (const row of projects) {
    const p = normalizeProject(row);
    if (!p) continue;
    const area = AREA_BY_ID[p.area_group] ? p.area_group : "tbd";
    const mapped = p.lat != null && p.lng != null;
    const group = STAGE_GROUP[p.status] || "plan";
    const when = whenText(p, asOfYear);
    const fd = filedDate(p.filed);
    const isNew = !!fd && (asOf.getTime() - fd.getTime()) / 86400000 <= 30 && fd.getTime() <= asOf.getTime() + 86400000;
    let openY = 0;
    if (p.status !== "selling" && p.status !== "open" && p.status !== "denied" && when !== "Timing not announced") {
      const k = whenKey(when);
      if (k < 9000) openY = k;
    }
    const fdt = fd && /^20\d\d-\d\d/.test(p.filed || "") ? fd : null;
    const ad = filedDate(p.approved);
    const adt = ad && /^20\d\d-\d\d/.test(p.approved || "") ? ad : null;
    const latest = adt && (!fdt || adt.getTime() >= fdt.getTime()) ? { d: adt, w: "Approved", raw: p.approved } : fdt ? { d: fdt, w: "Filed", raw: p.filed } : null;
    const recentTime = latest && latest.d.getTime() <= asOf.getTime() + 86400000 ? latest.d.getTime() : 0;
    const recentLabel = latest && recentTime ? `${latest.w} ${shortDate(latest.raw || "")}` : "";
    const news = newsOf(p, asOf.getTime(), recentTime ? { t: recentTime, label: recentLabel } : null);
    items.push({
      bucket: bucketOf(p),
      recentY: recentTime ? yearOf(latest!.d) : 0,
      recentTime,
      recentLabel,
      recentNew: !!recentTime && (asOf.getTime() - recentTime) / 86400000 <= 30,
      near: 0,
      interest: interestOf(p),
      newsTime: news.t,
      newsLabel: news.label,
      stepIdx: STEP_OF_GROUP[group],
      p: { ...p, area_group: area },
      mapped,
      approx: mapped && p.coords_approx,
      soft: false,
      lng: mapped ? p.lng : null,
      lat: mapped ? p.lat : null,
      short: shortName(p.name),
      when,
      group,
      isNew,
      openY,
      filedY: yearOf(fd),
      apprY: yearOf(filedDate(p.approved)),
      area,
      hay: haystack(p),
      pri: GROUP_RANK[group] + (p.logo ? 3 : 0) + (isNew ? 4 : 0),
    });
  }
  const areaPoint: Record<string, [number, number] | null> = {};
  for (const a of AREAS) {
    const pts = items.filter((it) => it.area === a.id && it.mapped && it.lng != null && it.lat != null);
    if (pts.length) {
      const lng = pts.reduce((s, it) => s + (it.lng as number), 0) / pts.length;
      const lat = pts.reduce((s, it) => s + (it.lat as number), 0) / pts.length;
      areaPoint[a.id] = [lng, lat];
    } else areaPoint[a.id] = a.fallback;
  }
  for (const it of items) {
    if (it.mapped || it.area === "tbd") continue;
    const pt = areaPoint[it.area];
    if (!pt) continue;
    it.soft = true;
    it.lng = shiftEast(pt[0], pt[1], 175);
    it.lat = pt[1];
  }
  const byId: Record<string, Item> = {};
  items.forEach((it) => {
    byId[it.p.id] = it;
  });
  const asOfLabel = `${MONTHS[asOf.getMonth()]} ${asOf.getDate()}, ${asOf.getFullYear()}`;
  const hasExample = items.some((it) => it.p.example);
  return { generated, generatedAt: genAtOk ? generatedAt : null, hasExample, asOfLabel, todayY, asOfYear, items, byId, areaPoint };
}

export function siteMeters(p: Project): { side: number; height: number } {
  const blob = `${p.size || ""} ${p.product || ""}`;
  const flat = blob.replace(/,/g, "");
  let sqft = 0;
  for (const m of flat.matchAll(/(\d+(?:\.\d+)?)\s*(?:sq\.?\s*ft|sf)\b/gi)) sqft = Math.max(sqft, parseFloat(m[1]));
  let acres = 0;
  for (const m of flat.matchAll(/(\d+(?:\.\d+)?)\s*ac(?:re|res)?\b/gi)) acres = Math.max(acres, parseFloat(m[1]));
  let area = sqft > 0 ? sqft * 0.092903 : 0;
  if (acres >= 0.35) {
    const parcel = acres * 4046.86;
    if (area === 0 || parcel > area * 2.2) area = parcel;
  }
  if (area === 0 && p.units && p.type === "residential") {
    const apt = /apartment/i.test(`${p.category} ${p.product || ""}`);
    area = Math.min(p.units * (apt ? 55 : 160), 70000);
  }
  if (area === 0) area = p.type === "infrastructure" ? 700 : p.type === "residential" ? 2800 : 1100;
  const side = Math.max(24, Math.min(Math.sqrt(area), 200));
  const st = flat.match(/(\d+)\s*(?:-|–)?\s*stor/i);
  const stories = st ? parseInt(st[1], 10) : 0;
  let height = stories ? Math.min(stories * 3.7 + 1, 32) : p.type === "residential" ? 9 : p.type === "infrastructure" ? 3.5 : p.type === "civic" ? 11 : 13;
  if (!stories && side > 90) height = Math.max(height, 15);
  return { side, height: Math.min(height, 34) };
}

function ring(lng: number, lat: number, side: number, rot = 0.42): number[][] {
  const dLat = side / 2 / 110540;
  const dLng = side / 2 / (111320 * Math.cos((lat * Math.PI) / 180));
  const corners: [number, number][] = [
    [-dLng, -dLat],
    [dLng, -dLat],
    [dLng, dLat],
    [-dLng, dLat],
  ];
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const out = corners.map(([x, y]) => [lng + x * c - y * s, lat + x * s + y * c]);
  out.push(out[0]);
  return out;
}

function circle(lng: number, lat: number, radius: number, n = 40): number[][] {
  const out: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const dx = (Math.cos(a) * radius) / (111320 * Math.cos((lat * Math.PI) / 180));
    const dy = (Math.sin(a) * radius) / 110540;
    out.push([lng + dx, lat + dy]);
  }
  return out;
}

export function footprintOpacity(group: Group, approx: boolean): number {
  const base = group === "plan" ? 0.5 : group === "ok" ? 0.66 : group === "no" ? 0.3 : 0.86;
  return approx ? base * 0.62 : base;
}

export function footprintHeight(p: Project, group: Group): number {
  const h = siteMeters(p).height;
  if (group === "plan") return h * 0.42;
  if (group === "ok") return h * 0.68;
  if (group === "no") return Math.min(h, 4);
  return h;
}

export function sitesGeoJSON(items: Item[], stageOf: (it: Item) => Stage): FeatureCollection {
  const features = items
    .filter((it) => it.mapped && it.lng != null && it.lat != null && stageOf(it) !== "none")
    .map((it) => {
      const stage = stageOf(it) as Group;
      const { side } = siteMeters(it.p);
      return {
        type: "Feature" as const,
        properties: {
          id: it.p.id,
          color: GROUP_COLOR[stage],
          height: footprintHeight(it.p, stage),
          opacity: footprintOpacity(stage, it.approx),
        },
        geometry: { type: "Polygon" as const, coordinates: [ring(it.lng as number, it.lat as number, side)] },
      };
    });
  return { type: "FeatureCollection", features };
}

export function ringsGeoJSON(items: Item[], stageOf: (it: Item) => Stage): FeatureCollection<Polygon> {
  const features = items
    .filter((it) => it.mapped && it.approx && it.lng != null && it.lat != null && stageOf(it) !== "none")
    .map((it) => {
      const stage = stageOf(it) as Group;
      const { side } = siteMeters(it.p);
      return {
        type: "Feature" as const,
        properties: { id: it.p.id, color: GROUP_COLOR[stage] },
        geometry: { type: "Polygon" as const, coordinates: [circle(it.lng as number, it.lat as number, side * 0.72)] },
      };
    });
  return { type: "FeatureCollection", features };
}

export function newBadge(it: Item): string {
  const d = filedDate(it.p.filed);
  if (!d) return "NEW";
  return `NEW · filed ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function disclosed(s: string | null | undefined): string {
  if (!s) return "";
  if (/^unknown$/i.test(s.trim())) return "Not disclosed yet";
  return s;
}

function exactDate(s: string | null): Date | null {
  if (!s) return null;
  const m = s.match(/^(20\d\d)-(\d\d)(?:-(\d\d))?/);
  if (!m) return null;
  return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, m[3] ? parseInt(m[3], 10) : 15);
}

/**
 * The most recent dated event for a project, used for "what's new".
 * Filed / approved dates come first; an opened date comes from expected_open
 * only when the project is open; announced items fall back to the
 * information date and say so ("Reported" / "Listed").
 */
export function newsOf(p: Project, asOf: number, base: { t: number; label: string } | null): { t: number; label: string } {
  let best = base ? { ...base } : { t: 0, label: "" };
  const limit = asOf + 86400000;
  if (p.status === "open" || p.status === "opening") {
    const d = exactDate(p.expected_open);
    if (d && d.getTime() <= limit && d.getTime() > best.t) best = { t: d.getTime(), label: `Opened ${shortDate(p.expected_open || "")}` };
  }
  if (!best.t && /^(announced|rumored|land sale)$/.test(p.status)) {
    const d = exactDate(p.info_date);
    if (d && d.getTime() <= limit) {
      const w = /coming soon/i.test(p.category) ? "Listed as coming soon" : p.status === "rumored" ? "Rumor reported" : p.status === "land sale" ? "Land sale reported" : "Reported";
      best = { t: d.getTime(), label: `${w} ${shortDate(p.info_date)}` };
    }
  }
  return best;
}
