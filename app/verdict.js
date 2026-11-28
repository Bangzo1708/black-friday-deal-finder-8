// Deal Verdict — the honesty check.
//
// A deal is only as good as its evidence. This module turns a deal's two
// prices and what the sources said about its price history into the
// verdict the board shows, so no card can claim more than the numbers
// support. The rules are deliberately strict:
//
//   TRUE DEAL   — 40% off or more, or a confirmed all-time low.
//   SOLID DEAL  — 20% to 39% off, a real cut on a real price.
//   ROUTINE SALE — under 20% off: a cut, but not a reason to rush.
//
// A deal whose discount is small keeps its small verdict even when the
// product is popular: the Switch 2 bundle at 9% off stays ROUTINE, and
// the MacBook Air at 23% stays SOLID even though it is the lowest price
// confirmed this year, because its sale price only returns it to the
// price Apple charged before June's $200 hike.

export const VERDICTS = {
  true: { label: "TRUE DEAL", blurb: "A genuine bargain — steep cut or all-time low." },
  solid: { label: "SOLID DEAL", blurb: "A real cut on a real price. Worth buying if you wanted it." },
  routine: { label: "ROUTINE SALE", blurb: "A small cut. Buy it for the product, not the discount." },
};

export function discountPct(deal) {
  if (!deal.was || deal.was <= 0) return 0;
  return Math.round(((deal.was - deal.price) / deal.was) * 100);
}

export function savedAmount(deal) {
  return Math.max(0, +(deal.was - deal.price).toFixed(2));
}

export function verdictOf(deal) {
  const pct = discountPct(deal);
  if (pct >= 40 || deal.low === "all-time") return "true";
  if (pct >= 20) return "solid";
  return "routine";
}

export function verdictLabel(deal) {
  return VERDICTS[verdictOf(deal)].label;
}

export function verdictBlurb(deal) {
  return VERDICTS[verdictOf(deal)].blurb;
}

// "2026-11-28T18:45:00Z" -> "28 Nov 2026, 18:45 UTC"
export function formatChecked(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

export function money(n) {
  return "$" + n.toFixed(2).replace(/\.00$/, "");
}

// Board-wide numbers for the header strip. Computed from the data, never
// typed in, so the strip can never disagree with the cards below it.
export function boardStats(deals) {
  const total = deals.length;
  const trueCount = deals.filter((d) => verdictOf(d) === "true").length;
  const avg = total === 0 ? 0 : Math.round(deals.reduce((s, d) => s + discountPct(d), 0) / total);
  const best = deals.reduce((m, d) => Math.max(m, discountPct(d)), 0);
  const saved = deals.reduce((s, d) => s + savedAmount(d), 0);
  return { total, trueCount, avg, best, saved: Math.round(saved) };
}
