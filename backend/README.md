# Ruhee Pharma 5.2 — Backend & Website Editor

## Current hosting status
The existing GitHub Pages URL is a static public site. **No backend service or production database is deployed yet.** Staff login, database changes and published edits work on the Node.js server, not on GitHub Pages. The existing GitHub Pages homepage, separate catalogue and glass navigation remain functional as a static fallback.

## Run locally (Node.js 24+)
From the repository root:
1. Install Node.js 24 or newer and Python 3 for tests.
2. Set `RUHEE_ADMIN_PASSWORD` to a unique strong password (12+ characters) in your private environment, not in source code. For example in Bash: `read -rs RUHEE_ADMIN_PASSWORD; export RUHEE_ADMIN_PASSWORD` then enter your own password.
3. Run `npm start`. Open http://127.0.0.1:8080/ and http://127.0.0.1:8080/admin.html. Username: `owner`. No default password is shipped.
4. Select **Website editor**. Update branding, contact, theme, optional sections or English/French page copy; **Save draft**, then **Publish saved draft**. Preview the result on the server's public homepage. Restore a previous publication as a draft if needed.
5. Product library manages products, Category editor manages categories, Inventory manages recorded stock; use Content & news for bilingual published content. Changes persist in SQLite. New categories use indexed URLs; existing category URLs remain valid.

## Production checklist (not yet deployed)
Choose a Node.js 24 / container host with persistent storage and HTTPS. Deploy the entire repository, not only the backend folder. Configure:
- `HOST=0.0.0.0`, provider-supplied `PORT` (default 8080).
- `RUHEE_DATA_DIR` on a **private durable volume** with read/write access only for the application user. SQLite WAL requires one instance with a suitable local persistent filesystem; do not run multiple replicas against an ephemeral disk.
- `RUHEE_ADMIN_PASSWORD` and `RUHEE_OWNER_TOTP` as **environment secrets**. Create the TOTP Base32 secret securely in an authenticator setup; enroll the owner privately. Do not commit either secret or send them in chat.
- `NODE_ENV=production` and `RUHEE_HTTPS=1` behind an HTTPS reverse proxy preserving the original Host header. Startup refuses production without HTTPS flag, strong password and owner TOTP.
- Restrict inbound access to the reverse proxy, configure rate limits, monitor logs, back up the database and uploaded media directory, and test restore privately. The included Dockerfile runs the service as a non-root user; mount `/data` with correct ownership.
- Review authentication, data retention, privacy, pharmaceutical and accessibility requirements before real company usage. No real payment gateway, medical advice or patient-data workflow is included.

Use the backend origin for **both** public website and admin, so cookies and API requests stay same-origin. The old GitHub Pages link cannot transparently reflect SQLite edits. Once hosting is ready, update portfolio links or redirect the existing GitHub Pages site to the new service with explicit approval. Do not enable permissive CORS or expose the DB to make Pages write directly.

## Database and editing
- Existing 39 product records seed SQLite from `products.html`; original packaging assets and static fallback are unchanged.
- The website editor stores draft and published settings separately, validates inputs and image locations, requires admin role, rejects stale revisions, and records published history. It supports a revision restore to draft.
- Images uploaded through authenticated tools live in the private data volume and are served by hashed public media URLs only. Public website settings expose only published public content.
- Session cookies are HTTP-only, SameSite=Strict; production uses Secure. Staff roles and TOTP are supported. Owner authenticator steps persist across server restarts.
- Existing business features include RFQs, shipment records, pro forma, partner tracking, support, stock, content, export, audit and private SQLite backup. Notification delivery needs separate authorized webhook configuration.
- Customization is schema-based: brand, logo, hero image, colors, corner radius, contact, optional sections, bilingual copy and catalogue content. It is not an unrestricted drag-and-drop layout/code editor. Core safety messages and site navigation remain protected.

## Tests
Run `npm test` for isolated HTTP/SQLite regression, enterprise operations and Website Editor tests. Tests start local servers with synthetic passwords and temporary databases, then clean up. They do not write production data. Run `node --check` on all JS/MJS files for syntax checks. Real desktop/mobile visual testing of the authenticated backend still requires a working browser and hosted or local server; no production security certification is claimed.
