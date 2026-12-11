import type { FeatureCollection } from "geojson";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { AttributionControl, LngLatBounds, Map as MlMap, ScaleControl, setWorkerUrl, type LngLatBoundsLike } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

setWorkerUrl(workerUrl);
import { aboutHtml } from "./about";
import { CONFIG, insideArea } from "./config";
import { iconSvg } from "./icons";
import { createMarkers } from "./markers";
import {
  AREA_BY_ID,
  AREAS,
  GROUP_COLOR,
  GROUP_LABEL,
  INTERESTS,
  STEP_LABEL,
  buildDataset,
  cardLine,
  disclosed,
  esc,
  formatLooseDate,
  highlight,
  hostOf,
  monthLabel,
  passesKind,
  ringsGeoJSON,
  shortDate,
  sitesGeoJSON,
  stageAt,
  statusLabel,
  type Dataset,
  type Group,
  type Item,
  type Stage,
} from "./model";
import { areaLabelCollection, drawOverview, overviewLngLat } from "./overview";
import "./style.css";
import { DARK_STYLE, clearMe, ensureOverlays, primeBoundary, satelliteStyle, setMe, setSites } from "./style";

const base = import.meta.env.BASE_URL;
const app = document.getElementById("app")!;
const mapEl = document.getElementById("map")!;
const markerRoot = document.getElementById("markers")!;
const topEl = document.getElementById("top")!;
const chipsEl = document.getElementById("chips")!;
const qEl = document.getElementById("q") as HTMLInputElement;
const clearQ = document.getElementById("clear-q")!;
const menuBtn = document.getElementById("menu-btn")!;
const menuEl = document.getElementById("menu")!;
const ovWrap = document.getElementById("ov-wrap")!;
const ov = document.getElementById("ov") as HTMLCanvasElement;
const compassArrow = document.getElementById("compass-arrow")!;
const fabs = document.getElementById("fabs")!;
const northBtn = document.getElementById("north")!;
const locateBtn = document.getElementById("locate")!;
const fsBtn = document.getElementById("fs-btn")!;
const exitFs = document.getElementById("exitfs")!;
const reticle = document.getElementById("reticle")!;
const toastEl = document.getElementById("toast")!;
const timebox = document.getElementById("timebox")!;
const sheet = document.getElementById("sheet")!;
const grab = document.getElementById("grab")!;
const scrollEl = document.getElementById("sheet-scroll")!;
const loader = document.getElementById("loader")!;

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches;
const dur = (ms: number) => (reduced ? 0 : ms);

type View = "home" | "list" | "detail" | "about";
type Snap = "peek" | "half" | "full";
type ListKind = "brief" | "soon" | "near" | "interest" | "area" | "search" | "cluster" | "view" | "opens";

interface Ctx {
  kind: ListKind;
  key: string;
  ids: string[] | null;
  filterMap: boolean;
}

const T0 = CONFIG.timeline.start;
const T1 = CONFIG.timeline.end;

const state = {
  view: "home" as View,
  ctx: null as Ctx | null,
  stage: "" as "" | Group,
  selected: null as string | null,
  aboutFrom: "home" as View,
  snap: "peek" as Snap,
  menu: false,
  timeOn: false,
  time: CONFIG.timeline.start + 0.94,
  playing: false,
  basemap: "sat" as "sat" | "dark",
  mode3d: true,
  spread: null as string | null,
  overview: false,
  loc: null as { lng: number; lat: number; acc: number } | null,
  locBusy: false,
  nearFrom: "map" as "you" | "map",
  query: "",
  full: false,
  welcome: false,
};

let ds: Dataset;
let boundary: FeatureCollection = { type: "FeatureCollection", features: [] };
let map: MlMap;
let markers: ReturnType<typeof createMarkers>;
let booted = false;
let sheetSig = "";
let fpSig = "";
let toastTimer = 0;
let playRaf = 0;
let playLast = 0;
let qFit = 0;
let peekH = 260;
let updatedLabel = "";
const terrainErrors = { n: 0 };
const safeProbe = document.createElement("div");
safeProbe.setAttribute("aria-hidden", "true");
safeProbe.style.cssText = "position:absolute;left:-9px;top:0;width:1px;visibility:hidden;pointer-events:none;height:env(safe-area-inset-bottom,0px)";
document.body.appendChild(safeProbe);

const ICO = {
  cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5",
  time: "M12 7v5l3 2M12 3a9 9 0 1 0 .01 0",
  fit: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  me: "M12 8.5a3.5 3.5 0 1 0 .01 0M12 2v3M12 19v3M2 12h3M19 12h3",
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  ov: "M4 4h16v16H4zM9 9h6v6H9z",
  info: "M12 3a9 9 0 1 0 .01 0M12 11v6M12 7.5v.5",
  play: "M8 5v14l11-7z",
  pause: "M7 5v14M17 5v14",
  spark: "M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z",
  door: "M5 21V4h10v17M15 6h4v15M11 12h.01M3 21h18",
  chev: "M9 6l6 6-6 6",
  left: "M15 6l-6 6 6 6",
  share: "M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 .01 0",
  home: "M3 11l9-7 9 7M5 10v11h14V10",
  ext: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  x: "M6 6l12 12M18 6L6 18",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  cal: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2",
  town: "M3 21h18M5 21V10l4-3 4 3v11M13 21V6l4-3 4 3v15M8 13h2M8 17h2M16 9h2M16 13h2M16 17h2",
};

function svg(d: string): string {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}

function isWide(): boolean {
  return matchMedia("(min-width: 960px)").matches;
}

/* ---------- stages in plain English ---------- */

const SECTION: Record<Group, string> = {
  plan: "Filed & announced",
  ok: "Approved",
  build: "Under construction",
  open: "Open or selling",
  no: "Denied",
};

function stageOf(it: Item): Stage {
  if (!state.timeOn) return it.group;
  return stageAt(it, state.time, ds.todayY);
}

function stageColor(it: Item): string {
  const s = stageOf(it);
  return s === "none" ? GROUP_COLOR.plan : GROUP_COLOR[s];
}

function pillText(it: Item): string {
  if (state.timeOn) {
    const s = stageOf(it);
    return s === "none" ? "Not yet filed" : s === "build" ? "Under construction" : GROUP_LABEL[s];
  }
  const st = it.p.status;
  if (st === "rumored") return "Rumor";
  if (st === "permitted") return "Approved";
  if (st === "under construction") return "Under construction";
  return statusLabel(st);
}

function pill(it: Item): string {
  const rumor = it.p.status === "rumored" && !state.timeOn;
  return `<span class="pill${rumor ? " rumor" : ""}" style="--c:${stageColor(it)}"><i></i>${esc(pillText(it))}</span>`;
}

function whenLabel(it: Item): string {
  if (it.when === "Timing not announced") return it.p.type === "infrastructure" ? "Finish date not announced" : "Opening date not announced";
  return it.when;
}

/* ---------- visits: what's new since last time ---------- */

const VISIT_KEY = "ndm-visit-v1:" + CONFIG.shortName;
interface Visit {
  cur: number;
  prev: number;
  seen: Record<string, string>;
  prevSeen: Record<string, string> | null;
  welcomed: boolean;
}

let visit: Visit = { cur: Date.now(), prev: 0, seen: {}, prevSeen: null, welcomed: false };

function readVisit(): void {
  const now = Date.now();
  const snapshot: Record<string, string> = {};
  for (const it of ds.items) snapshot[it.p.id] = it.p.status;
  let old: Visit | null = null;
  try {
    const raw = localStorage.getItem(VISIT_KEY);
    if (raw) old = JSON.parse(raw) as Visit;
  } catch {
    old = null;
  }
  if (!old || typeof old.cur !== "number") {
    visit = { cur: now, prev: 0, seen: snapshot, prevSeen: null, welcomed: false };
  } else if (now - old.cur > 3 * 3600 * 1000) {
    visit = { cur: now, prev: old.cur, seen: snapshot, prevSeen: old.seen || null, welcomed: !!old.welcomed };
  } else {
    visit = { ...old, seen: snapshot };
  }
  state.welcome = !visit.prev;
  saveVisit();
}

function saveVisit(): void {
  try {
    localStorage.setItem(VISIT_KEY, JSON.stringify(visit));
  } catch {
    /* private mode: the briefing just falls back to the last 30 days */
  }
}

interface Brief {
  mode: "since" | "window";
  since: number;
  days: number;
  ids: string[];
  why: Record<string, string>;
  note: string;
}
let brief: Brief = { mode: "window", since: 0, days: 30, ids: [], why: {}, note: "" };

