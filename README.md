# Vault — Digital Time Capsule

A no-login SaaS-style digital time capsule. Anyone can seal a message behind
a future date and a password. There are no user accounts — a message's
**Capsule ID + password** *is* its authentication.

## Stack

- **Backend:** Node.js, Express.js, MongoDB (Mongoose), bcrypt, nanoid, multer, express-rate-limit
- **Frontend:** EJS, vanilla CSS (custom glassmorphism/dark theme), vanilla JS (Fetch API, no page reloads)
- No React, no Bootstrap, no Tailwind.

## Core flow

1. **Create** — user writes a title + message, picks an unlock date, and sets
   a password. The server hashes the password with bcrypt and generates a
   unique Capsule ID (e.g. `TC-7K9X2M4QRT`). The ID is shown once — it is
   never emailed or stored anywhere retrievable, so the user must save it.
2. **Store** — the capsule is saved in MongoDB. The plaintext password is
   never stored.
3. **Unlock** — to read the message, the user submits the Capsule ID and
   password on `/open`. The server checks the capsule exists, its unlock
   date has passed, and the password matches the stored hash — only then is
   the message returned.

## Features

- **Themes** — pick a preset (Letter, Birthday, Milestone, Team) when creating a capsule.
- **Attachments** — attach one image, audio, or video file (up to 20MB) to a capsule.
- **Voice recording** — record a voice message directly in the browser (MediaRecorder API) instead of uploading a file.
- **Multi-message collections** — bundle several messages into a single capsule, all unlocked together with one ID/password.
- **QR code + shareable link** — every created capsule gets a QR code and a `/open/:id` link that pre-fills the Capsule ID on the unlock page.
- **Embeddable countdown widget** — `/embed/:id` is a public, password-free countdown page meant to be dropped in an `<iframe>`; a ready-made snippet is shown on the success screen.
- **Homepage capsule checker** — paste any Capsule ID on the homepage to see if it's locked or ready, with no password required.
- **Delete by password** — capsule owners can permanently delete a capsule (and its attachment) from the `/open` page by switching to "Delete instead" and confirming with the password.
- **Reply flow** — after reading a capsule, "Reply with your own capsule" jumps to `/create` with a prefilled title.
- **Rate limiting** — `express-rate-limit` caps capsule creation and unlock/delete attempts per IP, on top of the existing per-capsule 5-attempt lockout.
- **Admin dashboard** — `/admin`, gated by a shared `ADMIN_PASSWORD`, shows aggregate counts (total, locked, unlocked, opened, with attachments) and upcoming unlock dates. It never exposes message content or password hashes.

## Setup

```bash
cd timecapsule
npm install
cp .env.example .env
# edit .env — set MONGO_URI and (optionally) ADMIN_PASSWORD
npm start
```

Visit `http://localhost:3000`.

Requires a running MongoDB instance (local `mongod`, or a connection string
to MongoDB Atlas in `.env`).

## Project structure

```
timecapsule/
├── server.js
├── config/db.js
├── models/Capsule.js              # includes theme, entries[], attachment
├── controllers/
│   ├── capsuleController.js       # create/status/open/delete
│   └── adminController.js         # aggregate stats
├── routes/
│   ├── pageRoutes.js              # /, /create, /open, /open/:id, /embed/:id, /admin
│   └── capsuleRoutes.js           # /api/capsules... + /api/admin/stats
├── utils/
│   ├── generateId.js
│   └── upload.js                  # multer config (image/audio/video, 20MB cap)
├── views/
│   ├── partials/
│   ├── index.ejs                  # includes live capsule checker
│   ├── create.ejs                 # themes, entries, attachment/recording, QR
│   ├── open.ejs                   # prefillable ID, unlock/delete toggle
│   ├── embed.ejs                  # public countdown widget
│   ├── admin.ejs
│   └── 404.ejs
└── public/
    ├── css/style.css
    ├── uploads/capsules/          # uploaded attachments (gitignored)
    └── js/ (main.js, create.js, open.js, home-checker.js, embed.js, admin.js)
```

## API

| Method | Route                        | Description                                       |
|--------|-------------------------------|-----------------------------------------------------|
| POST   | `/api/capsules`               | Create a capsule (multipart/form-data, supports `attachment` file + `entries` JSON) |
| GET    | `/api/capsules/:id/status`    | Check if a capsule exists / is locked (no auth)     |
| POST   | `/api/capsules/:id/open`      | Attempt unlock with `{ password }`, rate-limited    |
| DELETE | `/api/capsules/:id`           | Permanently delete with `{ password }`, rate-limited |
| POST   | `/api/admin/stats`            | Aggregate stats with `{ adminPassword }`            |

## Security notes

- Passwords are hashed with **bcrypt** (12 salt rounds) — plaintext is never stored.
- Failed unlock/delete attempts are tracked per-capsule (5-attempt lockout) and per-IP (`express-rate-limit`).
- File uploads are restricted to a MIME-type allowlist (image/audio/video) and capped at 20MB.
- The admin dashboard only returns counts and non-sensitive metadata (capsule ID, title, unlock date) — never message content, entries, attachments, or password hashes.
- Because there's no account recovery, the app treats the Capsule ID + password pair as the sole secret — lose either, and the capsule is unrecoverable by design.
