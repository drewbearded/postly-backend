import { useState } from "react";

// ── Platform Config ────────────────────────────────────────
const PLATFORMS = [
  { id: "twitter",   name: "X / Twitter", abbr: "X",   bg: "#000000", fg: "#fff", limit: 280,    connected: true  },
  { id: "instagram", name: "Instagram",   abbr: "IG",  bg: "#C13584", fg: "#fff", limit: 2200,   connected: true  },
  { id: "linkedin",  name: "LinkedIn",    abbr: "in",  bg: "#0A66C2", fg: "#fff", limit: 3000,   connected: true  },
  { id: "facebook",  name: "Facebook",    abbr: "f",   bg: "#1877F2", fg: "#fff", limit: 63206,  connected: true  },
  { id: "bluesky",   name: "BlueSky",     abbr: "Sky", bg: "#0085FF", fg: "#fff", limit: 300,    connected: false },
  { id: "youtube",   name: "YouTube",     abbr: "YT",  bg: "#FF0000", fg: "#fff", limit: 5000,   connected: false },
  { id: "threads",   name: "Threads",     abbr: "TH",  bg: "#1a1a1a", fg: "#fff", limit: 500,    connected: false },
  { id: "snapchat",  name: "Snapchat",    abbr: "SC",  bg: "#FFFC00", fg: "#000", limit: 250,    connected: false },
  { id: "whatsapp",  name: "WhatsApp",    abbr: "WA",  bg: "#25D366", fg: "#fff", limit: 65536,  connected: false },
];

const MOCK_POSTS = [
  { id: 1, content: "🚀 Excited to share our latest product update! We've been working hard on performance improvements and new features our community has been requesting. Check out the full release notes on our blog!", platforms: ["twitter", "linkedin", "bluesky"], status: "scheduled", scheduledAt: new Date(Date.now() + 3.5 * 3600000).toISOString() },
  { id: 2, content: "Behind the scenes: our design team spent 3 weeks obsessing over every pixel of this new UI. Here's what we learned about building tools people actually love to use every day.", platforms: ["instagram", "facebook"], status: "scheduled", scheduledAt: new Date(Date.now() + 26 * 3600000).toISOString() },
  { id: 3, content: "Hot take: The best social strategy isn't posting more — it's posting smarter. Quality always wins over quantity.", platforms: ["twitter", "linkedin"], status: "published", scheduledAt: new Date(Date.now() - 20 * 3600000).toISOString() },
  { id: 4, content: "New blog post is live! 'How we grew our audience 10x in 6 months without spending a dollar on ads.' Link in bio 👇", platforms: ["instagram", "facebook", "threads"], status: "published", scheduledAt: new Date(Date.now() - 44 * 3600000).toISOString() },
  { id: 5, content: "Rough idea: consistency in brand voice across all channels. Maybe turn this into a thread or a LinkedIn carousel...", platforms: ["twitter"], status: "draft", scheduledAt: null },
];

// ── Design Tokens ──────────────────────────────────────────
const t = {
  bg0: "#07070F", bg1: "#0C0C1A", bg2: "#131326", bg3: "#1C1C36",
  border: "#232340", borderHi: "#30306A",
  accent: "#6B5EF8", accentLo: "rgba(107,94,248,0.14)", accentHi: "#8B7EFF",
  txt: "#EEEEF8", txt2: "#9898BB", txt3: "#55557A",
  green: "#4ADE80", greenLo: "rgba(74,222,128,0.09)",
  yellow: "#F5A623", yellowLo: "rgba(245,166,35,0.09)",
  red: "#EF4444", redLo: "rgba(239,68,68,0.09)",
};

