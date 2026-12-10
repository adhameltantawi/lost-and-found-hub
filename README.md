# TRACE. — Lost & Found Hub

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![PHP](https://img.shields.io/badge/PHP_7.4%2F8.x-777BB4?style=flat-square&logo=php&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite_PDO-003B57?style=flat-square&logo=sqlite&logoColor=white)

A clean, dark-editorial **Lost & Found** web platform where people report found or lost belongings, search a live public archive, and verify ownership privately before sharing contact details.

Built strictly with **pure HTML, CSS, Vanilla JavaScript, and PHP (SQLite PDO)** — with complete separation between `frontend/` and `backend/` and zero external frameworks, keeping the entire codebase lightweight, modular, and easy to understand.

---

## Core Features

- **Dark Editorial UI** — High-contrast obsidian aesthetic (`#0B0B0D`), geometric typography, vermilion accents (`#E83B30`), live navbar clock, responsive cards, and mobile navigation.
- **Live Public Archive & Filters** — Instant debounced keyword search combined with type tabs (`All` / `Found` / `Lost`), category dropdown, and status filter (`Open` / `Returned`).
- **Report Publishing + Safe Image Uploads** — Authenticated users can log Found or Lost items, attach photos (`JPG` / `PNG` / `WEBP`, max 3 MB, verified via `getimagesize()` and saved with randomized filenames), and optionally set a secret **Verification Question**.
- **Privacy-First Ownership Claim Protocol** —
  - Reporter phone numbers and emails remain **hidden** on public pages.
  - Claimants submit ownership proof / answers to the verification question.
  - Item owners review incoming claims from their **Dashboard** and click **Approve** or **Reject**.
  - Contact details unlock automatically **only after approval**, and items can then be marked **Returned**.
- **Zero-Config SQLite Database** — Single file (`backend/database/lost_found.sqlite`) auto-initialized on the very first request with realistic sample data and demo accounts.

---

## Folder Structure (`frontend/` vs `backend/`)

```text
lost-and-found-hub/
├── index.php                        # Root redirect -> frontend/index.html
├── .gitignore                       # Keeps local SQLite DB & user test uploads clean
├── README.md                        # Project documentation & viva study guide
│
├── frontend/                        # Pure Client Layer (HTML, CSS, Vanilla JS — zero PHP)
│   ├── index.html                   # Landing page (Hero, Live Stats, How It Works, Recent Reports)
│   ├── browse.html                  # Searchable & filterable public Lost & Found archive
│   ├── item.html                    # Single report detail view & ownership claim workflow
│   ├── report.html                  # Publish a Found or Lost report with live photo preview
│   ├── dashboard.html               # Manage My Reports, Incoming Claims, and My Claims
│   ├── auth.html                    # Sign In & Create Account (with 1-click demo quick-fill)
│   ├── assets/images/               # Editorial hero visual & dark SVG placeholder
│   ├── css/
│   │   ├── variables.css            # Design tokens (colors, fonts, spacing, borders)
│   │   ├── base.css                 # Reset, editorial typography, section headers
│   │   ├── components.css           # Navbar, pill buttons, badges, cards, forms, toasts
│   │   └── pages.css                # Page-specific responsive layouts
│   └── js/
│       ├── api.js                   # Centralized fetch() wrapper for calling PHP JSON APIs
│       ├── ui.js                    # Shared navbar, auth state, live clock, XSS escaping, toasts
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
    │   ├── auth.php                 # Auth endpoints
    │   ├── items.php                # Items & stats endpoints
    │   └── claims.php               # Ownership claims endpoints
    ├── database/
    │   ├── schema.sql               # 3-table relational SQLite schema
    │   └── lost_found.sqlite        # Auto-generated locally on first API request
    └── uploads/                     # Seeded sample visuals + uploaded item photos
```

---

## Database Schema (ERD)

The SQLite database consists of **3 clean, normalized tables** defined in `backend/database/schema.sql`:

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

All responses follow a consistent JSON contract: `{ "success": true|false, "message": "...", "data": {...} }`.

| Endpoint | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `/backend/api/auth.php?action=me` | `GET` | Optional | Returns active session user (or `null`) |
| `/backend/api/auth.php?action=register` | `POST` | Public | Creates account with `password_hash()` and starts session |
| `/backend/api/auth.php?action=login` | `POST` | Public | Verifies credentials via `password_verify()` and starts session |
| `/backend/api/auth.php?action=logout` | `POST` | Session | Clears session & cookie |
| `/backend/api/items.php` | `GET` | Public | Lists items (`?search=&type=&category=&status=&limit=&mine=1`) |
| `/backend/api/items.php?action=stats` | `GET` | Public | Returns live counts (total, found open, lost open, returned) |
| `/backend/api/items.php?id={id}` | `GET` | Public | Returns item detail (masks owner phone/email unless owner or approved claimant) |
| `/backend/api/items.php?action=create` | `POST` | Required | Publishes a new Found/Lost report (`multipart/form-data` with optional image) |
| `/backend/api/items.php?action=status` | `POST` | Owner | Toggles report status between `open` and `returned` |
| `/backend/api/items.php?action=delete` | `POST` | Owner | Deletes report and cleans up its uploaded photo |
| `/backend/api/claims.php` | `GET` | Required | Returns both `incoming` and `outgoing` claims for the dashboard |
| `/backend/api/claims.php?action=create` | `POST` | Required | Submits an ownership claim on an open item |
| `/backend/api/claims.php?action=respond` | `POST` | Owner | Approves or rejects a pending claim (`approved` / `rejected`) |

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
1. Copy the repository into `C:\xampp\htdocs\lost-and-found-hub` (or `C:\laragon\www\lost-and-found-hub`).
2. Ensure `extension=pdo_sqlite` is **uncommented** (no leading `;`) in `php.ini`.
3. Start **Apache** (MySQL is not required).
4. Open **http://localhost/lost-and-found-hub**.

---

## Demo Accounts (Pre-seeded on First Run)

| Role | Email | Password | Demo Flow |
| --- | --- | --- | --- |
| **Finder** | `layla@trace.local` | `demo1234` | Posted Found Headphones with a pending claim from Omar → open **Dashboard → Incoming Claims** to **Approve** it. |
| **Claimant** | `omar@trace.local` | `demo1234` | Submitted a claim on Layla's Headphones → once approved by Layla, sign in as Omar to see Layla's phone & email **unlocked**. |

---

## Security & Architecture Highlights

- **SQL Injection Protection:** Every query in `backend/models/` uses PDO Prepared Statements (`$pdo->prepare()` + `$stmt->execute([...])`) with native prepares (`PDO::ATTR_EMULATE_PREPARES => false`).
- **Password Security:** Passwords are stored using `password_hash($password, PASSWORD_DEFAULT)` and verified with `password_verify()`.
- **XSS Protection:** All user-supplied text rendered in DOM templates goes through `TraceUI.escapeHtml()` in `frontend/js/ui.js`.
- **Session Security:** Uses `HttpOnly` and `SameSite=Lax` session cookies with `session_regenerate_id(true)` on login.
- **Safe File Uploads:** Validates max size (3 MB), checks real image headers via `getimagesize()`, restricts to `JPG`/`PNG`/`WEBP`, and generates random filenames using `random_bytes(8)`.
- **Privacy Enforcement:** Contact details are never returned by public endpoints and are selectively unlocked via SQL/Controller checks only for approved claimants.
