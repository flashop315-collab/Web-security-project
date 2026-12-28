# Web Security & Reliability Scanner — Project Plan (`PLAN.md`)

> **Project Level:** Diploma Capstone / Major Project  
> **Stack:** Next.js (App Router, JavaScript) · Tailwind CSS · API Route Handlers · Neon Postgres · ApexCharts · Vercel  
> **Core Principle:** **Passive checks only.** This tool inspects publicly visible website settings (like a browser does). It never attacks, exploits, or tries to break into any server.

---

## 1. Project Overview

### Purpose
Website owners, students, and developers often do not know if their website is set up safely or responding quickly. Command-line tools (`curl`, `openssl`, `dig`, `nmap`) are hard for beginners to read.

This web app lets anyone enter a public domain name (for example, `example.com`) and get an easy-to-read **Security & Reliability Report** containing:
- **Overall Safety Score (0–100)** and Letter Grade (`A+` to `F`)
- **SSL/TLS Certificate Status** (HTTPS active, expiry date, issuer, days remaining)
- **HTTP Security Headers Check** (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy)
- **DNS Configuration Check** (A/AAAA IP records, MX mail records, NS nameservers, TXT records like SPF/DMARC)
- **Server Response Time & Uptime Check** (HTTP status code, redirect chain, latency in ms)
- **Interactive Charts (ApexCharts)** showing score gauge, passed vs. failed checks, and scan history trends
- **Actionable Fix Tips** written in plain English

### Out of Scope (Keep It Safe & Realistic)
- No active vulnerability scanning, brute-forcing, or exploitation
- No full port scanning (Vercel serverless functions cannot reliably run raw port scans anyway, and it can look like an attack)
- No scanning of private/local networks (`localhost`, `127.0.0.1`, `192.168.x.x`, etc.)

---

## 2. Users

| User Type | What They Can Do |
| :--- | :--- |
| **Visitor (Not Logged In)** | View the landing page, learn how the scanner works, sign up, or log in. |
| **Registered User (Logged In)** | Submit public domains to scan, view interactive ApexCharts dashboards, inspect full scan reports with fix tips, browse past scans, compare history over time, and delete their own old scans. |

*(Optional for diploma demo: create one demo account with a few pre-scanned domains like `example.com` and `github.com` so the charts look great during your presentation.)*

---

## 3. Screens (Pages)

All pages live inside `src/app/` (or `app/`) using the Next.js App Router.

| Screen | Route | Auth Required? | Purpose & Main Elements |
| :--- | :--- | :--- | :--- |
| **Landing Page** | `/` | No | Short explanation of the tool, sample score preview, "How it works" 3-step guide, **Get Started / Login** buttons. |
| **Sign Up Page** | `/signup` | No | Form for name, email, password. Shows simple validation errors. Redirects to `/dashboard`. |
| **Login Page** | `/login` | No | Form for email and password. Link to Sign Up. Redirects to `/dashboard`. |
| **Dashboard** | `/dashboard` | Yes | **Quick Scan bar** (enter domain + "Scan Now" button). Summary cards (Total Scans, Average Score, Domains Tracked, Avg Latency). **ApexCharts:** overall grade distribution & score trend over time. Recent scans list. |
| **Scan Report View** | `/scans/[id]` | Yes | Full report for one scan: domain name, timestamp, overall score radial chart (ApexCharts), passed/warning/failed donut chart (ApexCharts), tabs/sections for **SSL/TLS**, **Security Headers**, **DNS Records**, **Response & Uptime**, and **Fix Recommendations** in simple English. Button to **Re-scan** or **Delete Scan**. |
| **Scan History** | `/history` | Yes | Table of all past scans by the logged-in user (Domain, Score, Grade, Latency, Date). Search/filter by domain. Actions to **View Report** or **Delete**. |

*(Optional later: `/settings` for changing password or deleting account.)*

---

## 4. API Routes

All backend endpoints live in `src/app/api/` (or `app/api/`) as Next.js Route Handlers.

