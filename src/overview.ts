import type { FeatureCollection } from "geojson";
import type { Map as MlMap } from "maplibre-gl";
import { CONFIG } from "./config";
import { AREA_BY_ID, GROUP_COLOR, type Dataset, type Item, type Stage } from "./model";

const [[WEST, SOUTH], [EAST, NORTH]] = CONFIG.map.bounds;

export function drawOverview(
  canvas: HTMLCanvasElement,
  map: MlMap,
  boundary: FeatureCollection,
  items: Item[],
  stageOf: (it: Item) => Stage,
  selected: string | null,
  me: { lng: number; lat: number } | null,
): void {
  const cssW = canvas.clientWidth || 96;
  const cssH = canvas.clientHeight || 120;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pw = Math.round(cssW * dpr);
  const ph = Math.round(cssH * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.fillStyle = "rgba(7, 16, 30, 0.2)";
  ctx.fillRect(0, 0, cssW, cssH);

  const project = (lng: number, lat: number): [number, number] => {
    const x = ((lng - WEST) / (EAST - WEST)) * cssW;
    const y = ((NORTH - lat) / (NORTH - SOUTH)) * cssH;
    return [x, y];
  };

  ctx.beginPath();
  for (const f of boundary.features) {
    const geom = f.geometry;
    if (geom.type !== "Polygon") continue;
    for (const ring of geom.coordinates) {
      ring.forEach((c, i) => {
        const [x, y] = project(c[0], c[1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
    }
  }
  ctx.fillStyle = "rgba(95, 212, 255, 0.13)";
  ctx.fill();
  ctx.strokeStyle = "rgba(191, 244, 255, 0.9)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  for (const it of items) {
    if (!it.mapped || it.lng == null || it.lat == null) continue;
    const stage = stageOf(it);
    if (stage === "none") continue;
    const [x, y] = project(it.lng, it.lat);
    ctx.beginPath();
    ctx.fillStyle = it.p.id === selected ? "#ffffff" : GROUP_COLOR[stage];
    ctx.arc(x, y, it.p.id === selected ? 3.2 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const canvasEl = map.getCanvas();
  const rect = canvasEl.getBoundingClientRect();
  const corners: [number, number][] = [
    [0, 0],
    [rect.width, 0],
    [rect.width, rect.height],
    [0, rect.height],
  ];
  ctx.beginPath();
  corners.forEach(([x, y], i) => {
    const ll = map.unproject([x, y]);
    const p = project(ll.lng, ll.lat);
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  });
  ctx.closePath();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  if (me) {
    const [x, y] = project(me.lng, me.lat);
    ctx.beginPath();
    ctx.fillStyle = "#5fd4ff";
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const bearing = (map.getBearing() * Math.PI) / 180;
  ctx.save();
  ctx.translate(cssW - 14, 14);
  ctx.rotate(-bearing);
  ctx.fillStyle = "#ffd38a";
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(4, 5);
  ctx.lineTo(0, 2);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffe7bf";
  ctx.font = "700 9px sans-serif";
  ctx.fillText("N", cssW - 17, 12);
}

export function overviewLngLat(canvas: HTMLCanvasElement, clientX: number, clientY: number): [number, number] {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const lng = WEST + (x / rect.width) * (EAST - WEST);
  const lat = NORTH - (y / rect.height) * (NORTH - SOUTH);
  return [lng, lat];
}

export function areaLabelCollection(ds: Dataset): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: Object.entries(ds.areaPoint)
      .filter((entry): entry is [string, [number, number]] => entry[0] !== "tbd" && !!entry[1])
      .map(([id, coord]) => ({
        type: "Feature" as const,
        properties: { label: ds.items.find((it) => it.area === id) ? labelFor(id) : id },
        geometry: { type: "Point" as const, coordinates: coord },
      })),
  };
}

function labelFor(id: string): string {
  return AREA_BY_ID[id]?.short || id;
}
