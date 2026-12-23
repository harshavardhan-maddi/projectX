# ProjectX

> **Discover Innovations. Explore Ideas. Connect with Creators.**
> Built by [Sakith Harvan Technologies](https://sakith-harvan-technologies.vercel.app)

ProjectX is a centralised campus innovation discovery platform where engineering and university students publish their innovations, showcase technical skills, receive appreciation, and connect with other creators across institutions.

---

## 🎨 Visual Identity & Brand System

- **Primary Colors**:
  - **Deep Soil Brown**: `#5C4033` (Brand Foundation)
  - **Warm Earth Brown**: `#8B6B4F` (Secondary)
  - **Light Sand**: `#E9DDC9` (Neutral Border & Subtle Accents)
  - **Soft Cream**: `#F7F3EB` (Page Background)
  - **Sky Blue**: `#87CEEB` (Accent & Highlights)
  - **Deep Sky Blue**: `#4A9FC4` (Active Elements)
  - **Dark Text**: `#282522` (High-legibility typography)
- **Signature Style**: Custom SVG & CSS animated LEGO components representing ideas built "block-by-block" from dorm rooms to scalable ventures.
- **Typography**: Inter / Plus Jakarta Sans.

---

## 🧱 LEGO-Inspired Visual System

1. **Login Animation**: An interactive LEGO student character at a laptop with small LEGO blocks assembling into a modern innovation workspace.
2. **Signup Animation**: A creative multi-tier innovation tower assembling block by block as the student places the crown brick.
3. **Forgot Password Animation**: A missing keystone block being located and smoothly returned into the architectural wall.
4. **Success Animation**: Assembled bricks locking in with celebratory campus confetti.
5. **Empty States & Error Screens**:
   - `No Projects`: Incomplete LEGO scaffolding ("Your innovation journey starts here.")
   - `No Search Results`: Minifigure searching through dispersed blocks with a magnifying glass ("No innovations found. Try another search.")
   - `Network Error`: Minifigure attempting to connect two separated blocks via wire.
   - `404 Error`: Broken LEGO pathway with missing bridge piece ("Oops! This innovation path does not exist.")
   - `No Recommendations`: Clean blueprint drafting board.
   - `Empty Notifications`: Peaceful minifigure beside campus postbox.
   - `Empty Dashboard`: Drafting workbench with initial foundation bricks.

---

## 👥 User Roles & Access Control

A fresh deployment contains **no innovations and no users** except the platform administrator.

Every innovator, college login and department login can delete their own account from their dashboard's settings, after re-entering their password. An innovator's innovations, stars, comments, chats and connections go with it; a college or department login's college and department stay, so a new login can be created. The admin account cannot be deleted.

### 1. Platform Administrator (login ID `ProjectXSA`)
- Signs in with the login ID `ProjectXSA` and the password set in `ADMIN_PASSWORD` when the database was seeded.
- **Colleges & Departments** tab: creates each college together with its **college login** (login ID + password), and each department of a college together with its **department login**.
- Resets any account's password (there is no email-based reset), suspends / reactivates accounts.
- Moderates innovations (feature, edit, remove), manages categories, handles reports, reads the audit log.

- **Advertisements** tab: creates ads (picture banner, text, picture + text, or video) for the bottom of the Explore page and/or dashboards, with a click-through link (a page of this site or an https:// address), optional start/end dates, pause/resume and click counts. Ads rotate one at a time and blink for 2 seconds when they appear.

- **Chats** tab: reads every chat on the platform (read-only). Each chat opened is recorded in the activity log.

- **Sarva** (the *Ask Sarva* button on the projects page): an assistant (rule-based, no AI service, free to run) that does admin work from short commands like *suspend Ravi Kumar* or *change login of JNTU CSE to JNTUCSE2*, such as changing a person's sign-in email or login ID, renaming, suspending or deleting accounts, and updating or deleting innovations. Every change is shown first and runs only after the admin presses **Confirm**; it is written to the activity log. Sarva cannot change passwords, the admin account, or colleges and departments.

### 2. College login
- Created by the admin. Signs in with its login ID.
- **College Dashboard** (`/institution`): every innovator and innovation from that college, filterable by department.
- **Chats** tab: reads (never writes) chats that involve an innovator of its college. Each chat opened is recorded in the activity log.
- **Departments** tab: adds departments of its own college, each with its **department login** (login ID + password), and deletes departments that have no registered innovators. It cannot touch other colleges.

### 3. Department login
- Created by the admin or by its college login. Signs in with its login ID.
- Read-only **Department Dashboard** (`/institution`): innovators and innovations from that department only.
- **Chats** tab: reads chats that involve an innovator of that department.

### 4. Innovator (registered student)
- Registers at `/signup`, choosing a **college from the admin's list** and then a **department of that college**. Registration is not possible until at least one college has a department.
- Signs in with their email. Publishes innovations, stars, saves, sends private recommendations, reports content.
- **My Circle** (`/circle`): opens on *Chats*, with a menu on the left (a narrow icon menu on phones) for Chats, Feed, Connections, Requests and Find innovators. Innovators send, accept and decline connection requests with other innovators (Connect button on their profile, or *Find innovators*, which lists their own college first). The circle's feed shows innovations published by their connections.
- Sends any published innovation to connections they choose (search, tick, *Select all*, optional note); it arrives in each one's chat. Also shares to WhatsApp, Telegram, X, LinkedIn, Facebook, email, the phone's share sheet, or by copying the link.
- **Chats** (`/chat`, inside My Circle): chats one-to-one with connected innovators. The keyboard stays open after sending, until they close it. New messages, connection requests, acceptances, notifications and badges appear within seconds without a page refresh. The chat tells innovators that their college, department and the admin can read it.
- Deletes their own messages (tap one, then *Delete for everyone*) or a whole chat (bin icon in the chat header). Either is erased for both innovators and from the college, department and admin chat view; open chats update within seconds.
- **Device notifications**: after a tap on *Turn on* (a prompt, or the switch on the Notifications page), new messages, connection requests and acceptances, stars and comments appear on the innovator's phone or computer even when ProjectX is closed; tapping one opens the chat or page. Free (browsers deliver them) and nothing to configure: the server makes its keys once and keeps them in the database. Android and computers work in the browser; on iPhone (iOS 16.4+) ProjectX has to be added to the Home Screen first. Signing out stops that device's notifications.
- **Sarva** (the *Ask Sarva* button on the projects page) greets them by name and answers questions about published innovations and innovators' public profiles (search by words, category or college, most starred, latest, details, innovators, how-to). It is rule-based, with no AI service, so it costs nothing to run. It never reveals emails, phone numbers, roll numbers, chats, drafts or admin information, and it cannot change anything.
- Anyone signed in can comment on a published innovation; a comment can be deleted by its author, the innovation's creator or an admin. Creators are notified of new comments.

### Visitor
- Browses the public catalogue; opening a project requires signing in.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Framer Motion.
- **Backend API**: Node.js + Express (`server/`), sessions in an httpOnly cookie, bcrypt password hashes.
- **Database**: MySQL 8 / MariaDB 10.4+ (`server/db/schema.sql`).

---

## 🚀 Running Locally

Requires Node.js 18.18+ and a MySQL 8 / MariaDB 10.4+ database.

```bash
npm install
cp .env.example .env        # fill in DB_*, JWT_SECRET, ADMIN_PASSWORD; set NODE_ENV=development locally
npm run db:setup            # creates the tables, the ProjectXSA admin and the default categories
npm run dev:all             # API on :3000, site on Vite's port
```

`npm run db:reset` **drops every ProjectX table** and starts again from an empty database.

## 🌐 Deploying (Hostinger or any Node host)

1. **Database**: create an empty MySQL database and a user with all privileges on it (hPanel → Databases → MySQL Databases).
2. **Environment variables** in the host panel:
   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `JWT_SECRET` | 32+ random characters |
   | `DB_HOST` | `localhost` on Hostinger |
   | `DB_PORT` | `3306` |
   | `DB_NAME`, `DB_USER`, `DB_PASSWORD` | from step 1 |
   | `ADMIN_PASSWORD` | the `ProjectXSA` admin password (8+ characters) |
3. **Build command** `npm run build`, **entry file** `server.js` (or `server-dist/server/index.js`).
4. Deploy. On startup the server **creates the tables and the `ProjectXSA` admin automatically**. No phpMyAdmin import is needed.
5. Open `https://your-domain/api/health`:
   - `"status": "online"` means everything is ready. Sign in as `ProjectXSA`, change the password, add colleges and departments.
   - Otherwise `problems` says exactly what to fix (missing variable, wrong DB host/user/password/name, old tables, no admin). The sign-in form shows the same message. Fix it in the panel and restart.

To change the login ID or password of an admin that already exists, set the new `ADMIN_LOGIN_ID` and `ADMIN_PASSWORD`, add `RESET_ADMIN_CREDENTIALS=yes`, restart once, then remove `RESET_ADMIN_CREDENTIALS`. While it is set, every restart overwrites the admin password.

If the database has tables from an older ProjectX version, `problems` will say so: empty the database in phpMyAdmin, or set `RESET_OLD_TABLES=yes`, restart once, then remove it.

Manual alternative: `npm run db:seed-sql` writes `server/db/seed.sql`; import `server/db/schema.sql` then `seed.sql` in phpMyAdmin.

### Production safeguards
- Passwords stored as bcrypt hashes; sessions in an httpOnly, `Secure`, `SameSite=Lax` cookie.
- Failed sign-ins are rate-limited per IP (10 per 15 minutes); successful ones are not counted, so a shared campus network isn't locked out.
- Security headers (HSTS, X-Frame-Options, nosniff, Referrer-Policy) on every response.
- Graceful shutdown on `SIGTERM` so restarts don't cut off requests.
- Configuration or database problems never crash the app; they are reported on `/px-api/health` (also `/api/health`, except on Hostinger's `hostingersite.com` addresses, whose edge answers `/api/*` itself) and in the sign-in form, and the database connection is retried every 30 seconds.

---

## 📜 Footer Credit

**Built by [Sakith Harvan Technologies](https://sakith-harvan-technologies.vercel.app)**
