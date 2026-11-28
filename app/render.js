// Deal Verdict — rendering: deal cards, the board grid, and the deal page.
//
// One job only: turn deals (already filtered and sorted by main.js) into
// HTML. It knows nothing about the address bar or the filter controls;
// main.js owns state, this module owns the markup. Every card shows the
// same facts in the same order — product, store, sale price, usual price,
// discount, verdict, check time and source, store link — so a shopper can
// scan a whole shelf of cards without re-learning the layout.

import { discountPct, savedAmount, verdictOf, verdictLabel, verdictBlurb, formatChecked, money } from "./verdict.js";

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function dealCard(deal) {
  const pct = discountPct(deal);
  const verdict = verdictOf(deal);
  const also = deal.alsoAt && deal.alsoAt.length > 0
    ? `<p class="also">Also: ${deal.alsoAt.map((a) => `${esc(a.store)} ${money(a.price)}`).join(" · ")}</p>`
    : "";
  return `<article class="card verdict-${verdict}" data-id="${esc(deal.id)}">
    <div class="card-top">
      <span class="store">${esc(deal.store)}</span>
      <span class="cat">${esc(deal.category)}</span>
    </div>
    <h3 class="card-title"><a href="#/deal/${esc(deal.id)}">${esc(deal.title)}</a></h3>
    <div class="prices">
      <span class="price">${money(deal.price)}</span>
      <span class="was"><s>${money(deal.was)}</s></span>
      <span class="pct">−${pct}%</span>
    </div>
    <p class="save">You save ${money(savedAmount(deal))}</p>
    <p class="verdict"><span class="badge">${verdictLabel(deal)}</span> ${esc(verdictBlurb(deal))}</p>
    <p class="why">${esc(deal.note)}</p>
    ${also}
    <p class="meta">Checked ${formatChecked(deal.checked)} · ${esc(deal.source)}</p>
    <a class="cta" href="${esc(deal.url)}" target="_blank" rel="noopener">View at ${esc(deal.store)} ↗</a>
  </article>`;
}

export function boardHTML(list) {
  if (list.length === 0) {
    return `<div class="empty">
      <p><strong>No deals match those filters.</strong></p>
      <p>Try a wider category, a lower minimum discount, or clear the search box.</p>
    </div>`;
  }
  return `<div class="grid">${list.map(dealCard).join("")}</div>`;
}

export function dealPageHTML(deal, allDeals) {
  const pct = discountPct(deal);
  const verdict = verdictOf(deal);
  const shelf = allDeals
    .filter((d) => d.category === deal.category && d.id !== deal.id)
    .slice(0, 3);
  const alsoRows = deal.alsoAt && deal.alsoAt.length > 0
    ? `<section class="compare">
        <h2>Same product, other stores</h2>
        <table>
          <tr><th>Store</th><th>Price</th><th>Against this deal</th></tr>
          <tr class="here"><td>${esc(deal.store)} (this deal)</td><td>${money(deal.price)}</td><td>—</td></tr>
          ${deal.alsoAt.map((a) => `<tr><td>${esc(a.store)}</td><td>${money(a.price)}</td><td>${a.price > deal.price ? "+" + money(a.price - deal.price) + " more" : a.price < deal.price ? money(deal.price - a.price) + " cheaper" : "Same price"}</td></tr>`).join("")}
        </table>
      </section>`
    : "";
  return `<div class="detail">
    <p class="back"><a href="#/">← All deals</a></p>
    <div class="detail-head verdict-${verdict}">
      <p class="detail-kicker">${esc(deal.store)} · ${esc(deal.category)}</p>
      <h2>${esc(deal.title)}</h2>
      <div class="prices big">
        <span class="price">${money(deal.price)}</span>
        <span class="was"><s>${money(deal.was)}</s></span>
        <span class="pct">−${pct}%</span>
      </div>
      <p class="save big">You save ${money(savedAmount(deal))} off the usual ${money(deal.was)}</p>
      <p class="verdict"><span class="badge">${verdictLabel(deal)}</span> ${esc(verdictBlurb(deal))}</p>
    </div>
    <section class="why-box">
      <h2>Why this verdict</h2>
      <p>${esc(deal.note)}</p>
      <p class="meta">Price checked ${formatChecked(deal.checked)}. Read in: ${esc(deal.source)}. Prices move fast on Black Friday weekend — confirm the price at checkout before you pay.</p>
      <a class="cta big" href="${esc(deal.url)}" target="_blank" rel="noopener">View at ${esc(deal.store)} ↗</a>
    </section>
    ${alsoRows}
    ${shelf.length > 0 ? `<section class="more">
      <h2>More ${esc(deal.category)}</h2>
      <div class="grid">${shelf.map(dealCard).join("")}</div>
    </section>` : ""}
  </div>`;
}
