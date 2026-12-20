// Water today: 8 drops in a row on deep blue, one for each glass. Tap + to add a glass, undo a mistake.
const GOAL = 8;
const P = (light, dark) => ({ light, dark });
const GROUND = P("#0E4BB8", "#0A2350"), INK = "#FFFFFF", SOFT = "#FFFFFFE0", SKY = P("#9AD4FF", "#7CC4FF"), FAINT = { color: INK, opacity: 0.22 };

const dayKey = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));
const hourOf = (ms, tz) => Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date(ms)));
const today = ctx => ctx.state.log[dayKey(ctx.now, ctx.timeZone)] ?? 0;
const due = ctx => Math.max(0, Math.min(GOAL, Math.floor(((hourOf(ctx.now, ctx.timeZone) - 8) / 14) * GOAL) + 1));
function verdict(ctx, n) {
  if (n >= GOAL) return "All done";
  if (n === 0) return "First glass";
  return n >= due(ctx) ? "On track" : due(ctx) - n + " behind";
}
function nextBy(ctx, n) {
  if (n >= GOAL) return "Back tomorrow";
  const d = new Date(ctx.now); d.setHours(8 + Math.ceil(((n + 1) * 14) / GOAL), 0, 0, 0);
  if (d.getTime() <= ctx.now) return "Have one now";
  return "Next by " + new Intl.DateTimeFormat(ctx.locale, ctx.units.hours === 12 ? { hour: "numeric", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}
const perDay = ctx => (ctx.units.system === "metric" ? "2 L a day" : "64 oz a day");

// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const { t, second, hero, root } = system({ ground: GROUND, ink: INK, gray: SOFT, accent: SKY });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const value = (label, n, font = 34) => hero(label, n ? n + " of " + GOAL : GOAL + " a day", font, { minScale: 0.8, ...LEFT });
const add = word => Button({ action: "add" }, HStack({ spacing: 6, maxWidth: "infinity", height: 40, background: INK, clip: "capsule" },
  Icon("plus", { ...(word ? {} : { label: "Add a glass" }), font: 17, weight: "semibold", color: GROUND }), word ? t("Glass", 15, "semibold", { color: GROUND, padding: { trailing: 4 } }) : null));
const undo = n => Button({ action: "undo", hidden: n === 0 }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: INK, width: 40, height: 40, border: { color: { color: INK, opacity: 0.4 }, width: 1 }, clip: "circle" }));
const buttons = (n, word, o) => HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 }, ...o }, word ? [undo(n), add(word)] : [add(), undo(n)]);
const hourLabel = (ctx, i) => { const at = 8 + 2 * i; return ctx.units.hours === 12 ? String(((at + 11) % 12) + 1) : String(at); };

// The motif: 8 drops, one for each glass. A full drop is sky blue, one to come is faint.
function drops(ctx, n, font, hours, from = 0, to = GOAL) {
  return HStack({ spacing: 0, maxWidth: "infinity" }, Array.from({ length: to - from }, (_, k) => {
    const i = from + k;
    return VStack({ spacing: 4, maxWidth: "infinity" },
      Icon("drop", { font, style: "fill", color: i < n ? SKY : FAINT, accentable: i < n, label: "Glass " + (i + 1) + (i < n ? ", done" : ", not yet") }),
      hours ? second(hourLabel(ctx, i), 13) : null);
  }));
}

// Small has no room for 8 drops: 8 short bars of the same colors.
const marks = n => HStack({ spacing: 4, maxWidth: "infinity" }, Array.from({ length: GOAL }, (_, i) =>
  Capsule({ height: 10, maxWidth: "infinity", fill: i < n ? SKY : FAINT, accentable: i < n, label: "Glass " + (i + 1) + (i < n ? ", done" : ", not yet") })));

