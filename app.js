import { STATUS, group, row, esc } from "./lib.js";

const $ = (id) => document.getElementById(id);
const board = $("board");
const LIMIT = 6;
let today, all = [], names = {};

const list = (jobs) => `<ul>${jobs.map((i) => row(i, today, names)).join("")}</ul>`;

function lane(key, label, jobs, none) {
  const extra = jobs.slice(LIMIT);
  return `<section class="lane ${key}-lane" id="${key}">
    <h2><b>${jobs.length}</b> ${label}</h2>
    ${jobs.length ? list(jobs.slice(0, LIMIT)) : `<p>${none}</p>`}
    ${extra.length ? `<details class="more"><summary>Show ${extra.length} more</summary>${list(extra)}</details>` : ""}
  </section>`;
}

const rest = (label, jobs) => jobs.length
  ? `<details class="rest"><summary>${label} (${jobs.length})</summary>${list(jobs)}</details>` : "";

function render() {
  const source = $("mode").value === "empty" ? [] : $("mode").value === "over"
    ? Array.from({ length: 5 }, (_, n) => all.map((i) => ({ ...i, id: n ? `${i.id}-${n + 1}` : i.id }))).flat()
    : all;
  const q = $("q").value.trim().toLowerCase();
  const client = $("client").value, person = $("person").value, status = $("status").value;
  const shown = source.filter((i) =>
    (!client || i.client === client) && (!person || i.owners.includes(person)) &&
    (!status || i.status === status) && `${i.title} ${i.id}`.toLowerCase().includes(q));

  const date = new Date(today + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  $("summary").textContent = `${date} · ${shown.length} of ${source.length} jobs`;

  if (!shown.length) {
    board.innerHTML = `<div class="blank"><h2>${source.length ? "No jobs match these filters" : "No work yet"}</h2>
      <p>${source.length ? "Clear a filter or change your search." : "New jobs will appear here once they are added."}</p></div>`;
    return;
  }
  const g = group(shown, today);
  board.innerHTML = `
    <nav class="jump" aria-label="Jump to">
      <a href="#late"><b class="late">${g.late.length}</b>Late</a><a href="#today"><b>${g.today.length}</b>Today</a><a href="#blocked"><b>${g.blocked.length}</b>Blocked</a>
    </nav>
    <div class="lanes">
      ${lane("late", "late", g.late, "Nothing is late.")}
      ${lane("today", "due today", g.today, "Nothing else is due today.")}
      ${lane("blocked", "blocked", g.blocked, "Nothing is blocked.")}
    </div>
    ${rest("Next 3 days", g.soon)}${rest("Later", g.later)}${rest("Done", g.done)}`;
}

const options = (id, label, pairs) => {
  $(id).innerHTML = `<option value="">${label}</option>` + pairs.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
};
const json = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status);
  return res.json();
};

$("theme").onclick = () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try { localStorage.theme = root.dataset.theme; } catch {}
};
try { if (localStorage.theme) document.documentElement.dataset.theme = localStorage.theme; } catch {}

try {
  const [work, ref] = await Promise.all([json("data/work-items.json"), json("data/people-and-clients.json")]);
  ({ today, items: all } = work);
  names = Object.fromEntries(ref.people.map((p) => [p.initials, p.name]));
  options("client", "All clients", ref.clients.map((c) => [c.name, c.name]));
  options("person", "Everyone", ref.people.map((p) => [p.initials, p.name]));
  options("status", "Any status", Object.entries(STATUS));
  for (const id of ["q", "client", "person", "status", "mode"]) $(id).addEventListener("input", render);
  render();
} catch {
  $("summary").textContent = "";
  board.innerHTML = `<div class="blank"><h2>Work could not be loaded</h2><p>Reload the page. If running locally, start a web server.</p></div>`;
}
