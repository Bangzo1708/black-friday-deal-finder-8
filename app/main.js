// Deal Verdict — the board's behaviour: state, search, filters, sorting,
// hash routes, and the header stats strip.
//
// State lives in the address bar's hash, so every view is a link: the
// board (#/), a filtered board (#/?cat=TV&min=50), and a deal page
// (#/deal/airpods-pro-3). Filters never fetch anything — the whole board
// is the data file already loaded — and every control re-renders in place.
//
// Sort orders: "deal" (biggest discount first, then biggest saving),
// "price" (lowest sale price first), "saving" (most dollars saved first).

import { deals, CATEGORIES, STORES, CHECKED_LABEL } from "./data.js";
import { discountPct, savedAmount, verdictOf, boardStats, money } from "./verdict.js";
import { boardHTML, dealPageHTML } from "./render.js";

const root = document.getElementById("app");
const statsEl = document.getElementById("stats");
const searchEl = document.getElementById("search");
const catEl = document.getElementById("category");
const storeEl = document.getElementById("store");
const minEl = document.getElementById("min-discount");
const sortEl = document.getElementById("sort");
const trueOnlyEl = document.getElementById("true-only");
const countEl = document.getElementById("count");
const checkedEl = document.getElementById("checked-line");

const DEFAULTS = { q: "", cat: "All", store: "All", min: 0, sort: "deal", trueOnly: false };

function readHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  if (raw.startsWith("deal/")) return { view: "deal", id: raw.slice(5) };
  const params = new URLSearchParams(raw);
  return {
    view: "board",
    q: params.get("q") ?? DEFAULTS.q,
    cat: params.get("cat") ?? DEFAULTS.cat,
    store: params.get("store") ?? DEFAULTS.store,
    min: Number(params.get("min") ?? DEFAULTS.min) || 0,
    sort: params.get("sort") ?? DEFAULTS.sort,
    trueOnly: params.get("true") === "1",
  };
}

function writeHash(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.cat !== "All") params.set("cat", state.cat);
  if (state.store !== "All") params.set("store", state.store);
  if (state.min > 0) params.set("min", String(state.min));
  if (state.sort !== "deal") params.set("sort", state.sort);
  if (state.trueOnly) params.set("true", "1");
  const query = params.toString();
  location.hash = "#/" + (query ? "?" + query : "");
}

function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  let list = deals.filter((d) => {
    if (state.cat !== "All" && d.category !== state.cat) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (discountPct(d) < state.min) return false;
    if (state.trueOnly && verdictOf(d) !== "true") return false;
    if (q && !(d.title + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    deal: (a, b) => discountPct(b) - discountPct(a) || savedAmount(b) - savedAmount(a),
    price: (a, b) => a.price - b.price,
    saving: (a, b) => savedAmount(b) - savedAmount(a),
  };
  list = [...list].sort(by[state.sort] ?? by.deal);
  return list;
}

function fillSelect(el, items, allLabel) {
  el.innerHTML =
    `<option value="All">${allLabel}</option>` +
    items.map((x) => `<option value="${x}">${x}</option>`).join("");
}

function renderStats() {
  const s = boardStats(deals);
  statsEl.innerHTML =
    `<span><strong>${s.total}</strong> deals checked</span>` +
    `<span><strong>${s.trueCount}</strong> true deals</span>` +
    `<span><strong>${s.avg}%</strong> average discount</span>` +
    `<span><strong>up to ${s.best}%</strong> off</span>` +
    `<span><strong>${money(s.saved)}</strong> total savings on this board</span>`;
  checkedEl.textContent = `Every price checked ${CHECKED_LABEL} and read at the store or in a deals source that names it. Sales run through Cyber Monday, 30 Nov 2026.`;
}

function render() {
  const state = readHash();
  if (state.view === "deal") {
    const deal = deals.find((d) => d.id === state.id);
    root.innerHTML = deal ? dealPageHTML(deal, deals) : `<div class="empty"><p><strong>That deal is not on this board.</strong></p><p><a href="#/">Back to all deals</a></p></div>`;
    countEl.textContent = deal ? deal.title : "";
    document.title = deal ? `${deal.title} — Deal Verdict` : "Deal Verdict";
    window.scrollTo(0, 0);
    return;
  }
  searchEl.value = state.q;
  catEl.value = state.cat;
  storeEl.value = state.store;
  minEl.value = String(state.min);
  sortEl.value = state.sort;
  trueOnlyEl.checked = state.trueOnly;
  const list = applyFilters(state);
  root.innerHTML = boardHTML(list);
  countEl.textContent = `Showing ${list.length} of ${deals.length} deals`;
  document.title = "Deal Verdict — Black Friday 2026";
}

function currentState() {
  return {
    q: searchEl.value,
    cat: catEl.value,
    store: storeEl.value,
    min: Number(minEl.value) || 0,
    sort: sortEl.value,
    trueOnly: trueOnlyEl.checked,
  };
}

fillSelect(catEl, CATEGORIES, "All categories");
fillSelect(storeEl, STORES, "All stores");
renderStats();
for (const el of [searchEl, catEl, storeEl, minEl, sortEl, trueOnlyEl]) {
  el.addEventListener(el === searchEl ? "input" : "change", () => writeHash(currentState()));
}
window.addEventListener("hashchange", render);
render();