function dayLabel(t: number): string {
  return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function computeBrief(): void {
  const asOf = new Date(ds.generated + "T23:59:00").getTime();
  if (visit.prevSeen && visit.prev) {
    const why: Record<string, string> = {};
    for (const it of ds.items) {
      const old = visit.prevSeen[it.p.id];
      if (old === undefined) why[it.p.id] = "New on the map" + (it.newsLabel ? ` · ${it.newsLabel}` : "");
      else if (old !== it.p.status) why[it.p.id] = `Now ${statusLabel(it.p.status).toLowerCase()} (was ${statusLabel(old).toLowerCase()})`;
      else if (it.newsTime && it.newsTime > visit.prev - 86400000) why[it.p.id] = it.newsLabel;
    }
    const ids = Object.keys(why);
    if (ids.length) {
      brief = { mode: "since", since: visit.prev, days: 0, ids, why, note: "" };
      return;
    }
    windowBrief(asOf, `Nothing new since your last visit on ${dayLabel(visit.prev)}. Here’s the latest anyway.`);
    return;
  }
  windowBrief(asOf, "");
}

function windowBrief(asOf: number, note: string): void {
  let days = 30;
  let list: Item[] = [];
  for (const d of [30, 60, 90]) {
    days = d;
    list = ds.items.filter((it) => it.newsTime && asOf - it.newsTime <= d * 86400000 && !/coming soon/i.test(it.p.category));
    if (list.length >= 6) break;
  }
  const why: Record<string, string> = {};
  for (const it of list) why[it.p.id] = it.newsLabel;
  brief = { mode: "window", since: asOf - days * 86400000, days, ids: list.map((it) => it.p.id), why, note };
}

function briefHeadline(): [string, string] {
  const n = brief.ids.length;
  const u = n === 1 ? "update" : "updates";
  if (brief.mode === "since") return [`${n} ${u} since ${dayLabel(brief.since)}`, "Since your last visit · grouped by stage"];
  return [`${n} ${u} in the last ${brief.days} days`, brief.note || "Filings, approvals, construction and openings"];
}

/* ---------- lists ---------- */

function soonCutoff(): number {
  return ds.asOfYear + 2;
}

const SIGNUP_RE = /waitlist|wait list|pre-?sale|presale|founding member|vip list|interest list|sign[- ]?up|pre-?register|reserve/i;

/** A sign-up the source actually published: an explicit waitlist_url, or membership/price text that says so. */
function signupOf(it: Item): { text: string; url: string | null } | null {
  const p = it.p;
  if (p.waitlist_url) return { text: firstSentence(p.membership || "Sign-up list open"), url: p.waitlist_url };
  const txt = [p.membership, p.price].find((x) => x && SIGNUP_RE.test(x));
  if (!txt) return null;
  if (/no (waitlist|presale)|closed/i.test(txt)) return null;
  return { text: firstSentence(txt), url: p.sources[0] || null };
}

function firstSentence(s: string): string {
  const c = s.split(/;\s|\.\s/)[0].trim();
  return c.length > 110 ? c.slice(0, 108) + "…" : c;
}

function eventDay(d: string): number {
  const m = d.match(/^(20\d\d)-(\d\d)-(\d\d)/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : 0;
}

function upcomingEvents(it: Item): { title: string; date: string; url: string | null; t: number }[] {
  const today = new Date(ds.generated + "T00:00:00").getTime();
  return it.p.events.map((e) => ({ ...e, t: eventDay(e.date) })).filter((e) => e.t >= today).sort((a, b) => a.t - b.t);
}

function yearOfTime(t: number): number {
  const d = new Date(t);
  return d.getFullYear() + (d.getMonth() + d.getDate() / 31) / 12;
}

/** The sort key for the Upcoming view: the next dated event, else the announced opening. */
function upKey(it: Item): number {
  const ev = upcomingEvents(it)[0];
  const k = ev ? yearOfTime(ev.t) : 0;
  if (k && (!it.openY || k < it.openY)) return k;
  return it.openY || 0;
}

function upcomingItems(all: Item[]): Item[] {
  return all.filter((it) => (passesKind(it, "soon") || upcomingEvents(it).length > 0 || !!signupOf(it)) && it.group !== "no");
}

function interestMeta(id: string) {
  return INTERESTS.find((x) => x.id === id);
}

function ctxTitle(c: Ctx | null, n: number): [string, string] {
  const s = (k: number, one: string, many: string) => (k === 1 ? one : many);
  if (!c) return ["", ""];
  if (c.kind === "brief") return ["What’s new", brief.mode === "since" ? `${n} since your last visit (${dayLabel(brief.since)})` : `${n} in the last ${brief.days} days`];
  if (c.kind === "soon") return ["Upcoming", `${n} openings, events and sign-ups · soonest first`];
  if (c.kind === "near") {
    const how = state.nearFrom === "you" && state.loc ? "Closest to you first" : "Closest to the crosshair · move the map or tap a spot";
    return ["What’s near here?", how];
  }
  if (c.kind === "interest") {
    const m = interestMeta(c.key);
    return [m?.label || "Projects", `${n} ${s(n, "project", "projects")} · ${m?.sub || ""}`];
  }
  if (c.kind === "area") return [AREA_BY_ID[c.key]?.name || "Area", `${n} ${s(n, "project", "projects")}`];
  if (c.kind === "search") return [`${n} ${s(n, "match", "matches")}`, `for “${state.query}”`];
  if (c.kind === "cluster") return [`${n} projects at this spot`, "Tap one, then use the arrows"];
  if (c.kind === "view") return ["Nearby", "Nearest first"];
  if (c.kind === "opens") return [`Opening by ${monthLabel(state.time)}`, `${n} on the timeline`];
  return ["Projects", ""];
}

function visible(it: Item): boolean {
  return stageOf(it) !== "none";
}

const SOON_ORDER: Record<Group, number> = { build: 0, ok: 1, plan: 2, open: 3, no: 4 };
const PIPE_ORDER: Record<Group, number> = { plan: 0, ok: 1, build: 2, open: 3, no: 4 };

function miles(aLng: number, aLat: number, bLng: number, bLat: number): number {
  const r = Math.PI / 180;
  const dLat = (bLat - aLat) * r;
  const dLng = (bLng - aLng) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLng / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(s));
}

function lookPoint(): { x: number; y: number } {
  const w = window.innerWidth;
  const top = state.full ? 0 : topEl.getBoundingClientRect().bottom;
  const bottom = window.innerHeight - (isWide() || state.full ? 0 : sheetVis());
  const left = isWide() && !state.full ? 432 : 0;
  return { x: Math.round((left + w) / 2), y: Math.round((top + bottom) / 2) };
}

function nearOrigin(): [number, number] {
  if (state.nearFrom === "you" && state.loc) return [state.loc.lng, state.loc.lat];
  if (!map) return CONFIG.map.center;
  const p = lookPoint();
  const ll = map.unproject([p.x, p.y]);
  return [ll.lng, ll.lat];
}

function baseList(c: Ctx): Item[] {
  const name = (a: Item, b: Item) => a.short.localeCompare(b.short);
  const soonSort = (a: Item, b: Item) =>
    SOON_ORDER[a.group] - SOON_ORDER[b.group] || (a.openY || 9999) - (b.openY || 9999) || Number(b.mapped) - Number(a.mapped) || name(a, b);
  const all = ds.items.filter(visible);
  if (c.kind === "brief") {
    const set = new Set(brief.ids);
    return all.filter((it) => set.has(it.p.id)).sort((a, b) => PIPE_ORDER[a.group] - PIPE_ORDER[b.group] || b.newsTime - a.newsTime || name(a, b));
  }
  if (c.kind === "soon")
    return upcomingItems(all).sort((a, b) => {
      const sa = signupOf(a) && !upKey(a) ? 0 : 1;
      const sb = signupOf(b) && !upKey(b) ? 0 : 1;
      return sa - sb || (upKey(a) || 9999) - (upKey(b) || 9999) || name(a, b);
    });
  if (c.kind === "near") {
    const o = nearOrigin();
    const list = all.filter((it) => it.mapped && it.lng != null && it.lat != null);
    for (const it of list) it.near = miles(o[0], o[1], it.lng as number, it.lat as number);
    return list.sort((a, b) => a.near - b.near || name(a, b));
  }
  if (c.kind === "interest") return all.filter((it) => it.interest === c.key).sort(soonSort);
  if (c.kind === "area") return all.filter((it) => it.area === c.key).sort(soonSort);
  if (c.kind === "search") {
    const q = state.query.toLowerCase();
    return all
      .filter((it) => it.hay.includes(q))
      .sort((a, b) => {
        const an = a.p.name.toLowerCase().includes(q) ? 0 : 1;
        const bn = b.p.name.toLowerCase().includes(q) ? 0 : 1;
        return an - bn || Number(b.mapped) - Number(a.mapped) || name(a, b);
      });
  }
  const ids = c.ids || [];
  return ids.map((id) => ds.byId[id]).filter((it): it is Item => !!it && visible(it));
}

function listItems(): Item[] {
  if (!state.ctx) return [];
  const list = baseList(state.ctx);
  if (!state.stage) return list;
  return list.filter((it) => stageOf(it) === state.stage);
}

function sectioned(c: Ctx): boolean {
  return c.kind === "brief" || c.kind === "interest" || c.kind === "area";
}

/* ---------- sheet geometry ---------- */

function fullH(): number {
  return Math.max(260, window.innerHeight - (topEl.getBoundingClientRect().bottom + 8));
}

function sheetVis(): number {
  if (isWide() || state.full) return 0;
  const f = fullH();
  if (state.snap === "full") return f;
  if (state.snap === "half") return Math.min(f, Math.max(250, Math.round(window.innerHeight * 0.45)));
  return Math.min(f, peekH);
}

function applySnap(): void {
  const f = fullH();
  const vis = sheetVis();
  const root = document.documentElement.style;
  root.setProperty("--sheet-full", f + "px");
  root.setProperty("--top-b", Math.round(topEl.getBoundingClientRect().bottom) + "px");
  root.setProperty("--sheet-vis", (isWide() ? 0 : vis) + "px");
  sheet.dataset.snap = state.snap;
  document.body.dataset.snap = state.snap;
  document.body.dataset.full = state.full ? "1" : "0";
  if (!isWide()) sheet.style.transform = state.full ? `translateY(${f + 40}px)` : `translateY(${f - vis}px)`;
  else sheet.style.transform = "";
  grab.setAttribute("aria-expanded", String(state.snap !== "peek"));
  const timeH = state.timeOn && !timebox.hidden ? timebox.offsetHeight + 8 : 0;
  root.setProperty("--time-h", timeH + "px");
  placeReticle();
}

function measurePeek(): void {
  const head = scrollEl.querySelector(".home-head") as HTMLElement | null;
  if (!head) return;
  const safe = safeProbe.offsetHeight;
  const h = head.offsetHeight + grab.offsetHeight + Math.max(8, safe) + 2;
  peekH = Math.round(Math.min(h, window.innerHeight * 0.5));
}

function setSnap(s: Snap): void {
  state.snap = s;
  applySnap();
  if (s === "peek") scrollEl.scrollTop = 0;
  syncMarkers();
}

function pad() {
  const h = window.innerHeight;
  let top = (state.full ? 12 : topEl.getBoundingClientRect().bottom) + 14;
  const time = state.timeOn ? timebox.offsetHeight + 10 : 0;
  let bottom = isWide() || state.full ? time + 28 : sheetVis() + time + 18;
  // keep at least a small window to fit into, or MapLibre zooms all the way out
  if (h - top - bottom < 120) {
    bottom = Math.max(0, h - top - 120);
    if (h - top - bottom < 120) top = Math.max(0, h - bottom - 120);
  }
  return { top, bottom, left: isWide() && !state.full ? 432 : 18, right: isWide() ? 30 : 66 };
}

function placeReticle(): void {
  const show = !!map && state.view === "list" && state.ctx?.kind === "near" && !(state.nearFrom === "you" && state.loc);
  reticle.hidden = !show;
  if (!show) return;
  const p = lookPoint();
  reticle.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
}

/* ---------- map sync ---------- */

function say(msg: string, ms = 4200, reload = false): void {
  toastEl.textContent = msg;
  toastEl.hidden = !msg;
  toastEl.dataset.reload = reload ? "1" : "";
  window.clearTimeout(toastTimer);
  if (msg && ms > 0)
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
      toastEl.textContent = "";
    }, ms);
}

