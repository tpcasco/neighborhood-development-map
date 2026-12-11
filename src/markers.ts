import type { Map as MlMap } from "maplibre-gl";
import { iconSvg } from "./icons";
import { GROUP_COLOR, type Group, type Item, type Stage } from "./model";

export interface MarkerView {
  items: Item[];
  stageOf: (it: Item) => Stage;
  selected: string | null;
  spread: string | null;
  query: string;
  opening: Set<string>;
  focus: Set<string> | null;
  ui: DOMRect[];
  bottom: number;
  onSelect: (id: string) => void;
  onCluster: (key: string, ids: string[]) => void;
}

interface Pin {
  key: string;
  kind: "pin" | "cluster" | "soft" | "fan";
  x: number;
  y: number;
  items: Item[];
  color: string;
  off: boolean;
}

const RADIUS_PX = 34;

function colorOf(stage: Stage): string {
  if (stage === "none") return GROUP_COLOR.plan;
  return GROUP_COLOR[stage];
}

function rank(stage: Stage): number {
  if (stage === "none") return -1;
  const order: Record<Group, number> = { open: 5, build: 4, ok: 3, plan: 2, no: 0 };
  return order[stage];
}

function bestColor(items: Item[], stageOf: (it: Item) => Stage): string {
  let best = items[0];
  let br = rank(stageOf(best));
  for (const it of items) {
    const r = rank(stageOf(it));
    if (r > br) {
      best = it;
      br = r;
    }
  }
  return colorOf(stageOf(best));
}

function mpp(zoom: number, lat: number): number {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
}

export function clusterKey(ids: string[]): string {
  return ids.slice().sort().join("|");
}

