const primary = "https://api.frankfurter.dev/v2/rate/USD/CNY";
const backup = "https://open.er-api.com/v6/latest/USD";
const cacheKey = "renalmate:usd-cny:v1";
const day = 86400000;

// A dated first-visit fallback, subject to the same expiry as a cached response.
// https://api.frankfurter.dev/v2/rate/USD/CNY, retrieved 2026-12-15 UTC.
const snapshot = {
  base: "USD",
  quote: "CNY",
  rate: 6.6883,
  date: "2026-12-15",
};

export function chinaDate(now = Date.now()) {
  return new Date(Number(now) + 8 * 3600000).toISOString().slice(0, 10);
}

export function usableRate(fx, now = Date.now()) {
  if (
    fx?.base !== "USD" ||
    fx.quote !== "CNY" ||
    !Number.isFinite(fx.rate) ||
    fx.rate <= 0 ||
    fx.rate > 100 ||
    typeof fx.date !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(fx.date)
  )
    return false;
  const stamp = Date.parse(fx.date);
  if (
    !Number.isFinite(stamp) ||
    new Date(stamp).toISOString().slice(0, 10) !== fx.date
  )
    return false;
  const age = Date.parse(chinaDate(now)) - stamp;
  return age >= 0 && age <= 7 * day;
}

export function fxSource(fx) {
  return fx?.source === "er"
    ? { name: "ExchangeRate-API", url: "https://www.exchangerate-api.com" }
    : { name: "Frankfurter", url: "https://frankfurter.dev/" };
}

const money = new Intl.NumberFormat("zh-CN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: true,
});

// Both providers quote to at most six decimal places. Divide before rounding
// to fen so neither rounded USD per unit nor rounded CNY per case leaks in.
export function yuan(cents, fx, divisor = 1) {
  if (
    !Number.isSafeInteger(cents) ||
    cents < 0 ||
    !Number.isSafeInteger(divisor) ||
    divisor <= 0 ||
    !Number.isFinite(fx?.rate) ||
    fx.rate <= 0
  )
    return "";
  const micros = Math.round(fx.rate * 1e6);
  const fen = Math.round((cents * micros) / (divisor * 1e6));
  return "¥" + money.format(fen / 100);
}

function newer(a, b) {
  return b && (!a || b.date >= a.date) ? b : a;
}

export function localRate() {
  const seed = usableRate(snapshot) ? snapshot : null;
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey));
    return usableRate(saved) ? newer(seed, saved) : seed;
  } catch {
    return seed;
  }
}

async function fetchRate(url, signal) {
  const request = new AbortController();
  const abort = () => request.abort();
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 5000);
  try {
    const response = await fetch(url, {
      signal: request.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (url === backup) {
      if (
        data.result !== "success" ||
        !Number.isInteger(data.time_last_update_unix)
      )
        return null;
      const date = new Date(data.time_last_update_unix * 1000)
        .toISOString()
        .slice(0, 10);
      const fx = {
        base: data.base_code,
        quote: "CNY",
        rate: data.rates?.CNY,
        date,
        source: "er",
      };
      return usableRate(fx) ? fx : null;
    }
    const { base, quote, rate, date } = data;
    return usableRate(data) ? { base, quote, rate, date } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}

export async function refreshRate(signal, previous) {
  const saved = newer(localRate(), usableRate(previous) ? previous : null);
  let live = await fetchRate(primary, signal);
  // A new Beijing day can begin before the provider's UTC date rolls over.
  if (!signal.aborted && (!live || live.date < chinaDate(Date.now() - day))) {
    const second = await fetchRate(backup, signal);
    if (second && (!live || second.date > live.date)) live = second;
  }
  if (signal.aborted) return null;
  const fx = newer(saved, live);
  if (!live || fx !== live) return { fx, status: "saved" };
  try {
    localStorage.setItem(cacheKey, JSON.stringify(fx));
  } catch {
    // Browsers may disable storage. The current session can still use the rate.
  }
  return { fx, status: "ready" };
}