function collapseAttrib(): void {
  document.querySelectorAll(".maplibregl-ctrl-attrib").forEach((el) => el.classList.remove("maplibregl-compact-show"));
}

function uiRects(): DOMRect[] {
  const rects = [state.full ? null : topEl, fabs, state.overview ? ovWrap : null, state.timeOn ? timebox : null, state.menu ? menuEl : null, state.full ? exitFs : null]
    .filter((n): n is HTMLElement => !!n && !n.hidden)
    .map((n) => n.getBoundingClientRect());
  const vis = sheetVis();
  if (isWide() && !state.full) rects.push(sheet.getBoundingClientRect());
  else if (vis > 0) rects.push(new DOMRect(0, window.innerHeight - vis, window.innerWidth, vis));
  return rects;
}

function focusItem(it: Item, zoom: number): void {
  if (it.lng == null || it.lat == null) return;
  const b = new LngLatBounds([it.lng, it.lat], [it.lng, it.lat]);
  map.fitBounds(b, {
    padding: pad(),
    maxZoom: zoom,
    pitch: state.mode3d ? Math.max(map.getPitch(), 50) : 0,
    bearing: map.getBearing(),
    duration: dur(780),
    essential: true,
  });
}

function boundsSpan(b: LngLatBounds): number {
  const sw = b.getSouthWest();
  const ne = b.getNorthEast();
  return Math.max(Math.abs(ne.lng - sw.lng), Math.abs(ne.lat - sw.lat));
}

function fitItems(list: Item[], maxZoom = 15.4): void {
  const pts = list.filter((it) => it.mapped && it.lng != null && it.lat != null);
  const use = pts.length ? pts : list.filter((it) => it.lng != null && it.lat != null);
  if (!use.length) return;
  const b = new LngLatBounds();
  use.forEach((it) => b.extend([it.lng as number, it.lat as number]));
  const wide = boundsSpan(b) > 0.045;
  map.fitBounds(b, {
    padding: pad(),
    maxZoom: wide ? Math.min(maxZoom, 13.6) : maxZoom,
    pitch: state.mode3d ? (wide ? 30 : 52) : 0,
    bearing: wide ? -12 : map.getBearing(),
    duration: dur(900),
  });
}

function fitAll(): void {
  const b = new LngLatBounds();
  if (!boundary.features.length) CONFIG.map.bounds.forEach((c) => b.extend(c));
  for (const f of boundary.features) {
    const g = f.geometry;
    if (g.type !== "Polygon") continue;
    for (const ring of g.coordinates) for (const c of ring) b.extend(c as [number, number]);
  }
  for (const it of ds.items) if (it.mapped && it.lng != null && it.lat != null) b.extend([it.lng, it.lat]);
  map.fitBounds(b, { padding: pad(), pitch: state.mode3d ? 32 : 0, bearing: state.mode3d ? -16 : 0, duration: dur(1100), maxZoom: 13.2 });
}

function mapItems(): Item[] {
  if (state.ctx && state.ctx.filterMap && state.view !== "about") return listItems();
  return ds.items.filter(visible);
}

function syncFootprints(): void {
  const items = mapItems();
  const sig = items.map((it) => it.p.id + stageOf(it)).join("|") + state.basemap;
  if (sig === fpSig) return;
  fpSig = sig;
  if (!map.getSource("sites")) return;
  setSites(map, sitesGeoJSON(items, stageOf), ringsGeoJSON(items, stageOf));
}

function openingIds(): string[] {
  if (!state.timeOn || state.time <= ds.todayY + 0.02) return [];
  return ds.items.filter((it) => visible(it) && it.openY > ds.todayY && it.openY <= state.time).map((it) => it.p.id);
}

function syncMarkers(): void {
  if (!markers) return;
  const opening = new Set(openingIds());
  const focus = state.ctx && (state.ctx.kind === "cluster" || state.ctx.kind === "opens") && state.ctx.ids ? new Set(state.ctx.ids) : null;
  markers.sync({
    items: mapItems(),
    stageOf,
    selected: state.selected,
    spread: state.spread,
    query: state.query,
    opening,
    focus,
    ui: uiRects(),
    bottom: isWide() || state.full ? 0 : sheetVis() + (state.timeOn ? timebox.offsetHeight + 8 : 0),
    onSelect: (id) => onPin(id),
    onCluster: (key, ids) => openCluster(key, ids),
  });
}

function drawOv(): void {
  const norm = map ? ((((map.getBearing() + 180) % 360) + 360) % 360) - 180 : 0;
  northBtn.hidden = state.overview || Math.abs(norm) < 8;
  if (!state.overview || !map) return;
  drawOverview(ov, map, boundary, ds.items, stageOf, state.selected, state.loc);
  const b = ((map.getBearing() % 360) + 360) % 360;
  compassArrow.style.transform = `rotate(${-b}deg)`;
}

function counts(list: Item[]): Record<Group, number> {
  const c: Record<Group, number> = { plan: 0, ok: 0, build: 0, open: 0, no: 0 };
  for (const it of list) {
    const s = stageOf(it);
    if (s !== "none") c[s] += 1;
  }
  return c;
}

/* ---------- html builders ---------- */

function logoHtml(it: Item): string {
  return it.p.logo ? `<img alt="" src="${base}logos/${it.p.logo}.webp" data-icon="${esc(it.p.icon || "flag")}" />` : iconSvg(it.p.icon);
}

function siteTag(it: Item): string {
  if (!it.mapped) return `<span class="tag dashed">Exact site not known yet</span>`;
  if (it.approx) return `<span class="tag">Approx. location</span>`;
  return "";
}

function areaShort(it: Item): string {
  return it.area === "tbd" ? "" : AREA_BY_ID[it.area]?.short || "";
}

function cardHtml(it: Item, kind: ListKind | ""): string {
  const color = stageColor(it);
  const line = cardLine(it, state.query);
  const why = kind === "brief" ? brief.why[it.p.id] : "";
  const ev = kind === "soon" ? upcomingEvents(it)[0] : undefined;
  const su = kind === "soon" ? signupOf(it) : null;
  const upLines = `${ev ? `<span class="why ev">${svg(ICO.cal)}${esc(ev.title)} · ${esc(formatLooseDate(ev.date))}</span>` : ""}${su ? `<span class="why su">${svg(ICO.spark)}${esc(su.text)}</span>` : ""}`;
  const dist = CONFIG.units === "metric" ? it.near * 1.609 : it.near;
  const unit = CONFIG.units === "metric" ? "km" : "mi";
  const side = kind === "near" ? (dist < 0.1 ? `<0.1 ${unit}` : `${dist.toFixed(1)} ${unit}`) : "";
  const area = kind === "area" ? "" : areaShort(it);
  const foot = `${it.p.example ? `<span class="tag example">Example</span>` : ""}${area ? `<span class="tag plain">${esc(area)}</span>` : ""}${siteTag(it)}`;
  return `<button type="button" class="rc${it.p.id === state.selected ? " on" : ""}" data-act="card" data-id="${esc(it.p.id)}" style="--c:${color}">
      <span class="badge${!it.mapped ? " soft" : ""}">${logoHtml(it)}</span>
      <span class="rc-body">
        <span class="rc-name">${highlight(it.short, state.query)}</span>
        <span class="rc-line">${highlight(line, state.query)}</span>
        <span class="rc-meta">${pill(it)}<span class="when">${esc(whenLabel(it))}</span></span>
        ${why ? `<span class="why">${svg(ICO.spark)}${esc(why)}</span>` : ""}${upLines}
        ${foot ? `<span class="rc-foot">${foot}</span>` : ""}
      </span>
      ${side ? `<span class="rc-side">${esc(side)}</span>` : `<span class="rc-chev">${svg(ICO.chev)}</span>`}
    </button>`;
}

function soonCount(): number {
  return ds.items.filter((it) => passesKind(it, "soon") && it.openY < soonCutoff()).length;
}

function signupCount(): number {
  return ds.items.filter((it) => visible(it) && !!signupOf(it)).length;
}

function chipDefs() {
  const out: { kind: ListKind; key: string; label: string; icon: string; n: string; path?: string }[] = [
    { kind: "brief", key: "", label: "What’s new", icon: "", path: ICO.spark, n: String(brief.ids.length) },
    { kind: "near", key: "", label: "Near me", icon: "", path: ICO.me, n: "" },
    { kind: "soon", key: "", label: "Upcoming", icon: "", path: ICO.cal, n: "" },
  ];
  for (const m of INTERESTS) {
    const n = ds.items.filter((it) => it.interest === m.id).length;
    if (n) out.push({ kind: "interest", key: m.id, label: m.label, icon: m.icon, n: "" });
  }
  return out;
}

function isActive(kind: ListKind, key: string): boolean {
  return !!state.ctx && state.ctx.kind === kind && state.ctx.key === key;
}

function renderChips(): void {
  const html = chipDefs()
    .map((c) => {
      const on = isActive(c.kind, c.key);
      const ico = c.path ? svg(c.path) : iconSvg(c.icon, "currentColor");
      return `<button type="button" class="qchip${on ? " on" : ""}${c.kind === "brief" ? " hot" : ""}" data-act="open" data-kind="${c.kind}" data-key="${c.key}" aria-pressed="${on}">${ico}<span>${esc(c.label)}</span>${c.n ? `<b>${c.n}</b>` : ""}</button>`;
    })
    .join("");
  if (chipsEl.dataset.sig === html) return;
  chipsEl.innerHTML = html;
  chipsEl.dataset.sig = html;
  const on = chipsEl.querySelector(".qchip.on") as HTMLElement | null;
  if (on) {
    const r = on.getBoundingClientRect();
    const pr = chipsEl.getBoundingClientRect();
    if (r.left < pr.left || r.right > pr.right) chipsEl.scrollTo({ left: Math.max(0, on.offsetLeft - 12), behavior: reduced ? "auto" : "smooth" });
  }
}

function legendRows(): string {
  const rows: [Group, string, string][] = [
    ["plan", "Filed & announced", "Plans filed or in review, announced, or a rumor (always labeled)"],
    ["ok", "Approved", "The county or water district signed off"],
    ["build", "Under construction", "The dirt is moving"],
    ["open", "Open or selling", "Open for business, or homes for sale"],
  ];
  return `<div class="legend-rows">${rows
    .map(([g, a, b]) => `<div class="lg"><i style="background:${GROUP_COLOR[g]}"></i><div><b>${a}</b><span>${b}</span></div></div>`)
    .join("")}<div class="lg"><i class="dash"></i><div><b>Dashed ring</b><span>Exact site not known yet, so the pin marks the area</span></div></div></div>`;
}

