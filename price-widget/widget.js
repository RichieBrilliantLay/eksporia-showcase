// Watchlist: the price and today's move of the 7 holdings in the Trade Journal, on a dark ticker board.
const STOCKS = [["NVDA", "NVDA", "US stock"], ["BBCA", "BBCA.JK", "IDX"], ["BBRI", "BBRI.JK", "IDX"], ["ANTM", "ANTM.JK", "IDX"], ["DEWA", "DEWA.JK", "IDX"]];
const COINS = [["BTC", "bitcoin"], ["SOL", "solana"]];
const ORDER = ["NVDA", "BTC", "SOL", "BBCA", "BBRI", "ANTM", "DEWA"];
const YAHOO = s => "https://query1.finance.yahoo.com/v8/finance/chart/" + s + "?range=1d&interval=1d";
const GECKO = "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,solana&vs_currencies=idr&include_24hr_change=true";

// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const { t, second, chip, root, well } = system({ ground: { light: "#121214", dark: "#121214" }, well: { light: "#232326", dark: "#232326" }, ink: { light: "#FFFFFF", dark: "#FFFFFF" }, gray: { light: "#FFFFFFB3", dark: "#FFFFFFB3" }, accent: { light: "#FEC394", dark: "#FEC394" }, muted: { light: "#FFFFFF8C", dark: "#FFFFFF8C" } });
const UP = "#4ADE80", DOWN = "#FF7A7A", FLAT = "#FFFFFFB3", LEFT = { maxWidth: "infinity", frameAlign: "leading" };

const NF = new Map(), nf = d => { if (!NF.has(d)) NF.set(d, new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })); return NF.get(d); };
const big = v => (v >= 1e9 ? nf(2).format(v / 1e9) + "B" : v >= 1e6 ? nf(2).format(v / 1e6) + "M" : nf(0).format(v));
// Full price for rows, a short one (4 digits) for the hero.
const money = r => (r.cur === "USD" ? "$" + nf(r.price >= 1000 ? 0 : 2).format(r.price) : r.cur === "IDR" ? "Rp " + big(r.price) : nf(2).format(r.price) + " " + r.cur);
const short = r => (r.cur === "USD" ? "$" + (r.price < 1000 ? String(Number(r.price.toPrecision(4))) : nf(0).format(r.price)) : r.cur === "IDR" ? "Rp " + (r.price < 1e6 ? nf(0).format(r.price) : big(r.price)) : money(r));
const pctText = r => (r.pct == null ? "\u2013" : (r.pct > 0 ? "+" : "") + r.pct.toFixed(2) + "%");
const tone = r => (r.pct > 0 ? UP : r.pct < 0 ? DOWN : FLAT);
const move = (r, font = 15, o = {}) => HStack({ spacing: 4, ...o },
  t(pctText(r), font, "semibold", { color: tone(r), monospacedDigit: true, fixedSize: true }),
  Icon(r.pct > 0 ? "caret-up" : r.pct < 0 ? "caret-down" : "minus", { label: r.pct > 0 ? "Up" : r.pct < 0 ? "Down" : "Flat", font: 17, style: "fill", color: tone(r) }));
const tag = (sym, font = 13) => chip(sym, font, { width: font > 13 ? 72 : 64, height: 28 });
const again = side => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, weight: "semibold", color: "#FFFFFFB3", width: 32, height: 32, frameAlign: side }));

// Rows: 1 line in large (ticker, price, move), 2 lines in medium (price over market).
const row = (r, h, two) => { const font = two ? 13 : 15;
  return HStack({ spacing: 12, height: h, maxWidth: "infinity" }, tag(r.sym, font),
    two ? VStack({ align: "leading", spacing: 4, ...LEFT }, t(money(r), 13, "semibold", { monospacedDigit: true }), second(r.market === "Crypto" ? "Crypto \u00B7 24h" : r.market, 13))
      : t(money(r), 15, "semibold", { monospacedDigit: true, ...LEFT }),
    move(r, font)); };
const list = (rows, h, two, title) => ZStack({ align: "topTrailing", ...FULL },
  List({ id: "prices", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t(title, 17, "semibold", { ...LEFT, minScale: 0.8 })), rows.map(r => row(r, h, two))),
  again("trailing"));
