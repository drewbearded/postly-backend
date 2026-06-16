const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");
const cron = require("node-cron");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ── Database Setup ─────────────────────────────────────────
const db = new sqlite3.Database("./postly.db", (err) => {
  if (err) return console.error("DB error:", err.message);
  console.log("✓ Connected to postly.db");
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS posts (
      id           INTEGER  PRIMARY KEY AUTOINCREMENT,
      content      TEXT     NOT NULL,
      platforms    TEXT     NOT NULL,        -- JSON array e.g. ["twitter","linkedin"]
      status       TEXT     DEFAULT 'draft', -- draft | scheduled | published | failed
      scheduled_at DATETIME,
      published_at DATETIME,
      created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS platform_accounts (
      id           TEXT PRIMARY KEY,         -- e.g. "twitter"
      name         TEXT NOT NULL,
      access_token TEXT,
      refresh_token TEXT,
      token_expiry  DATETIME,
      connected    INTEGER DEFAULT 0,        -- 0 | 1
      created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed default platform rows
  const platforms = ["twitter","instagram","linkedin","facebook","bluesky","youtube","threads","snapchat","whatsapp"];
  const names = { twitter:"X / Twitter", instagram:"Instagram", linkedin:"LinkedIn", facebook:"Facebook", bluesky:"BlueSky", youtube:"YouTube", threads:"Threads", snapchat:"Snapchat", whatsapp:"WhatsApp" };
  platforms.forEach((id) => {
    db.run("INSERT OR IGNORE INTO platform_accounts (id, name) VALUES (?, ?)", [id, names[id]]);
  });
});

// ── Helpers ────────────────────────────────────────────────
const parsePost = (row) => row ? { ...row, platforms: JSON.parse(row.platforms) } : null;

const getPost = (id, cb) =>
  db.get("SELECT * FROM posts WHERE id = ?", [id], (err, row) => cb(err, parsePost(row)));

// ── Post Routes ────────────────────────────────────────────
// GET /api/posts  ?status=scheduled  ?platform=twitter
app.get("/api/posts", (req, res) => {
  const { status, platform } = req.query;
  const conditions = [], params = [];
  if (status)   { conditions.push("status = ?");            params.push(status); }
  if (platform) { conditions.push("platforms LIKE ?");      params.push(`%"${platform}"%`); }
  const where = conditions.length ? " WHERE " + conditions.join(" AND ") : "";
  db.all(
    `SELECT * FROM posts${where} ORDER BY CASE WHEN scheduled_at IS NULL THEN 1 ELSE 0 END, scheduled_at ASC, created_at DESC`,
    params,
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows.map(parsePost));
    }
  );
});

// GET /api/posts/:id
app.get("/api/posts/:id", (req, res) => {
  getPost(req.params.id, (err, post) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!post) return res.status(404).json({ error: "Post not found" });
    res.json(post);
  });
});

// POST /api/posts  { content, platforms[], status?, scheduledAt? }
app.post("/api/posts", (req, res) => {
  const { content, platforms, status = "draft", scheduledAt } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: "content is required" });
  if (!platforms?.length) return res.status(400).json({ error: "at least one platform is required" });

  db.run(
    "INSERT INTO posts (content, platforms, status, scheduled_at) VALUES (?, ?, ?, ?)",
    [content, JSON.stringify(platforms), status, scheduledAt || null],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      getPost(this.lastID, (err, post) => res.status(201).json(post));
    }
  );
});

// PUT /api/posts/:id
app.put("/api/posts/:id", (req, res) => {
  const { content, platforms, status, scheduledAt } = req.body;
  db.run(
    "UPDATE posts SET content = ?, platforms = ?, status = ?, scheduled_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [content, JSON.stringify(platforms), status, scheduledAt || null, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (!this.changes) return res.status(404).json({ error: "Post not found" });
      getPost(req.params.id, (err, post) => res.json(post));
    }
  );
});

// DELETE /api/posts/:id
app.delete("/api/posts/:id", (req, res) => {
  db.run("DELETE FROM posts WHERE id = ?", [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (!this.changes) return res.status(404).json({ error: "Post not found" });
    res.json({ success: true, id: Number(req.params.id) });
  });
});

// POST /api/posts/:id/publish  — publish immediately
app.post("/api/posts/:id/publish", (req, res) => {
  db.run(
    "UPDATE posts SET status = 'published', published_at = CURRENT_TIMESTAMP WHERE id = ?",
    [req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (!this.changes) return res.status(404).json({ error: "Post not found" });
      // TODO: call platform APIs here (Twitter, LinkedIn, etc.)
      getPost(req.params.id, (err, post) => res.json(post));
    }
  );
});

// ── Platform Routes ────────────────────────────────────────
// GET /api/platforms
app.get("/api/platforms", (req, res) => {
  db.all("SELECT id, name, connected, token_expiry FROM platform_accounts", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// PUT /api/platforms/:id  — update connection status / token
app.put("/api/platforms/:id", (req, res) => {
  const { connected, access_token, refresh_token, token_expiry } = req.body;
  db.run(
    "UPDATE platform_accounts SET connected = ?, access_token = ?, refresh_token = ?, token_expiry = ? WHERE id = ?",
    [connected ? 1 : 0, access_token || null, refresh_token || null, token_expiry || null, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    }
  );
});

// ── Auto-Publish Cron ──────────────────────────────────────
// Every minute: find scheduled posts whose time has passed → mark published
cron.schedule("* * * * *", () => {
  const now = new Date().toISOString();
  db.run(
    "UPDATE posts SET status = 'published', published_at = ? WHERE status = 'scheduled' AND scheduled_at IS NOT NULL AND scheduled_at <= ?",
    [now, now],
    function (err) {
      if (err) return console.error("Cron error:", err.message);
      if (this.changes > 0) {
        console.log(`[cron] ✓ Auto-published ${this.changes} post(s) at ${now}`);
        // TODO: For each published post, call the relevant platform APIs
      }
    }
  );
});

// ── Start ──────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`\n🚀 Postly API running at http://localhost:${PORT}`);
  console.log(`   Endpoints: GET/POST /api/posts · PUT/DELETE /api/posts/:id`);
  console.log(`   Cron: auto-publishes scheduled posts every minute\n`);
});
