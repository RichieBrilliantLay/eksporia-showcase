// Watchlist: the price, today's move and a 1-day chart of all 6 holdings in the Trade Journal, on a dark ticker board.
// US stock quotes come from Tencent's HTTPS quote API (reachable in mainland China).
// IDX quotes and the intraday charts come from Yahoo Finance's chart API; where Yahoo cannot be reached, the last IDX prices stay, and the rest still loads.
// US stocks: Tencent code first, Yahoo symbol as the fallback (ANT is Anthropic on Nasdaq).
const STOCKS = [["NVDA", "usNVDA.OQ", "US stock", "NVDA"], ["ANT", "usANT.OQ", "US stock", "ANT"]];
const IDX = [["BBCA", "BBCA.JK"], ["BBRI", "BBRI.JK"]];
const COINS = [["BTC", "bitcoin"], ["SOL", "solana"]];
const ORDER = ["NVDA", "ANT", "BBCA", "BBRI", "BTC", "SOL"], N = ORDER.length;
const quoteUrl = code => "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=" + code + ",day,,,2,qfq";
const yahooUrl = code => "https://query1.finance.yahoo.com/v8/finance/chart/" + code + "?range=1d&interval=5m";
const GECKO = "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,solana&vs_currencies=usd&include_24hr_change=true";
const geckoChart = id => "https://api.coingecko.com/api/v3/coins/" + id + "/market_chart?vs_currency=usd&days=1";
// All prices show in US dollars: IDX prices are converted with Yahoo's USD/IDR rate; their % move stays the move in rupiah.
const FX = "IDR=X";

// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const { t, second, chip, root, well, ground, ink, accent } = system({ ground: { light: "#121214", dark: "#121214" }, well: { light: "#232326", dark: "#232326" }, ink: { light: "#FFFFFF", dark: "#FFFFFF" }, gray: { light: "#FFFFFFB3", dark: "#FFFFFFB3" }, accent: { light: "#FEC394", dark: "#FEC394" }, muted: { light: "#FFFFFF8C", dark: "#FFFFFF8C" } });
const UP = "#4ADE80", DOWN = "#FF7A7A", FLAT = "#FFFFFFB3", LEFT = { maxWidth: "infinity", frameAlign: "leading" };

const NF = new Map(), nf = d => { if (!NF.has(d)) NF.set(d, new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })); return NF.get(d); };
const big = v => (v >= 1e9 ? nf(2).format(v / 1e9) + "B" : v >= 1e6 ? nf(2).format(v / 1e6) + "M" : nf(0).format(v));
// Full price for rows, a short one (4 digits) for the hero.
const money = r => (r.cur === "USD" ? "$" + nf(r.price >= 1000 ? 0 : r.price < 1 ? 4 : 2).format(r.price) : r.cur === "IDR" ? "Rp " + big(r.price) : nf(2).format(r.price) + " " + r.cur);
const short = r => (r.cur === "USD" ? "$" + (r.price < 1000 ? String(Number(r.price.toPrecision(4))) : nf(0).format(r.price)) : r.cur === "IDR" ? "Rp " + (r.price < 1e6 ? nf(0).format(r.price) : big(r.price)) : money(r));
const pctText = r => (r.pct == null ? "\u2013" : (r.pct > 0 ? "+" : "") + r.pct.toFixed(2) + "%");
const tone = r => (r.pct > 0 ? UP : r.pct < 0 ? DOWN : FLAT);
const move = (r, font = 15, o = {}) => HStack({ spacing: 4, ...o },
  t(pctText(r), font, "semibold", { color: tone(r), monospacedDigit: true, fixedSize: true }),
  Icon(r.pct > 0 ? "caret-up" : r.pct < 0 ? "caret-down" : "minus", { label: r.pct > 0 ? "Up" : r.pct < 0 ? "Down" : "Flat", font: 17, style: "fill", color: tone(r) }));
const tag = (sym, font = 13, on = true, ring = false) => chip(sym, font, { width: font > 13 ? 72 : 64, height: 28, ...(on ? {} : { color: ink, background: well }), ...(ring ? { border: { color: ink, width: 2 } } : {}) });
const again = side => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, weight: "semibold", color: "#FFFFFFB3", width: 32, height: 32, frameAlign: side }));
const span = r => (r.market === "Crypto" ? "24h" : r.market === "IDX" ? "IDX today" : "US today");