export function createMarkers(map: MlMap, root: HTMLElement, base: string) {
  let lastSig = "";
  let pins: Pin[] = [];
  let view: MarkerView | null = null;
  const nodes = new Map<string, HTMLButtonElement>();

  function logoHtml(it: Item, className: string): string {
    if (it.p.logo) {
      const src = `${base}logos/${it.p.logo}.webp`;
      return `<img class="${className}" alt="" src="${src}" data-icon="${it.p.icon || "flag"}" />`;
    }
    return `<span class="${className} glyph">${iconSvg(it.p.icon)}</span>`;
  }

  function build(pin: Pin): HTMLButtonElement {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "pin";
    el.style.setProperty("--c", pin.color);
    const it0 = pin.items[0];
    if (pin.kind === "cluster" || (pin.kind === "soft" && pin.items.length > 1)) {
      el.classList.add("pin-cluster");
      if (pin.kind === "soft") el.classList.add("soft");
      const logos = pin.items.filter((it) => it.p.logo).slice(0, 3);
      const stack = (logos.length ? logos : pin.items.slice(0, 3)).map((it, i) => logoHtml(it, "mini m" + i)).join("");
      const n = pin.items.length;
      el.innerHTML = `<span class="stack">${stack}</span><span class="badge count"><b>${pin.kind === "soft" ? "+" + n : n}</b></span>`;
      el.setAttribute(
        "aria-label",
        pin.kind === "soft"
          ? `${n} projects in this area whose exact site is not yet known. Tap to see them.`
          : `${n} projects here. Tap to see which ones.`,
      );
    } else if (pin.kind === "fan") {
      el.classList.add("pin-fan");
      el.dataset.id = it0.p.id;
      el.innerHTML = `<span class="badge">${logoHtml(it0, "logo")}</span><span class="name">${escapeText(it0.short)}</span>`;
      el.setAttribute("aria-label", `${it0.p.name}. Tap for details.`);
    } else {
      el.classList.add("pin-single");
      if (pin.kind === "soft" || it0.soft) el.classList.add("soft");
      if (it0.approx) el.classList.add("approx");
      el.dataset.id = it0.p.id;
      el.innerHTML = `<span class="badge">${logoHtml(it0, "logo")}</span><span class="name">${escapeText(it0.short)}</span>`;
      el.setAttribute("aria-label", `${it0.p.name}, ${it0.when}${it0.soft ? ", exact site not yet known" : ""}. Tap for details.`);
    }
    el.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => {
        const icon = img.getAttribute("data-icon") || "flag";
        const span = document.createElement("span");
        span.className = img.className + " glyph";
        span.innerHTML = iconSvg(icon);
        img.replaceWith(span);
      });
    });
    const stop = (e: Event) => e.stopPropagation();
    el.addEventListener("pointerdown", stop);
    el.addEventListener("dblclick", stop);
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!view) return;
      if (pin.kind === "cluster" || (pin.kind === "soft" && pin.items.length > 1)) {
        view.onCluster(pin.key, pin.items.map((it) => it.p.id));
      } else view.onSelect(pin.items[0].p.id);
    });
    return el;
  }

  function compute(): Pin[] {
    if (!view) return [];
    const v = view;
    const zoom = Math.round(map.getZoom() * 4) / 4;
    const lat = map.getCenter().lat;
    const meters = RADIUS_PX * mpp(zoom, lat);
    const hard: { it: Item; lng: number; lat: number }[] = [];
    const soft = new Map<string, Item[]>();
    for (const it of v.items) {
      if (v.stageOf(it) === "none" || it.lng == null || it.lat == null) continue;
      if (it.mapped) hard.push({ it, lng: it.lng, lat: it.lat });
      else if (it.soft) {
        const arr = soft.get(it.area) || [];
        arr.push(it);
        soft.set(it.area, arr);
      }
    }
    const used = new Set<string>();
    const out: Pin[] = [];
    const selected = v.selected;
    const ordered = hard.slice().sort((a, b) => b.it.pri - a.it.pri);
    for (const h of ordered) {
      if (used.has(h.it.p.id)) continue;
      used.add(h.it.p.id);
      if (h.it.p.id === selected) {
        const pt = map.project([h.lng, h.lat]);
        out.push({
          key: h.it.p.id,
          kind: "pin",
          x: pt.x,
          y: pt.y,
          items: [h.it],
          color: colorOf(v.stageOf(h.it)),
          off: false,
        });
        continue;
      }
      const members = [h];
      for (const o of ordered) {
        if (used.has(o.it.p.id) || o.it.p.id === selected) continue;
        if (distM(h.lng, h.lat, o.lng, o.lat) <= meters) {
          members.push(o);
          used.add(o.it.p.id);
        }
      }
      let sx = 0;
      let sy = 0;
      for (const m of members) {
        sx += m.lng;
        sy += m.lat;
      }
      const pt = map.project([sx / members.length, sy / members.length]);
      if (members.length === 1) {
        out.push({
          key: h.it.p.id,
          kind: "pin",
          x: pt.x,
          y: pt.y,
          items: [h.it],
          color: colorOf(v.stageOf(h.it)),
          off: false,
        });
      } else {
        const ids = members.map((m) => m.it.p.id);
        out.push({
          key: clusterKey(ids),
          kind: "cluster",
          x: pt.x,
          y: pt.y,
          items: members.map((m) => m.it),
          color: bestColor(
            members.map((m) => m.it),
            v.stageOf,
          ),
          off: false,
        });
      }
    }
    for (const [area, items] of soft) {
      const lng = items[0].lng as number;
      const lat0 = items[0].lat as number;
      const projected = map.project([lng, lat0]);
      let sx = projected.x;
      let sy = projected.y;
      for (let n = 0; n < 5; n++) {
        if (!out.some((p) => Math.hypot(p.x - sx, p.y - sy) < 50)) break;
        sx += 40;
        sy -= 16;
      }
      const pt = { x: sx, y: sy };
      if (items.length === 1) {
        out.push({
          key: items[0].p.id,
          kind: "soft",
          x: pt.x,
          y: pt.y,
          items,
          color: colorOf(v.stageOf(items[0])),
          off: false,
        });
      } else {
        out.push({
          key: "soft-" + area,
          kind: "soft",
          x: pt.x,
          y: pt.y,
          items,
          color: bestColor(items, v.stageOf),
          off: false,
        });
      }
    }
    if (v.spread) {
      const host = out.find((p) => p.key === v.spread);
      if (host && host.items.length > 1) {
        const offs = fanOffsets(host.items.length, host.x, host.y, map.getContainer().clientWidth, map.getContainer().clientHeight - v.bottom);
        host.items.forEach((it, i) => {
          out.push({
            key: "fan-" + it.p.id,
            kind: "fan",
            x: host.x + offs[i].x,
            y: host.y + offs[i].y,
            items: [it],
            color: colorOf(v.stageOf(it)),
            off: false,
          });
        });
      }
    }
    const w = map.getContainer().clientWidth;
    const h = map.getContainer().clientHeight;
    for (const p of out) p.off = p.kind !== "fan" && (p.x < -60 || p.y < -60 || p.x > w + 60 || p.y > h + 60);
    return out;
  }

  function sig(list: Pin[]): string {
    if (!view) return "";
    return list.map((p) => `${p.key}:${p.kind}:${p.color}:${p.items.length}`).join(";") + "#" + view.spread + "#" + view.selected;
  }

  function place(list: Pin[]): void {
    if (!view) return;
    const w = map.getContainer().clientWidth;
    const h = map.getContainer().clientHeight;
    const labels: Box[] = [];
    const zoom = map.getZoom();
    const named = list.filter((p) => p.kind === "pin" || p.kind === "soft" || p.kind === "fan");
    named.sort((a, b) => {
      const as = a.items[0].p.id === view!.selected || a.kind === "fan" ? 100 : a.items[0].pri;
      const bs = b.items[0].p.id === view!.selected || b.kind === "fan" ? 100 : b.items[0].pri;
      return bs - as;
    });
    const show = new Set<string>();
    let budget = zoom >= 15.6 ? 10 : zoom >= 14.8 ? 6 : 0;
    for (const p of named) {
      if (p.off) continue;
      const id = p.items[0].p.id;
      const force = p.kind === "fan" || id === view.selected;
      if (!force && budget <= 0) continue;
      const text = p.items[0].short.length > 26 ? p.items[0].short.slice(0, 25) + "…" : p.items[0].short;
      const bw = Math.min(188, text.length * 7.1 + 18);
      const above = p.y > h - view.bottom - 40;
      const box: Box = { x: p.x - bw / 2, y: above ? p.y - 52 : p.y + 26, w: bw, h: 22 };
      if (box.x < 6 || box.x + box.w > w - 64 || box.y < 8 || box.y + box.h > h - 8) {
        if (!force) continue;
      }
      const hitUi = view.ui.some((r) => overlap(box, r));
      const hitLabel = labels.some((r) => overlap(box, r));
      if ((hitUi || hitLabel) && !force) continue;
      show.add(p.key);
      labels.push(box);
      if (!force) budget--;
      const node = nodes.get(p.key);
      node?.classList.toggle("name-above", above);
    }
    for (const p of list) {
      const node = nodes.get(p.key);
      if (!node) continue;
      node.hidden = p.off;
      node.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%)`;
      node.style.zIndex = p.items.some((it) => it.p.id === view!.selected) ? "30" : p.kind === "fan" ? "22" : p.key === view.spread ? "16" : "2";
      node.classList.toggle("on", p.items.some((it) => it.p.id === view!.selected));
      node.classList.toggle("opening", p.items.some((it) => view!.opening.has(it.p.id)));
      node.classList.toggle("dim", !!view!.focus && !p.items.some((it) => view!.focus!.has(it.p.id)));
      node.classList.toggle("host", p.key === view.spread);
      const name = node.querySelector(".name") as HTMLElement | null;
      if (name) name.hidden = !show.has(p.key);
    }
  }

  function frame(): void {
    const list = compute();
    const next = sig(list);
    if (next !== lastSig) {
      lastSig = next;
      const keep = new Set(list.map((p) => p.key));
      for (const [k, el] of nodes) {
        if (!keep.has(k)) {
          el.remove();
          nodes.delete(k);
        }
      }
      for (const p of list) {
        let el = nodes.get(p.key);
        const fresh = !el || el.dataset.kind !== p.kind || el.style.getPropertyValue("--c") !== p.color;
        if (fresh) {
          el?.remove();
          el = build(p);
          el.dataset.kind = p.kind;
          el.style.setProperty("--c", p.color);
          nodes.set(p.key, el);
          root.appendChild(el);
        }
      }
    }
    pins = list;
    place(list);
  }

  return {
    sync(next: MarkerView) {
      view = next;
      frame();
    },
    keys(): string[] {
      return pins.filter((p) => p.kind === "cluster" || p.kind === "soft").map((p) => p.key);
    },
    find(key: string): Pin | undefined {
      return pins.find((p) => p.key === key);
    },
  };
}

function escapeText(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] || c);
}

function distM(lng1: number, lat1: number, lng2: number, lat2: number): number {
  const x = (lng1 - lng2) * 111320 * Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180);
  const y = (lat1 - lat2) * 110540;
  return Math.hypot(x, y);
}

function fanOffsets(n: number, cx: number, cy: number, w: number, h: number): { x: number; y: number }[] {
  const r = n > 6 ? 96 : 84;
  const bottom = cy > h * 0.58;
  const right = cx > w * 0.72;
  const left = cx < 80;
  let start = -Math.PI / 2;
  let span = Math.PI * 2;
  if (bottom) {
    start = Math.PI * 1.05;
    span = Math.PI * 1.55;
  }
  if (right) start = Math.PI * 0.65;
  if (left) start = -Math.PI * 0.15;
  if (right || left) span = Math.PI * 1.35;
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = start + (span * (n === 1 ? 0.5 : i / n));
    let x = Math.cos(a) * r;
    let y = Math.sin(a) * r;
    const px = cx + x;
    const py = cy + y;
    if (px < 36) x += 36 - px;
    if (px > w - 70) x -= px - (w - 70);
    if (py < 90) y += 90 - py;
    if (py > h - 130) y -= py - (h - 130);
    out.push({ x, y });
  }
  return out;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function overlap(a: Box, b: DOMRect | Box): boolean {
  const bx = b instanceof DOMRect ? b.left : b.x;
  const by = b instanceof DOMRect ? b.top : b.y;
  const bw = b instanceof DOMRect ? b.width : b.w;
  const bh = b instanceof DOMRect ? b.height : b.h;
  return a.x < bx + bw && bx < a.x + a.w && a.y < by + bh && by < a.y + a.h;
}