// The week: a bar for each day, as full as the day was.
function week(ctx, n, h) {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], dow = new Date(ctx.now).getDay();
  return HStack({ spacing: 0 }, days.map((day, i) => {
    const got = i === dow ? n : i < dow ? (ctx.state.log[dayKey(ctx.now - (dow - i) * 86400000, ctx.timeZone)] ?? 0) : 0;
    return [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 6, width: 30 },
      ZStack({ align: "bottom", width: 18, height: h, clip: "capsule" }, Rectangle({ fill: FAINT }), Rectangle({ fill: SKY, height: h * Math.min(got, GOAL) / GOAL })),
      t(day[0], 13, i === dow ? "semibold" : "regular", { label: day + ", " + got + " of " + GOAL, color: i === dow ? INK : SOFT }))];
  }));
}

function summary(ctx) {
  const days = Object.values(ctx.state.log).filter(v => v >= GOAL).length;
  const older = Object.keys(ctx.state.log).some(day => day < dayKey(ctx.now, ctx.timeZone));
  return HStack({ spacing: 8 }, t(perDay(ctx), 15, "semibold", LEFT),
    second(days ? days + (days === 1 ? " full day" : " full days") : older ? "No full day yet" : "Day 1 of your log"));
}

function render(ctx) {
  const n = today(ctx), f = ctx.family, gap = Spacer({ minLength: 8 });
  const line = second(verdict(ctx, n) + " · " + nextBy(ctx, n), 15, LEFT);
  const head = s => t(s, 17, "semibold", { ...LEFT, padding: { bottom: 12 } });
  const top = (w, label = "Water glasses") => HStack({ align: "top", spacing: 8 }, value(label, n), buttons(n, true, { width: w, margin: { trailing: -4, top: -4 } }));
  let body;
  if (f === "small") body = [value("Water today", n, 28), gap, marks(n), gap, buttons(n)];
  else if (f === "medium") body = [top(140, "Water · " + verdict(ctx, n)), gap, drops(ctx, n, 28)];
  else if (f === "large") body = [top(156), gap, drops(ctx, n, 28, true), gap, line, gap, week(ctx, n, 72)];
  else if (f === "extraLarge") body = [top(156), gap, line, gap, head("Today's plan"),
    VStack({ spacing: 8 }, drops(ctx, n, 34, true, 0, 4), drops(ctx, n, 34, true, 4, 8)), gap,
    head("This week"), week(ctx, n, 88), gap, summary(ctx)];
  else body = [HStack({ align: "top", spacing: 32, ...FULL },
    VStack({ align: "leading", spacing: 0, ...FULL }, top(156), gap, drops(ctx, n, 34, true), gap, line),
    VStack({ align: "leading", spacing: 0, ...FULL }, head("This week"), week(ctx, n, 160), gap, summary(ctx)))];
  return ZStack({ ...root, design: "rounded" }, VStack({ align: "leading", spacing: 0, ...FULL }, body));
}

widget = {
  layout: 2,
  initialState: { log: {} }, refreshMinutes: 360,
  timeline(ctx) { const d = new Date(ctx.now); return Array.from({ length: 24 }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + i + 1)).filter(at => at.getHours() === 0 || at.getHours() >= 8).map(at => ({ at: at.getTime() + 1000, state: {} })); },
  actions: {
    add(ctx) { ctx.state.log[dayKey(ctx.now, ctx.timeZone)] = Math.min(99, today(ctx) + 1); },
    undo(ctx) { if (today(ctx) > 0) ctx.state.log[dayKey(ctx.now, ctx.timeZone)] = today(ctx) - 1; },
  },
  render,
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Gauge({ value: Math.min(today(ctx), GOAL), max: GOAL, valueLabel: String(today(ctx)), label: "Water", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" },
      HStack({ spacing: 4 }, Icon("drop", { font: 14, style: "fill" }), Text("Water", { font: 15, weight: "semibold" })),
      Text(today(ctx) + " of " + GOAL + " glasses", { font: 15, lineLimit: 1 }),
      Progress({ value: Math.min(today(ctx), GOAL), total: GOAL })),
    inline: ctx => Text("Water " + today(ctx) + " of " + GOAL + " glasses", { lineLimit: 1 }),
  },
  control: ctx => ({ title: "Add a glass", value: today(ctx) + " of " + GOAL, icon: "drop", action: "add" }),
};
