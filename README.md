# Neighborhood Development Map

**What’s being built near you, on one 3D map.** Every business, neighborhood and road project from first filing to opening day, for any town. Edit one settings file, add your projects, deploy.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftpcasco%2Fneighborhood-development-map&project-name=my-neighborhood-map&repository-name=my-neighborhood-map)

![Three iPhone screens: the home panel with What’s new, a list of new filings, and a project detail card with its Filed → Approved → Under construction → Open timeline](docs/hero.jpg)

**See a real one:** [Horizon West & Hamlin, FL](https://hamlin-development-map.vercel.app) (live data, updated on a schedule). **Template demo:** [example data](https://neighborhood-development-map-demo.vercel.app).

## Why

Dirt piles with no signs. Nowhere central to look. No map showing where things will go. Nothing that keeps itself current. Most of the answers are already public (county filings, water permits, land sales, local news), just scattered. This puts them on one map your neighbors can open from a text or a Facebook post.

## What you get

- **3D satellite map** with stage-colored pins (filed, approved, building, open) and optional logos
- **What’s new since your last visit**, remembered on the visitor’s own phone
- **Near me / “What’s that dirt pile?”**: closest projects to you or to the spot you’re looking at
- **Upcoming**: openings by date, plus events and waitlist sign-ups when your data has them
- **Browse by interest** (food, things to do, shopping, homes, health, schools, roads) and by area chips you define
- **Detail cards** with a Filed → Approved → Under construction → Open timeline, sources, Open in Maps and Share
- **Share links** that open straight to a project (`?p=<id>`), with preview tags for iMessage, Facebook and LinkedIn
- **Timeline slider** that projects what opens when, **next/previous** stepping through any list
- **Mobile first**: built and tested for iPhone Safari, installable to the Home Screen
- **No backend, no API keys.** Static site; free map tiles (Esri imagery, OpenFreeMap streets, AWS terrain)

## Quick start

1. **Copy it.** Click **Use this template** (or the **Deploy with Vercel** button above, which copies the repo to your GitHub and deploys it).
2. **Edit `area.config.json`.** Name, tagline, map center and bounds, area chips, your county’s source links, timezone and share text.
3. **Add your projects** to `public/data/projects.json`, run `npm run validate`, and push. Vercel redeploys on every push.

```bash
npm ci
npm run dev        # http://127.0.0.1:5173
npm run validate   # check your config and data
npm run build      # validate + type-check + build to dist/
```

The sample projects are marked `"example": true`, and the app shows an **Example data — replace with your own** banner until you remove them.

## `area.config.json`

| Key | What it does |
| --- | --- |
| `appName`, `shortName`, `areaName`, `areaDescription`, `tagline`, `description` | Titles, loader, home screen name, About text |
| `map.center` `[lng, lat]`, `map.zoom`, `map.pitch`, `map.bearing` | Where the map opens |
| `map.bounds` `[[west, south], [east, north]]` | Your area. Used by the overview map, “Show all” and the “you’re outside the area” check |
| `map.maxBounds` | How far people can pan (or `null`) |
| `boundary` | Optional outline GeoJSON in `public/`, e.g. `"geo/boundary.geojson"`, or `null` |
| `areas` | Area chips: `{ "id", "name", "short", "center" }`. Projects join one with `area_group` |
| `timeline` | `{ "start": 2026, "end": 2030 }` for the slider |
| `sources`, `sourceSteps`, `alerts`, `updates` | Your public sources and how updates work, shown in About |
| `share`, `og`, `siteUrl` | Share-sheet text and link previews. `siteUrl` makes preview image URLs absolute (on Vercel the production URL is used automatically) |
| `timezone`, `units` | IANA zone for “Updated” times; `imperial` or `metric` |
| `madeBy`, `templateUrl` | Credit and “Make one for your town” link |

Also replace `public/og-image.jpg` (1200×630) and, if you like, the icons in `public/`.

## Data schema: `public/data/projects.json`

```jsonc
{
  "generated_at": "2026-12-11T17:00:00-05:00", // when the data was last refreshed; shown as "Updated …"
  "projects": [
    {
      "id": "fresh-market-town-center",          // required, unique, used in share links
      "name": "Fresh Market",                    // required
      "status": "approved",                      // required: rumored | announced | land sale | filed | in review |
                                                 //   approved | permitted | under construction | selling | opening | open | denied
      "type": "commercial",                      // commercial | residential | civic | infrastructure
      "category": "Grocery store",
      "icon": "grocery",                         // food, coffee, bar, grocery, retail, gym, fun, spa, park, trail, medical,
                                                 //   school, church, fire, road, house, townhomes, apartments, hotel, bank, car, storage, office, flag
      "logo": null,                              // optional: public/logos/<logo>.webp
      "area_group": "north",                     // an id from area.config.json "areas", or "tbd"
      "location": "123 Main St",
      "lat": 28.48, "lng": -81.63,               // null if the site isn't public yet (it shows as a dashed area pin)
      "coords_approx": false,
      "status_detail": "Site plan approved by the county",
      "filed": "2026-05-14",                     // YYYY, YYYY-MM or YYYY-MM-DD, optional trailing words
      "approved": "2026-11-20",
      "expected_open": "late 2027",
      "developer": null, "builder": null, "price": null, "membership": null, "size": null, "units": null,
      "case_numbers": [], "parcel_ids": [],
      "sources": ["https://…"],                  // every project should link where it came from
      "info_date": "2026-12-11",
      "events": [{ "title": "Grand opening", "date": "2027-03-20", "url": "https://…" }], // optional
      "waitlist_url": "https://…",               // optional sign-up link, shown in Upcoming
      "example": false                           // true only for sample rows
    }
  ]
}
```

`npm run validate` checks all of this, plus area ids, URLs, dates and logo files. The included workflow (`.github/workflows/validate.yml`) runs it on every push and pull request.

## Keep it updated automatically

The app reads one static file, so “automatic” means something on a schedule rewrites `projects.json` and commits it. Nothing in this repo scrapes for you; this is the approach that works:

- **Land sales** (property appraiser): big parcels selling to developers, often years ahead
- **Water-district permits**: stormwater permits are needed for almost every site, often before the county hearing
- **County filings and agendas**: rezonings, site plans, development review and commission calendars
- **News and RSS**: local business journals, community blogs, builder sites
- **Events**: grand openings and founding-member waitlists from business sites and event pages

Run it with an AI agent or scheduled task (twice a weekday works well). Paste this prompt and fill in the brackets:

```text
You maintain public/data/projects.json in the GitHub repo [owner/repo] for a map of what's being
built in [AREA NAME]. Check these sources for new or changed projects since the last run:
[county development review / agenda URL], [water district permit search URL],
[property appraiser sales URL], [local news / RSS URLs], [event or business pages].
Rules: never invent tenants, dates or prices; use null for unknowns; label rumors with
status "rumored"; every project needs at least one source URL; keep existing ids stable;
follow the schema in README.md; set lat/lng only when an address or parcel is published.
Add events and waitlist_url only when a source publishes them. Set generated_at to now (ISO 8601
with offset). Run `npm run validate`; if it passes and something changed, commit with a message
listing what's new and push to main. If nothing changed, make no commit.
```

## Stack

Vite, TypeScript and MapLibre GL. No framework, no server. About 1 MB of JavaScript, gzipped to ~330 KB.

## Credit

Built by Edward ([tpcasco](https://github.com/tpcasco)) for Horizon West, FL. MIT licensed. Map imagery © Esri, Maxar, Earthstar Geographics; streets © OpenStreetMap contributors via OpenFreeMap.