// The 1-day chart: the price line in the color of the move, a dashed line at the previous close, a dot on now.
const spark = r => (r.spark?.length > 1 ? r.spark : r.prev > 0 ? [r.prev, r.price] : [r.price, r.price]);
const graph = (r, o = {}) => { const d = spark(r), lo = Math.min(...d, r.prev > 0 ? r.prev : Infinity), hi = Math.max(...d, r.prev > 0 ? r.prev : -Infinity), pad = (hi - lo) * 0.1 || r.price * 0.01;
  return Chart({ type: "line", data: d, color: tone(r), lineWidth: 2.5, xAxis: false, yAxis: false, domain: [lo - pad, hi + pad], ...(r.prev > 0 ? { goal: r.prev } : {}), mark: { at: -1, dot: 8 }, label: r.sym + " chart, " + span(r) + ", " + pctText(r), maxWidth: "infinity", ...o }); };
const base = r => HStack({ spacing: 8, maxWidth: "infinity" }, second(r.prev > 0 ? (r.market === "Crypto" ? "24h ago " : "Prev close ") + money({ ...r, price: r.prev }) : span(r), 13, LEFT), second("Now", 13));
// The hero: the stock that is shown, its price and move, its chart.
const hero = (r, chartH, top) => VStack({ align: "leading", spacing: 0, ...FULL },
  HStack({ spacing: 8, height: 32, maxWidth: "infinity" }, second(r.sym + " \u00B7 " + span(r), 15, LEFT), top),
  HStack({ spacing: 8, align: "baseline" }, t(money(r), 34, "bold", { minScale: 0.7, contentTransition: "numericText", accentable: true }), move(r, 17)),
  Spacer({ minLength: 12 }), graph(r, chartH ? { height: chartH } : { maxHeight: "infinity" }), Spacer({ minLength: 6, maxHeight: 6 }), base(r));
// The keys that switch the hero: 1 for each holding, the one shown is filled.
const picker = (rows, cur) => HStack({ spacing: 6, maxWidth: "infinity", margin: { horizontal: -4 } }, rows.map(r => { const on = r.sym === cur.sym;
  return Button({ action: "focus", args: { sym: r.sym } }, VStack({ spacing: 2, maxWidth: "infinity", height: 44, background: on ? accent : well, cornerRadius: 10, ...(on ? { border: { color: ink, width: 2 } } : {}), label: (on ? "Showing " : "Show ") + r.sym },
    t(r.sym, 13, "bold", { color: on ? ground : ink }), t(pctText(r), 13, "semibold", { color: on ? ground : tone(r), minScale: 0.7, monospacedDigit: true, padding: { horizontal: 2 } }))); }));
// Rows that switch the hero, 1 line: ticker, price, move.
const row = (r, h, on) => Button({ action: "focus", args: { sym: r.sym } }, HStack({ spacing: 12, height: h, maxWidth: "infinity", label: (on ? "Showing " : "Show ") + r.sym },
  tag(r.sym, 15, on, on), t(money(r), 15, "semibold", { monospacedDigit: true, ...LEFT }), move(r, 15)));
const list = (rows, cur, h, title) => ZStack({ align: "topTrailing", ...FULL },
  List({ id: "prices", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t(title, 17, "semibold", { ...LEFT, minScale: 0.8 })), rows.map(r => row(r, h, r.sym === cur.sym))),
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
// The day's prices as at most 48 points, divided by k (the USD/IDR rate for IDX).
const thin = (a, k = 1) => { a = (a ?? []).filter(v => typeof v === "number" && v > 0); const n = 48, b = a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]); return b.map(v => Number((v / k).toPrecision(6))); };
const closes = j => j?.chart?.result?.[0]?.indicators?.quote?.[0]?.close;

