import { listDates, loadEntry, saveEntry, todayStr } from "./diary";

const validDate = (d: unknown): string => {
  const s = typeof d === "string" && d ? d : todayStr();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error("date 要写成 YYYY-MM-DD");
  return s;
};

nt.actions.handle("write_diary", async (args) => {
  const a = args as { date?: string; text?: string };
  const date = validDate(a.date);
  const entry = await loadEntry(date);
  if (typeof a.text === "string") entry.text = a.text;
  await saveEntry(date, entry);
  return { date, entry: { ...entry } };
});

nt.actions.handle("read_diary", async (args) => {
  const date = validDate((args as { date?: string }).date);
  const entry = await loadEntry(date);
  return { date, entry: entry.updated ? { ...entry } : null };
});

nt.actions.handle("list_diary", async (args) => {
  const limit = Math.min(Math.max(Number((args as { limit?: number }).limit ?? 30), 1), 200);
  return { dates: (await listDates()).slice(0, limit) };
});
