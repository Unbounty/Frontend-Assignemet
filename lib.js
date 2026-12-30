export const STATUS = { todo: "To do", in_progress: "In progress", client_review: "Client review", blocked: "Blocked", done: "Done" };
const RANK = { urgent: 0, high: 1, normal: 2, low: 3 };
const day = (iso) => Date.parse(iso + "T00:00:00Z") / 864e5;
const fmt = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function group(items, today) {
  const sorted = [...items].sort((a, b) => RANK[a.priority] - RANK[b.priority] || a.due.localeCompare(b.due));
  const open = sorted.filter((i) => i.status !== "done");
  const gap = (i) => day(i.due) - day(today);
  return {
    late: open.filter((i) => gap(i) < 0),
    today: open.filter((i) => gap(i) === 0),
    blocked: open.filter((i) => i.status === "blocked"),
    soon: open.filter((i) => i.status !== "blocked" && gap(i) > 0 && gap(i) <= 3),
    later: open.filter((i) => i.status !== "blocked" && gap(i) > 3),
    done: sorted.filter((i) => i.status === "done"),
  };
}

export function row(i, today, names) {
  const n = day(i.due) - day(today);
  const done = i.status === "done";
  const when = done ? fmt(i.due) : n < 0 ? `${-n}d late` : n === 0 ? "Today" : fmt(i.due);
  const hot = i.priority === "urgent" || i.priority === "high";
  return `<li><details class="job">
    <summary>
      <span class="title">${esc(i.title)}</span>
      <span class="when ${!done && n < 0 ? "late" : ""}">${when}</span>
      <span class="meta">${hot ? `<b class="${i.priority}">${esc(i.priority)}</b> ` : ""}<span class="tag ${i.status}">${STATUS[i.status]}</span> ${i.owners.map((o) => esc((names[o] || o).split(" ")[0])).join(", ")}</span>
    </summary>
    <dl>
      <dt>Client</dt><dd>${esc(i.client)} / ${esc(i.brand)}</dd>
      <dt>Type</dt><dd>${esc(i.type)}</dd>
      <dt>Owners</dt><dd>${i.owners.map((o) => esc(names[o] || o)).join(", ")}</dd>
      <dt>Priority</dt><dd>${esc(i.priority)}</dd>
      <dt>Due</dt><dd>${fmt(i.due)}</dd>
      <dt>ID</dt><dd>${esc(i.id)}</dd>
    </dl>
  </details></li>`;
}
