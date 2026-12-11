#!/usr/bin/env node
// Checks public/data/projects.json and area.config.json. No dependencies. Exit code 1 on any error.
import { readFileSync, existsSync } from "node:fs";

const STATUSES = ["rumored", "announced", "land sale", "filed", "in review", "approved", "permitted", "under construction", "selling", "opening", "open", "denied"];
const TYPES = ["commercial", "residential", "civic", "infrastructure"];
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    err(`${path}: ${e.message}`);
    return null;
  }
}

const isUrl = (u) => typeof u === "string" && /^https?:\/\/\S+$/i.test(u);
const isStr = (v) => typeof v === "string" && v.trim().length > 0;
const optStr = (v) => v == null || typeof v === "string";
const isLngLat = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && Number.isFinite(n)) && Math.abs(v[0]) <= 180 && Math.abs(v[1]) <= 90;

/* ---------- area.config.json ---------- */
const cfg = readJson("area.config.json");
const areaIds = new Set(["tbd"]);
if (cfg) {
  for (const k of ["appName", "shortName", "areaName", "tagline", "timezone"]) if (!isStr(cfg[k])) err(`area.config.json: "${k}" is required`);
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: cfg.timezone });
  } catch {
    err(`area.config.json: timezone "${cfg.timezone}" is not a valid IANA zone, e.g. "America/New_York"`);
  }
  if (!cfg.map || !isLngLat(cfg.map.center)) err('area.config.json: map.center must be [longitude, latitude]');
  if (cfg.map?.bounds && !(Array.isArray(cfg.map.bounds) && cfg.map.bounds.length === 2 && cfg.map.bounds.every(isLngLat))) err("area.config.json: map.bounds must be [[west, south], [east, north]]");
  if (cfg.map?.bounds && cfg.map?.center) {
    const [[w, s], [e, n]] = cfg.map.bounds;
    const [x, y] = cfg.map.center;
    if (!(w < e && s < n)) err("area.config.json: map.bounds must be [[west, south], [east, north]] with west < east and south < north");
    else if (x < w || x > e || y < s || y > n) warn("area.config.json: map.center is outside map.bounds");
  }
  if (cfg.boundary && !existsSync("public/" + cfg.boundary)) err(`area.config.json: boundary file public/${cfg.boundary} not found (set "boundary": null to skip the outline)`);
  if (!Array.isArray(cfg.areas)) err("area.config.json: areas must be a list (it can be empty)");
  else
    cfg.areas.forEach((a, i) => {
      if (!isStr(a?.id) || !isStr(a?.name)) err(`area.config.json: areas[${i}] needs an id and a name`);
      else areaIds.add(a.id);
      if (a?.center != null && !isLngLat(a.center)) err(`area.config.json: areas[${i}].center must be [longitude, latitude] or null`);
    });
  for (const [i, s] of (cfg.sources || []).entries()) if (!isStr(s?.label) || !isUrl(s?.url)) err(`area.config.json: sources[${i}] needs a label and an http(s) url`);
  if (cfg.timeline && !(Number.isInteger(cfg.timeline.start) && Number.isInteger(cfg.timeline.end) && cfg.timeline.end > cfg.timeline.start)) err("area.config.json: timeline needs whole-number start and end years, end after start");
}

