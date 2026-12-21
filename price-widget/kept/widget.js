// Watchlist: the price, today's move and a 1-day chart of all 6 holdings in the Trade Journal, in a quiet minimal style.
// US stock quotes come from Tencent's HTTPS quote API (reachable in mainland China).
// IDX quotes and the intraday charts come from Yahoo Finance's chart API.
// Each source loads on its own: one that fails keeps its last prices, and the rest still updates.
// US stocks: Tencent code first, Yahoo symbol as the fallback (ANT is Anthropic on Nasdaq).
const STOCKS = [["NVDA", "usNVDA.OQ", "US stock", "NVDA"], ["ANT", "usANT.OQ", "US stock", "ANT"]];
const IDX = [["BBCA", "BBCA.JK"], ["BBRI", "BBRI.JK"]];
const COINS = [["BTC", "bitcoin"], ["SOL", "solana"]];
const ORDER = ["NVDA", "ANT", "BBCA", "BBRI", "BTC", "SOL"], N = ORDER.length;
const quoteUrl = code => "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=" + code + ",day,,,2,qfq";
const yahooUrl = code => "https://query1.finance.yahoo.com/v8/finance/chart/" + code + "?range=1d&interval=5m";
const GECKO = "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,solana&vs_currencies=usd&include_24hr_change=true";
const geckoChart = id => "https://api.coingecko.com/api/v3/coins/" + id + "/market_chart?vs_currency=usd&days=1";
// US stocks and crypto show in US dollars, IDX stocks in rupiah.

// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
// Mono quote: 1 dark gray ground, light ink, gray labels; only the move has color.
const { t, second, root, ink, gray, muted } = system({ ground: "#18181B", well: "#232326", ink: "#EDEDED", gray: "#EDEDEDB3", accent: "#EDEDED", muted: "#EDEDED80" });
const UP = "#4ADE80", DOWN = "#F87171", FLAT = "#EDEDEDB3", LEFT = { maxWidth: "infinity", frameAlign: "leading" }, RIGHT = { maxWidth: "infinity", frameAlign: "trailing" };

const NF = new Map(), nf = d => { if (!NF.has(d)) NF.set(d, new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })); return NF.get(d); };
const big = v => (v >= 1e9 ? nf(2).format(v / 1e9) + "B" : v >= 1e6 ? nf(2).format(v / 1e6) + "M" : nf(0).format(v));
// Full price for rows, a short one (4 digits) for small.
const money = r => (r.cur === "USD" ? "$" + nf(r.price >= 1000 ? 0 : r.price < 1 ? 4 : 2).format(r.price) : r.cur === "IDR" ? "Rp " + big(r.price) : nf(2).format(r.price) + " " + r.cur);
const short = r => (r.cur === "USD" ? "$" + (r.price < 1000 ? String(Number(r.price.toPrecision(4))) : nf(0).format(r.price)) : r.cur === "IDR" ? "Rp " + (r.price < 1e6 ? nf(0).format(r.price) : big(r.price)) : money(r));
const pctText = r => (r.pct == null ? "\u2013" : (r.pct > 0 ? "+" : "") + r.pct.toFixed(2) + "%");
const tone = r => (r.pct > 0 ? UP : r.pct < 0 ? DOWN : FLAT);
const move = (r, font = 15, o = {}) => t(pctText(r), font, "semibold", { color: tone(r), monospacedDigit: true, fixedSize: true, ...o });
const sym = (s, font = 15, o = {}) => t(s, font, "semibold", { design: "monospaced", ...o });
const span = r => (r.market === "Crypto" ? "24h" : r.market === "IDX" ? "IDX today" : "US today");
const where = r => (r.market === "Crypto" ? "24h" : r.market === "IDX" ? "IDX" : "US");
const again = side => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: muted, width: 32, height: 32, frameAlign: side }));

// The 1-day chart: 1 thin line in the color of the move, a dot on now. No axes, no guide lines.
const spark = r => (r.spark?.length > 1 ? r.spark : r.prev > 0 ? [r.prev, r.price] : [r.price, r.price]);
const graph = (r, o = {}) => { const d = spark(r), lo = Math.min(...d), hi = Math.max(...d), pad = (hi - lo) * 0.12 || r.price * 0.01;
  return Chart({ type: "line", data: d, color: tone(r), lineWidth: 2, xAxis: false, yAxis: false, domain: [lo - pad, hi + pad], mark: { at: -1, dot: 6 }, label: r.sym + " chart, " + span(r) + ", " + pctText(r), maxWidth: "infinity", ...o }); };
// The hero: which holding, its price and move, its chart.
const hero = (r, chartH, top) => VStack({ align: "leading", spacing: 0, ...FULL },
  HStack({ spacing: 8, height: 32, maxWidth: "infinity" }, HStack({ spacing: 6, ...LEFT }, sym(r.sym, 15), second(span(r), 15)), top),
  HStack({ spacing: 10, align: "baseline" }, t(money(r), 34, "bold", { minScale: 0.7, contentTransition: "numericText", accentable: true }), move(r, 17)),
  Spacer({ minLength: 16, maxHeight: 16 }), graph(r, chartH ? { height: chartH } : { maxHeight: "infinity" }));