| Method | Endpoint | Auth? | Input | Output | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | No | `{ name, email, password }` | `201 Created` + sets session cookie | Create a new user with hashed password. |
| `POST` | `/api/auth/login` | No | `{ email, password }` | `200 OK` + sets session cookie | Verify password and start a session. |
| `POST` | `/api/auth/logout` | Yes | None | `200 OK` + clears cookie | Delete session / log user out. |
| `GET` | `/api/auth/me` | Yes | None | `{ user: { id, name, email } }` | Check who is currently logged in. |
| `POST` | `/api/scans` | Yes | `{ domain }` | `201 Created` + full scan object | Validate domain (with SSRF checks), run passive checks, compute score, save to Neon Postgres, return report. |
| `GET` | `/api/scans` | Yes | Optional `?domain=&limit=` | List of user's scans | Return scan history for the Dashboard and History table. |
| `GET` | `/api/scans/[id]` | Yes | URL param `id` | Full scan + checks + recommendations | Return full breakdown for `/scans/[id]` (only if owned by the logged-in user). |
| `DELETE` | `/api/scans/[id]` | Yes | URL param `id` | `200 OK` | Delete a scan (only if owned by the logged-in user). |
| `GET` | `/api/dashboard/stats` | Yes | None | Totals, averages, trend series | Pre-grouped data for ApexCharts on `/dashboard`. |

---

## 5. Database Tables (Neon Postgres)

Keep the schema simple and clean so it is easy to explain during your viva/demo.

### Table 1: `users`
Stores registered user accounts.
- `id` — `UUID` (Primary Key, default `gen_random_uuid()`)
- `name` — `VARCHAR(100)` (Not Null)
- `email` — `VARCHAR(255)` (Unique, Not Null)
- `password_hash` — `TEXT` (Not Null — hashed with `bcrypt` or `scrypt`, never plain text!)
- `created_at` — `TIMESTAMPTZ` (Default `now()`)

### Table 2: `sessions`
Stores active login sessions (so logout actually invalidates the session on the server).
- `id` — `UUID` (Primary Key)
- `user_id` — `UUID` (Foreign Key → `users.id` ON DELETE CASCADE)
- `token_hash` — `TEXT` (Unique, Not Null — SHA-256 hash of the cookie token)
- `expires_at` — `TIMESTAMPTZ` (Not Null)
- `created_at` — `TIMESTAMPTZ` (Default `now()`)

### Table 3: `scans`
Stores the summary of each domain scan.
- `id` — `UUID` (Primary Key)
- `user_id` — `UUID` (Foreign Key → `users.id` ON DELETE CASCADE)
- `domain` — `VARCHAR(255)` (Not Null, lowercase normalized, e.g., `example.com`)
- `resolved_ip` — `VARCHAR(64)` (Nullable — public IP checked during scan)
- `overall_score` — `INTEGER` (0 to 100)
- `grade` — `VARCHAR(2)` (`A+`, `A`, `B`, `C`, `D`, `F`)
- `http_status` — `INTEGER` (e.g., `200`, `301`, or `NULL` if unreachable)
- `response_time_ms` — `INTEGER` (Latency in milliseconds)
- `ssl_valid` — `BOOLEAN`
- `ssl_issuer` — `VARCHAR(255)` (Nullable)
- `ssl_expires_at` — `TIMESTAMPTZ` (Nullable)
- `summary_json` — `JSONB` (Optional snapshot of raw DNS records / header values for easy viewing)
- `created_at` — `TIMESTAMPTZ` (Default `now()`)

### Table 4: `scan_checks`
Stores each individual check result inside a scan (makes charts and fix tips super easy to build!).
- `id` — `UUID` (Primary Key)
- `scan_id` — `UUID` (Foreign Key → `scans.id` ON DELETE CASCADE)
- `category` — `VARCHAR(30)` (`ssl`, `headers`, `dns`, `reliability`)
- `check_key` — `VARCHAR(60)` (e.g., `hsts`, `csp`, `ssl_expiry`, `spf_record`)
- `title` — `VARCHAR(120)` (Human-readable name)
- `status` — `VARCHAR(10)` (`pass`, `warn`, `fail`)
- `details` — `TEXT` (What was found, e.g., `"Expires in 42 days"` or `"Header missing"`)
- `recommendation` — `TEXT` (Simple English tip on how to fix it)

### Useful Indexes
- `users(email)` — fast login lookup
- `scans(user_id, created_at DESC)` — fast scan history list
- `scans(user_id, domain)` — fast history trends for one domain
- `scan_checks(scan_id)` — fast report loading

---

## 6. Data Flow (Mermaid Flowchart)

