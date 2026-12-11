import type { FeatureCollection, GeoJSON } from "geojson";
import type { ExpressionSpecification, GeoJSONSource, Map as MlMap, StyleSpecification } from "maplibre-gl";

const GLYPHS = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
const ITALIC = ["Noto Sans Italic"];
const REGULAR = ["Noto Sans Regular"];

const NAME: ExpressionSpecification = ["coalesce", ["get", "name_en"], ["get", "name"]];

export const DARK_STYLE = "https://tiles.openfreemap.org/styles/dark";

export const SATELLITE_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

export function satelliteStyle(): StyleSpecification {
  return {
    version: 8,
    glyphs: GLYPHS,
    sources: {
      satellite: {
        type: "raster",
        tiles: [SATELLITE_TILES],
        tileSize: 256,
        maxzoom: 19,
        attribution: "Imagery © Esri, Maxar, Earthstar Geographics",
      },
      openmaptiles: {
        type: "vector",
        url: "https://tiles.openfreemap.org/planet",
        attribution: "© OpenStreetMap",
      },
      terrain: {
        type: "raster-dem",
        tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
        encoding: "terrarium",
        tileSize: 256,
        maxzoom: 12,
        attribution: "Terrain © AWS Terrain Tiles",
      },
    },
    terrain: { source: "terrain", exaggeration: 1.35 },
    light: { anchor: "viewport", color: "#fff6ea", intensity: 0.55, position: [1.15, 210, 30] },
    sky: {
      "sky-color": "#08101c",
      "sky-horizon-blend": 0.7,
      "horizon-color": "#8eb4d8",
      "horizon-fog-blend": 0.7,
      "fog-color": "#0c1830",
      "fog-ground-blend": 0.15,
      "atmosphere-blend": 0.45,
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#071018" } },
      { id: "satellite", type: "raster", source: "satellite", paint: { "raster-saturation": 0.05, "raster-contrast": 0.05 } },
      {
        id: "building-3d",
        type: "fill-extrusion",
        source: "openmaptiles",
        "source-layer": "building",
        minzoom: 15,
        paint: {
          "fill-extrusion-color": "#d7e4ef",
          "fill-extrusion-height": [
            "interpolate",
            ["linear"],
            ["zoom"],
            15,
            0,
            15.45,
            ["coalesce", ["to-number", ["get", "render_height"]], 8],
          ],
          "fill-extrusion-base": ["coalesce", ["to-number", ["get", "render_min_height"]], 0],
          "fill-extrusion-opacity": 0.34,
          "fill-extrusion-vertical-gradient": true,
        },
      },
      {
        id: "road-major",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        minzoom: 11,
        filter: ["match", ["get", "class"], ["motorway", "trunk", "primary"], true, false],
        paint: {
          "line-color": ["match", ["get", "class"], "motorway", "rgba(255, 198, 120, 0.55)", "rgba(255,255,255,0.32)"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 11, 0.6, 14, 1.3, 17, 3.2],
        },
      },
      {
        id: "road-local",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        minzoom: 14,
        filter: ["match", ["get", "class"], ["secondary", "tertiary", "minor"], true, false],
        paint: {
          "line-color": "rgba(214, 228, 245, 0.28)",
          "line-width": ["interpolate", ["linear"], ["zoom"], 14, 0.4, 17, 1.6],
        },
      },
      {
        id: "water-label",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "water_name",
        minzoom: 12,
        filter: ["match", ["geometry-type"], ["LineString", "MultiLineString", "Point"], true, false],
        layout: {
          "symbol-placement": "line",
          "symbol-spacing": 450,
          "text-field": NAME,
          "text-font": ITALIC,
          "text-size": 12,
          "text-letter-spacing": 0.08,
          "text-pitch-alignment": "viewport",
          "text-rotation-alignment": "map",
          "text-max-angle": 30,
        },
        paint: {
          "text-color": "#9fdcff",
          "text-halo-color": "rgba(4, 16, 32, 0.85)",
          "text-halo-width": 1.2,
        },
      },
      {
        id: "road-label-local",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "transportation_name",
        minzoom: 14,
        filter: [
          "all",
          ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
          ["match", ["get", "class"], ["secondary", "tertiary", "minor"], true, false],
          ["has", "name"],
        ],
        layout: {
          "symbol-placement": "line",
          "symbol-spacing": 320,
          "text-field": NAME,
          "text-font": ITALIC,
          "text-size": ["interpolate", ["linear"], ["zoom"], 14, 10.5, 17, 13],
          "text-letter-spacing": 0.06,
          "text-pitch-alignment": "viewport",
          "text-rotation-alignment": "map",
          "text-max-angle": 28,
          "symbol-sort-key": 2,
        },
        paint: {
          "text-color": "#d6e4f5",
          "text-halo-color": "rgba(6, 12, 24, 0.78)",
          "text-halo-width": 1.15,
        },
      },
      {
        id: "road-label-major",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "transportation_name",
        minzoom: 11,
        filter: [
          "all",
          ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
          ["match", ["get", "class"], ["motorway", "trunk", "primary"], true, false],
        ],
        layout: {
          "symbol-placement": "line",
          "symbol-spacing": 280,
          "text-field": ["coalesce", ["get", "name_en"], ["get", "name"], ["get", "ref"]],
          "text-font": ITALIC,
          "text-size": ["interpolate", ["linear"], ["zoom"], 11, 11, 16, 14],
          "text-letter-spacing": 0.12,
          "text-pitch-alignment": "viewport",
          "text-rotation-alignment": "map",
          "text-max-angle": 25,
          "symbol-sort-key": 8,
        },
        paint: {
          "text-color": "#ffd38a",
          "text-halo-color": "rgba(20, 12, 4, 0.75)",
          "text-halo-width": 1.25,
        },
      },
      {
        id: "place-label-local",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "place",
        minzoom: 12,
        maxzoom: 15.5,
        filter: ["match", ["get", "class"], ["suburb", "neighbourhood", "village", "hamlet", "quarter"], true, false],
        layout: {
          "text-field": NAME,
          "text-font": REGULAR,
          "text-size": 12.5,
          "text-transform": "uppercase",
          "text-letter-spacing": 0.18,
          "text-padding": 6,
          "text-allow-overlap": false,
        },
        paint: {
          "text-color": "#e7fbff",
          "text-halo-color": "rgba(4, 18, 36, 0.88)",
          "text-halo-width": 1.4,
          "text-halo-blur": 0.3,
        },
      },
      {
        id: "place-label-big",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "place",
        minzoom: 8,
        maxzoom: 13,
        filter: ["match", ["get", "class"], ["city", "town"], true, false],
        layout: {
          "text-field": NAME,
          "text-font": REGULAR,
          "text-size": ["interpolate", ["linear"], ["zoom"], 8, 12, 12, 18],
          "text-letter-spacing": 0.04,
          "text-allow-overlap": false,
        },
        paint: {
          "text-color": "#ffffff",
          "text-halo-color": "rgba(4, 12, 24, 0.8)",
          "text-halo-width": 1.5,
        },
      },
    ],
  };
}

