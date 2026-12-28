# Ruhee Pharma 5.1 — Corporate website
Professional pharmaceutical import and distribution catalogue in Kinshasa, Democratic Republic of the Congo.

- [Live homepage](https://mek-khondakar.github.io/ruhee-pharma/)
- [Dedicated product catalogue](https://mek-khondakar.github.io/ruhee-pharma/products.html)
- [Preview archive](https://mek-khondakar.github.io/ruhee-pharma/preview-5.1/)

## Public deployment
GitHub Pages publishes the main branch root. The homepage contains category links and corporate information, no individual product cards. The dedicated catalogue includes 39 products, search and category filters, grid/list, favorites, comparison, quotation preparation, galleries and product detail pages. Existing assets and old Git history are preserved. French/English, light/dark/system themes and mobile navigation remain available.

The Pages deployment is static. Staff login, inventory writes, partner approval, private tracking and automated external notifications require separately configured Node.js/SQLite hosting. Do not place customer data, credentials or private databases in this public repository. Quotations on the static site prepare email or WhatsApp; they are not automatically submitted.

Developed by Yeasin Khondaker.

## 5.2 — Full backend and Website Editor (deployment-ready source)
The Node.js 24 + SQLite backend is now included in `backend/`. Start with `npm start` after privately setting your owner password. The staff workspace includes a versioned bilingual Website Editor, with logo, banner, colors, contact settings and section visibility, draft/publish and publication history. See [backend setup and deployment](backend/README.md).

**Hosting status:** GitHub Pages remains static and cannot execute this server or persist database edits. The backend must be deployed separately to a persistent HTTPS host. No passwords, live database, customer records or private secrets are included. Run `npm test` for isolated API/database regression.

## Supabase hosted backend
The production GitHub Pages site now uses the Ruhee Pharma Supabase Free project via a public, publishable API configuration and server-authorized Edge Function. The old Node/SQLite backend remains available for local deployment. Website changes publish from the admin workspace to PostgreSQL and are fetched by the same public URLs on page load. See [Supabase setup and scope](supabase/README.md).

### 6.1 UI refinement
Responsive compact contact form, mobile quick navigation with cart and saved shortcuts, catalogue card actions and availability wording, accessible hero pagination and playback progress, illustrative warehouse visual, and staff interface styling. The warehouse visual is illustrative, not a photograph of the company. Existing backend and email configuration are unchanged.