```mermaid
flowchart TD
    A["User enters domain (e.g. example.com)"] --> B["Next.js Frontend (/dashboard)"]
    B --> C["POST /api/scans"]
    C --> D{"User logged in?"}
    D -- "No" --> E["Return 401 Unauthorized"]
    D -- "Yes" --> F["Rate limit check"]
    F -- "Too many requests" --> G["Return 429 Too Many Requests"]
    F -- "OK" --> H["Validate & clean domain name"]
    H --> I{"Valid public domain?"}
    I -- "No (IP / invalid)" --> J["Return 400 Bad Request"]
    I -- "Yes" --> K["Resolve DNS & check IP"]
    K --> L{"Is IP private/local/reserved?"}
    L -- "Yes (SSRF risk!)" --> M["Block request & return 400"]
    L -- "No (Public IP)" --> N["Run Passive Checks (with timeouts)"]

    subgraph N["Passive Scanner Engine"]
        N1["HTTPS & SSL/TLS Certificate Check"]
        N2["HTTP Security Headers Check"]
        N3["DNS Records Check (A, AAAA, MX, NS, TXT)"]
        N4["Response Time & Status Check"]
    end

    N --> O["Calculate Score (0-100) & Grade (A-F)"]
    O --> P["Generate Simple-English Fix Tips"]
    P --> Q["Save to Neon Postgres (scans + scan_checks)"]
    Q --> R["Return JSON Report to Frontend"]
    R --> S["Render Report & ApexCharts (/scans/[id])"]
```

---

## 7. Security Risks & Abuse Prevention

Because a scanner takes a user-supplied domain and makes server-side network requests, **security is the most important part of your design**. Teachers and reviewers will specifically ask about this!

### 7.1 SSRF (Server-Side Request Forgery) — **#1 Risk**
**What it is:** An attacker enters `localhost`, `127.0.0.1`, `http://169.254.169.254` (cloud metadata), or a domain that secretly points to an internal IP, tricking your server into fetching private internal services.

**How to prevent it:**
1. **Strict domain validation:** Accept only valid domain names (e.g., `example.com`). Strip paths, ports, usernames/passwords (`user:pass@`), and protocols — allow only letters, numbers, hyphens, and dots.
2. **Block raw IP addresses:** Reject direct IP inputs (like `127.0.0.1` or `10.0.0.1`).
3. **Block dangerous hostnames:** Explicitly reject `localhost`, `*.local`, `*.internal`.
4. **Resolve DNS first and check EVERY returned IP:** Before sending any HTTP or TLS request, resolve the domain using Node's `dns.lookup` (all addresses, IPv4 & IPv6) and reject any private, loopback, link-local, or reserved IP ranges:
   - IPv4: `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10`, `127.0.0.0/8`, `169.254.0.0/16`, `172.16.0.0/12`, `192.168.0.0/16`, `224.0.0.0/4`, `240.0.0.0/4`
   - IPv6: `::1`, `fc00::/7`, `fe80::/10`, and IPv4-mapped IPv6 addresses like `::ffff:127.0.0.1`
5. **Re-check redirects (Do NOT blindly follow):** Use `redirect: 'manual'`. If the target returns `301`/`302`/`307`/`308`, validate the new `Location` URL with the exact same SSRF check before following it. Limit to **max 3–5 redirects**.
6. **Restrict ports:** Only connect to port `443` (HTTPS) and optionally port `80` (HTTP redirect check).

### 7.2 Abuse & Denial of Service (DoS)
**What it is:** Someone uses your scanner to spam requests at a target site or rack up your Vercel/Neon bill.

**How to prevent it:**
1. **Require login to scan:** Anonymous visitors cannot trigger outbound requests.
2. **Rate limiting:** Limit each user (for example, max **10 scans per hour** or **5 scans per minute**). You can enforce this easily by counting recent rows in the `scans` table for that `user_id` before running a new scan.
3. **Request timeouts:** Abort every HTTP, TLS, and DNS check after **5 seconds** (`AbortController`). Remember Vercel serverless functions also have execution time limits.
4. **Response size limit:** Only read HTTP **headers** (or use `HEAD` with fallback to a capped `GET`). Do not download huge files or images into memory.
5. **Per-domain cooldown (optional):** If the same user scans the exact same domain twice within 60 seconds, return the recent result instead of hitting the target again.

### 7.3 Web App Security Basics
- **Passwords:** Hash with `bcrypt` or Node's built-in `crypto.scrypt`. Never store or log plain-text passwords.
- **Sessions & Cookies:** Use `HttpOnly`, `Secure` (in production), and `SameSite=Lax` cookies.
- **Authorization (IDOR prevention):** On `GET /api/scans/[id]` and `DELETE /api/scans/[id]`, always filter by `WHERE id = $1 AND user_id = $2` so one user cannot view or delete another user's scans.
- **SQL Injection:** Always use parameterized queries (`$1, $2, ...`) — never concatenate user input into SQL strings.
- **XSS:** Never render scanned HTML/header values with `dangerouslySetInnerHTML`. React escapes text safely by default.
- **Environment Secrets:** Store `DATABASE_URL` and any session secrets in `.env.local` (and Vercel Environment Variables). Never commit `.env.local` to Git.
- **Legal/Ethical Notice:** Show a small disclaimer on the scan page: *"Only scan domains you own or have permission to inspect. This tool performs passive, non-intrusive checks."*