let boundary: GeoJSON = { type: "FeatureCollection", features: [] };
let areaLabels: GeoJSON = { type: "FeatureCollection", features: [] };

export function primeBoundary(geo: GeoJSON, areas: FeatureCollection): void {
  boundary = geo;
  areaLabels = areas;
}

function empty(): FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

export function ensureOverlays(map: MlMap, mode: "sat" | "dark"): void {
  if (!map.getSource("hw")) map.addSource("hw", { type: "geojson", data: boundary });
  if (!map.getSource("sites")) map.addSource("sites", { type: "geojson", data: empty() });
  if (!map.getSource("rings")) map.addSource("rings", { type: "geojson", data: empty() });
  if (!map.getSource("areas")) map.addSource("areas", { type: "geojson", data: areaLabels });
  if (!map.getSource("me")) map.addSource("me", { type: "geojson", data: empty() });

  const before = firstLabel(map);

  if (!map.getLayer("hw-fill")) {
    map.addLayer(
      {
        id: "hw-fill",
        type: "fill",
        source: "hw",
        paint: { "fill-color": "#5fd4ff", "fill-opacity": mode === "sat" ? 0.035 : 0.06 },
      },
      before,
    );
  }
  if (!map.getLayer("hw-glow")) {
    map.addLayer(
      {
        id: "hw-glow",
        type: "line",
        source: "hw",
        paint: { "line-color": "#5fd4ff", "line-width": 8, "line-blur": 4, "line-opacity": 0.45 },
      },
      before,
    );
  }
  if (!map.getLayer("hw-line")) {
    map.addLayer(
      {
        id: "hw-line",
        type: "line",
        source: "hw",
        paint: { "line-color": "#bff4ff", "line-width": 1.6, "line-opacity": 0.9 },
      },
      before,
    );
  }
  if (!map.getLayer("site-extrude")) {
    map.addLayer(
      {
        id: "site-extrude",
        type: "fill-extrusion",
        source: "sites",
        paint: {
          "fill-extrusion-color": ["get", "color"],
          "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 12.4, 0, 13.4, ["get", "height"]],
          "fill-extrusion-base": 0.4,
          "fill-extrusion-opacity": ["get", "opacity"],
          "fill-extrusion-vertical-gradient": true,
        },
      },
      before,
    );
  }
  if (!map.getLayer("site-ring")) {
    map.addLayer(
      {
        id: "site-ring",
        type: "line",
        source: "rings",
        paint: { "line-color": ["get", "color"], "line-width": 2, "line-dasharray": [2, 1.7], "line-opacity": 0.95 },
      },
      before,
    );
  }
  if (!map.getLayer("me-halo")) {
    map.addLayer({
      id: "me-halo",
      type: "circle",
      source: "me",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 13, 10, 17, 22],
        "circle-color": "rgba(95, 212, 255, 0.18)",
        "circle-stroke-width": 2,
        "circle-stroke-color": "#5fd4ff",
      },
    });
  }
  if (!map.getLayer("me-dot")) {
    map.addLayer({
      id: "me-dot",
      type: "circle",
      source: "me",
      paint: { "circle-radius": 5, "circle-color": "#5fd4ff", "circle-stroke-width": 2, "circle-stroke-color": "#041018" },
    });
  }
  if (!map.getLayer("area-label")) {
    map.addLayer({
      id: "area-label",
      type: "symbol",
      source: "areas",
      minzoom: 10.6,
      maxzoom: 14.3,
      layout: {
        "text-field": ["get", "label"],
        "text-font": REGULAR,
        "text-size": 13,
        "text-transform": "uppercase",
        "text-letter-spacing": 0.24,
        "text-allow-overlap": false,
        "text-padding": 10,
      },
      paint: {
        "text-color": "#f3fdff",
        "text-halo-color": "rgba(6, 20, 40, 0.9)",
        "text-halo-width": 1.5,
        "text-halo-blur": 0.6,
      },
    });
  }

  if (mode === "dark") polishDark(map);
}