// ── Utilities ──────────────────────────────────────────────
const fmt = (iso) => {
  if (!iso) return null;
  const d = new Date(iso), now = new Date(), diff = d - now;
  if (Math.abs(diff) < 60000) return "Just now";
  if (diff > 0 && diff < 86400000) {
    const h = Math.floor(diff / 3600000), m = Math.floor((diff % 3600000) / 60000);
    return h > 0 ? `in ${h}h ${m}m` : `in ${m}m`;
  }
  if (diff < 0 && diff > -86400000) return `${Math.floor(-diff / 3600000)}h ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " · " + d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
};

const STATUS = {
  scheduled: { color: t.green,  bg: t.greenLo,  label: "Scheduled" },
  published:  { color: t.txt2,  bg: "rgba(152,152,187,0.09)", label: "Published" },
  draft:      { color: t.yellow, bg: t.yellowLo, label: "Draft" },
  failed:     { color: t.red,   bg: t.redLo,    label: "Failed" },
};

// ── Platform Avatar ────────────────────────────────────────
function PAvatar({ id, size = 24 }) {
  const p = PLATFORMS.find((x) => x.id === id);
  if (!p) return null;
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: p.bg, color: p.fg,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: Math.floor(size * 0.36), fontWeight: 800, lineHeight: 1,
      letterSpacing: "-0.03em",
    }}>{p.abbr}</div>
  );
}

// ── Character Counter Ring ─────────────────────────────────
function Ring({ len, limit, color }) {
  const r = 11, circ = 2 * Math.PI * r;
  const pct = Math.min(len / limit, 1);
  const over = len > limit;
  const stroke = over ? t.red : pct > 0.85 ? t.yellow : color;
  return (
    <div style={{ position: "relative", width: 30, height: 30, flexShrink: 0 }}>
      <svg width="30" height="30" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="15" cy="15" r={r} fill="none" stroke={t.border} strokeWidth="2.5" />
        <circle cx="15" cy="15" r={r} fill="none"
          stroke={stroke} strokeWidth="2.5" strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct)}
          style={{ transition: "stroke-dashoffset 0.18s ease, stroke 0.18s ease" }}
        />
      </svg>
      {over && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 7, color: t.red, fontWeight: 800 }}>
          -{len - limit}
        </div>
      )}
    </div>
  );
}

// ── Sidebar ────────────────────────────────────────────────
const NAV = [
  { id: "queue",     svg: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h10"/></svg>, label: "Queue" },
  { id: "compose",   svg: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M12 4v16m-8-8h16"/></svg>, label: "Compose" },
  { id: "calendar",  svg: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18"/></svg>, label: "Calendar" },
  { id: "analytics", svg: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M4 20V14m4 6V10m4 10V4m4 16v-6"/></svg>, label: "Analytics" },
];

function Sidebar({ view, setView }) {
  return (
    <aside style={{ width: 214, minHeight: "100vh", background: t.bg0, borderRight: `1px solid ${t.border}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
      {/* Logo */}
      <div style={{ padding: "18px 16px 16px", borderBottom: `1px solid ${t.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: `linear-gradient(135deg, ${t.accent}, #A06EF8)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path strokeLinecap="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
          </div>
          <span style={{ color: t.txt, fontWeight: 800, fontSize: 15.5, letterSpacing: "-0.03em" }}>Postly</span>
          <span style={{ marginLeft: "auto", fontSize: 10, color: t.accent, background: t.accentLo, padding: "2px 7px", borderRadius: 10, fontWeight: 700 }}>BETA</span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: "12px 10px", flex: 1 }}>
        {NAV.map(({ id, svg, label }) => {
          const active = view === id;
          return (
            <button key={id} onClick={() => setView(id)} style={{
              display: "flex", alignItems: "center", gap: 9, width: "100%",
              padding: "9px 10px", borderRadius: 7, border: "none", cursor: "pointer",
              background: active ? t.accentLo : "transparent",
              color: active ? t.accentHi : t.txt2,
              fontSize: 13.5, fontWeight: active ? 600 : 400,
              marginBottom: 1, textAlign: "left", transition: "all 0.12s",
            }}>
              <span style={{ opacity: active ? 1 : 0.55 }}>{svg}</span>
              {label}
            </button>
          );
        })}
      </nav>

      {/* Connected Platforms */}
      <div style={{ padding: "14px 16px", borderTop: `1px solid ${t.border}` }}>
        <div style={{ fontSize: 10, color: t.txt3, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>Connected</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
          {PLATFORMS.filter((p) => p.connected).map((p) => (
            <div key={p.id} title={p.name}><PAvatar id={p.id} size={26} /></div>
          ))}
        </div>
        <button style={{ marginTop: 10, width: "100%", padding: "7px 0", borderRadius: 6, background: "none", border: `1px dashed ${t.border}`, color: t.txt3, cursor: "pointer", fontSize: 12, transition: "color 0.12s, border-color 0.12s" }}>
          + Connect platform
        </button>
      </div>

      {/* User */}
      <div style={{ padding: "12px 16px", borderTop: `1px solid ${t.border}`, display: "flex", alignItems: "center", gap: 9 }}>
        <div style={{ width: 30, height: 30, borderRadius: "50%", background: `linear-gradient(135deg, ${t.accent}, #A06EF8)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: "#fff", fontWeight: 700, flexShrink: 0 }}>Y</div>
        <div>
          <div style={{ color: t.txt, fontSize: 12.5, fontWeight: 600 }}>Your Account</div>
          <div style={{ color: t.txt3, fontSize: 11 }}>Pro Plan</div>
        </div>
      </div>
    </aside>
  );
}

// ── Composer ───────────────────────────────────────────────
function Composer({ onSave, prefill, onCancel }) {
  const [text, setText] = useState(prefill?.content || "");
  const [sel, setSel] = useState(prefill?.platforms || []);
  const [date, setDate] = useState(prefill?.scheduledAt?.slice(0, 10) || "");
  const [time, setTime] = useState(prefill?.scheduledAt?.slice(11, 16) || "");
  const [mode, setMode] = useState("schedule");

  const toggle = (id) => {
    if (!PLATFORMS.find((x) => x.id === id)?.connected) return;
    setSel((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const submit = () => {
    if (!text.trim() || !sel.length) return;
    const status = mode === "draft" ? "draft" : mode === "now" ? "published" : "scheduled";
    const scheduledAt = mode === "schedule" && date && time ? `${date}T${time}:00` : mode === "now" ? new Date().toISOString() : null;
    onSave({ content: text, platforms: sel, status, scheduledAt });
  };

  const canSubmit = text.trim() && sel.length;

  return (
    <div style={{ padding: "26px 28px", maxWidth: 700 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
        <h2 style={{ color: t.txt, fontSize: 19, fontWeight: 800, margin: 0, letterSpacing: "-0.03em" }}>
          {prefill ? "Edit Post" : "New Post"}
        </h2>
        {onCancel && (
          <button onClick={onCancel} style={{ background: "none", border: "none", color: t.txt3, cursor: "pointer", fontSize: 20, lineHeight: 1 }}>✕</button>
        )}
      </div>

      {/* Platform picker */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 10, color: t.txt3, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>Publish to</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
          {PLATFORMS.map((p) => {
            const on = sel.includes(p.id);
            return (
              <button key={p.id} onClick={() => toggle(p.id)}
                title={p.connected ? p.name : `${p.name} — not connected`}
                style={{
                  display: "flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 20,
                  border: `1.5px solid ${on ? p.bg : t.border}`,
                  background: on ? `${p.bg}1A` : t.bg3,
                  cursor: p.connected ? "pointer" : "not-allowed",
                  opacity: p.connected ? 1 : 0.38, transition: "all 0.12s",
                }}>
                <PAvatar id={p.id} size={17} />
                <span style={{ color: t.txt, fontSize: 12.5, fontWeight: 500 }}>{p.name}</span>
                {!p.connected && <span style={{ color: t.txt3, fontSize: 10 }}>Connect</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Text area + counters */}
      <div style={{ borderRadius: 11, border: `1px solid ${t.border}`, background: t.bg2, overflow: "hidden", marginBottom: 14 }}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What do you want to share today?"
          style={{
            width: "100%", minHeight: 160, padding: "14px 16px", background: "transparent",
            border: "none", outline: "none", color: t.txt, fontSize: 14.5, lineHeight: 1.65,
            resize: "vertical", boxSizing: "border-box", fontFamily: "inherit",
          }}
        />
        {sel.length > 0 && (
          <div style={{ padding: "10px 14px", borderTop: `1px solid ${t.border}`, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
            {sel.map((id) => {
              const p = PLATFORMS.find((x) => x.id === id);
              const over = text.length > p.limit;
              return (
                <div key={id} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <Ring len={text.length} limit={p.limit} color={p.bg} />
                  <span style={{ fontSize: 11, color: over ? t.red : t.txt3, fontWeight: over ? 600 : 400 }}>
                    {over ? `-${text.length - p.limit}` : `${p.limit - text.length}`}
                    <span style={{ marginLeft: 4, opacity: 0.6 }}>{p.name.split("/")[0].trim()}</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mode tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 14, background: t.bg2, padding: 4, borderRadius: 9, width: "fit-content" }}>
        {[["schedule", "Schedule"], ["now", "Post Now"], ["draft", "Draft"]].map(([m, label]) => (
          <button key={m} onClick={() => setMode(m)} style={{
            padding: "7px 14px", borderRadius: 7, border: "none", cursor: "pointer",
            background: mode === m ? t.accent : "transparent",
            color: mode === m ? "#fff" : t.txt2,
            fontSize: 13, fontWeight: mode === m ? 600 : 400, transition: "all 0.12s",
          }}>{label}</button>
        ))}
      </div>

      {/* Schedule date/time */}
      {mode === "schedule" && (
        <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
            style={{ flex: 1, padding: "9px 12px", borderRadius: 7, background: t.bg2, border: `1px solid ${t.border}`, color: t.txt, fontSize: 13, outline: "none" }} />
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)}
            style={{ flex: 1, padding: "9px 12px", borderRadius: 7, background: t.bg2, border: `1px solid ${t.border}`, color: t.txt, fontSize: 13, outline: "none" }} />
        </div>
      )}

      {/* CTA */}
      <button onClick={submit} disabled={!canSubmit} style={{
        width: "100%", padding: "13px", borderRadius: 10, border: "none",
        cursor: canSubmit ? "pointer" : "not-allowed",
        background: canSubmit ? `linear-gradient(135deg, ${t.accent} 0%, #A06EF8 100%)` : t.bg3,
        color: canSubmit ? "#fff" : t.txt3,
        fontSize: 14.5, fontWeight: 700, letterSpacing: "-0.01em", transition: "opacity 0.12s",
      }}>
        {mode === "schedule" ? "Add to Queue" : mode === "now" ? "Publish Now" : "Save as Draft"}
      </button>
    </div>
  );
}

// ── Post Card ──────────────────────────────────────────────
function PostCard({ post, onDelete, onPublish, onEdit }) {
  const [exp, setExp] = useState(false);
  const long = post.content.length > 135;
  const s = STATUS[post.status] || STATUS.draft;

  return (
    <div style={{ background: t.bg2, borderRadius: 11, border: `1px solid ${t.border}`, padding: "14px 16px" }}>
      <div style={{ display: "flex", gap: 12 }}>
        {/* Platform stack */}
        <div style={{ display: "flex", flexDirection: "column", gap: 5, paddingTop: 1, flexShrink: 0 }}>
          {post.platforms.map((id) => <PAvatar key={id} id={id} size={22} />)}
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: "0 0 8px", color: "#CCCCE0", fontSize: 13.5, lineHeight: 1.62, wordBreak: "break-word" }}>
            {long && !exp ? post.content.slice(0, 135) + "…" : post.content}
            {long && (
              <button onClick={() => setExp(!exp)} style={{ background: "none", border: "none", color: t.accent, cursor: "pointer", fontSize: 12, padding: "0 0 0 4px" }}>
                {exp ? "less" : "more"}
              </button>
            )}
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ padding: "2px 9px", borderRadius: 20, fontSize: 11, fontWeight: 700, color: s.color, background: s.bg }}>{s.label}</span>
            {post.scheduledAt && (
              <span style={{ fontSize: 11.5, color: t.txt3 }}>
                {post.status === "published" ? "✓ " : "🕐 "}{fmt(post.scheduledAt)}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 5, alignSelf: "flex-start", flexShrink: 0 }}>
          {post.status !== "published" && (
            <>
              <button onClick={() => onEdit(post)} style={{ padding: "5px 10px", borderRadius: 6, background: t.bg3, border: `1px solid ${t.border}`, color: t.txt2, cursor: "pointer", fontSize: 12 }}>Edit</button>
              {post.status === "scheduled" && (
                <button onClick={() => onPublish(post.id)} style={{ padding: "5px 10px", borderRadius: 6, background: t.greenLo, border: "1px solid rgba(74,222,128,0.25)", color: t.green, cursor: "pointer", fontSize: 12 }}>↑ Publish</button>
              )}
            </>
          )}
          <button onClick={() => onDelete(post.id)} style={{ padding: "5px 9px", borderRadius: 6, background: t.bg3, border: `1px solid ${t.border}`, color: t.red, cursor: "pointer", fontSize: 12 }}>✕</button>
        </div>
      </div>
    </div>
  );
}

