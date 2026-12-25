# Aman Joshi - Portfolio Website

A modern, single-page portfolio website for Aman Joshi, a CPA/Audit professional. Built as a static site with Vite and Eta, featuring a clean design, dark mode toggle, and mobile-responsive layout showcasing professional experience, skills, certifications, and projects.

## Features

- **Single-Page Layout** - Smooth scroll navigation with anchor links for seamless user experience
- **Dark Mode Toggle** - System-aware theme switching with localStorage persistence (no flash)
- **Mobile Responsive** - Adaptive layout with mobile navigation drawer and optimized touch interactions
- **Decap CMS Integration** - Git-based headless CMS for easy content editing without code changes
- **Dynamic Content** - Page title, section titles/subtitles, contact links, and all content loaded from CMS JSON files
- **Fully Editable Sections** - Every section's title and subtitle customizable via CMS admin panel
- **SEO Optimized** - Open Graph meta tags, semantic HTML, and optimized page structure
- **Template-Based Architecture** - Reusable Eta partials for the page shell and sections
- **Type-Safe** - Full TypeScript support with strict mode enabled
- **Professional Sections** - Hero, About, Skills, Experience, Projects, Certifications, Education, Contact

## Tech Stack

| Technology            | Purpose                                                           |
| --------------------- | ----------------------------------------------------------------- |
| Vite 8                | Dev server and static production build                            |
| Eta 4                 | Server-side template rendering at build time                      |
| Node 26               | Runtime for the build and the two OAuth functions                 |
| TypeScript            | Type-safe development with strict compiler options                |
| Decap CMS 3.20.0      | Git-based headless CMS for content management                     |
| Google Fonts          | Inter (headings) and Open Sans (body) for professional typography |
| CSS Custom Properties | Theme system with dark/light mode support                         |

## Getting Started

### Prerequisites

- Node 26 and npm
- Git for version control

### Installation

```bash
git clone https://github.com/amanjoshi632/amanjoshi632.github.io.git
cd amanjoshi632.github.io
npm ci
```

### Running Locally

```bash
# Site
npm run dev                 # http://localhost:5173

# CMS (only needed to edit content locally)
npx -y decap-server         # terminal 1
npm run dev                 # terminal 2
# CMS admin: http://localhost:5173/admin/
```

## Commands

| Command             | Purpose                            |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Vite dev server with Eta rendering |
| `npm run build`     | Production build into `dist/`      |
| `npm run preview`   | Serve the production build locally |
| `npm test`          | Node test runner                   |
| `npm run typecheck` | TypeScript check, no emit          |
| `npm run lint`      | Biome lint and format check        |

## Project Structure

```text
index.html                  Page shell with Eta tags
404.html                    Not-found page
vite.config.ts              Vite config with the Eta plugin and two inputs
lib/eta-plugin.ts           Eta render plugin, dev reload and /admin/ rewrite
lib/config.ts               Non-CMS config (nav, theme, CTAs, footer)
lib/content.ts              CMS content types and loader
lib/view-model.ts           Everything the templates need, precomputed
lib/oauth.ts                Pure OAuth helpers
api/auth.ts                 GitHub OAuth start function
api/callback.ts             GitHub OAuth callback function
templates/partials/*.eta    Head, header, hero, sections and footer
content/*.json              CMS-managed content
public/admin/               Decap CMS entry and schema
public/uploads/             CMS-uploaded media
src/main.ts                 Theme toggle, mobile nav and footer year
src/styles.css              Theme and layout styles
test/*.test.ts              Content, view model, render, build, OAuth and API tests
.github/workflows/ci.yml    Lint, typecheck, test and build on every PR
```

## How Rendering Works

`content/*.json` → `lib/content.ts` → `lib/view-model.ts` → Eta templates through `lib/eta-plugin.ts` → `dist/`.

A broken or missing content file fails the build, so Vercel keeps the last good deploy live. The site is static; the only server code is the two OAuth functions for the CMS login popup.

## Customization

### Editing Content via CMS

Most content is managed through Decap CMS at `/admin/`:

- **Site Info** - Name, title, description, profile photo, resume
- **About** - Section title/subtitle, introduction, career goals, highlights
- **Skills** - Section title/subtitle, 4 skill categories with items
- **Experience** - Section title/subtitle, work history with achievements
- **Projects** - Section title/subtitle, project entries with highlights
- **Certifications** - Section title/subtitle, ongoing and completed certifications
- **Education** - Section title/subtitle, education history
- **Contact** - Section title/subtitle, email, phone, location, and unlimited social links

> **Note:** Every section has editable `sectionTitle` and `sectionSubtitle` fields, allowing complete customization of headings without code changes.

### Code-Only Configuration

Some layout elements are configured in `lib/config.ts`:

- Navigation links
- Hero CTA buttons
- Footer tagline and quick links
- Theme colors

### Theme Colors

Modify the `theme` object in `lib/config.ts`:

```typescript
theme: {
  primary: "#1F2933",    // Charcoal (headings, buttons)
  secondary: "#6B7280",  // Cool Grey (subtext)
  accent: "#0EA5A4",     // Teal (links, accents)
  background: "#FAFAFA", // Off-White (page background)
  surface: "#FFFFFF",    // White (card backgrounds)
}
```

### Adding New Sections

1. Add content fields to `content/*.json` and the matching type in `lib/content.ts`.
2. Create a partial in `templates/partials/`.
3. Include it in `index.html` and add an anchor to `lib/config.ts`.

## Environment Variables

| Variable             | Required   | Description                                 |
| -------------------- | ---------- | ------------------------------------------- |
| GITHUB_CLIENT_ID     | Production | GitHub OAuth App client ID (for CMS)        |
| GITHUB_CLIENT_SECRET | Production | GitHub OAuth App client secret (for CMS)    |
| ALLOWED_ORIGIN       | Production | Site origin; the OAuth token goes only here |

## Deployment

Vercel Hobby project `amanjoshi632`. It builds on every push to `main` with `npm run build` and serves `dist/`. The CMS login callback is `https://amanjoshi632.vercel.app/api/callback`.

### CMS Production Setup

1. Create a GitHub OAuth App for the portfolio repository.
2. Set the callback URL to `https://amanjoshi632.vercel.app/api/callback`.
3. Add the three environment variables above in Vercel (Production only).
4. Keep `local_backend: true` in `public/admin/config.yml`; Decap only uses it on localhost.
5. Set `base_url` in `public/admin/config.yml` to the production origin.

## Dependency Updates

Renovate runs from GitHub Actions twice a day (06:00 and 18:00 UTC) using a GitHub App token. It reads `.github/renovate.json`, holds new releases for 7 days, auto-merges minor and patch updates after CI, and leaves major updates as open PRs. It also tracks the Decap CMS unpkg pin in `public/admin/index.html` and the Renovate engine version in `.github/workflows/renovate.yml`.

## Manual Update Check

- `npm outdated`
- `npm view decap-cms version` and compare with the pin in `public/admin/index.html`
- Bump the action SHAs in `.github/workflows/ci.yml` and `.github/workflows/renovate.yml`

## Browser Support

- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Author

abhishek1337chatterjee <abhishek1337chatterjee@gmail.com>