function firstLabel(map: MlMap): string | undefined {
  const prefer = ["water-label", "road-label-local", "highway_name_other", "place_other", "place_suburb"];
  for (const id of prefer) if (map.getLayer(id)) return id;
  return map.getStyle().layers.find((l) => l.type === "symbol")?.id;
}

function polishDark(map: MlMap): void {
  const paint = (id: string, prop: string, value: unknown) => {
    if (!map.getLayer(id)) return;
    try {
      map.setPaintProperty(id, prop as "text-color", value as string);
    } catch {
      /* layer paint key can differ */
    }
  };
  const layout = (id: string, prop: string, value: unknown) => {
    if (!map.getLayer(id)) return;
    try {
      map.setLayoutProperty(id, prop as "text-font", value as string[]);
    } catch {
      /* ignore missing layout keys */
    }
  };
  paint("highway_name_motorway", "text-color", "#ffd38a");
  paint("highway_name_motorway", "text-halo-color", "rgba(0,0,0,0.8)");
  paint("highway_name_motorway", "text-halo-width", 1.3);
  layout("highway_name_motorway", "text-font", ITALIC);
  layout("highway_name_motorway", "text-rotation-alignment", "map");
  layout("highway_name_motorway", "text-pitch-alignment", "viewport");
  paint("highway_name_other", "text-color", "#d6e4f5");
  paint("highway_name_other", "text-halo-color", "rgba(0,0,0,0.78)");
  paint("highway_name_other", "text-halo-width", 1.2);
  layout("highway_name_other", "text-font", ITALIC);
  layout("highway_name_other", "text-rotation-alignment", "map");
  for (const id of ["place_suburb", "place_village", "place_other", "place_town"]) {
    paint(id, "text-color", "#d7f6ff");
    paint(id, "text-halo-color", "rgba(0,0,0,0.75)");
    paint(id, "text-halo-width", 1.3);
    layout(id, "text-font", REGULAR);
  }
  for (const id of ["place_city", "place_city_large"]) {
    paint(id, "text-color", "#ffffff");
    layout(id, "text-font", REGULAR);
  }
  paint("water_name", "text-color", "#9fdcff");
  paint("water_name", "text-halo-color", "rgba(0,0,0,0.7)");
  layout("water_name", "text-font", ITALIC);
  if (map.getLayer("building") && !map.getLayer("building-3d")) {
    map.setLayoutProperty("building", "visibility", "none");
    const before = map.getLayer("highway_name_other") ? "highway_name_other" : undefined;
    map.addLayer(
      {
        id: "building-3d",
        type: "fill-extrusion",
        source: "openmaptiles",
        "source-layer": "building",
        minzoom: 15,
        paint: {
          "fill-extrusion-color": "#2a3346",
          "fill-extrusion-height": [
            "interpolate",
            ["linear"],
            ["zoom"],
            15,
            0,
            15.45,
            ["coalesce", ["to-number", ["get", "render_height"]], 8],
          ],
          "fill-extrusion-base": ["coalesce", ["to-number", ["get", "render_min_height"]], 0],
          "fill-extrusion-opacity": 0.92,
          "fill-extrusion-vertical-gradient": true,
        },
      },
      before,
    );
  }
  if (!map.getSource("terrain")) {
    map.addSource("terrain", {
      type: "raster-dem",
      tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
      encoding: "terrarium",
      tileSize: 256,
      maxzoom: 12,
    });
  }
  if (!map.getTerrain()) map.setTerrain({ source: "terrain", exaggeration: 1.35 });
}

export function setSites(map: MlMap, sites: FeatureCollection, rings: FeatureCollection): void {
  const a = map.getSource("sites") as GeoJSONSource | undefined;
  const b = map.getSource("rings") as GeoJSONSource | undefined;
  a?.setData(sites);
  b?.setData(rings);
}

export function setMe(map: MlMap, lng: number, lat: number): void {
  const src = map.getSource("me") as GeoJSONSource | undefined;
  src?.setData({
    type: "FeatureCollection",
    features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [lng, lat] } }],
  });
}

export function clearMe(map: MlMap): void {
  const src = map.getSource("me") as GeoJSONSource | undefined;
  src?.setData(empty());
}
