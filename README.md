# Athar (أثر.) — Lost & Found Hub

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![PHP](https://img.shields.io/badge/PHP_7.4%2F8.x-777BB4?style=flat-square&logo=php&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite_PDO-003B57?style=flat-square&logo=sqlite&logoColor=white)

A clean, warm light-editorial **Lost & Found** web platform built in **Arabic (RTL)** for Mansoura & Dakahlia, allowing people to publish found or lost items, search a live public archive, and verify ownership privately before sharing contact details.

Built strictly with **pure HTML5, CSS3, Vanilla JavaScript, and PHP (SQLite PDO)** — with complete separation between `frontend/` and `backend/` and zero external frameworks, keeping the codebase lightweight, modular, and easy to maintain.

---

## Core Features

- **Warm Light Editorial UI (Arabic RTL)** — Soft alabaster background (`#F7F6F2`), crisp white cards, `Cairo` Arabic typography, trust teal (`#0F766E`) for Found items and primary actions, and coral red (`#C83E2B`) for Lost alerts.
- **Live Searchable Archive** — Instant debounced keyword search combined with type tabs (All / Found / Lost), category filter, and status filter (Open / Returned).
- **Report Publishing with Safe Photo Uploads** — Authenticated users can report Found or Lost items, preview photos before uploading (`JPG` / `PNG` / `WEBP`, max 3 MB, verified via `getimagesize()` with randomized filenames), and optionally set a secret **Verification Question**.
- **Privacy-First Ownership Claim Protocol** —
  - Reporter phone numbers and emails stay **hidden** on public pages.
  - Claimants submit ownership proof / answers to the verification prompt.
  - Item owners review incoming claims from their **Dashboard** and click **Approve** or **Reject**.
  - Contact details unlock automatically **only after approval**, and items can then be marked **Returned**.
- **Zero-Config SQLite Database** — A single file (`backend/database/lost_found.sqlite`) that auto-initializes on the first request with realistic Mansoura demo records and accounts.

---

## Project Structure (`frontend/` vs `backend/`)

```text
lost-and-found-hub/
├── index.php                        # Root redirect -> frontend/index.html
├── .gitignore                       # Excludes local SQLite DB & user test uploads
├── README.md                        # Project documentation
│
├── frontend/                        # Pure Client Layer (HTML, CSS, Vanilla JS — zero PHP)
│   ├── index.html                   # Landing page (Hero, Live Stats, How It Works, Recent Reports)
│   ├── browse.html                  # Searchable & filterable public Lost & Found archive
│   ├── item.html                    # Single report detail view & ownership claim workflow
│   ├── report.html                  # Publish a Found or Lost report with live image preview
│   ├── dashboard.html               # Manage My Reports, Incoming Claims, and Sent Claims
│   ├── auth.html                    # Sign In & Create Account (with 1-click demo quick-fill)
│   ├── assets/images/               # Light editorial hero visual & SVG placeholder
│   ├── css/
│   │   ├── variables.css            # Design tokens (colors, typography, spacing, shadows)
│   │   ├── base.css                 # Reset, RTL rules, editorial typography, section headers
│   │   ├── components.css           # Navbar, buttons, badges, cards, forms, toasts, footer
│   │   └── pages.css                # Page-specific responsive layouts
│   └── js/
│       ├── api.js                   # Centralized fetch() wrapper for calling PHP JSON APIs
│       ├── ui.js                    # Shared navbar, auth state, XSS escaping, card rendering, toasts
│       ├── home.js                  # index.html controller
│       ├── browse.js                # browse.html live search & filter controller
│       ├── item.js                  # item.html detail & claim submission controller
│       ├── report.js                # report.html FormData & image preview controller
│       ├── dashboard.js             # dashboard.html reports & claim approvals controller
│       └── auth.js                  # auth.html login & register controller
│
└── backend/                         # Pure Server Layer (PHP JSON REST API — zero HTML)
    ├── config/
    │   └── database.php             # PDO SQLite connection + auto-schema & demo seeding
    ├── helpers/
    │   ├── response.php             # Standardized JSON response & input sanitization helpers
    │   ├── auth.php                 # Secure PHP session helpers (HttpOnly cookies, requireAuth)
    │   └── upload.php               # Safe image validation (size, real bytes, random filename)
    ├── models/                      # Database Layer (ONLY place where SQL queries live)
    │   ├── User.php                 # SQL queries for `users`
    │   ├── Item.php                 # SQL queries for `items` (filters, CRUD, live stats)
    │   └── Claim.php                # SQL queries for `claims` (incoming/outgoing/approval)
    ├── controllers/                 # Business Logic, Validation & Authorization
    │   ├── AuthController.php
    │   ├── ItemController.php
    │   └── ClaimController.php
    ├── api/                         # HTTP JSON Entry Points
    │   ├── auth.php                 # Authentication endpoints
    │   ├── items.php                # Items & statistics endpoints
    │   └── claims.php               # Ownership claim endpoints
    ├── database/
    │   ├── schema.sql               # 3-table relational SQLite schema
    │   └── lost_found.sqlite        # Auto-generated locally on first API request
    └── uploads/                     # Seeded item photos + user uploaded photos
```

---

## Database Schema (ERD)

The SQLite database uses **3 clean, normalized tables** defined in `backend/database/schema.sql`:

```mermaid
erDiagram
    USERS ||--o{ ITEMS : "reports"
    USERS ||--o{ CLAIMS : "submits"
    ITEMS ||--o{ CLAIMS : "receives"

    USERS {
        int id PK
        string full_name
        string email UK
        string phone
        string password_hash
        datetime created_at
    }

    ITEMS {
        int id PK
        int user_id FK
        string type "found | lost"
        string title
        string category
        string location
        string event_date
        text description
        text verification_question
        string image_path
        string status "open | returned"
        datetime created_at
    }

    CLAIMS {
        int id PK
        int item_id FK
        int claimant_id FK
        text message
        string contact_info
        string status "pending | approved | rejected"
        datetime created_at
    }
```

---

## Backend REST API Reference

All endpoints return a consistent JSON contract: `{ "success": true|false, "message": "...", "data": {...} }`.

| Endpoint | Method | Auth | Description |
| --- | --- | --- | --- |
| `/backend/api/auth.php?action=me` | `GET` | Optional | Returns current session user (or `null`) |
| `/backend/api/auth.php?action=register` | `POST` | Public | Creates a new account with `password_hash()` and starts session |
| `/backend/api/auth.php?action=login` | `POST` | Public | Verifies credentials via `password_verify()` and starts session |
| `/backend/api/auth.php?action=logout` | `POST` | Session | Destroys active session & cookie |
| `/backend/api/items.php` | `GET` | Public | Lists items (`?search=&type=&category=&status=&limit=&mine=1`) |
| `/backend/api/items.php?action=stats` | `GET` | Public | Returns live counts (total, found open, lost open, returned) |
| `/backend/api/items.php?id={id}` | `GET` | Public | Returns item details (hides reporter contact unless owner or approved claimant) |
| `/backend/api/items.php?action=create` | `POST` | Required | Publishes a new Found/Lost report (`multipart/form-data` with optional image) |
| `/backend/api/items.php?action=status` | `POST` | Owner | Toggles item status between `open` and `returned` |
| `/backend/api/items.php?action=delete` | `POST` | Owner | Deletes report and cleans up its uploaded photo |
| `/backend/api/claims.php` | `GET` | Required | Returns both `incoming` and `outgoing` claims for the dashboard |
| `/backend/api/claims.php?action=create` | `POST` | Required | Submits an ownership claim on an open item |
| `/backend/api/claims.php?action=respond` | `POST` | Owner | Approves or rejects a pending claim (`approved` / `rejected`) |

---

## Team Roles & Responsibilities

| Member | Role | Assigned Files & Responsibilities |
| --- | --- | --- |
| **Adham** | **Database Engineering & Design System** | Relational database schema & indexing (`backend/database/schema.sql`), PDO SQLite connection & auto-seeding (`backend/config/database.php`), user data model (`backend/models/User.php`), light RTL design tokens & base styles (`frontend/css/variables.css`, `frontend/css/base.css`), project entry point & documentation (`index.php`, `README.md`, `.gitignore`). |
| **Ahmed Shafik** | **Backend & REST API Development** | REST API entry points (`backend/api/auth.php`, `items.php`, `claims.php`), business logic & authorization controllers (`backend/controllers/AuthController.php`, `ItemController.php`, `ClaimController.php`), search/filter & claim relational queries (`backend/models/Item.php`, `Claim.php`), and security/session/upload helpers (`backend/helpers/`). |
| **Ahmed Taha** | **Frontend UI & Client-Side Logic** | All 6 semantic HTML5 pages (`index.html`, `browse.html`, `item.html`, `report.html`, `dashboard.html`, `auth.html`), component & responsive page styling (`frontend/css/components.css`, `pages.css`), centralized `fetch()` API client & XSS-safe UI layer (`frontend/js/api.js`, `ui.js`), and interactive page scripts (`home.js`, `browse.js`, `item.js`, `report.js`, `dashboard.js`, `auth.js`). |

---

## How to Run Locally

### Option 1: Built-in PHP Server (Fastest)
Requires PHP 7.4 or 8.x with `pdo_sqlite` enabled:

```bash
git clone https://github.com/adhameltantawi/lost-and-found-hub.git
cd lost-and-found-hub
php -S localhost:8000
```

Open **http://localhost:8000** in your browser.

### Option 2: XAMPP / WAMP / Laragon
1. Copy the project folder into `C:\xampp\htdocs\lost-and-found-hub` (or `C:\laragon\www\lost-and-found-hub`).
2. Ensure `extension=pdo_sqlite` is **uncommented** (no leading `;`) in `php.ini`.
3. Start **Apache** (MySQL is not required).
4. Open **http://localhost/lost-and-found-hub**.

---

## Demo Accounts (Pre-seeded on First Run)

| Role | Email | Password | Demo Walkthrough |
| --- | --- | --- | --- |
| **Finder (Adham)** | `adham@athar.local` | `demo1234` | Posted Found Headphones near Mansoura University District with 1 pending claim from Ahmed — open **Dashboard → Incoming Claims** to **Approve** it. |
| **Claimant (Ahmed)** | `ahmed@athar.local` | `demo1234` | Submitted a claim on Adham's Headphones — once approved by Adham, sign in as Ahmed to see Adham's phone & email **unlocked**. |

---

## Security & Architecture Highlights

- **SQL Injection Prevention:** Every query in `backend/models/` uses PDO Prepared Statements (`prepare()` + `execute([...])`) with native prepares (`PDO::ATTR_EMULATE_PREPARES => false`).
- **Password Hashing:** Uses PHP's `password_hash($password, PASSWORD_DEFAULT)` and `password_verify()`.
- **XSS Protection:** All user-generated text rendered into HTML templates passes through `TraceUI.escapeHtml()` in `frontend/js/ui.js`.
- **Session Hardening:** Uses `HttpOnly` and `SameSite=Lax` cookies with `session_regenerate_id(true)` on login.
- **Safe Image Uploads:** Enforces a 3 MB size limit, validates actual image bytes via `getimagesize()`, restricts types to `JPG`/`PNG`/`WEBP`, and generates random filenames using `random_bytes(8)`.
- **Privacy by Default:** Reporter contact info is never exposed publicly and is selectively revealed only to the report owner or an approved claimant.