widget = {
  layout: 2,
  initialState: { rows: [], at: 0, fx: null, focus: null },
  refreshMinutes: 15,
  async load(ctx) {
    const get = async (url, name) => { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status + " for " + name + ": " + (await r.text()).slice(0, 200)); return r.json(); };
    const idxGet = code => get(yahooUrl(code), "IDX prices").catch(() => null);
    const [coins, idx, fx, usBack, coinCharts, ...quotes] = await Promise.all([get(GECKO, "crypto prices"), Promise.all(IDX.map(s => idxGet(s[1]))), idxGet(FX), Promise.all(STOCKS.map(s => idxGet(s[3]))),
      Promise.all(COINS.map(c => get(geckoChart(c[1]), "crypto chart").catch(() => null))), ...STOCKS.map(s => get(quoteUrl(s[1]), "stock prices"))]);
    const fxNow = fx?.chart?.result?.[0]?.meta?.regularMarketPrice;
    if (fxNow > 1000) ctx.state.fx = fxNow;
    const rate = ctx.state.fx;
    const rows = [], old = sym => (ctx.state.rows ?? []).find(r => r.sym === sym && r.cur === "USD");
    IDX.forEach(([sym], i) => {
      const m = idx[i]?.chart?.result?.[0]?.meta;
      const price = m?.regularMarketPrice, prev = m?.chartPreviousClose ?? m?.previousClose;
      if (price > 0 && rate > 0) rows.push({ sym, market: "IDX", cur: "USD", price: price / rate, prev: prev > 0 ? prev / rate : null, pct: prev > 0 ? (price / prev - 1) * 100 : null, spark: thin(closes(idx[i]), rate) });
      else if (old(sym)) rows.push(old(sym));
    });
    STOCKS.forEach((s, i) => {
      let { price, prev } = stockQuote(quotes[i], s[1]);
      const m = usBack[i]?.chart?.result?.[0]?.meta;
      if (!(price > 0)) { price = m?.regularMarketPrice; prev = m?.chartPreviousClose ?? m?.previousClose; }
      if (price > 0) rows.push({ sym: s[0], market: s[2], cur: "USD", price, prev: prev > 0 ? prev : null, pct: prev > 0 ? (price / prev - 1) * 100 : null, spark: thin(closes(usBack[i])) });
      else if (old(s[0])) rows.push(old(s[0]));
    });
    COINS.forEach(([sym, id], i) => {
      const c = coins?.[id];
      if (!(c?.usd > 0)) throw new Error("no price for " + sym);
      const pct = typeof c.usd_24h_change === "number" ? c.usd_24h_change : null;
      rows.push({ sym, market: "Crypto", cur: "USD", price: c.usd, prev: pct != null ? c.usd / (1 + pct / 100) : null, pct, spark: thin((coinCharts[i]?.prices ?? []).map(p => p?.[1])) });
    });
    if (!rows.some(r => r.market === "US stock")) throw new Error("no US stock prices");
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
    if (!rows.length) return VStack({ ...col, align: "center", spacing: 12 }, Icon("chart-line", { font: 40, style: "duotone", color: "#FFFFFF", fill: "#FEC394", label: "Prices" }), t(ctx.loadError ? "No prices now" : "Getting prices", 17, "semibold"));
    const cur = rows.find(r => r.sym === ctx.state.focus) ?? rows[0];
    const top0 = { ...col, padding: { horizontal: 4, bottom: 4 } };
    // Small and medium: 1 holding a page, its chart under or beside it; the page arrows switch.
    if (f === "small") return VStack(top0, List({ id: "prices", spacing: 0 },
      Header({ height: 32 }, t("Prices", 17, "semibold", LEFT)),
      rows.map(r => VStack({ align: "leading", spacing: 0, height: ctx.height - 68, maxWidth: "infinity" },
        HStack({ spacing: 8 }, tag(r.sym), second(r.market === "Crypto" ? "24h" : r.market === "IDX" ? "IDX" : "US", 13, LEFT)),
        Spacer({ minLength: 4 }),
        t(short(r), 28, "bold", { minScale: 0.6, contentTransition: "numericText", accentable: true, ...LEFT }),
        Spacer({ minLength: 4 }),
        HStack({ spacing: 8, height: 20 }, t(pctText(r), 13, "semibold", { color: tone(r), monospacedDigit: true, fixedSize: true }), graph(r, { height: 20, lineWidth: 2 }))))));
    if (f === "medium") return VStack(top0, ZStack({ align: "topTrailing", ...FULL },
      List({ id: "prices", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t("Watchlist", 17, "semibold", LEFT)),
        rows.map(r => HStack({ spacing: 12, height: Math.floor((ctx.height - 68) / 2), maxWidth: "infinity" }, tag(r.sym),
          VStack({ align: "leading", spacing: 4, ...LEFT }, t(money(r), 13, "semibold", { monospacedDigit: true }), second(r.market === "Crypto" ? "24h" : r.market === "IDX" ? "IDX" : "US", 13)),
          graph(r, { width: 72, height: 28, lineWidth: 2, mark: { at: -1, dot: 6 } }),
          t(pctText(r), 13, "semibold", { color: tone(r), monospacedDigit: true, width: 52, frameAlign: "trailing" })))),
      again("trailing")));
    if (f === "large") return VStack(col, picker(rows, cur), Spacer({ minLength: 12, maxHeight: 12 }), hero(cur, 0, again("trailing")));
    if (f === "extraLarge") return VStack(col, hero(cur, 140, null), Spacer({ minLength: 16, maxHeight: 16 }),
      VStack({ spacing: 0, height: 32 + 6 * 38, maxWidth: "infinity" }, list(rows, cur, 38, rows.length + " holdings")));
    return HStack({ ...col, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 0, ...FULL }, hero(cur, 0, null)),
      VStack({ spacing: 0, ...FULL }, list(rows, cur, Math.floor((ch + 4 - 32) / N), rows.length + " holdings")));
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