function standalone(): boolean {
  return (navigator as { standalone?: boolean }).standalone === true || matchMedia("(display-mode: standalone)").matches;
}

function homeHtml(): string {
  const [bh, bs] = briefHeadline();
  const c = counts(brief.ids.map((id) => ds.byId[id]).filter(Boolean));
  const word: Record<Group, string> = { plan: "filed", ok: "approved", build: "building", open: "opened", no: "denied" };
  const dots = (["plan", "ok", "build", "open"] as Group[])
    .filter((g) => c[g])
    .map((g) => `<span class="dot" style="--c:${GROUP_COLOR[g]}"><i></i>${c[g]} ${word[g]}</span>`)
    .join("");
  const interestTiles = INTERESTS.map((m) => {
    const list = ds.items.filter((it) => it.interest === m.id);
    if (!list.length) return "";
    const coming = list.filter((it) => it.group !== "open" && it.group !== "no").length;
    const open = list.filter((it) => it.group === "open").length;
    return `<button type="button" class="itile" data-act="open" data-kind="interest" data-key="${m.id}">
        <span class="itile-ico">${iconSvg(m.icon, "currentColor")}</span>
        <span class="itile-t"><b>${esc(m.label)}</b><span>${coming} coming${open ? ` · ${open} open` : ""}</span></span>
      </button>`;
  }).join("");
  const areas = AREAS.map((a) => {
    const n = ds.items.filter((it) => it.area === a.id && visible(it)).length;
    if (!n || a.id === "tbd") return "";
    return `<button type="button" class="chip" data-act="open" data-kind="area" data-key="${a.id}">${esc(a.short)} <b>${n}</b></button>`;
  }).join("");
  const a2hs = standalone()
    ? `<p class="fine">You’re using the Home Screen app. Open it any time for the latest.</p>`
    : `<ol class="steps"><li>Open this page in <b>Safari</b>. In another app, use its “Open in browser” option first.</li><li>Tap the <b>Share</b> button ${svg(ICO.share)}</li><li>Choose <b>Add to Home Screen</b>.</li></ol>`;
  return `<div class="sh-head home-head">
      ${ds.hasExample ? `<button type="button" class="example-banner" data-act="about">Example data — replace with your own</button>` : ""}
      <p class="eyebrow"><span class="live"></span>${esc(updatedLabel)} · ${esc(CONFIG.areaName)}</p>
      <h1 class="hero">${esc(CONFIG.tagline)}</h1>
      <p class="hero-sub">${state.welcome ? "Every business, home and road project from first filing to opening day. Tap any logo on the map, or start here:" : brief.mode === "since" ? "Welcome back. Here’s what changed since your last visit:" : "Every business, home and road project from first filing to opening day:"}</p>
      <button type="button" class="brief-card" data-act="open" data-kind="brief">
        <span class="bc-ico">${svg(ICO.spark)}</span>
        <span class="bc-t"><span class="bc-k">What’s new</span><b>${esc(bh)}</b>${dots ? `<span class="dots">${dots}</span>` : `<span class="bc-sub">${esc(bs)}</span>`}</span>
        <span class="bc-go">${svg(ICO.chev)}</span>
      </button>
      <div class="quick">
        <button type="button" class="qtile" data-act="open" data-kind="near" data-key=""><span class="q-ico">${svg(ICO.me)}</span><span class="q-t"><b>What’s near me?</b><span>What’s that dirt pile?</span></span></button>
        <button type="button" class="qtile" data-act="open" data-kind="soon" data-key=""><span class="q-ico">${svg(ICO.cal)}</span><span class="q-t"><b>Upcoming</b><span>${soonCount()} openings by end of ${soonCutoff() - 1}${signupCount() ? ` · ${signupCount()} sign-up${signupCount() === 1 ? "" : "s"}` : ""}</span></span></button>
      </div>
    </div>
    <div class="sh-body home-body">
      <h3 class="sec">Browse by interest</h3>
      <div class="itiles">${interestTiles}</div>
      <h3 class="sec">Stay in the loop</h3>
      <div class="loop">
        <p><b>${esc(updatedLabel || "Updated regularly")}.</b> ${esc(CONFIG.updates)} This page remembers your last visit, so <b>What’s new</b> shows only what changed since then.</p>
        <h4>Put it on your Home Screen</h4>
        ${a2hs}
        <button type="button" class="btn wide" data-act="share-map">${svg(ICO.share)}Share this map with neighbors</button>
      </div>
      <h3 class="sec">How to read the map</h3>
      ${legendRows()}
      <h3 class="sec">By area</h3>
      <div class="chips">${areas}</div>
      <button type="button" class="linkish" data-act="about">About this map, sources and how dates work</button>
    </div>`;
}

function stageFilterHtml(list: Item[]): string {
  if (!state.ctx || state.ctx.kind === "near" || state.ctx.kind === "cluster" || state.ctx.kind === "view") return "";
  const c = counts(list);
  const groups = (["plan", "ok", "build", "open"] as Group[]).filter((g) => c[g]);
  if (groups.length < 2 && !state.stage) return "";
  const short: Record<Group, string> = { plan: "Filed", ok: "Approved", build: "Building", open: "Open", no: "Denied" };
  const b = (g: "" | Group, label: string, n: number) =>
    `<button type="button" class="sf${state.stage === g ? " on" : ""}" data-act="stage" data-stage="${g}" aria-pressed="${state.stage === g}"${g ? ` style="--c:${GROUP_COLOR[g]}"` : ""}>${g ? "<i></i>" : ""}${label} <b>${n}</b></button>`;
  return `<div class="sfilter" role="group" aria-label="Filter by stage">${b("", "All", list.length)}${groups.map((g) => b(g, short[g], c[g])).join("")}</div>`;
}

function listHtml(): string {
  const c = state.ctx!;
  const unfiltered = baseList(c);
  const list = listItems();
  const [title, sub] = ctxTitle(c, unfiltered.length);
  const near = c.kind === "near";
  const fromYou = state.nearFrom === "you" && !!state.loc;
  const nearSeg = near
    ? `<div class="seg2" role="group" aria-label="Measure from"><button type="button" data-act="near-from" data-from="you" class="${fromYou ? "on" : ""}" aria-pressed="${fromYou}">${svg(ICO.me)}${state.locBusy ? "Finding you…" : "From me"}</button><button type="button" data-act="near-from" data-from="map" class="${fromYou ? "" : "on"}" aria-pressed="${!fromYou}">${svg(ICO.pin)}From the crosshair</button></div>`
    : "";
  let body = "";
  if (!list.length) body = `<p class="empty">${c.kind === "search" ? "Nothing matches that search. Try a business, builder or street." : "Nothing here right now."}</p>`;
  else if (near) {
    body = list.slice(0, 25).map((it) => cardHtml(it, "near")).join("") + (list.length > 25 ? `<p class="fine center">Showing the 25 closest. Move the map to see others.</p>` : "");
  } else if (sectioned(c) && !state.stage) {
    let cur: Group | null = null;
    for (const it of list) {
      if (it.group !== cur) {
        cur = it.group;
        const g = cur;
        const n = list.filter((x) => x.group === g).length;
        body += `<h3 class="sec stage-sec" style="--c:${GROUP_COLOR[g]}"><i></i>${SECTION[g]} <b>${n}</b></h3>`;
      }
      body += cardHtml(it, c.kind);
    }
  } else if (c.kind === "soon") {
    const groups: [string, Item[]][] = [];
    const push = (label: string, it: Item) => {
      const g = groups.find((x) => x[0] === label);
      if (g) g[1].push(it);
      else groups.push([label, [it]]);
    };
    for (const it of list) {
      const k = upKey(it);
      if (!k) push("Sign up now", it);
      else if (k < ds.asOfYear + 1) push(`Rest of ${ds.asOfYear}`, it);
      else if (k < ds.asOfYear + 2) push(String(ds.asOfYear + 1), it);
      else if (k < ds.asOfYear + 3) push(String(ds.asOfYear + 2), it);
      else push("Later", it);
    }
    body = groups.map(([label, items]) => `<h3 class="sec">${esc(label)} <b>${items.length}</b></h3>${items.map((it) => cardHtml(it, c.kind)).join("")}`).join("");
  } else body = list.map((it) => cardHtml(it, c.kind)).join("");
  const note = c.kind === "brief" && brief.note ? `<p class="banner">${esc(brief.note)}</p>` : "";
  const unknown = c.kind !== "near" ? list.filter((it) => !it.mapped).length : 0;
  return `<div class="sh-head list-head-wrap">
      <div class="list-head">
        <button type="button" class="back" data-act="home" aria-label="Back to start">${svg(ICO.left)}</button>
        <div class="lh-text"><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ""}</div>
        ${list.length > 1 && !near ? `<button type="button" class="btn go" data-act="step-start" aria-label="Step through these one at a time">${svg(ICO.play)}<span>Step through</span></button>` : ""}
      </div>
      ${nearSeg}${stageFilterHtml(unfiltered)}
    </div>
    <div class="sh-body">${note}${body}${unknown ? `<p class="fine">${unknown} of these ${unknown === 1 ? "has" : "have"} no exact site yet. ${unknown === 1 ? "Its pin marks" : "Their pins mark"} the area with a dashed ring.</p>` : ""}</div>`;
}

function stepLi(label: string, date: string, st: "done" | "now" | "next", color: string): string {
  return `<li class="st ${st}" style="--c:${color}"><span class="st-dot"></span><span class="st-t"><b>${esc(label)}</b><span>${esc(date)}</span></span></li>`;
}

function dateOr(raw: string | null, done: boolean): string {
  const v = (raw || "").trim();
  if (!v || /^unknown/i.test(v)) return done ? "Date not published" : "Not announced yet";
  return formatLooseDate(v);
}