// ── Queue View ─────────────────────────────────────────────
function Queue({ posts, onDelete, onPublish, onEdit, setView }) {
  const [tab, setTab] = useState("all");
  const tabs = ["all", "scheduled", "published", "draft"];
  const cnt = Object.fromEntries(tabs.map((t) => [t, t === "all" ? posts.length : posts.filter((p) => p.status === t).length]));
  const sorted = [...(tab === "all" ? posts : posts.filter((p) => p.status === tab))].sort((a, b) => {
    if (!a.scheduledAt) return 1;
    if (!b.scheduledAt) return -1;
    return new Date(a.scheduledAt) - new Date(b.scheduledAt);
  });

  return (
    <div style={{ padding: "24px 28px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
        <div>
          <h2 style={{ color: t.txt, fontSize: 19, fontWeight: 800, margin: "0 0 2px", letterSpacing: "-0.03em" }}>Queue</h2>
          <p style={{ color: t.txt3, fontSize: 12.5, margin: 0 }}>{cnt.scheduled} scheduled · {cnt.published} published · {cnt.draft} drafts</p>
        </div>
        <button onClick={() => setView("compose")} style={{ padding: "10px 18px", borderRadius: 8, background: `linear-gradient(135deg, ${t.accent} 0%, #A06EF8 100%)`, color: "#fff", border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: 700 }}>
          + New Post
        </button>
      </div>

      {/* Filter tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
        {tabs.map((tab_) => (
          <button key={tab_} onClick={() => setTab(tab_)} style={{
            padding: "6px 13px", borderRadius: 20, border: `1px solid ${tab === tab_ ? t.accent : "transparent"}`,
            background: tab === tab_ ? t.accentLo : t.bg2,
            color: tab === tab_ ? t.accentHi : t.txt2,
            cursor: "pointer", fontSize: 12.5, fontWeight: 500, transition: "all 0.12s",
          }}>
            {tab_.charAt(0).toUpperCase() + tab_.slice(1)}
            <span style={{ marginLeft: 6, opacity: 0.6, fontSize: 11 }}>{cnt[tab_]}</span>
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <div style={{ textAlign: "center", padding: "56px 0", color: t.txt2 }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>📭</div>
          <div style={{ fontSize: 15, color: t.txt, marginBottom: 6, fontWeight: 600 }}>Nothing here yet</div>
          <div style={{ fontSize: 13, marginBottom: 18 }}>Schedule your first post to fill the queue.</div>
          <button onClick={() => setView("compose")} style={{ padding: "9px 20px", borderRadius: 8, background: t.accent, color: "#fff", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Create a post</button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {sorted.map((p) => <PostCard key={p.id} post={p} onDelete={onDelete} onPublish={onPublish} onEdit={onEdit} />)}
        </div>
      )}
    </div>
  );
}

// ── Analytics View ─────────────────────────────────────────
function Analytics({ posts }) {
  const published = posts.filter((p) => p.status === "published").length;
  const scheduled = posts.filter((p) => p.status === "scheduled").length;
  const pCounts = {};
  posts.forEach((p) => p.platforms.forEach((id) => { pCounts[id] = (pCounts[id] || 0) + 1; }));
  const maxC = Math.max(...Object.values(pCounts), 1);

  return (
    <div style={{ padding: "24px 28px" }}>
      <h2 style={{ color: t.txt, fontSize: 19, fontWeight: 800, margin: "0 0 22px", letterSpacing: "-0.03em" }}>Analytics</h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 20 }}>
        {[
          { label: "Total Posts", value: posts.length, color: t.accentHi },
          { label: "Published",   value: published,    color: t.green },
          { label: "Scheduled",   value: scheduled,    color: t.yellow },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ background: t.bg2, borderRadius: 11, border: `1px solid ${t.border}`, padding: "18px 20px" }}>
            <div style={{ fontSize: 10, color: t.txt3, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>{label}</div>
            <div style={{ fontSize: 40, fontWeight: 800, color, letterSpacing: "-0.04em", lineHeight: 1 }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={{ background: t.bg2, borderRadius: 11, border: `1px solid ${t.border}`, padding: "18px 20px", marginBottom: 16 }}>
        <div style={{ fontSize: 10, color: t.txt3, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 18 }}>Posts by Platform</div>
        {Object.entries(pCounts).sort((a, b) => b[1] - a[1]).map(([id, count]) => {
          const p = PLATFORMS.find((x) => x.id === id);
          return (
            <div key={id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 13 }}>
              <PAvatar id={id} size={22} />
              <span style={{ color: t.txt, fontSize: 13, minWidth: 88 }}>{p.name.split("/")[0].trim()}</span>
              <div style={{ flex: 1, height: 5, background: t.bg3, borderRadius: 3, overflow: "hidden" }}>
                <div style={{ width: `${(count / maxC) * 100}%`, height: "100%", background: p.bg, borderRadius: 3, transition: "width 0.5s ease" }} />
              </div>
              <span style={{ color: t.txt3, fontSize: 12, minWidth: 16, textAlign: "right" }}>{count}</span>
            </div>
          );
        })}
        {Object.keys(pCounts).length === 0 && <div style={{ color: t.txt3, fontSize: 13 }}>No posts yet — create some!</div>}
      </div>

      {/* Engagement teaser */}
      <div style={{ background: t.bg2, borderRadius: 11, border: `1px dashed ${t.border}`, padding: "28px", textAlign: "center" }}>
        <div style={{ fontSize: 28, marginBottom: 10 }}>📊</div>
        <div style={{ color: t.txt, fontWeight: 600, fontSize: 14, marginBottom: 6 }}>Engagement metrics coming soon</div>
        <div style={{ color: t.txt3, fontSize: 13 }}>Connect your platform accounts to track likes, reach, clicks, and more.</div>
      </div>
    </div>
  );
}

// ── Calendar View ──────────────────────────────────────────
function CalendarView({ posts }) {
  const [cur, setCur] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const today = new Date();
  const daysInMonth = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
  const firstDay = cur.getDay();
  const byDay = {};
  posts.filter((p) => p.scheduledAt).forEach((p) => {
    const d = new Date(p.scheduledAt);
    if (d.getMonth() === cur.getMonth() && d.getFullYear() === cur.getFullYear()) {
      (byDay[d.getDate()] = byDay[d.getDate()] || []).push(p);
    }
  });

  return (
    <div style={{ padding: "24px 28px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ color: t.txt, fontSize: 19, fontWeight: 800, margin: 0, letterSpacing: "-0.03em" }}>
          {cur.toLocaleString("default", { month: "long", year: "numeric" })}
        </h2>
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() - 1, 1))} style={{ padding: "7px 12px", borderRadius: 7, background: t.bg2, border: `1px solid ${t.border}`, color: t.txt, cursor: "pointer" }}>←</button>
          <button onClick={() => setCur(new Date(cur.getFullYear(), cur.getMonth() + 1, 1))} style={{ padding: "7px 12px", borderRadius: 7, background: t.bg2, border: `1px solid ${t.border}`, color: t.txt, cursor: "pointer" }}>→</button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, marginBottom: 4 }}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} style={{ textAlign: "center", fontSize: 11, color: t.txt3, fontWeight: 700, padding: "4px 0" }}>{d}</div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3 }}>
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`e${i}`} style={{ minHeight: 78, background: t.bg0, borderRadius: 7 }} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dayPosts = byDay[day] || [];
          const isToday = today.getDate() === day && today.getMonth() === cur.getMonth() && today.getFullYear() === cur.getFullYear();
          return (
            <div key={day} style={{
              minHeight: 78, background: t.bg2, borderRadius: 7, padding: "7px 8px",
              border: `1px solid ${isToday ? t.accent : t.border}`,
            }}>
              <div style={{ fontSize: 12, color: isToday ? t.accentHi : t.txt3, fontWeight: isToday ? 800 : 400, marginBottom: 5 }}>{day}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                {dayPosts.slice(0, 6).map((post, idx) => {
                  const p = PLATFORMS.find((x) => x.id === post.platforms[0]);
                  return <div key={idx} title={post.platforms.join(", ")} style={{ width: 8, height: 8, borderRadius: "50%", background: p?.bg || "#666" }} />;
                })}
                {dayPosts.length > 6 && <span style={{ fontSize: 9, color: t.txt3 }}>+{dayPosts.length - 6}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Root App ───────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState("queue");
  const [posts, setPosts] = useState(MOCK_POSTS);
  const [editing, setEditing] = useState(null);

  const save = (data) => {
    if (editing) {
      setPosts((prev) => prev.map((p) => (p.id === editing.id ? { ...data, id: editing.id } : p)));
    } else {
      setPosts((prev) => [...prev, { ...data, id: Date.now() }]);
    }
    setEditing(null);
    setView("queue");
  };

  const del = (id) => setPosts((prev) => prev.filter((p) => p.id !== id));
  const publish = (id) => setPosts((prev) => prev.map((p) => p.id === id ? { ...p, status: "published", scheduledAt: new Date().toISOString() } : p));
  const edit = (post) => { setEditing(post); setView("compose"); };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: t.bg1, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif' }}>
      <Sidebar view={view} setView={(v) => { setEditing(null); setView(v); }} />
      <main style={{ flex: 1, overflowY: "auto", maxHeight: "100vh" }}>
        {view === "queue"     && <Queue posts={posts} onDelete={del} onPublish={publish} onEdit={edit} setView={setView} />}
        {view === "compose"   && <Composer onSave={save} prefill={editing} onCancel={() => { setEditing(null); setView("queue"); }} />}
        {view === "calendar"  && <CalendarView posts={posts} />}
        {view === "analytics" && <Analytics posts={posts} />}
      </main>
    </div>
  );
}