const avg = (rows, m) => { const v = rows.filter(r => r.market === m && r.pct != null); return v.length ? { pct: v.reduce((a, r) => a + r.pct, 0) / v.length } : { pct: null }; };
const tiles = rows => HStack({ spacing: 8, maxWidth: "infinity" }, [["Crypto", "Crypto"], ["US", "US stock"], ["IDX", "IDX"]].map(([name, m]) =>
  VStack({ align: "leading", spacing: 4, padding: 12, background: well, cornerRadius: 16, maxWidth: "infinity" }, second(name + " avg", 13), t(pctText(avg(rows, m)), 15, "semibold", { color: tone(avg(rows, m)), monospacedDigit: true }))));
const topMover = rows => rows.filter(r => r.pct != null).sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))[0] ?? rows[0];
const hero = r => VStack({ align: "leading", spacing: 2, ...LEFT }, second("Top mover today", 15),
  HStack({ spacing: 8, align: "baseline" }, t(r.sym, 34, "bold", { accentable: true }), move(r, 20)));

widget = {
  layout: 2,
  initialState: { rows: [], at: 0 },
  refreshMinutes: 15,
  async load(ctx) {
    const get = async (url, name) => { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status + " for " + name + ": " + (await r.text()).slice(0, 200)); return r.json(); };
    const [coins, ...charts] = await Promise.all([get(GECKO, "crypto prices"), ...STOCKS.map(s => get(YAHOO(s[1]), "stock price"))]);
    const rows = [];
    STOCKS.forEach((s, i) => {
      const m = charts[i]?.chart?.result?.[0]?.meta;
      if (!(m?.regularMarketPrice > 0)) throw new Error("no price for " + s[0]);
      const prev = m.chartPreviousClose ?? m.previousClose;
      rows.push({ sym: s[0], market: s[2], cur: m.currency || (s[2] === "IDX" ? "IDR" : "USD"), price: m.regularMarketPrice, pct: prev > 0 ? (m.regularMarketPrice / prev - 1) * 100 : null });
    });
    COINS.forEach(([sym, id]) => {
      const c = coins?.[id];
      if (!(c?.idr > 0)) throw new Error("no price for " + sym);
      rows.push({ sym, market: "Crypto", cur: "IDR", price: c.idr, pct: typeof c.idr_24h_change === "number" ? c.idr_24h_change : null });
    });
    ctx.state.rows = ORDER.map(s => rows.find(r => r.sym === s)).filter(Boolean);
    ctx.state.at = ctx.now;
  },
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const f = ctx.family, rows = ctx.state.rows, col = { ...root, align: "leading", spacing: 0, design: "default" }, ch = ctx.height - 40;
    if (!rows.length) return VStack({ ...col, align: "center", spacing: 12 }, Icon("chart-line", { font: 40, style: "duotone", color: "#FFFFFF", fill: "#FEC394", label: "Prices" }), t(ctx.loadError ? "No prices now" : "Getting prices", 17, "semibold"));
    if (f === "small") return VStack({ ...col, padding: { horizontal: 4, bottom: 4 } }, List({ id: "prices", spacing: 0 },
      Header({ height: 32 }, t("Prices", 17, "semibold", LEFT)),
      rows.map(r => VStack({ align: "leading", spacing: 0, height: ch - 28, maxWidth: "infinity" },
        HStack({ spacing: 8 }, tag(r.sym), second(r.market === "Crypto" ? "24h" : r.market === "IDX" ? "IDX" : "US", 13, LEFT)),
        Spacer({ minLength: 4 }),
        t(short(r), 28, "bold", { minScale: 0.6, contentTransition: "numericText", accentable: true, ...LEFT }),
        move(r, 15)))));
    const top0 = { ...col, padding: { horizontal: 4, bottom: 4 } };
    if (f === "medium") return VStack(top0, list(rows, Math.floor((ctx.height - 68) / 2), true, "Watchlist"));
    if (f === "large") return VStack(top0, list(rows, Math.floor((ctx.height - 68) / 7), false, rows.length + " prices"));
    if (f === "extraLarge") return VStack(col, hero(topMover(rows)), Spacer({ minLength: 16 }), tiles(rows), Spacer({ minLength: 16 }),
      list(rows, Math.floor((ch - 32 - 62 - 32 - 74) / 7), false, rows.length + " prices"));
    return HStack({ ...col, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 16, ...FULL }, hero(topMover(rows)), tiles(rows), Spacer({ minLength: 0 })),
      VStack({ spacing: 0, ...FULL }, list(rows, Math.floor((ch - 32) / 7), false, rows.length + " prices")));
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