function timelineHtml(it: Item): string {
  const p = it.p;
  const color = stageColor(it);
  if (p.status === "denied") return `<p class="banner red">The county denied this proposal.${p.status_detail ? ` ${esc(p.status_detail)}` : ""}</p>`;
  const idx = it.stepIdx;
  const st = (i: number): "done" | "now" | "next" => (i < idx ? "done" : i === idx ? "now" : "next");
  const firstLabel = idx > 0 ? "Filed" : p.status === "rumored" ? "Rumored" : p.status === "in review" ? "Filed · in review" : statusLabel(p.status);
  const firstDate = p.filed && !/^unknown/i.test(p.filed) ? formatLooseDate(p.filed) : idx === 0 && p.info_date ? `Reported by ${shortDate(p.info_date)}` : idx > 0 ? "Date not published" : "Not filed yet";
  const openWord = p.type === "residential" ? "Homes for sale" : p.type === "infrastructure" ? "Done" : "Open";
  let openDate: string;
  if (idx === 3) openDate = p.status === "selling" ? "Selling now" : dateOr(p.expected_open, true);
  else if (it.when !== "Timing not announced") openDate = `Expected: ${it.when.replace(/^(Opens|Done) /, "")}`;
  else openDate = "Not announced yet";
  const startDate = p.expected_start ? dateOr(p.expected_start, idx >= 2) : idx >= 2 ? "Start date not published" : "Not announced yet";
  return `<ol class="timeline" aria-label="Where it is: ${esc(pillText(it))}">
      ${stepLi(firstLabel, firstDate, st(0), color)}
      ${stepLi(STEP_LABEL[1], dateOr(p.approved, idx >= 1), st(1), color)}
      ${stepLi(STEP_LABEL[2], startDate, st(2), color)}
      ${stepLi(openWord, openDate, st(3), color)}
    </ol>`;
}

function fact(label: string, value: string | null | undefined, cls = ""): string {
  const v = disclosed(value);
  if (!v) return "";
  return `<div class="fact${cls ? " " + cls : ""}"><div class="k">${esc(label)}</div><div class="v">${esc(v)}</div></div>`;
}

function shareUrl(id?: string): string {
  const u = new URL(location.href);
  u.hash = "";
  u.search = "";
  if (id) u.searchParams.set("p", id);
  return u.toString();
}

function detailNav(it: Item): string {
  const list = state.ctx ? listItems() : [];
  const i = list.findIndex((x) => x.p.id === it.p.id);
  const has = i >= 0 && list.length > 1;
  const label = state.ctx ? ctxTitle(state.ctx, list.length)[0] : "Project";
  const toList = !!state.ctx && state.ctx.kind !== "view";
  return `<div class="dnav">
      ${toList ? `<button type="button" class="back" data-act="back" aria-label="Back to the list">${svg(ICO.list)}</button>` : `<span class="nav-spacer"></span>`}
      ${has
        ? `<div class="dnav-mid"><button type="button" class="arrow" data-act="prev" aria-label="Previous">${svg(ICO.left)}</button><span class="dnav-c"><b>${i + 1} of ${list.length}</b><span>${esc(label)}</span></span><button type="button" class="arrow" data-act="next" aria-label="Next">${svg(ICO.chev)}</button></div>`
        : `<div class="dnav-mid solo"><span class="dnav-c"><b>${esc(label)}</b></span></div>`}
      <button type="button" class="iconbtn close" data-act="home" aria-label="Close">${svg(ICO.x)}</button>
    </div>`;
}

function upcomingBlock(it: Item): string {
  const evs = upcomingEvents(it);
  const su = signupOf(it);
  if (!evs.length && !su) return "";
  const evHtml = evs
    .map((e) => `<li><span class="up-d">${esc(formatLooseDate(e.date))}</span><span class="up-t">${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(e.title)}</a>` : esc(e.title)}</span></li>`)
    .join("");
  const suHtml = su
    ? `<div class="up-su"><span>${esc(su.text)}</span>${su.url ? `<a class="btn small" href="${esc(su.url)}" target="_blank" rel="noopener noreferrer">${svg(ICO.ext)}${it.p.waitlist_url ? "Sign up" : "See the source"}</a>` : ""}</div>`
    : "";
  return `<div class="upbox"><h3 class="sec">${svg(ICO.cal)}Upcoming</h3>${evHtml ? `<ul class="up-list">${evHtml}</ul>` : ""}${suHtml}</div>`;
}

function detailHtml(it: Item): string {
  const p = it.p;
  const color = stageColor(it);
  const areaName = AREA_BY_ID[it.area]?.name || p.area;
  const where = !it.mapped && it.area === "tbd"
    ? "Exact site not known yet. It’s on a local coming-soon list, but no address or parcel has been published."
    : !it.mapped
      ? `Exact site not known yet. It’s tied to ${areaName}; the dashed pin marks the area, not the lot.`
      : it.approx
        ? "Approximate location. The source didn’t publish an exact parcel, so the pin is a best placement."
        : "";
  const rumor = p.status === "rumored" ? `<p class="banner rumor">Rumor. Not confirmed by a filing or by the company yet.</p>` : "";
  const example = p.example ? `<p class="banner example">Example project. Made up to show how the map works; replace it with your own data.</p>` : "";
  const units = p.units != null ? p.units.toLocaleString("en-US") : "";
  const sources = p.sources.map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${svg(ICO.ext)}<span>${esc(hostOf(u))}</span></a></li>`).join("");
  const maps = it.mapped && it.lat != null && it.lng != null ? `https://maps.apple.com/?ll=${it.lat},${it.lng}&q=${encodeURIComponent(it.short)}` : "";
  const more = [
    fact("Case numbers", p.case_numbers.join(", ")),
    p.parcel_ids.length ? fact("Parcels", p.parcel_ids.join(", "), "mono") : "",
    fact("Size", p.size),
    fact("Notes", p.notes),
    fact("Information as of", formatLooseDate(p.info_date)),
  ].join("");
  const people = p.builder && p.developer ? fact("Builder", p.builder) + fact("Developer", p.developer) : fact(p.builder ? "Builder" : "Developer", p.builder || p.developer);
  const sub = /^unknown/i.test(p.category) ? "Use not disclosed yet" : p.category;
  const ashort = areaShort(it);
  return `<div class="sh-head detail-head">
      ${detailNav(it)}
      <div class="dtitle">
        <span class="badge big${!it.mapped ? " soft" : ""}" style="--c:${color}">${logoHtml(it)}</span>
        <div class="lh-text"><h2>${esc(p.name)}</h2><p>${esc(sub)}${ashort ? ` · ${esc(ashort)}` : ""}</p></div>
      </div>
    </div>
    <div class="sh-body detail" id="detail-body">
      <div class="dmeta">${pill(it)}<span class="when big">${esc(whenLabel(it))}</span></div>
      ${brief.why[p.id] ? `<p class="why big">${svg(ICO.spark)}${esc(brief.why[p.id])}</p>` : ""}
      ${example}${rumor}
      ${timelineHtml(it)}
      ${where ? `<p class="banner dashed">${esc(where)}</p>` : ""}
      <div class="facts">
        ${fact("Address", p.location)}
        ${people}
        ${fact("Tenant", p.tenants && p.tenants.toLowerCase() !== p.name.toLowerCase() && p.tenants.toLowerCase() !== it.short.toLowerCase() ? p.tenants : "")}
        ${fact("What’s planned", p.product)}
        ${fact("Homes / units", units)}
        ${fact("Price", p.price)}
        ${fact("Membership", p.membership)}
        ${fact("Latest", p.status_detail)}
      </div>
      ${upcomingBlock(it)}
      <div class="actions">
        <button type="button" class="btn primary" data-act="share" data-id="${esc(p.id)}">${svg(ICO.share)}Share</button>
        ${maps ? `<a class="btn" href="${maps}" target="_blank" rel="noopener noreferrer">${svg(ICO.pin)}Open in Maps</a>` : ""}
      </div>
      ${sources ? `<h3 class="sec">Sources</h3><ul class="sources">${sources}</ul>` : ""}
      ${more ? `<details class="more"><summary>More details</summary>${more}</details>` : ""}
      ${state.ctx && listItems().length > 1 ? `<p class="fine swipe-hint">Swipe left or right, or use the arrows, for the next one.</p>` : ""}
    </div>`;
}

function renderSheet(force = false): void {
  const it = state.selected ? ds.byId[state.selected] : null;
  if (state.view === "detail" && !it) state.view = state.ctx ? "list" : "home";
  if (state.view === "list" && !state.ctx) state.view = "home";
  const tKey = state.timeOn ? Math.round(state.time * 12) : 0;
  let nearKey = "";
  if (state.ctx?.kind === "near" && state.view === "list") {
    const o = nearOrigin();
    nearKey = o[0].toFixed(4) + "," + o[1].toFixed(4);
  }
  const sig = [state.view, state.ctx?.kind, state.ctx?.key, (state.ctx?.ids || []).join(","), state.stage, state.query, state.selected, tKey, state.nearFrom, state.locBusy, !!state.loc, nearKey, state.welcome, updatedLabel].join("|");
  if (sig === sheetSig && !force) return;
  sheetSig = sig;
  const keep = scrollEl.scrollTop;
  const viewKey = state.view + (state.ctx?.kind || "") + (state.ctx?.key || "") + (state.selected || "") + state.stage;
  const sameView = sheet.dataset.view === viewKey;
  if (state.view === "about") scrollEl.innerHTML = aboutHtml(ds.asOfLabel, ds.items.length, ds.hasExample).replace('<div class="sheet-head">', '<div class="sh-head sheet-head">');
  else if (state.view === "detail" && it) scrollEl.innerHTML = detailHtml(it);
  else if (state.view === "list") scrollEl.innerHTML = listHtml();
  else scrollEl.innerHTML = homeHtml();
  sheet.dataset.view = viewKey;
  sheet.setAttribute("aria-label", state.view === "detail" && it ? it.p.name : state.view === "about" ? "About this map" : "Projects");
  scrollEl.scrollTop = sameView ? keep : 0;
  if (state.view === "home") measurePeek();
}

function renderMenu(): void {
  menuEl.hidden = !state.menu;
  menuBtn.setAttribute("aria-expanded", String(state.menu));
  menuBtn.classList.toggle("on", state.menu);
  if (!state.menu) return;
  const sw = (act: string, label: string, ico: string, on: boolean, sub = "") =>
    `<button type="button" class="mi" role="menuitemcheckbox" aria-checked="${on}" data-act="${act}">${svg(ico)}<span class="mi-l">${label}${sub ? `<small>${sub}</small>` : ""}</span><span class="sw${on ? " on" : ""}" aria-hidden="true"></span></button>`;
  menuEl.innerHTML = `
    ${sw("dim", "3D view", ICO.cube, state.mode3d, "Tilt the map and show buildings")}
    <div class="mi seg" role="group" aria-label="Map style">${svg(ICO.map)}<span class="mi-l">Map style</span>
      <span class="segs"><button type="button" data-act="basemap" data-to="sat" class="${state.basemap === "sat" ? "on" : ""}" aria-pressed="${state.basemap === "sat"}">Satellite</button><button type="button" data-act="basemap" data-to="dark" class="${state.basemap === "dark" ? "on" : ""}" aria-pressed="${state.basemap === "dark"}">Streets</button></span></div>
    ${sw("time", `Timeline ${T0}–${T1}`, ICO.time, state.timeOn, "Watch projects open over time")}
    ${sw("overview", "Overview map", ICO.ov, state.overview, `Small map of all of ${CONFIG.shortName}`)}
    <button type="button" class="mi" role="menuitem" data-act="fullscreen">${svg(ICO.fit)}<span class="mi-l">Full-screen map</span></button>
    <button type="button" class="mi" role="menuitem" data-act="fit">${svg(ICO.home)}<span class="mi-l">Show all of ${esc(CONFIG.shortName)}</span></button>
    <button type="button" class="mi" role="menuitem" data-act="about">${svg(ICO.info)}<span class="mi-l">About &amp; sources<small>${esc(updatedLabel)}</small></span></button>
    <button type="button" class="mi" role="menuitem" data-act="town">${svg(ICO.town)}<span class="mi-l">Make one for your town<small>Get the free template</small></span></button>`;
}

