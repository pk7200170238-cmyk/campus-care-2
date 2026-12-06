function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

async function markHandled(type, id) {
  await fetch("/api/admin/handled", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, id })
  });
  load();
}

function card(lines, meta, type, row) {
  const c = el("div", null, "card" + (row.handled ? " done" : ""));
  lines.forEach(l => c.appendChild(el("div", l)));
  c.appendChild(el("div", meta, "meta"));
  if (!row.handled) {
    const b = el("button", "Mark handled");
    b.addEventListener("click", () => markHandled(type, row.id));
    c.appendChild(b);
  }
  return c;
}

async function load() {
  const res = await fetch("/api/admin/data");
  const data = await res.json();
  const a = document.getElementById("appts");
  const c = document.getElementById("concerns");
  a.textContent = ""; c.textContent = "";
  if (!data.appointments.length) a.appendChild(el("p", "No requests yet.", "meta"));
  if (!data.concerns.length) c.appendChild(el("p", "No concerns yet.", "meta"));
  data.appointments.forEach(r => a.appendChild(card(
    [r.name + " (" + r.register_no + ") – " + r.phone,
     r.service + " on " + r.preferred_date,
     r.message || ""],
    "Received " + r.created_at + " UTC", "appointment", r)));
  data.concerns.forEach(r => c.appendChild(card(
    [r.description,
     r.location ? "Where/when: " + r.location : "",
     r.contact ? "Contact: " + r.contact : "Anonymous"],
    "Received " + r.created_at + " UTC", "concern", r)));
}
load();
