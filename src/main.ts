import "./style.css";
import { type Entry, emptyEntry, hasContent, headerLine, listDates, loadEntry, saveEntry, shiftDate, streak, todayStr, todayWeather } from "./diary";

const zh = () => nt.context.language === "zh";
const t = (a: string, b: string) => (zh() ? a : b);

let date = todayStr();
let entry: Entry = emptyEntry();
let saveTimer = 0;
let dates: string[] = [];
let openToken = 0;

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML = `
  <div class="statsRow">
    <div class="stat"><div class="num" id="statStreak">0</div><div class="cap">${t("连续记录（天）", "Day streak")}</div></div>
    <div class="stat"><div class="num" id="statMonth">0</div><div class="cap">${t("本月（篇）", "This month")}</div></div>
    <div class="stat"><div class="num" id="statTotal">0</div><div class="cap">${t("累计（篇）", "Total")}</div></div>
  </div>
  <nt-card>
    <div class="bar">
      <nt-button id="prev" variant="text">‹</nt-button>
      <button id="dateBtn" class="date"></button>
      <nt-button id="next" variant="text">›</nt-button>
      <span class="spacer"></span>
      <span id="saved" class="saved"></span>
      <nt-button id="todayBtn" variant="tonal"></nt-button>
    </div>
    <textarea id="text" rows="12"></textarea>
    <div class="actions"><nt-button id="fillDone" variant="tonal"></nt-button></div>
  </nt-card>
  <nt-card id="historyCard" label="${t("历史", "History")}"><div id="history"></div></nt-card>`;

const area = app.querySelector<HTMLTextAreaElement>("#text")!;
area.placeholder = t("今天干了什么…", "What did you do today…");
area.addEventListener("input", () => {
  entry.text = area.value;
  app.querySelector("#saved")!.textContent = t("保存中…", "Saving…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void flush(), 800);
});

async function flush() {
  clearTimeout(saveTimer);
  const day = date, snapshot = { ...entry };
  await saveEntry(day, snapshot);
  dates = await listDates();
  if (day === date) app.querySelector("#saved")!.textContent = hasContent(snapshot) ? t("已保存", "Saved") : "";
  drawStats();
  drawHistory();
}

async function open(day: string) {
  const token = ++openToken;
  clearTimeout(saveTimer);
  if (day !== date) await saveEntry(date, entry);
  if (token !== openToken) return;
  date = day;
  entry = await loadEntry(date);
  if (token !== openToken) return;
  const freshToday = date === todayStr() && !entry.text.trim();
  if (freshToday) entry.text = headerLine(date, "") + "\n";
  area.value = entry.text;
  const label = await nt.format.date(date);
  if (token !== openToken) return;
  app.querySelector("#dateBtn")!.textContent = date === todayStr() ? `${label} · ${t("今天", "Today")}` : label;
  app.querySelector("#saved")!.textContent = "";
  drawHistory();
  // 天气慢慢查，不挡着写：先填日期，用户立刻能写；天气到了只补开头那一行。
  if (freshToday) void fillWeather(day, token);
}

async function fillWeather(day: string, token: number) {
  const weather = await todayWeather();
  if (!weather || token !== openToken || date !== day) return;
  const plain = headerLine(day, "");
  const lines = entry.text.split("\n");
  let delta: number;
  if (lines[0] === plain) {
    lines[0] = headerLine(day, weather);
    delta = lines[0].length - plain.length;
  } else if (lines[0].startsWith(plain + " ")) {
    return; // 开头那行已经有天气（或用户自己改过），不动它
  } else {
    lines.unshift(headerLine(day, weather));
    delta = lines[0].length + 1;
  }
  const start = area.selectionStart, end = area.selectionEnd;
  entry.text = lines.join("\n");
  area.value = entry.text;
  // 光标在开头行之后就跟着往后挪，正在写的位置不跳
  if (start > plain.length) area.setSelectionRange(start + delta, end + delta);
  if (hasContent(entry)) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void flush(), 800);
  }
}

function drawStats() {
  const month = todayStr().slice(0, 7);
  app.querySelector("#statStreak")!.textContent = String(streak(dates));
  app.querySelector("#statMonth")!.textContent = String(dates.filter((d) => d.startsWith(month)).length);
  app.querySelector("#statTotal")!.textContent = String(dates.length);
}

function drawHistory() {
  const list = app.querySelector("#history")!;
  if (!dates.length) {
    list.innerHTML = "";
    const empty = document.createElement("nt-empty");
    empty.setAttribute("icon", "book");
    empty.textContent = t("还没有日记，从今天开始写吧", "No entries yet — start with today");
    list.append(empty);
    return;
  }
  list.replaceChildren(...dates.slice(0, 60).map((d) => {
    const row = document.createElement("nt-row");
    row.setAttribute("clickable", "");
    row.setAttribute("chevron", "");
    row.textContent = d === todayStr() ? `${d} · ${t("今天", "Today")}` : d;
    row.addEventListener("click", () => void open(d));
    return row;
  }));
}

app.querySelector("#prev")!.addEventListener("click", () => void open(shiftDate(date, -1)));
app.querySelector("#next")!.addEventListener("click", () => void open(shiftDate(date, 1)));
const todayBtn = app.querySelector("#todayBtn")!;
todayBtn.textContent = t("今天", "Today");
todayBtn.addEventListener("click", () => void open(todayStr()));
app.querySelector("#dateBtn")!.addEventListener("click", async () => {
  const picked = await nt.ui.pickDate();
  if (picked) void open(picked);
});

const fillBtn = app.querySelector("#fillDone")!;
fillBtn.textContent = t("填入今天完成的事项", "Insert today's completed tasks");
fillBtn.addEventListener("click", async () => {
  const { tasks, completions } = await nt.data();
  const byId = new Map(tasks.map((x) => [x.id, x.title]));
  const titles = new Set<string>();
  for (const c of completions) if (!c.deleted && c.done === date && byId.has(c.task_id)) titles.add(byId.get(c.task_id)!);
  for (const task of tasks) {
    if (task.done_at && !task.dropped && todayStr(new Date(task.done_at)) === date) titles.add(task.title);
  }
  if (!titles.size) {
    await nt.ui.toast(t("这一天没有完成的事项", "No completed tasks that day"));
    return;
  }
  const lines = [...titles].map((x) => `- ${x}`).join("\n");
  entry.text = entry.text.trim() ? `${entry.text.replace(/\n*$/, "\n")}${lines}` : lines;
  area.value = entry.text;
  area.dispatchEvent(new Event("input"));
  await nt.ui.toast(t(`已填入 ${titles.size} 项`, `Inserted ${titles.size} tasks`));
});

nt.on("data", () => {
  void (async () => {
    dates = await listDates();
    drawStats();
    drawHistory();
  })();
});

void (async () => {
  dates = await listDates();
  for (const d of dates) {
    if (!(await nt.storage.get(`public:diary:${d}`))) {
      const e = await loadEntry(d);
      if (e.text.trim()) await nt.storage.set(`public:diary:${d}`, { text: e.text, updated: e.updated });
    }
  }
  drawStats();
  await open(todayStr());
})();
