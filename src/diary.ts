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

const WEATHER: Record<number, string> = {
  0: "晴", 1: "晴间多云", 2: "多云", 3: "阴", 45: "雾", 48: "雾凇",
  51: "毛毛雨", 53: "毛毛雨", 55: "毛毛雨", 56: "冻雨", 57: "冻雨",
  61: "小雨", 63: "中雨", 65: "大雨", 66: "冻雨", 67: "冻雨",
  71: "小雪", 73: "中雪", 75: "大雪", 77: "雪粒",
  80: "阵雨", 81: "阵雨", 82: "暴雨", 85: "阵雪", 86: "阵雪",
  95: "雷阵雨", 96: "雷阵雨伴冰雹", 99: "雷阵雨伴冰雹",
};

/** 今天的天气，如「晴 2~9°C」；拿不到（没定位/没网）返回空串。 */
export async function todayWeather(): Promise<string> {
  try {
    const loc = await Promise.race([
      nt.device.location(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 4000)),
    ]);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return "";
    const data = await res.json();
    const code = data?.daily?.weather_code?.[0];
    const hi = data?.daily?.temperature_2m_max?.[0];
    const lo = data?.daily?.temperature_2m_min?.[0];
    const name = WEATHER[code] ?? "";
    if (!name || hi == null || lo == null) return name;
    return `${name} ${Math.round(lo)}~${Math.round(hi)}°C`;
  } catch {
    return "";
  }
}

export function headerLine(date: string, weather: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const week = "日一二三四五六"[new Date(y, m - 1, d).getDay()];
  return `${y}年${m}月${d}日 星期${week}${weather ? " " + weather : ""}`;
}