// The keys that switch the hero: plain tickers; the one shown is bright and bold, with a short line under it.
const picker = (rows, cur) => HStack({ spacing: 8, maxWidth: "infinity", margin: { horizontal: -4 } }, rows.map(r => { const on = r.sym === cur.sym;
  return Button({ action: "focus", args: { sym: r.sym } }, VStack({ spacing: 6, maxWidth: "infinity", height: 36, label: (on ? "Showing " : "Show ") + r.sym },
    sym(r.sym, 13, { color: on ? ink : muted, weight: on ? "bold" : "regular" }), Capsule({ fill: on ? ink : "clear", width: 16, height: 2 }))); }));
// Rows that switch the hero, 1 line: ticker, price, move.
const row = (r, h, on) => Button({ action: "focus", args: { sym: r.sym } }, HStack({ spacing: 12, height: h, maxWidth: "infinity", label: (on ? "Showing " : "Show ") + r.sym },
  sym(r.sym, 15, { width: 48, frameAlign: "leading", color: on ? ink : gray, weight: on ? "bold" : "regular" }), t(money(r), 15, on ? "semibold" : "regular", { monospacedDigit: true, ...LEFT }), move(r, 15)));
const list = (rows, cur, h, title) => ZStack({ align: "topTrailing", ...FULL },
  List({ id: "prices", spacing: 0 }, Header({ height: 40, padding: { trailing: 32 } }, t(title, 17, "semibold", { ...LEFT, minScale: 0.8, frameAlign: "topLeading", padding: { top: 6 } })), rows.map(r => row(r, h, r.sym === cur.sym))),
  again("trailing"));

// Price and previous close from Tencent's reply: the live quote (qt) first, else the last 2 daily bars.
const stockQuote = (j, code) => {
  const d = j?.data?.[code];
  const q = d?.qt?.[code];
  let price = parseFloat(q?.[3]), prev = parseFloat(q?.[4]);
  const bars = d?.qfqday ?? d?.day;
  if (!(price > 0) && Array.isArray(bars) && bars.length) {
    price = parseFloat(bars[bars.length - 1]?.[2]);
    prev = bars.length > 1 ? parseFloat(bars[bars.length - 2]?.[2]) : NaN;
  }
  return { price, prev };
};
// The day's prices as at most 48 points.
const thin = (a, k = 1) => { a = (a ?? []).filter(v => typeof v === "number" && v > 0); const n = 48, b = a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]); return b.map(v => Number((v / k).toPrecision(6))); };
const closes = j => j?.chart?.result?.[0]?.indicators?.quote?.[0]?.close;