function renderTime(): void {
  timebox.hidden = !state.timeOn;
  document.body.dataset.time = state.timeOn ? "1" : "0";
  if (!state.timeOn) return;
  const date = timebox.querySelector("#time-date");
  const tag = timebox.querySelector("#time-tag");
  const countsEl = timebox.querySelector("#time-counts");
  const range = timebox.querySelector("#time-range") as HTMLInputElement | null;
  const play = timebox.querySelector("#play");
  const opens = timebox.querySelector("#opens") as HTMLButtonElement | null;
  if (date) date.textContent = monthLabel(state.time);
  if (tag) {
    const d = state.time - ds.todayY;
    tag.textContent = Math.abs(d) < 0.05 ? "NOW" : d < 0 ? "PAST" : "PROJECTED";
  }
  if (range && document.activeElement !== range) range.value = String(state.time);
  if (range) range.setAttribute("aria-valuetext", monthLabel(state.time));
  if (play) {
    play.innerHTML = svg(state.playing ? ICO.pause : ICO.play);
    play.setAttribute("aria-label", state.playing ? "Pause the timeline" : "Play the timeline");
  }
  if (countsEl) {
    const c = counts(ds.items);
    countsEl.innerHTML = `<span class="c-open"><b>${c.open}</b> open</span><span class="c-build"><b>${c.build}</b> building</span><span class="c-ok"><b>${c.ok}</b> approved</span><span class="c-plan"><b>${c.plan}</b> planned</span>`;
  }
  const ids = openingIds();
  if (opens) {
    opens.hidden = ids.length === 0;
    opens.textContent = ids.length ? `See the ${ids.length} opening by ${monthLabel(state.time)}` : "";
  }
}

function syncUrl(): void {
  if (document.body.dataset.settled !== "1") return;
  const u = new URL(location.href);
  const want = new URLSearchParams();
  if (state.view === "detail" && state.selected) want.set("p", state.selected);
  else if (state.view === "list" && state.ctx) {
    if (state.ctx.kind === "brief") want.set("v", "new");
    else if (state.ctx.kind === "soon") want.set("v", "soon");
    else if (state.ctx.kind === "interest") want.set("v", state.ctx.key);
  }
  const next = want.toString();
  if (u.search.replace(/^\?/, "") === next && !u.hash) return;
  history.replaceState(null, "", u.pathname + (next ? "?" + next : ""));
}

function patch(): void {
  renderTime();
  renderMenu();
  renderChips();
  renderSheet();
  ovWrap.dataset.open = state.overview ? "1" : "0";
  clearQ.hidden = !state.query;
  locateBtn.classList.toggle("on", !!state.loc || state.locBusy);
  exitFs.hidden = !state.full;
  fsBtn.classList.toggle("on", state.full);
  document.body.dataset.view = state.view;
  document.body.dataset.ctx = state.ctx?.kind || "";
  applySnap();
  syncFootprints();
  syncMarkers();
  drawOv();
  syncUrl();
}

/* ---------- navigation ---------- */

function goHome(): void {
  state.ctx = null;
  state.stage = "";
  state.spread = null;
  state.query = "";
  qEl.value = "";
  state.selected = null;
  state.view = "home";
  state.snap = "peek";
  state.menu = false;
  patch();
}

function openCtx(kind: ListKind, key = "", ids: string[] | null = null, fit = true): void {
  if (state.view === "list" && isActive(kind, key) && kind !== "cluster" && kind !== "search") {
    goHome();
    return;
  }
  if (kind !== "search") {
    state.query = "";
    qEl.value = "";
  }
  state.full = false;
  state.menu = false;
  state.stage = "";
  state.selected = null;
  if (kind !== "cluster") state.spread = null;
  const filterMap = kind === "brief" || kind === "soon" || kind === "interest" || kind === "area" || kind === "search" || kind === "opens";
  state.ctx = { kind, key, ids, filterMap };
  state.view = "list";
  state.snap = "half";
  if (kind === "near") {
    state.nearFrom = state.loc ? "you" : "map";
    patch();
    if (!state.loc) locate(true);
    else fitNear();
    return;
  }
  patch();
  if (fit && kind !== "cluster") fitItems(listItems().filter((it) => it.mapped), kind === "search" ? 16 : 15.4);
}

function fitNear(): void {
  if (!state.loc) return;
  const near = listItems().slice(0, 5);
  const b = new LngLatBounds([state.loc.lng, state.loc.lat], [state.loc.lng, state.loc.lat]);
  near.forEach((it) => b.extend([it.lng as number, it.lat as number]));
  map.fitBounds(b, { padding: pad(), maxZoom: 15.6, pitch: state.mode3d ? 50 : 0, bearing: map.getBearing(), duration: dur(900) });
}

function goBack(): void {
  if (state.view === "about") {
    state.view = state.aboutFrom === "about" ? "home" : state.aboutFrom;
    if (state.view === "list" && !state.ctx) state.view = "home";
    if (state.view === "detail" && !state.selected) state.view = "home";
    state.snap = state.view === "home" ? "peek" : "half";
    patch();
    return;
  }
  if (state.view === "detail" && state.ctx && state.ctx.kind !== "view") {
    state.view = "list";
    state.selected = null;
    state.snap = "half";
    patch();
    return;
  }
  goHome();
}

function select(id: string, fly = true): void {
  const it = ds.byId[id];
  if (!it) return;
  state.selected = id;
  state.menu = false;
  state.view = "detail";
  state.full = false;
  if (state.snap === "peek" || isWide()) state.snap = isWide() ? "full" : "half";
  patch();
  scrollEl.scrollTop = 0;
  if (fly && it.lng != null && it.lat != null) focusItem(it, Math.max(Math.min(map.getZoom(), 17), it.mapped ? 16.1 : 15.2));
}

function nearbyIds(it: Item, limit = 40): string[] {
  if (it.lng == null || it.lat == null) return [it.p.id];
  const list = ds.items.filter((x) => visible(x) && x.mapped && x.p.id !== it.p.id && x.lng != null && x.lat != null);
  list.sort((a, b) => miles(it.lng!, it.lat!, a.lng!, a.lat!) - miles(it.lng!, it.lat!, b.lng!, b.lat!));
  return [it.p.id, ...list.slice(0, limit).map((x) => x.p.id)];
}

function onPin(id: string): void {
  const it = ds.byId[id];
  if (!it) return;
  const inCtx = !!state.ctx && listItems().some((x) => x.p.id === id);
  if (!inCtx) {
    state.ctx = { kind: "view", key: "", ids: nearbyIds(it, 15), filterMap: false };
    state.stage = "";
  }
  if (state.ctx?.kind !== "cluster") state.spread = null;
  select(id);
}

function stepBy(d: number): void {
  if (!state.ctx) return;
  const list = listItems();
  if (!list.length) return;
  const i = list.findIndex((x) => x.p.id === state.selected);
  const j = i < 0 ? 0 : (i + d + list.length) % list.length;
  select(list[j].p.id);
  scrollEl.classList.remove("slide-l", "slide-r");
  void scrollEl.offsetWidth;
  if (!reduced) scrollEl.classList.add(d > 0 ? "slide-l" : "slide-r");
}

function openCluster(key: string, ids: string[]): void {
  if (state.spread === key && state.view === "list" && state.ctx?.kind === "cluster") {
    goHome();
    return;
  }
  state.spread = key;
  openCtx("cluster", key, ids, false);
  const members = ids.map((id) => ds.byId[id]).filter((it): it is Item => !!it && it.lng != null && it.lat != null);
  if (members.length > 1) {
    let maxD = 0;
    for (const a of members)
      for (const b of members) {
        const dx = ((a.lng as number) - (b.lng as number)) * 111320 * Math.cos(((((a.lat as number) + (b.lat as number)) / 2) * Math.PI) / 180);
        const dy = ((a.lat as number) - (b.lat as number)) * 110540;
        maxD = Math.max(maxD, Math.hypot(dx, dy));
      }
    const b = new LngLatBounds();
    members.forEach((it) => b.extend([it.lng as number, it.lat as number]));
    map.fitBounds(b, { padding: pad(), maxZoom: maxD > 80 ? Math.min(17.2, map.getZoom() + 2.4) : map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), duration: dur(700) });
  } else if (members[0]) focusItem(members[0], map.getZoom());
}

function onSearch(): void {
  const q = qEl.value.trim();
  state.query = q;
  if (!q) {
    if (state.ctx?.kind === "search") goHome();
    else patch();
    return;
  }
  if (state.ctx?.kind !== "search" || state.view !== "list") {
    state.ctx = { kind: "search", key: "", ids: null, filterMap: true };
    state.stage = "";
    state.selected = null;
    state.view = "list";
    state.snap = "half";
  }
  patch();
  window.clearTimeout(qFit);
  qFit = window.setTimeout(() => {
    if (state.query) fitItems(listItems().filter((it) => it.mapped), 16);
  }, 320);
}

function toggleTime(): void {
  state.timeOn = !state.timeOn;
  state.playing = false;
  if (state.timeOn) {
    state.time = Math.min(T1 + 0.96, Math.max(T0, state.time || ds.todayY));
    state.menu = false;
    if (state.view === "home") state.snap = "peek";
  }
  if (!state.timeOn && state.ctx?.kind === "opens") {
    goHome();
    return;
  }
  fpSig = "";
  patch();
}

function toggle3d(): void {
  state.mode3d = !state.mode3d;
  map.easeTo({ pitch: state.mode3d ? 58 : 0, bearing: state.mode3d && Math.abs(map.getBearing()) < 4 ? -20 : map.getBearing(), duration: dur(700) });
  patch();
}

