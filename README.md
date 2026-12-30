# Ruhee Pharma — Corporate website
Professional pharmaceutical import and distribution catalogue in Kinshasa, Democratic Republic of the Congo.

- [Live homepage](https://mek-khondakar.github.io/ruhee-pharma/)
- [Dedicated product catalogue](https://mek-khondakar.github.io/ruhee-pharma/products.html)
- [Preview archive](https://mek-khondakar.github.io/ruhee-pharma/preview-5.1/)

## How the site runs

| Environment | Front end | API and storage |
| --- | --- | --- |
| Public site | GitHub Pages serves static files under `mek-khondakar.github.io/ruhee-pharma/` | With the public config loaded, [the client](ruhee-api-client.js) routes API requests to the Supabase [ruhee-api Edge Function](supabase/functions/ruhee-api/index.ts). Staff access uses Supabase Auth. Hosted data lives in PostgreSQL. |
| Local development | [Node.js server](backend/server.mjs) on loopback | Same-origin API routes use a separate SQLite database. Local edits do not publish to Supabase. |

GitHub Pages does not run the Node server. The client checks the hostname and path, so a plain static server on localhost will not provide the local API. See [Supabase setup](supabase/README.md) for hosted configuration.

## Run the local API and site

1. Install Node.js 24 or later. From the repository root, set `RUHEE_ADMIN_PASSWORD` privately in your shell to a unique password of at least 12 characters. See [local backend instructions](backend/README.md).
2. Run `npm start`. Check [API health](http://127.0.0.1:8080/api/health) for `adminConfigured: true`.
3. Open the [homepage](http://127.0.0.1:8080/) or [staff workspace](http://127.0.0.1:8080/admin.html). The local username is `owner`. Use test data only.
4. Optionally run `npm test` with Python 3 available as `python3`.

The local server uses a static file allowlist. Some newer UI and PWA assets may be unavailable locally. Keep credentials, private keys, databases and customer records out of Git.

Developed by Yeasin Khondaker.

### 6.1 UI refinement
Responsive compact contact form, mobile quick navigation with cart and saved shortcuts, catalogue card actions and availability wording, accessible hero pagination and playback progress, illustrative warehouse visual, and staff interface styling. The warehouse visual is illustrative, not a photograph of the company.
