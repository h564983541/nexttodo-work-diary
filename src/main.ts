import "./style.css";
import { type Entry, emptyEntry, hasContent, headerLine, listDates, loadEntry, saveEntry, shiftDate, streak, todayStr, todayWeather } from "./diary";

const zh = () => nt.context.language === "zh";
const t = (a: string, b: string) => (zh() ? a : b);

let date = todayStr();
let entry: Entry = emptyEntry();
let saveTimer = 0;
let dates: string[] = [];
// 显示的这一篇有没有未保存的改动。没改过就绝不保存：
// 否则电脑上开着旧页面切日期，会把手机刚同步过来的内容盖掉。
let dirty = false;
let shownText = "";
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
    </div>
    <textarea id="text" rows="12"></textarea>
    <div class="actions"><nt-button id="fillDone" variant="tonal"></nt-button></div>
  </nt-card>
  <nt-card id="historyCard" label="${t("历史", "History")}"><div id="history"></div></nt-card>`;

const area = app.querySelector<HTMLTextAreaElement>("#text")!;
area.placeholder = t("今天干了什么…", "What did you do today…");
area.addEventListener("input", () => {
  entry.text = area.value;
  dirty = entry.text !== shownText;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void flush(), 800);
});

async function flush() {
  clearTimeout(saveTimer);
  if (!dirty) return;
  const day = date, snapshot = { ...entry };
  await saveEntry(day, snapshot);
  if (date === day && entry.text === snapshot.text) {
    shownText = snapshot.text;
    dirty = false;
  }
  dates = await listDates();
  drawStats();
  drawHistory();
}

async function open(day: string) {
  const token = ++openToken;
  clearTimeout(saveTimer);
  if (dirty) await flush();
  if (token !== openToken) return;
  date = day;
  entry = await loadEntry(date);
  if (token !== openToken) return;
  const freshToday = date === todayStr() && !entry.text.trim();
  if (freshToday) entry.text = headerLine(date, "") + "\n";
  shownText = entry.text;
  dirty = false;
  area.value = entry.text;
  const label = await nt.format.date(date);
  if (token !== openToken) return;
  app.querySelector("#dateBtn")!.textContent = label;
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
    dirty = entry.text !== shownText;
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
    // 其他设备写了正在显示的这一篇：没未保存改动时重新读出来显示，
    // 免得页面上留着旧内容。正在写（dirty）时不动，免得冲掉输入。
    if (dirty) return;
    const day = date, before = entry.text;
    const fresh = await loadEntry(day);
    if (dirty || date !== day || entry.text !== before) return;
    // 存储里这一篇是空的、页面上也只有自动填的日期天气行（还没写正文）：
    // 直接返回不重写，免得把刚填上的天气冲掉。插件自己存天气缓存
    // 也会触发 data 事件，正好会走进这里。
    if (!fresh.text.trim() && !hasContent(entry)) return;
    let text = fresh.text;
    if (day === todayStr() && !text.trim()) text = headerLine(day, "") + "\n";
    if (text === entry.text) return;
    openToken++; // 取消还没回来的天气填充，免得它往同步过来的内容上加行
    entry = { ...fresh, text };
    shownText = text;
    dirty = false;
    area.value = text;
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
