# Database Design (`DATABASE.md`)

> **Status:** Approved — SQL implemented in [database/schema.sql](file:///c:/Users/ZAKI/Documents/project/database/schema.sql).  
> **Database:** Neon Postgres  
> **Auth Style:** Stateless JWT (`jose`) stored in an `httpOnly` cookie (so no `sessions` table is required).

---

## 1. Summary of Your Answers & Project Facts

### From the interview
- **Roles (Option B):** There are two roles:
  - **`user`** (default): Can see and manage **only their own scans**.
  - **`admin`**: Can **view everyone's scans**.
- **Pending confirmation (Question 2 not yet answered):**
  - Whether an `admin` can only *view* other users' scans or also *delete* them (draft assumes **view all, delete own only** until you confirm).
  - Whether deleting a scan removes it **permanently** (draft assumes **permanent delete** with `ON DELETE CASCADE` to remove its `scan_checks`).
  - How long to keep scan history (draft assumes **kept until deleted by the user**).

### Already defined by your code & [PLAN.md](file:///c:/Users/ZAKI/Documents/project/docs/PLAN.md)
- **Existing `users` table:** `id`, `name`, `email`, `password_hash`, `created_at`.
- **Input:** Normalized public domain name only (e.g., `example.com`).
- **Results saved:** Overall score (`0–100`), letter grade (`A+` to `F`), HTTP status, response time (`ms`), SSL validity/issuer/expiry, DNS/header summary, and individual check results with plain-English fix tips.
- **Statuses:** Each individual check uses `pass`, `warn`, or `fail`.

### What Must NEVER Be Stored
- Plain-text passwords or "Confirm Password" values (only the `bcryptjs` hash in `password_hash`)
- JWT secret keys, raw JWT session cookies, or API keys
- Raw sensitive user input (unvalidated URLs with credentials like `user:pass@...`, cookies, or `Authorization` headers)
- Private/internal network scan targets (`localhost`, `127.0.0.1`, `192.168.x.x`, etc.)

---

## 2. Tables Overview (3 Tables)

### Table 1: `users`
**Why it is needed:** Stores registered accounts, verifies logins safely using a bcrypt hash, distinguishes regular users from admins, and links every scan to its owner.

| Column | Type | Key | Rules / Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK** | Auto-generated (`gen_random_uuid()`), `NOT NULL` |
| `name` | `VARCHAR(100)` | — | `NOT NULL`, max 100 chars (normalized whitespace) |
| `email` | `VARCHAR(100)` | **UNIQUE** | `NOT NULL`, max 100 chars, trimmed & lowercase |
| `password_hash` | `TEXT` | — | `NOT NULL`, stores `bcryptjs` hash only (never plain password) |
| `role` | `VARCHAR(10)` | — | `NOT NULL`, default `'user'`, must be `'user'` or `'admin'` |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL`, default `now()` |

**Indexes:** `email` (fast login lookup).  
**Access Rule:** Users never see another user's `password_hash`, and API responses never return `password_hash`.

---

### Table 2: `scans`
**Why it is needed:** Stores one summary row per domain scan so the Dashboard, ApexCharts trends, and Scan History table load fast without reading every detail row.

| Column | Type | Key | Rules / Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK** | Auto-generated (`gen_random_uuid()`), `NOT NULL` |
| `user_id` | `UUID` | **FK** → `users.id` | `NOT NULL`, `ON DELETE CASCADE` |
| `domain` | `VARCHAR(255)` | — | `NOT NULL`, lowercase normalized public domain (no protocol/path) |
| `resolved_ip` | `VARCHAR(64)` | — | Nullable, public IPv4/IPv6 checked during scan |
| `overall_score` | `INTEGER` | — | `NOT NULL`, range `0` to `100` |
| `grade` | `VARCHAR(2)` | — | `NOT NULL`, must be one of `'A+'`, `'A'`, `'B'`, `'C'`, `'D'`, `'F'` |
| `http_status` | `INTEGER` | — | Nullable (e.g., `200`, `301`, or `NULL` if unreachable) |
| `response_time_ms` | `INTEGER` | — | Nullable, must be `>= 0` |
| `ssl_valid` | `BOOLEAN` | — | `NOT NULL`, default `false` |
| `ssl_issuer` | `VARCHAR(255)` | — | Nullable |
| `ssl_expires_at` | `TIMESTAMPTZ` | — | Nullable |
| `summary_json` | `JSONB` | — | Nullable, safe snapshot of public DNS records / security header values |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL`, default `now()` |

**Indexes:** `(user_id, created_at DESC)` for history lists, and `(user_id, domain)` for domain trend charts.  
**Access Rule:** Regular `user` sees/deletes only rows where `user_id = currentUser.id`. An `admin` can **view** all rows.

---

### Table 3: `scan_checks`
**Why it is needed:** Stores each individual security/reliability check inside a scan so the Report page, Passed/Warn/Failed donut chart, and plain-English fix tips are easy to query and display.

| Column | Type | Key | Rules / Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK** | Auto-generated (`gen_random_uuid()`), `NOT NULL` |
| `scan_id` | `UUID` | **FK** → `scans.id` | `NOT NULL`, `ON DELETE CASCADE` |
| `category` | `VARCHAR(30)` | — | `NOT NULL`, must be `'ssl'`, `'headers'`, `'dns'`, or `'reliability'` |
| `check_key` | `VARCHAR(60)` | — | `NOT NULL` (e.g., `hsts`, `csp`, `ssl_expiry`, `spf_record`) |
| `title` | `VARCHAR(120)` | — | `NOT NULL`, short readable label |
| `status` | `VARCHAR(10)` | — | `NOT NULL`, must be `'pass'`, `'warn'`, or `'fail'` |
| `details` | `TEXT` | — | `NOT NULL`, short description of what was found |
| `recommendation` | `TEXT` | — | Nullable, plain-English tip on how to fix issues |

**Indexes:** `(scan_id)` for fast report loading.  
**Access Rule:** Always accessed through its parent `scans` row (same ownership / admin rules apply).

---

## 3. Mermaid ER Diagram

```mermaid
erDiagram
    users ||--o{ scans : "runs"
    scans ||--o{ scan_checks : "contains"

    users {
        UUID id PK
        VARCHAR name "max 100, NOT NULL"
        VARCHAR email UK "max 100, lowercase, NOT NULL"
        TEXT password_hash "bcrypt hash only, NOT NULL"
        VARCHAR role "user | admin, default user"
        TIMESTAMPTZ created_at "default now()"
    }

    scans {
        UUID id PK
        UUID user_id FK "-> users.id (CASCADE)"
        VARCHAR domain "public domain, NOT NULL"
        VARCHAR resolved_ip "public IP only, nullable"
        INTEGER overall_score "0..100"
        VARCHAR grade "A+ | A | B | C | D | F"
        INTEGER http_status "nullable"
        INTEGER response_time_ms ">= 0, nullable"
        BOOLEAN ssl_valid "default false"
        VARCHAR ssl_issuer "nullable"
        TIMESTAMPTZ ssl_expires_at "nullable"
        JSONB summary_json "public DNS/header snapshot"
        TIMESTAMPTZ created_at "default now()"
    }

    scan_checks {
        UUID id PK
        UUID scan_id FK "-> scans.id (CASCADE)"
        VARCHAR category "ssl | headers | dns | reliability"
        VARCHAR check_key "e.g. hsts, csp"
        VARCHAR title "readable check name"
        VARCHAR status "pass | warn | fail"
        TEXT details "finding summary"
        TEXT recommendation "plain-English fix tip"
    }
```

---

## 4. Open Items to Confirm Before Writing SQL
1. Should an **`admin`** only *view* everyone's scans, or also *delete* other users' scans?
2. Should deleting a scan **permanently remove** it (along with its `scan_checks`)?
3. Should scans be **kept until deleted**, or auto-deleted after a set time (e.g., 90 days)?
