const path = require("path");
const crypto = require("crypto");
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const fs = require("fs");

const PORT = process.env.PORT || 3000;
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_PASSWORD) {
  console.warn("WARNING: ADMIN_PASSWORD is not set. The admin page is disabled until you set it.");
}

// ---------- Simple JSON file storage (no database needed) ----------
const DATA_FILE = path.join(__dirname, "data.json");
let state = { seq: { a: 0, c: 0 }, appointments: [], concerns: [] };
try { state = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); } catch (e) { /* first run */ }
function save() {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
const now = () => new Date().toISOString().replace("T", " ").slice(0, 19);
const newest = (a, b) => (a.handled - b.handled) || (b.id - a.id);

const app = express();
app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["https://fonts.gstatic.com"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"],
      imgSrc: ["'self'", "data:"]
    }
  }
}));
app.use(express.json({ limit: "20kb" }));

const formLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });

const clean = (v, max) => String(v ?? "").trim().slice(0, max);

app.post("/api/appointments", formLimiter, (req, res) => {
  const name = clean(req.body.name, 100);
  const register_no = clean(req.body.register_no, 20);
  const phone = clean(req.body.phone, 15);
  const service = clean(req.body.service, 30);
  const preferred_date = clean(req.body.preferred_date, 10);
  const message = clean(req.body.message, 1000);

  if (!name || !register_no || !phone || !service || !preferred_date)
    return res.status(400).json({ error: "Fill in all required fields." });
  if (!/^[0-9+\s-]{7,15}$/.test(phone))
    return res.status(400).json({ error: "Enter a valid phone number." });
  if (!["Health clinic", "Counselling"].includes(service))
    return res.status(400).json({ error: "Choose a valid service." });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferred_date))
    return res.status(400).json({ error: "Choose a valid date." });

  state.appointments.push({ id: ++state.seq.a, name, register_no, phone, service, preferred_date, message, handled: 0, created_at: now() });
  save();
  res.status(201).json({ ok: true });
});

app.post("/api/concerns", formLimiter, (req, res) => {
  const description = clean(req.body.description, 2000);
  const location = clean(req.body.location, 200);
  const anonymous = req.body.anonymous !== false;
  // Contact details are stored only when the student chose NOT to stay anonymous.
  const contact = anonymous ? null : clean(req.body.contact, 100) || null;
  if (!description) return res.status(400).json({ error: "Describe what is happening." });

  state.concerns.push({ id: ++state.seq.c, description, location, contact, handled: 0, created_at: now() });
  save();
  res.status(201).json({ ok: true });
});

// ---------- Admin (HTTP Basic auth) ----------
function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) return res.status(503).send("Admin disabled: set ADMIN_PASSWORD.");
  const header = req.headers.authorization || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    const [user, ...rest] = Buffer.from(encoded, "base64").toString().split(":");
    if (safeEqual(user, ADMIN_USER) && safeEqual(rest.join(":"), ADMIN_PASSWORD)) return next();
  }
  res.set("WWW-Authenticate", 'Basic realm="Campus Care Admin"').status(401).send("Login required");
}
const adminLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });

app.get("/admin", adminLimiter, requireAdmin, (req, res) =>
  res.sendFile(path.join(__dirname, "private", "admin.html")));

app.get("/admin.js", adminLimiter, requireAdmin, (req, res) =>
  res.sendFile(path.join(__dirname, "private", "admin.js")));

app.get("/api/admin/data", adminLimiter, requireAdmin, (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({
    appointments: [...state.appointments].sort(newest),
    concerns: [...state.concerns].sort(newest)
  });
});

app.post("/api/admin/handled", adminLimiter, requireAdmin, (req, res) => {
  const list = req.body.type === "concern" ? state.concerns : state.appointments;
  const id = Number(req.body.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Bad id" });
  const row = list.find(r => r.id === id);
  if (row) { row.handled = 1; save(); }
  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => console.log(`Campus Care running at http://localhost:${PORT}`));