/* ---------- public/data/projects.json ---------- */
const data = readJson("public/data/projects.json");
if (data) {
  if (data.generated_at != null && Number.isNaN(new Date(data.generated_at).getTime())) err('projects.json: "generated_at" must be an ISO date-time, e.g. "2026-12-11T17:00:00-05:00"');
  if (data.generated != null && !/^\d{4}-\d{2}-\d{2}$/.test(data.generated)) err('projects.json: "generated" must be YYYY-MM-DD');
  if (data.generated_at == null && data.generated == null) warn('projects.json: add "generated_at" so the app can show when the data was last updated');
  if (!Array.isArray(data.projects)) err('projects.json: "projects" must be a list');
  const ids = new Set();
  let examples = 0;
  for (const [i, p] of (data.projects || []).entries()) {
    const at = `projects[${i}]${p?.id ? ` (${p.id})` : ""}`;
    if (!p || typeof p !== "object") {
      err(`${at}: must be an object`);
      continue;
    }
    if (!isStr(p.id)) err(`${at}: "id" is required`);
    else if (ids.has(p.id)) err(`${at}: duplicate id`);
    else ids.add(p.id);
    if (p.id && !/^[a-z0-9][a-z0-9-]*$/.test(p.id)) warn(`${at}: ids work best as lowercase-with-dashes (they appear in share links)`);
    if (!isStr(p.name)) err(`${at}: "name" is required`);
    if (!STATUSES.includes(p.status)) err(`${at}: "status" must be one of: ${STATUSES.join(", ")}`);
    if (p.type != null && !TYPES.includes(p.type)) err(`${at}: "type" must be one of: ${TYPES.join(", ")}`);
    const hasLat = p.lat != null, hasLng = p.lng != null;
    if (hasLat !== hasLng) err(`${at}: give both lat and lng, or neither`);
    if (hasLat && !(typeof p.lat === "number" && Math.abs(p.lat) <= 90 && typeof p.lng === "number" && Math.abs(p.lng) <= 180)) err(`${at}: lat/lng must be numbers`);
    if (hasLat && cfg?.map?.maxBounds) {
      const [[w, s], [e, n]] = cfg.map.maxBounds;
      if (p.lng < w || p.lng > e || p.lat < s || p.lat > n) warn(`${at}: pin is outside map.maxBounds, so it can't be panned to`);
    }
    if (p.area_group != null && !areaIds.has(p.area_group)) err(`${at}: area_group "${p.area_group}" is not an id in area.config.json areas (or "tbd")`);
    for (const k of ["category", "location", "developer", "builder", "status_detail", "filed", "approved", "expected_open", "expected_finish", "price", "membership", "notes", "logo", "icon"]) if (!optStr(p[k])) err(`${at}: "${k}" must be text or null`);
    for (const k of ["filed", "approved"]) if (isStr(p[k]) && !/^\d{4}(-\d{2}(-\d{2})?)?/.test(p[k])) warn(`${at}: "${k}" should start with YYYY, YYYY-MM or YYYY-MM-DD so the timeline can use it`);
    if (!Array.isArray(p.sources) || !p.sources.length) warn(`${at}: no sources. Every project should link where the information came from`);
    else p.sources.forEach((u, j) => !isUrl(u) && err(`${at}: sources[${j}] is not an http(s) URL`));
    if (p.waitlist_url != null && !isUrl(p.waitlist_url)) err(`${at}: "waitlist_url" must be an http(s) URL or null`);
    if (p.events != null) {
      if (!Array.isArray(p.events)) err(`${at}: "events" must be a list`);
      else
        p.events.forEach((e, j) => {
          if (!isStr(e?.title)) err(`${at}: events[${j}] needs a title`);
          if (!/^\d{4}-\d{2}-\d{2}/.test(e?.date || "")) err(`${at}: events[${j}].date must be YYYY-MM-DD`);
          if (e?.url != null && !isUrl(e.url)) err(`${at}: events[${j}].url must be an http(s) URL or null`);
        });
    }
    if (p.logo && !existsSync(`public/logos/${p.logo}.webp`)) err(`${at}: logo file public/logos/${p.logo}.webp not found`);
    if (p.example === true) examples++;
  }
  if (examples) warn(`${examples} project(s) are marked "example": true. The app shows an example-data banner until they are removed.`);
  console.log(`projects.json: ${(data.projects || []).length} projects checked`);
}

for (const w of warnings) console.warn("warning: " + w);
for (const e of errors) console.error("error: " + e);
if (errors.length) {
  console.error(`\n${errors.length} error(s). Fix them and run npm run validate again.`);
  process.exit(1);
}
console.log("Valid.");
