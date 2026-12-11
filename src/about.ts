import { CONFIG } from "./config";
import { esc } from "./model";

const ext = 'target="_blank" rel="noopener noreferrer"';

function link(l: { label: string; url: string }): string {
  return `<a href="${esc(l.url)}" ${ext}>${esc(l.label)}</a>`;
}

export function aboutHtml(asOf: string, total: number, hasExample: boolean): string {
  const C = CONFIG;
  const steps = C.sourceSteps.length ? `<h3>Where a project shows up first</h3><ol>${C.sourceSteps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : "";
  const alerts = C.alerts ? `<p>Free email alerts for notices near a home address: ${link(C.alerts)}.</p>` : "";
  const sources = C.sources.length ? `<h3>Look it up yourself</h3><ul class="links">${C.sources.map((s) => `<li>${link(s)}</li>`).join("")}</ul>` : "";
  const made = C.madeBy ? `<p class="fine">Made with ${link(C.madeBy)}.</p>` : "";
  return `
    <div class="sheet-head">
      <button type="button" class="back" data-act="back" aria-label="Back">‹</button>
      <div class="sheet-title">
        <h2>About this map</h2>
        <p class="fine">${esc(C.areaName)} · as of ${esc(asOf)}</p>
      </div>
      <button type="button" class="iconbtn" data-act="home" aria-label="Close">×</button>
    </div>
    <div class="sheet-body about">
      ${hasExample ? `<p class="example-note"><b>Example data.</b> Projects marked “Example” are made up to show how the map works. Replace public/data/projects.json with your own.</p>` : ""}
      <p>${total} businesses, neighborhoods, civic projects and roads filed or announced ${esc(C.areaDescription || "in " + C.areaName)}. Start with <b>What’s new</b>, <b>Near me</b> or a topic in the row under the search box, or tap any pin for the filing, the dates and the source. On a detail card, swipe or use the arrows to step through the list you came from.</p>
      <h3>How to read the map</h3>
      <ul>
        <li><b>Ring color</b> is the stage: violet filed or announced, gold approved, orange under construction, green open or selling. Rumors are labeled “Rumor”.</li>
        <li><b>Dashed ring</b> means the pin is approximate. The source did not publish a parcel point.</li>
        <li><b>Dashed +N pin</b> means the exact site is not yet known: those projects belong to that area, but no parcel is published. Tap it to see which ones.</li>
        <li><b>Location TBD</b> is the list with no area at all yet. They are not dropped on the map.</li>
      </ul>
      <h3>The timeline is a projection</h3>
      <p>Time scrubs January ${C.timeline.start} through December ${C.timeline.end}. A project lights up from the dates in the file: filed, approved, and the announced open or finish date. Building is assumed to start roughly a year before that date (a little longer for neighborhoods). It is not a promise from the builder. The detail card always shows the wording from the source.</p>
      ${steps}
      ${C.updates ? `<p>${esc(C.updates)}</p>` : ""}
      ${alerts}
      ${sources}
      <div class="town" id="town">
        <h3>Make one for your town</h3>
        <p>Everything on a map like this comes from public records that almost every growing county has: property sales, development review and commission agendas, rezoning notices and water-district stormwater permits, plus local news and builder websites.</p>
        <p>This map is built from a free, open template. Copy it, edit one settings file with your area’s name, map center and sources, add your projects, and deploy: <a href="${esc(C.templateUrl)}" ${ext}>get the template</a>.</p>
      </div>
      <h3>Map credits</h3>
      <p>Satellite imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community. Streets, place names, and building footprints © OpenStreetMap contributors, via OpenFreeMap. Terrain from AWS Open Data terrain tiles. ${esc(C.boundaryCredit)} The only thing this page saves on your phone is the time of your last visit and which projects you’d already seen, so What’s new can show what changed. Your location (if you tap Near me or the locate button) is never saved or sent anywhere.</p>
      <p class="fine">Prices and dues are whatever the source published on the information date, and they move.</p>
      ${made}
    </div>`;
}