function setBasemap(to: "sat" | "dark"): void {
  if (state.basemap === to) return;
  const cam = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
  state.basemap = to;
  fpSig = "";
  map.setStyle(state.basemap === "sat" ? satelliteStyle() : DARK_STYLE);
  map.once("style.load", () => {
    ensureOverlays(map, state.basemap);
    if (state.loc) setMe(map, state.loc.lng, state.loc.lat);
    map.jumpTo(cam);
    fpSig = "";
    syncFootprints();
    patch();
  });
  renderMenu();
}

function toggleFull(): void {
  state.full = !state.full;
  state.menu = false;
  try {
    if (state.full && document.fullscreenEnabled && !document.fullscreenElement) void document.documentElement.requestFullscreen().catch(() => undefined);
    else if (!state.full && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  } catch {
    /* iPhone Safari has no page full screen; hiding the panels is the full-screen view */
  }
  patch();
  window.setTimeout(() => {
    map.resize();
    syncMarkers();
  }, 320);
}

function locate(forList: boolean): void {
  const geo = navigator.geolocation;
  const fallback = (msg: string) => {
    state.locBusy = false;
    state.nearFrom = "map";
    sheetSig = "";
    patch();
    say(msg);
  };
  if (!geo) {
    fallback("Location isn’t available here." + (forList ? " Showing what’s closest to the crosshair instead." : ""));
    return;
  }
  state.locBusy = true;
  patch();
  if (!forList) say("Finding you…", 0);
  geo.getCurrentPosition(
    (pos) => {
      state.locBusy = false;
      const lng = pos.coords.longitude;
      const lat = pos.coords.latitude;
      const inside = insideArea(lng, lat);
      if (!inside) {
        state.loc = null;
        clearMe(map);
        fallback(forList ? `You’re outside ${CONFIG.shortName}, so this lists what’s closest to the crosshair. Move the map over the spot you’re curious about.` : `You’re outside ${CONFIG.shortName}, so the map stayed on the neighborhoods.`);
        return;
      }
      state.loc = { lng, lat, acc: pos.coords.accuracy || 0 };
      setMe(map, lng, lat);
      say("", 0);
      if (forList && state.ctx?.kind === "near") {
        state.nearFrom = "you";
        sheetSig = "";
        patch();
        fitNear();
      } else {
        patch();
        map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 15), duration: dur(800), padding: pad() });
      }
    },
    (err) => {
      fallback(
        err.code === 1
          ? "Location is off for this page." + (forList ? " Showing what’s closest to the crosshair. Move the map over the spot." : " You can allow it in Settings.")
          : "Couldn’t get your location." + (forList ? " Showing what’s closest to the crosshair." : " Try again."),
      );
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
  );
}

async function share(id?: string): Promise<void> {
  const it = id ? ds.byId[id] : undefined;
  const url = shareUrl(id);
  const title = it ? it.short : CONFIG.share.title;
  const text = it ? `${it.short}: ${pillText(it)} · ${whenLabel(it)}` : CONFIG.share.text;
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
  if (typeof nav.share === "function") {
    try {
      await nav.share({ title, text, url });
      return;
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    say("Link copied. Paste it into a text or a post.");
  } catch {
    say(url, 9000);
  }
}

function playLoop(now: number): void {
  if (!state.playing) return;
  const dt = Math.min(48, now - playLast || 16);
  playLast = now;
  state.time += dt * (4.15 / 18000);
  if (state.time >= T1 + 0.98) {
    state.time = T1 + 0.98;
    state.playing = false;
  }
  renderTime();
  syncFootprints();
  syncMarkers();
  if (state.view !== "detail") renderSheet();
  if (state.playing) playRaf = requestAnimationFrame(playLoop);
}

function linkedId(): string | null {
  const sp = new URLSearchParams(location.search);
  const p = sp.get("p") || location.hash.match(/p=([a-z0-9-]+)/i)?.[1] || null;
  return p && ds.byId[p] ? p : null;
}

function settle(): void {
  if (document.body.dataset.settled === "1") return;
  document.body.dataset.settled = "1";
  const c = map.getCenter();
  document.body.dataset.center = `${c.lng.toFixed(4)},${c.lat.toFixed(4)}`;
  const id = linkedId();
  const v = new URLSearchParams(location.search).get("v");
  if (id) {
    state.ctx = { kind: "view", key: "", ids: nearbyIds(ds.byId[id], 15), filterMap: false };
    select(id, false);
  } else if (v === "new") openCtx("brief");
  else if (v === "soon") openCtx("soon");
  else if (v && INTERESTS.some((m) => m.id === v)) openCtx("interest", v);
  else patch();
}

function startIntro(): void {
  const id = linkedId();
  const linked = id ? ds.byId[id] : undefined;
  const dest = linked && linked.lng != null && linked.lat != null
    ? { center: [linked.lng, linked.lat] as [number, number], zoom: linked.mapped ? 16.1 : 15.2, pitch: state.mode3d ? 56 : 0, bearing: -18 }
    : { center: CONFIG.map.center, zoom: CONFIG.map.zoom, pitch: state.mode3d ? CONFIG.map.pitch : 0, bearing: CONFIG.map.bearing };
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    loader.classList.add("is-gone");
    window.setTimeout(() => loader.remove(), 700);
    const vis = linked ? Math.min(window.innerHeight * 0.5, fullH()) : sheetVis();
    const offset: [number, number] = [isWide() ? 200 : 0, isWide() ? 0 : -Math.round(vis / 2) + 30];
    if (reduced) {
      map.jumpTo({ ...dest });
      settle();
      return;
    }
    map.flyTo({ ...dest, offset, duration: 3400, curve: 1.3, essential: false });
    map.once("moveend", settle);
    window.setTimeout(settle, 5000);
  };
  if (map.loaded()) go();
  else map.once("idle", go);
  window.setTimeout(go, 4000);
}

function onMapClick(e: { lngLat: { lng: number; lat: number } }): void {
  if (state.menu) {
    state.menu = false;
    patch();
    return;
  }
  if (state.spread) {
    state.spread = null;
    if (state.ctx?.kind === "cluster") {
      goHome();
      return;
    }
    patch();
    return;
  }
  if (state.full) return;
  const nearMap = state.view === "list" && state.ctx?.kind === "near";
  if (nearMap || (state.view === "home" && state.snap === "peek" && !isWide())) {
    // "What's that dirt pile?": a tap on an empty spot lists what's planned closest to it.
    if (!nearMap) {
      state.ctx = { kind: "near", key: "", ids: null, filterMap: false };
      state.view = "list";
      state.stage = "";
      state.snap = "half";
    }
    state.nearFrom = "map";
    patch();
    const p = lookPoint();
    const h = map.getContainer().clientHeight;
    const w = map.getContainer().clientWidth;
    map.easeTo({ center: [e.lngLat.lng, e.lngLat.lat], offset: [p.x - w / 2, p.y - h / 2], duration: dur(650) });
    return;
  }
  if (!isWide() && state.snap === "full") setSnap("half");
}

/* ---------- events ---------- */

