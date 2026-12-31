export function dateValue(s) {
  const m = s.match(/^(?:(\d{4})-(\d{2})-(\d{2})|(\d{2})-(\d{2})-(\d{4}))$/);
  if (!m) return null;
  const [y, mo, d] = m[1] ? [+m[1], +m[2], +m[3]] : [+m[6], +m[5], +m[4]];
  const v = new Date(Date.UTC(y, mo - 1, d));
  return v.getUTCFullYear() === y && v.getUTCMonth() === mo - 1 && v.getUTCDate() === d ? v.toISOString().slice(0, 10) : null;
}
export function numeric(s, locale = "en") {
  s = String(s).trim().replace(/[\u00a0\u202f ]/g, "").replace(/%$/, "").replace(/^−/, "-");
  if (!s) return null;
  const re = locale === "da" ? /^[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?(?:e[+-]?\d+)?$/i : /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:e[+-]?\d+)?$/i;
  if (!re.test(s)) return null;
  const n = Number(locale === "da" ? s.replaceAll(".", "").replace(",", ".") : s.replaceAll(",", ""));
  return Number.isFinite(n) ? n : null;
}
