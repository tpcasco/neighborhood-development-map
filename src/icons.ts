/** Category glyphs drawn when a project has no logo. */
const PATHS: Record<string, string> = {
  grocery: "M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2M9 20.5h.01M18 20.5h.01",
  gym: "M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11",
  food: "M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1.5-3 4-3 7h3v11",
  coffee: "M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3",
  retail: "M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2",
  bank: "M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18",
  car: "M5 16l1.6-5.2a2 2 0 0 1 1.9-1.4h7a2 2 0 0 1 1.9 1.4L19 16M4 16h16v3H4zM7 19v2M17 19v2",
  medical: "M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z",
  school: "M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6",
  church: "M12 2v5M10 4h4M6 21v-9l6-5 6 5v9zM10 21v-4h4v4",
  house: "M3 11l9-7 9 7M5 10v11h14V10M10 21v-6h4v6",
  townhomes: "M2 21V10l5-4 5 4v11M12 21V10l5-4 5 4v11M2 21h20",
  apartments: "M5 21V4h14v17M9 8h2M13 8h2M9 12h2M13 12h2M9 16h2M13 16h2M3 21h18",
  road: "M8 3L4 21M16 3l4 18M12 4v3M12 10v3M12 16v3",
  trail: "M13 4a1.5 1.5 0 1 0 .01 0M9 21l2-6 3 2v4M8 12l2-4 4 1 2 3",
  park: "M12 3l6 9h-3l4 5H5l4-5H6zM12 17v4",
  hotel: "M3 18V6M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-7v6M7 11h.01",
  storage: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
  fun: "M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0M8 7a4 4 0 0 1 8 0",
  fire: "M12 3c3 4 6 6 6 10a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 3 3 3 0-3-1-5 0-7z",
  spa: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  bar: "M6 3h12l-6 8zM12 11v9M8 21h8",
  office: "M3 8h18v12H3zM9 8V5h6v3M3 13h18",
  flag: "M5 21V4M5 4h12l-2 4 2 4H5",
};

export function iconSvg(name: string | null | undefined, tone = "#fff"): string {
  const d = PATHS[name || ""] || PATHS.flag;
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="${tone}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
}