---

## 8. Simple Scoring System (0–100)

Make the score transparent and easy for users to understand:

| Category | Max Points | What Is Checked |
| :--- | :--- | :--- |
| **SSL / TLS** | **30 pts** | HTTPS supported (10), valid certificate (10), more than 30 days until expiry (10; 5 pts if 1–30 days). |
| **HTTP Security Headers** | **35 pts** | HSTS (8), Content-Security-Policy (8), X-Frame-Options (5), X-Content-Type-Options (5), Referrer-Policy (5), Permissions-Policy (4). |
| **DNS Configuration** | **20 pts** | A/AAAA record exists (5), multiple NS or valid NS (5), SPF TXT record found (5), DMARC TXT record (`_dmarc.domain`) found (5). |
| **Reliability & Speed** | **15 pts** | Site reachable with 2xx/3xx status (5), redirects HTTP → HTTPS (5), response time < 500 ms (5; 3 pts for 500–1500 ms; 1 pt for > 1500 ms). |

**Letter Grade Mapping:**
- **90–100:** `A+`
- **80–89:** `A`
- **70–79:** `B`
- **55–69:** `C`
- **40–54:** `D`
- **0–39:** `F`

---

## 9. Step-by-Step Build Plan

### Phase 0: Project Setup & Foundation
1. Create the Next.js (App Router, JavaScript, Tailwind CSS) project and confirm it runs locally.
2. Create a free **Neon Postgres** database and copy `DATABASE_URL` into `.env.local`.
3. Install dependencies: Postgres client (`@neondatabase/serverless` or `pg`), password hashing (`bcryptjs`), validation (`zod`), charts (`apexcharts` + `react-apexcharts`), and icons (`lucide-react`).
4. Run the SQL script to create `users`, `sessions`, `scans`, and `scan_checks`.
5. Build a shared layout with a clean Navbar, Tailwind theme, and Neon DB helper (`src/lib/db.js`).

