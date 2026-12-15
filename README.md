# Serendiva Journeys – website

A fast, static travel website built with [Astro](https://astro.build), following the Serendiva Journeys Software Requirements Specification (SRS). It runs on free services only: Cloudflare Pages (hosting), GitHub (code and content), Google Apps Script and Sheets (enquiries), and a Git-based CMS (content editing).

## What's inside

| Path | What it is |
| --- | --- |
| `src/pages/` | Pages: home, tours, tour detail, destinations, transport, about, contact, thank you, policies, 404 |
| `src/components/` | Header, footer, WhatsApp button and phone bar, cards, hero, reviews |
| `src/content/` | Editable content: `tours/`, `destinations/`, `vehicles/`, `reviews/` (Markdown files) |
| `src/data/` | `site.json` (business details, WhatsApp, form endpoint), services, team, why-us |
| `src/assets/images/` | Images. The current SVG artwork is **placeholder** art: replace with real photos |
| `src/styles/global.css` | Design tokens (colours, fonts, spacing), buttons, forms, animations |
| `public/admin/` | The CMS (`/admin`): Sveltia CMS and its `config.yml` |
| `public/_headers` | Security headers for Cloudflare Pages |
| `apps-script/Code.gs` | Google Apps Script that receives the enquiry form, saves to Google Sheets and sends emails |

## Run it locally

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # production build into dist/
```

Node 20 or newer is required.

## Before launch: replace the placeholders

Edit these in the CMS (Site settings) or directly in the files:

- `src/data/site.json`: WhatsApp number, email, phone, location, SLTDA number. Set `previewBanner` to `false`.
- Tours, vehicles: real durations, prices (`priceFrom`, `priceTransfer`, `priceDay`), inclusions.
- Photos: upload real photos in the CMS (they replace the placeholder SVGs).
- `src/data/team.json` and the About page story.
- Policy pages: `src/pages/terms.md`, `cancellation.md`, `privacy.md`.
- `astro.config.mjs` and `public/robots.txt`: the live domain.

## Deployment (free)

1. **Accounts.** Create GitHub, Cloudflare and Google accounts in the client's name. Turn on two-factor authentication.
2. **GitHub.** Create a private repository and push this project.
3. **Cloudflare Pages.** Workers & Pages → Create → Pages → Connect to Git → choose the repository. Framework preset **Astro**, build command `npm run build`, output directory `dist`. Every push to `main` now deploys automatically.
4. **Enquiry backend.**
   1. Create a Google Sheet. Extensions → Apps Script. Paste `apps-script/Code.gs`.
   2. Project Settings → Script properties: `OWNER_EMAIL`, `BUSINESS_NAME`, `WHATSAPP_NUMBER`, and later `TURNSTILE_SECRET`.
   3. Run `setup()` once and approve the permissions.
   4. Deploy → New deployment → Web app → Execute as **Me**, access **Anyone**. Copy the URL.
   5. Put the URL in `site.json` → `formEndpoint` (or CMS → Site settings).
5. **Spam protection.** Cloudflare → Turnstile → add a widget for your domain. Put the site key in `turnstileSiteKey` and the secret key in the Apps Script property `TURNSTILE_SECRET`.
6. **CMS login.**
   1. Deploy the free [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth) to Cloudflare Workers (one click).
   2. Create a GitHub OAuth App with the Worker's callback URL; add the client ID and secret to the Worker.
   3. In `public/admin/config.yml` set `repo` and `base_url`.
   4. Add the client as a collaborator on the repository. They can now sign in at `/admin`.
7. **Domain (optional).** Add the domain to Cloudflare and attach it to the Pages project under Custom domains. HTTPS is automatic.
8. **Analytics and search.** Enable Cloudflare Web Analytics and put the token in `cloudflareAnalyticsToken`. Verify the site in Google Search Console and submit `/sitemap-index.xml`.
9. **Reports.** In Looker Studio, connect the bookings Google Sheet and build the dashboard (enquiries, conversion, revenue, bookings by package, vehicle, country, source).

## How booking and contact work

- **Enquiry form** (`/contact/`): pre-filled from tour and transport pages, validated in the browser, protected by Turnstile and a honeypot, and sent to Apps Script. Apps Script saves a row with a reference (for example `SJ-2027-0042`), emails the owner and sends the traveller a confirmation. If sending fails, the form keeps the data and offers WhatsApp and email.
- **WhatsApp**: floating button on every page, buttons on tours and destinations, and "Send by WhatsApp instead" on the form. Messages are pre-filled with the tour, dates and vehicle.
- **Email**: `mailto:` links with a subject, plus the automatic emails above.

## Editing content (for the client)

Go to `https://your-domain/admin`, sign in with GitHub, choose a collection (Tour packages, Vehicle categories, Destinations, Reviews, Site settings, Policy pages), edit and click **Publish**. The site rebuilds and the change is live in a minute or two. Every change is saved in the repository history.

Reviews only appear on the site when **Approved** is ticked. Only publish real reviews from guests.
