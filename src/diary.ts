export interface Entry {
  text: string;
  updated: number;
}

export const emptyEntry = (): Entry => ({ text: "", updated: 0 });
export const keyOf = (date: string) => `diary:${date}`;

export function todayStr(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function shiftDate(date: string, days: number): string {
  const [y, m, dd] = date.split("-").map(Number);
  return todayStr(new Date(y, m - 1, dd + days));
}

export async function loadEntry(date: string): Promise<Entry> {
  const raw = (await nt.storage.get(keyOf(date))) as Record<string, unknown> | undefined;
  if (!raw) return emptyEntry();
  if (typeof raw.text === "string") return { text: raw.text, updated: Number(raw.updated ?? 0) };
  // v1.0.0 的四字段格式，合并成一段
  const parts = [raw.done, raw.issues, raw.tomorrow, raw.notes].filter((x) => typeof x === "string" && x.trim());
  return { text: parts.join("\n\n"), updated: Number(raw.updated ?? 0) };
}

/** 只有自动填的日期天气行不算写了日记，不保存、不计连续天数。 */
export const hasContent = (e: Entry) => {
  const body = e.text.replace(/^\d{4}年\d{1,2}月\d{1,2}日 星期[日一二三四五六](?: .*)?\n?/, "");
  return !!body.trim();
};

export async function saveEntry(date: string, entry: Entry): Promise<void> {
  if (hasContent(entry)) {
    const value = { text: entry.text, updated: Date.now() };
    await nt.storage.set(keyOf(date), value);
    await nt.storage.set(`public:diary:${date}`, value);
    await nt.marks.set(date, { text: "日记", color: "primary" });
  } else {
    await nt.storage.remove(keyOf(date));
    await nt.storage.remove(`public:diary:${date}`);
    await nt.marks.set(date, null);
  }
}

export async function listDates(): Promise<string[]> {
  const keys = await nt.storage.keys();
  return keys.filter((k) => k.startsWith("diary:")).map((k) => k.slice(6)).sort().reverse();
}

export function toMarkdown(date: string, e: Entry): string {
  return `# ${date}\n\n${e.text.trim()}\n`;
}

export function streak(dates: string[]): number {
  const set = new Set(dates);
  let day = todayStr();
  if (!set.has(day)) day = shiftDate(day, -1);
  let n = 0;
  while (set.has(day)) { n++; day = shiftDate(day, -1); }
  return n;
}

/** 今天的天气，如「北京 阴 -6~1°C」；uapis.cn 按 IP 定位城市，不需要定位权限；拿不到返回空串。 */
export async function todayWeather(): Promise<string> {
  const cacheKey = `weather:${todayStr()}`;
  const cached = (await nt.storage.get(cacheKey)) as { text?: string } | undefined;
  if (cached?.text) return cached.text;
  try {
    const res = await fetch("https://uapis.cn/api/v1/misc/weather?forecast=true", { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return "";
    const data = await res.json();
    const city = typeof data?.city === "string" ? data.city : "";
    const name = typeof data?.weather === "string" ? data.weather : "";
    const hi = data?.temp_max, lo = data?.temp_min;
    const temp = hi != null && lo != null ? ` ${Math.round(lo)}~${Math.round(hi)}°C` : "";
    const text = [city, name].filter(Boolean).join(" ") + temp;
    if (text) await nt.storage.set(cacheKey, { text });
    return text;
  } catch {
    return "";
  }
}

export function headerLine(date: string, weather: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const week = "日一二三四五六"[new Date(y, m - 1, d).getDay()];
  return `${y}年${m}月${d}日 星期${week}${weather ? " " + weather : ""}`;
}