widget = {
  layout: 2,
  initialState: { rows: [], at: 0, fx: null, focus: null },
  refreshMinutes: 15,
  async load(ctx) {
    const get = async (url, name) => { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status + " for " + name + ": " + (await r.text()).slice(0, 200)); return r.json(); };
    // A request that fails gives null and notes why; that holding keeps its last price.
    const errs = [], soft = (url, name) => get(url, name).catch(e => { errs.push(String(e?.message ?? e)); return null; });
    const [coins, idx, usBack, coinCharts, quotes] = await Promise.all([soft(GECKO, "crypto prices"), Promise.all(IDX.map(s => soft(yahooUrl(s[1]), s[0] + " prices"))),
      Promise.all(STOCKS.map(s => soft(yahooUrl(s[3]), s[0] + " chart"))), Promise.all(COINS.map(c => soft(geckoChart(c[1]), c[0] + " chart"))),
      Promise.all(STOCKS.map(s => soft(quoteUrl(s[1]), s[0] + " quote")))]);
    const rows = [], old = (sym, cur = "USD") => (ctx.state.rows ?? []).find(r => r.sym === sym && r.cur === cur);
    let fresh = 0;
    const add = (r, sym, cur) => { if (r) { rows.push(r); fresh++; } else if (old(sym, cur)) rows.push(old(sym, cur)); };
    IDX.forEach(([sym], i) => {
      const m = idx[i]?.chart?.result?.[0]?.meta;
      const price = m?.regularMarketPrice, prev = m?.chartPreviousClose ?? m?.previousClose;
      add(price > 0 && { sym, market: "IDX", cur: "IDR", price, prev: prev > 0 ? prev : null, pct: prev > 0 ? (price / prev - 1) * 100 : null, spark: thin(closes(idx[i])) }, sym, "IDR");
    });
    STOCKS.forEach((s, i) => {
      let { price, prev } = stockQuote(quotes[i], s[1]);
      const m = usBack[i]?.chart?.result?.[0]?.meta;
      if (!(price > 0)) { price = m?.regularMarketPrice; prev = m?.chartPreviousClose ?? m?.previousClose; }
      add(price > 0 && { sym: s[0], market: s[2], cur: "USD", price, prev: prev > 0 ? prev : null, pct: prev > 0 ? (price / prev - 1) * 100 : null, spark: thin(closes(usBack[i])) }, s[0], "USD");
    });
    COINS.forEach(([sym, id], i) => {
      const c = coins?.[id], pct = typeof c?.usd_24h_change === "number" ? c.usd_24h_change : null;
      add(c?.usd > 0 && { sym, market: "Crypto", cur: "USD", price: c.usd, prev: pct != null ? c.usd / (1 + pct / 100) : null, pct, spark: thin((coinCharts[i]?.prices ?? []).map(p => p?.[1])) }, sym, "USD");
    });
    // Only when no price at all came in does the load count as failed.
    if (!fresh) throw new Error("No prices: " + (errs.join("; ") || "replies had no price").slice(0, 400));
    ctx.state.rows = ORDER.map(s => rows.find(r => r.sym === s)).filter(Boolean);
    ctx.state.at = ctx.now;
  },
  leftOut: { small: ["refresh", "focus"], medium: ["focus"] },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    focus(ctx, args) { if (ORDER.includes(args?.sym)) ctx.state.focus = args.sym; },
  },
  render(ctx) {
    const f = ctx.family, rows = ctx.state.rows, col = { ...root, align: "leading", spacing: 0, design: "default" }, ch = ctx.height - 40;
    if (!rows.length) return VStack({ ...col, align: "center", spacing: 12 }, Icon("chart-line", { font: 40, color: gray, label: "Prices" }), t(ctx.loadError ? "No prices now" : "Getting prices", 17, "semibold"));
    const cur = rows.find(r => r.sym === ctx.state.focus) ?? rows[0];
    const top0 = { ...col, padding: { horizontal: 4, bottom: 4 } };
    // Small: 1 holding a page; ticker and move, the price, a thin line of the day. The page arrows switch.
    if (f === "small") return VStack(top0, List({ id: "prices", spacing: 0 },
      Header({ height: 32 }, t("Prices", 17, "semibold", LEFT)),
      rows.map(r => VStack({ align: "leading", spacing: 0, height: ctx.height - 68, maxWidth: "infinity" },
        HStack({ spacing: 8, maxWidth: "infinity" }, sym(r.sym, 13, LEFT), move(r, 13)),
        Spacer({ minLength: 2, maxHeight: 2 }),
        t(short(r), 28, "bold", { minScale: 0.6, contentTransition: "numericText", accentable: true, ...LEFT }),
        Spacer({ minLength: 6 }),
        graph(r, { height: 26 })))));
    // Medium: 2 holdings a page; ticker over market, a small line, price over move.
    if (f === "medium") return VStack(top0, ZStack({ align: "topTrailing", ...FULL },
      List({ id: "prices", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t("Watchlist", 17, "semibold", LEFT)),
        rows.map(r => HStack({ spacing: 16, height: Math.floor((ctx.height - 68) / 2), maxWidth: "infinity" },
          VStack({ align: "leading", spacing: 4, width: 56 }, sym(r.sym, 13), second(where(r), 13)),
          graph(r, { height: 24 }),
          VStack({ align: "trailing", spacing: 4, width: 92 }, t(money(r), 13, "semibold", { monospacedDigit: true, minScale: 0.8, ...RIGHT }), move(r, 13))))),
      again("trailing")));
    if (f === "large") return VStack(col, picker(rows, cur), Spacer({ minLength: 12, maxHeight: 12 }), hero(cur, 0, again("trailing")));
    if (f === "extraLarge") return VStack(col, hero(cur, 140, null), Spacer({ minLength: 16, maxHeight: 16 }),
      VStack({ spacing: 0, height: 40 + 6 * 38, maxWidth: "infinity" }, list(rows, cur, 38, rows.length + " holdings")));
    return HStack({ ...col, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 0, ...FULL }, hero(cur, 0, null)),
      VStack({ spacing: 0, ...FULL }, list(rows, cur, Math.floor((ch - 40) / N), rows.length + " holdings")));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const r = ctx.state.rows[0]; return VStack({ spacing: 0 }, Text(r ? r.sym : "Prices", { font: 13, weight: "semibold", lineLimit: 1 }), Text(r ? pctText(r) : "\u2013", { font: 15, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      ctx.state.rows.length ? ctx.state.rows.slice(0, 3).map((r, i) => Text(r.sym + " " + short(r) + " " + pctText(r), { font: 15, weight: i ? "regular" : "semibold", lineLimit: 1, minScale: 0.6 }))
        : [Text("Prices", { font: 15, weight: "semibold" }), Text("Waiting for prices", { font: 15, lineLimit: 1, color: "secondary" })]),
    inline: ctx => { const r = ctx.state.rows[0]; return Text(r ? r.sym + " " + short(r) + " " + pctText(r) : "Prices loading", { lineLimit: 1 }); },
  },
};