function wire(): void {
  timebox.innerHTML = `<div class="time-top">
      <button type="button" class="play" id="play" data-act="play" aria-label="Play the timeline">${svg(ICO.play)}</button>
      <div class="time-read"><div class="time-date" id="time-date"></div><div class="time-tag" id="time-tag"></div></div>
      <button type="button" class="time-x" data-act="time" aria-label="Close the timeline">×</button>
    </div>
    <div class="time-counts" id="time-counts"></div>
    <input id="time-range" type="range" min="${T0}" max="${T1 + 0.98}" step="0.083333" aria-label="Month from ${T0} to ${T1}" />
    <div class="time-scale">${Array.from({ length: T1 - T0 + 1 }, (_, i) => `<span>${T0 + i}</span>`).join("")}</div>
    <button type="button" class="opens" id="opens" data-act="opens" hidden></button>`;

  app.addEventListener("click", (e) => {
    const t = (e.target as HTMLElement).closest("[data-act]") as HTMLElement | null;
    if (!t) {
      if (state.menu && !(e.target as HTMLElement).closest("#menu")) {
        state.menu = false;
        renderMenu();
        syncMarkers();
      }
      return;
    }
    const act = t.dataset.act;
    const inMenu = !!t.closest("#menu");
    if (act === "menu") {
      state.menu = !state.menu;
      renderMenu();
      syncMarkers();
      return;
    }
    if (!inMenu && state.menu) state.menu = false;
    if (act === "open") openCtx((t.dataset.kind as ListKind) || "brief", t.dataset.key || "");
    else if (act === "stage") {
      state.stage = (t.dataset.stage as Group) || "";
      patch();
      fitItems(listItems().filter((it) => it.mapped));
    } else if (act === "back") goBack();
    else if (act === "home") goHome();
    else if (act === "about") {
      state.aboutFrom = state.view;
      state.menu = false;
      state.view = "about";
      state.snap = "full";
      state.full = false;
      patch();
    } else if (act === "town") {
      state.aboutFrom = state.view === "about" ? "home" : state.view;
      state.menu = false;
      state.view = "about";
      state.snap = "full";
      state.full = false;
      patch();
      const el = document.getElementById("town");
      if (el) scrollEl.scrollTop += el.getBoundingClientRect().top - scrollEl.getBoundingClientRect().top - 12;
    } else if (act === "clear-q") {
      qEl.value = "";
      onSearch();
      qEl.focus();
    } else if (act === "card") {
      const id = t.dataset.id;
      if (id) select(id);
    } else if (act === "step-start") {
      const first = listItems()[0];
      if (first) select(first.p.id);
    } else if (act === "prev") stepBy(-1);
    else if (act === "next") stepBy(1);
    else if (act === "share") void share(t.dataset.id);
    else if (act === "share-map") void share();
    else if (act === "near-from") {
      if (t.dataset.from === "you") {
        if (state.loc) {
          state.nearFrom = "you";
          patch();
          fitNear();
        } else locate(true);
      } else {
        state.nearFrom = "map";
        patch();
      }
    } else if (act === "fullscreen") toggleFull();
    else if (act === "dim") toggle3d();
    else if (act === "time") toggleTime();
    else if (act === "fit") {
      state.menu = false;
      if (!isWide() && state.view === "home") state.snap = "peek";
      patch();
      fitAll();
    } else if (act === "me") locate(false);
    else if (act === "basemap") setBasemap((t.dataset.to as "sat" | "dark") || "sat");
    else if (act === "overview") {
      state.overview = !state.overview;
      patch();
    } else if (act === "north") map.easeTo({ bearing: 0, duration: dur(500) });
    else if (act === "play") {
      state.playing = !state.playing;
      if (state.playing && state.time >= T1 + 0.9) state.time = T0;
      playLast = performance.now();
      if (state.playing) playRaf = requestAnimationFrame(playLoop);
      else cancelAnimationFrame(playRaf);
      renderTime();
    } else if (act === "opens") {
      state.playing = false;
      openCtx("opens", "", openingIds());
    } else patch();
  });

  qEl.addEventListener("input", onSearch);
  qEl.addEventListener("focus", () => {
    if (state.menu) {
      state.menu = false;
      renderMenu();
    }
  });
  qEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const first = listItems()[0];
      qEl.blur();
      if (first && state.query) select(first.p.id);
    } else if (e.key === "Escape") {
      qEl.value = "";
      qEl.blur();
      onSearch();
    }
  });

  const range = timebox.querySelector("#time-range") as HTMLInputElement;
  range.addEventListener("input", () => {
    state.playing = false;
    cancelAnimationFrame(playRaf);
    state.time = parseFloat(range.value);
    fpSig = "";
    renderTime();
    syncFootprints();
    syncMarkers();
    if (state.view !== "detail") renderSheet();
  });

  scrollEl.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      const span = document.createElement("span");
      span.innerHTML = iconSvg(img.dataset.icon || "flag");
      img.replaceWith(span.firstChild || span);
    },
    true,
  );

  document.addEventListener("keydown", (e) => {
    const typing = document.activeElement instanceof HTMLInputElement;
    if (e.key === "Escape") {
      if (state.menu) {
        state.menu = false;
        patch();
      } else if (state.full) toggleFull();
      else if (state.view !== "home") goBack();
      else if (state.timeOn) toggleTime();
    } else if (!typing && state.view === "detail" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      stepBy(e.key === "ArrowRight" ? 1 : -1);
    } else if (e.key === "/" && !typing) {
      e.preventDefault();
      qEl.focus();
    }
  });

  toastEl.addEventListener("click", () => {
    if (toastEl.dataset.reload) location.reload();
  });

  ov.addEventListener("click", (e) => {
    const [lng, lat] = overviewLngLat(ov, e.clientX, e.clientY);
    map.flyTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 13.4), pitch: map.getPitch(), bearing: map.getBearing(), duration: dur(800) });
  });

  /* sheet gestures: vertical drag on the grab bar or header; horizontal swipe on a detail card steps through the list */
  let startY = 0;
  let startX = 0;
  let startT = 0;
  let mode: "" | "pending" | "v" | "h" = "";
  let canV = false;
  let pid = -1;
  const order: Snap[] = ["peek", "half", "full"];
  const onDown = (e: PointerEvent) => {
    const tgt = e.target as HTMLElement;
    if (tgt.closest("input, a, .sfilter, .seg2, details")) return;
    const onGrab = !!tgt.closest("#grab");
    const onHead = !!tgt.closest(".sh-head") && !tgt.closest("button");
    canV = !isWide() && (onGrab || onHead);
    const canH = state.view === "detail" && !onGrab;
    if (!canV && !canH) return;
    startY = e.clientY;
    startX = e.clientX;
    startT = fullH() - sheetVis();
    mode = "pending";
    pid = e.pointerId;
  };
  const onMove = (e: PointerEvent) => {
    if (!mode || e.pointerId !== pid) return;
    const dy = e.clientY - startY;
    const dx = e.clientX - startX;
    if (mode === "pending") {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (state.view === "detail" && Math.abs(dx) > Math.abs(dy) * 1.3) mode = "h";
      else if (canV) mode = "v";
      else {
        mode = "";
        return;
      }
      try {
        sheet.setPointerCapture(pid);
      } catch {
        /* pointer already gone */
      }
    }
    if (mode === "v") {
      sheet.classList.add("dragging");
      const f = fullH();
      sheet.style.transform = `translateY(${Math.min(f - 90, Math.max(0, startT + dy))}px)`;
    } else if (mode === "h") {
      scrollEl.style.transform = `translateX(${Math.max(-80, Math.min(80, dx * 0.4))}px)`;
    }
  };
  const onUp = (e: PointerEvent) => {
    if (!mode || e.pointerId !== pid) return;
    const was = mode;
    mode = "";
    sheet.classList.remove("dragging");
    scrollEl.style.transform = "";
    const dx = e.clientX - startX;
    if (was === "h") {
      if (Math.abs(dx) > 50) stepBy(dx < 0 ? 1 : -1);
      return;
    }
    if (was === "pending") {
      if ((e.target as HTMLElement).closest("#grab")) setSnap(order[(order.indexOf(state.snap) + 1) % 3]);
      return;
    }
    const f = fullH();
    const vis = f - Math.min(f, Math.max(0, startT + (e.clientY - startY)));
    const prev = state.snap;
    const dirUp = e.clientY < startY;
    const opts: [Snap, number][] = order.map((s) => {
      state.snap = s;
      return [s, sheetVis()];
    });
    state.snap = prev;
    let best = opts[0];
    for (const o of opts) if (Math.abs(o[1] - vis) < Math.abs(best[1] - vis)) best = o;
    if (best[0] === prev && Math.abs(e.clientY - startY) > 40) {
      const i = order.indexOf(prev) + (dirUp ? 1 : -1);
      best = opts[Math.max(0, Math.min(2, i))];
    }
    setSnap(best[0]);
  };
  sheet.addEventListener("pointerdown", onDown);
  sheet.addEventListener("pointermove", onMove);
  sheet.addEventListener("pointerup", onUp);
  sheet.addEventListener("pointercancel", onUp);
  grab.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSnap(order[(order.indexOf(state.snap) + 1) % 3]);
    }
  });

  let movePending = 0;
  map.on("move", () => {
    syncMarkers();
    if (!movePending)
      movePending = requestAnimationFrame(() => {
        movePending = 0;
        drawOv();
      });
  });
  map.on("moveend", () => {
    if (state.spread && !markers.keys().includes(state.spread)) state.spread = null;
    if (state.view === "list" && state.ctx?.kind === "near") renderSheet();
    drawOv();
  });
  map.on("click", (e) => {
    const feats = map.queryRenderedFeatures(e.point, { layers: map.getLayer("site-extrude") ? ["site-extrude"] : [] });
    const id = feats[0]?.properties?.id;
    if (typeof id === "string" && ds.byId[id]) {
      onPin(id);
      return;
    }
    onMapClick(e);
  });
  map.on("error", (ev) => {
    const src = (ev as { sourceId?: string }).sourceId || "";
    if (src === "terrain") terrainErrors.n += 1;
    if (terrainErrors.n === 4) {
      try {
        map.setTerrain(null);
      } catch {
        /* terrain already off */
      }
    }
  });
  const canvas = map.getCanvas();
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    say("The map ran out of memory. Tap this note to reload.", 0, true);
  });
  let rz = 0;
  const onResize = () => {
    window.clearTimeout(rz);
    rz = window.setTimeout(() => {
      map.resize();
      renderSheet(true);
      patch();
    }, 60);
  };
  window.addEventListener("resize", onResize);
  // the app is a fixed canvas; never let the page itself scroll (iOS can nudge it when focusing)
  window.addEventListener("scroll", () => {
    if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
  }, { passive: true });
  visualViewport?.addEventListener("resize", onResize);
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && state.full) {
      state.full = false;
      patch();
    }
  });
}

function formatUpdated(generatedAt: string | null, lastMod: string | null, generated: string): string {
  const src = generatedAt || lastMod;
  const d = src ? new Date(src) : null;
  if (d && !Number.isNaN(d.getTime())) {
    const tz = CONFIG.timezone;
    const day = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: tz });
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz, timeZoneName: "short" });
    return `Updated ${day}, ${time}`;
  }
  return `Updated ${shortDate(generated)}`;
}

async function main(): Promise<void> {
  let projects: unknown;
  let lastMod: string | null = null;
  try {
    const [pRes, gRes] = await Promise.all([
      fetch(base + "data/projects.json", { cache: "no-cache" }),
      CONFIG.boundary ? fetch(base + CONFIG.boundary).catch(() => null) : Promise.resolve(null),
    ]);
    if (!pRes.ok) throw new Error("data/projects.json is missing");
    lastMod = pRes.headers.get("last-modified");
    projects = await pRes.json();
    if (gRes && gRes.ok) boundary = (await gRes.json()) as FeatureCollection;
  } catch (err) {
    loader.querySelector(".loader-sub")!.textContent = err instanceof Error ? err.message : "Couldn’t load the project file.";
    loader.querySelector(".loader-ring")?.remove();
    return;
  }
  ds = buildDataset(projects);
  updatedLabel = formatUpdated(ds.generatedAt, lastMod, ds.generated);
  readVisit();
  computeBrief();
  state.time = ds.todayY;
  document.body.dataset.count = String(ds.items.length);
  document.body.dataset.ready = "1";
  primeBoundary(boundary, areaLabelCollection(ds));

  const probe = document.createElement("canvas");
  if (!probe.getContext("webgl2") && !probe.getContext("webgl")) {
    loader.querySelector(".loader-sub")!.textContent = "This browser can’t start a 3D map.";
    loader.querySelector(".loader-ring")?.remove();
    return;
  }

  map = new MlMap({
    container: mapEl,
    style: satelliteStyle(),
    center: CONFIG.map.center,
    zoom: 9.5,
    pitch: 18,
    bearing: 8,
    minZoom: 8,
    maxZoom: 18.4,
    maxPitch: 68,
    hash: false,
    attributionControl: false,
    fadeDuration: 0,
    maxTileCacheSize: coarse ? 48 : 80,
    refreshExpiredTiles: false,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    maxBounds: (CONFIG.map.maxBounds || undefined) as LngLatBoundsLike | undefined,
    collectResourceTiming: false,
  });
  map.addControl(new AttributionControl({ compact: true, customAttribution: `Projects as of ${ds.asOfLabel} · Streets © OpenStreetMap` }), "bottom-left");
  map.addControl(new ScaleControl({ maxWidth: 80, unit: CONFIG.units }), "bottom-left");
  map.touchZoomRotate.enable();
  map.touchPitch.enable();
  map.dragRotate.enable();

  markers = createMarkers(map, markerRoot, base);
  wire();
  renderChips();
  renderSheet(true);
  applySnap();
  map.on("load", () => {
    if (booted) return;
    booted = true;
    ensureOverlays(map, "sat");
    syncFootprints();
    patch();
    collapseAttrib();
    window.setTimeout(collapseAttrib, 800);
    startIntro();
  });
}

void main();