### Feature 1: User Authentication (Sign up, Login, Logout)
1. Build auth helpers (`src/lib/auth.js`): hash password, verify password, create session token, hash token, read cookie, get current user.
2. Create API routes: `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.
3. Create pages: `/signup` and `/login` with clear error messages and loading states.
4. Protect `/dashboard`, `/history`, `/scans/[id]`, and scan API routes so unauthenticated users are redirected or get `401`.
5. **Done when:** A new user can sign up, stay logged in across page reloads, log out, and be blocked from `/dashboard` after logging out.

### Feature 2: Domain Scanner Engine
1. Create domain validator & SSRF guard (`src/lib/security/validateDomain.js`) to clean domain names, reject IPs/localhost, resolve DNS, and block private/reserved IP ranges.
2. Create individual passive checker modules (`src/lib/scanner/`):
   - `sslCheck.js` — Node `tls.connect` with timeout to inspect certificate validity, issuer, and expiry date.
   - `headersCheck.js` — `fetch` with `redirect: 'manual'`, timeout, SSRF re-check per redirect, and check all 6 security headers.
   - `dnsCheck.js` — Node `dns/promises` for `A`, `AAAA`, `MX`, `NS`, `TXT` (SPF), and `_dmarc.<domain>` (DMARC).
   - `reliabilityCheck.js` — measure response time in ms, HTTP status code, and HTTP→HTTPS redirect.
3. Create `scorer.js` to calculate the 0–100 score and letter grade.
4. Create `POST /api/scans` to tie everything together: auth check → rate limit → validate → scan → score → save to `scans` and `scan_checks` → return JSON.
5. **Done when:** Submitting `example.com` returns a full JSON report and saves it to Neon Postgres, while submitting `localhost` or `127.0.0.1` is safely blocked with `400`.

### Feature 3: Interactive Dashboard with ApexCharts
1. Create `GET /api/dashboard/stats` to return summary metrics and time-series data for the logged-in user.
2. Load ApexCharts safely in Next.js using a Client Component (`"use client"`) and `next/dynamic` with `{ ssr: false }` (ApexCharts needs the browser `window` object).
3. Build Dashboard UI (`/dashboard`):
   - Quick Scan form with loading spinner and clear error banner
   - 4 summary stat cards
   - **Chart 1:** Line/Area chart — Security Score Trend over recent scans
   - **Chart 2:** Bar chart — Latest Score per Domain
   - **Chart 3 (on Report page):** Radial Gauge — Overall Safety Score (0–100)
   - **Chart 4 (on Report page):** Donut Chart — Passed vs. Warning vs. Failed Checks
4. **Done when:** Dashboard shows real numbers and interactive charts from Neon Postgres, with an empty state message for brand-new users.

### Feature 4: Scan History & Detailed Report View
1. Create `GET /api/scans`, `GET /api/scans/[id]`, and `DELETE /api/scans/[id]` (always checking `user_id` ownership).
2. Build `/history` with a clean Tailwind table, domain search filter, score badge, **View** link, and **Delete** button with confirmation.
3. Build `/scans/[id]` showing:
   - Header summary (Domain, Date, Score, Grade, Re-scan button, Delete button)
   - ApexCharts Radial Gauge + Status Donut
   - Organized breakdown cards for SSL/TLS, Security Headers, DNS Records, and Reliability
4. **Done when:** A user can view any past scan, inspect its full details, re-scan a domain, and delete old scans safely.

### Feature 5: Actionable Fix Recommendations
1. Create a simple dictionary/helper (`src/lib/scanner/recommendations.js`) mapping each `check_key` and failure reason to a short, beginner-friendly English explanation and example fix (for example, how to add `Strict-Transport-Security` header in Nginx, Apache, or `next.config.js`).
2. Save the relevant recommendation text directly in `scan_checks.recommendation` so old reports always remain readable.
3. Display a dedicated **"How to Fix Issues"** section on `/scans/[id]`, grouped by priority (High = `fail`, Medium = `warn`).
4. **Done when:** Every failed or warned check shows a clear, easy-to-understand tip telling the user what the risk is and how to fix it.

### Phase 6: Testing & Deployment (Vercel)
1. Test with 5–10 safe public domains (e.g., `example.com`, `github.com`, `wikipedia.org`).
2. Test edge cases: invalid domain names, `localhost`, `127.0.0.1`, non-existent domains, slow/unreachable domains.
3. Push code to GitHub and import the project into **Vercel**.
4. Add `DATABASE_URL` (and any auth secret) in Vercel → Project Settings → Environment Variables.
5. Verify on the live Vercel URL that signup, login, scanning, ApexCharts rendering, history, and delete all work.

---

## 10. Suggested Folder Structure

```text
project/
├── docs/
│   └── PLAN.md
├── sql/
│   └── schema.sql
├── src/
│   ├── app/
│   │   ├── layout.js
│   │   ├── page.js                    # Landing page
│   │   ├── login/page.js              # Login screen
│   │   ├── signup/page.js             # Sign up screen
│   │   ├── dashboard/page.js          # Main dashboard + ApexCharts
│   │   ├── history/page.js            # Past scans table
│   │   ├── scans/[id]/page.js         # Detailed scan report
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── signup/route.js
│   │       │   ├── login/route.js
│   │       │   ├── logout/route.js
│   │       │   └── me/route.js
│   │       ├── dashboard/stats/route.js
│   │       └── scans/
│   │           ├── route.js           # GET list, POST run scan
│   │           └── [id]/route.js      # GET report, DELETE scan
│   ├── components/
│   │   ├── Navbar.js
│   │   ├── ScanForm.js
│   │   ├── StatusBadge.js
│   │   └── charts/                    # Client components (ssr: false)
│   │       ├── ScoreGauge.js
│   │       ├── ChecksDonut.js
│   │       ├── ScoreTrendChart.js
│   │       └── DomainComparisonBar.js
│   └── lib/
│       ├── db.js                      # Neon Postgres connection
│       ├── auth.js                    # Password hashing & sessions
│       ├── security/
│       │   └── validateDomain.js      # Domain cleaner & SSRF protection
│       └── scanner/
│           ├── index.js               # Runs all checks in parallel
│           ├── sslCheck.js
│           ├── headersCheck.js
│           ├── dnsCheck.js
│           ├── reliabilityCheck.js
│           ├── scorer.js
│           └── recommendations.js     # Plain-English fix tips
└── .env.local                         # Never commit to Git
```

---

## 11. Optional Future Upgrades (Good for Viva Q&A)

If your mentor or examiners ask *"How can you improve this later?"*, you can mention:
1. **Scheduled Monitoring:** Re-scan saved domains automatically once a week and alert users if their SSL certificate expires soon.
2. **PDF / CSV Export:** Let users download their security report as a PDF for clients or teachers.
3. **Compare Two Scans:** Side-by-side comparison showing which headers improved or broke since the last scan.
4. **Optional Third-Party APIs:** Add threat reputation info using VirusTotal or Shodan APIs (with strict API key protection and rate limits).
5. **WHOIS / RDAP Lookup:** Show domain registrar and domain expiration date using public RDAP endpoints.
