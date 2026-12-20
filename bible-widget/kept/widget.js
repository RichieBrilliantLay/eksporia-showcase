// Daily verse: one short King James verse a day, with its reference. Next shows another one.
const VERSES = [
  ["Psalm 23:1", "The LORD is my shepherd; I shall not want."],
  ["Philippians 4:13", "I can do all things through Christ which strengtheneth me."],
  ["Psalm 119:105", "Thy word is a lamp unto my feet, and a light unto my path."],
  ["Matthew 5:5", "Blessed are the meek: for they shall inherit the earth."],
  ["1 John 4:19", "We love him, because he first loved us."],
  ["Psalm 46:1", "God is our refuge and strength, a very present help in trouble."],
  ["Hebrews 13:8", "Jesus Christ the same yesterday, and to day, and for ever."],
  ["Psalm 56:3", "What time I am afraid, I will trust in thee."],
  ["Luke 1:37", "For with God nothing shall be impossible."],
  ["1 Corinthians 16:14", "Let all your things be done with charity."],
  ["Galatians 6:2", "Bear ye one another's burdens, and so fulfil the law of Christ."],
  ["Matthew 5:4", "Blessed are they that mourn: for they shall be comforted."],
  ["John 8:32", "And ye shall know the truth, and the truth shall make you free."],
  ["Philippians 4:4", "Rejoice in the Lord alway: and again I say, Rejoice."],
  ["Romans 12:21", "Be not overcome of evil, but overcome evil with good."],
  ["1 Peter 5:7", "Casting all your care upon him; for he careth for you."],
  ["Proverbs 3:6", "In all thy ways acknowledge him, and he shall direct thy paths."],
  ["Psalm 121:2", "My help cometh from the LORD, which made heaven and earth."],
  ["Matthew 5:8", "Blessed are the pure in heart: for they shall see God."],
  ["1 John 4:8", "He that loveth not knoweth not God; for God is love."],
  ["Psalm 147:3", "He healeth the broken in heart, and bindeth up their wounds."],
  ["Matthew 5:7", "Blessed are the merciful: for they shall obtain mercy."],
  ["Psalm 100:1", "Make a joyful noise unto the LORD, all ye lands."],
  ["1 Thessalonians 5:17", "Pray without ceasing."],
  ["John 10:30", "I and my Father are one."],
  ["1 Thessalonians 5:16", "Rejoice evermore."],
];
const SHORT = { "1 Corinthians": "1 Cor", "1 Thessalonians": "1 Thess", Philippians: "Phil", Proverbs: "Prov", Galatians: "Gal", Hebrews: "Heb", Matthew: "Matt" };
const brief = ref => ref.replace(/^(.*) (\d+:\d+)$/, (_, book, at) => (SHORT[book] || book) + " " + at);
const N = VERSES.length;

// from start.js, as they are
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const P = (light, dark) => ({ light, dark });
const ACCENT = P("#8A5A12", "#E3B35C");
const { t, second, main, round, tile, pair, root } = system({ accent: ACCENT, well: P("#F6EEDF", "#2C2620") });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity" };

const pick = (ctx, ahead = 0) => VERSES[(((dayOf(ctx.now, ctx.timeZone) + ahead + ctx.state.skip) % N) + N) % N];
const words = (v, font, lines, o = {}) => t(v[1], font, font >= 20 ? "semibold" : "regular", { lineLimit: lines, ...LEFT, ...o });
const head = (ctx, v) => HStack({ spacing: 12, ...LEFT }, tile("book-open"), pair("Verse of the day", sayDay(dayOf(ctx.now, ctx.timeZone), ctx.locale)));
const reference = (v, font) => t(v[0], font, "semibold", { color: ACCENT, accentable: true, ...LEFT });
const nextDays = ctx => VStack({ align: "leading", spacing: 16, ...LEFT }, [1, 2].map(k => {
  const v = pick(ctx, k);
  return VStack({ align: "leading", spacing: 8, ...LEFT }, second(sayDay(dayOf(ctx.now, ctx.timeZone) + k, ctx.locale) + " \u00B7 " + v[0], 15), words(v, 15, 2));
}));
const bigFont = v => (v[1].length <= 56 ? 28 : 20);

widget = {
  layout: 2,
  initialState: { skip: 0 }, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: { next(ctx) { ctx.state.skip = (ctx.state.skip + 1) % N; } },
  leftOut: { small: ["next"] },
  render(ctx) {
    const f = ctx.family, v = pick(ctx), col = { ...root, align: "leading", spacing: 0, design: "default" }, gap = n => Spacer({ minLength: n });
    if (f === "small") return VStack(col, words(v, 13, 6, { lineGap: 1 }), gap(4), t(brief(v[0]), 13, "semibold", { color: ACCENT, accentable: true, ...LEFT }));
    if (f === "medium") return HStack({ ...col, align: "top", spacing: 12 },
      VStack({ spacing: 0, width: 58, maxHeight: "infinity" }, Icon("book-open", { font: 48, style: "duotone", color: P("#1A1A1A", "#EFEFEF"), fill: ACCENT, label: "Bible" }), Spacer({ minLength: 8 }),
        VStack({ margin: { bottom: -4 } }, round("arrow-right", "Next verse", "next"))),
      VStack({ align: "leading", spacing: 0, ...FULL }, t(brief(v[0]), 28, "bold", { color: ACCENT, accentable: true, ...LEFT }),
        second(sayDay(dayOf(ctx.now, ctx.timeZone), ctx.locale), 15, { padding: { top: 2 } }), gap(8), words(v, 15, 3, { lineGap: 1 })));
    const button = VStack({ margin: { horizontal: -4, bottom: -4 } }, main("Next verse", "next", undefined, WIDE));
    const today = (o = {}) => VStack({ align: "leading", spacing: 0, ...o }, head(ctx, v), gap(16), words(v, bigFont(v), 6), gap(8), reference(v, 17));
    if (f === "large") return VStack(col, today({ ...FULL }), gap(16), button);
    if (f === "extraLarge") return VStack(col, today({ ...LEFT }), gap(24), t("Next days", 17, "semibold", LEFT), gap(12), nextDays(ctx), gap(16), button);
    return HStack({ ...col, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 0, ...FULL }, today({ ...FULL }), gap(16), button),
      VStack({ align: "leading", spacing: 0, ...FULL }, t("Next days", 17, "semibold", LEFT), gap(12), nextDays(ctx), Spacer({ minLength: 0 })));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => VStack({ spacing: 2 }, Icon("book-open", { font: 17, label: "Bible verse" }), Text(pick(ctx)[0].replace(/^.* (\d+:\d+)$/, "$1"), { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.6 })),
    rectangular: ctx => VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(brief(pick(ctx)[0]), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text(pick(ctx)[1], { font: 15, lineLimit: 2, minScale: 0.6 })),
    inline: ctx => Text(brief(pick(ctx)[0]), { lineLimit: 1, minScale: 0.6 }),
  },
};
