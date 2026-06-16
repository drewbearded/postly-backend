# Postly Backend

Node.js + Express + SQLite REST API with a built-in cron scheduler.

---

## Quick Start

```bash
npm install
npm run dev       # development (nodemon)
npm start         # production
```

API runs at `http://localhost:3001` by default. Set `PORT` env var to change.

---

## API Reference

### Posts

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/posts` | List all posts. Filter: `?status=scheduled` `?platform=twitter` |
| GET | `/api/posts/:id` | Get a single post |
| POST | `/api/posts` | Create post |
| PUT | `/api/posts/:id` | Update post |
| DELETE | `/api/posts/:id` | Delete post |
| POST | `/api/posts/:id/publish` | Publish immediately |

**Create / Update body:**
```json
{
  "content": "Your post text here",
  "platforms": ["twitter", "linkedin"],
  "status": "scheduled",
  "scheduledAt": "2026-07-01T09:00:00"
}
```

**Status values:** `draft` | `scheduled` | `published` | `failed`

### Platforms

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/platforms` | List all platform accounts |
| PUT | `/api/platforms/:id` | Update platform (store OAuth tokens) |

**Supported platform IDs:**
`twitter` `instagram` `linkedin` `facebook` `bluesky` `youtube` `threads` `snapchat` `whatsapp`

---

## Auto-Publishing

A cron job fires **every minute** and publishes any post where:
- `status = 'scheduled'`
- `scheduled_at <= now`

To actually send posts to social platforms, add your platform API clients inside the cron handler in `server.js` (look for the `TODO` comment).

---

## Adding Real Platform Publishing

Each platform needs its own OAuth flow and API client:

| Platform | Library |
|----------|---------|
| Twitter/X | `twitter-api-v2` |
| LinkedIn | `linkedin-lite` or raw REST |
| Instagram | `instagram-graph-api` (Meta) |
| Facebook | `fb` or Meta Graph API |
| BlueSky | `@atproto/api` |
| YouTube | `googleapis` |
| Threads | Meta Threads API |

---

## Database

SQLite file: `postly.db` (auto-created on first run, in the same directory as `server.js`).

Tables: `posts`, `platform_accounts`
