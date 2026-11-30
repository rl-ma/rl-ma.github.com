# Ruilei Ma — Personal Portfolio & Blog

An interactive personal portfolio and Markdown journal featuring real-time WebGL2 **surface-stable fractal dithering** over a 3D coastal architecture scene that transitions smoothly across four evenly anchored times of day (`05:30 Dawn` → `11:15 Daylight` → `17:00 Dusk` → `22:45 Nocturne`), plus a dedicated **Blog** section whose backdrop stays locked at **05:30 Dawn**.

- **Repository:** https://github.com/rl-ma/rl-ma.github.com
- **Live Site (GitHub Pages):** https://rl-ma.github.io
- **Blog Direct Link:** https://rl-ma.github.io/#blog

---

## Modular Architecture

Each layer is self-contained and interchangeable so you can update content, palettes, or 3D geometry independently:

| Module | Purpose |
| --- | --- |
| **`src/content/profile.ts`** | All portfolio info (bio, education, core stack, experience, showcase of skills & projects, contact, chapters) |
| **`src/content/blog/*.md`** | Standalone Markdown blog posts (auto-discovered at build time) |
| **`src/content/blogLoader.ts`** | Frontmatter parser, read-time estimator, and newest-first post loader |
| **`src/theme/timePalette.ts`** | Time-of-day color stops (`Dawn`, `Daylight`, `Dusk`, `Nocturne`) & interpolation |
| **`src/scene/sceneBuilder.ts`** | Interchangeable 3D coastal sanctuary, oculus, sea stacks, water, and sky meshes |
| **`src/scene/rippleScheduler.ts`** | Randomized open-water ripple location & interval scheduler |
| **`src/scene/ditherShader.ts`** | Surface-stable fractal halftone, water ripple, and sky GLSL shaders |
| **`src/hooks/`** | Reusable `useAutoPlay` state machine and `usePortfolioRouter` (hash/subdomain routing) |

---

## How to Publish & Update Blog Posts (Markdown)

Every blog post lives as a plain Markdown (`.md`) file inside **`src/content/blog/`**. You do **not** need to edit any code or index files—Vite automatically discovers every `.md` file in that folder during the GitHub Pages build, sorts posts newest-first, calculates reading time, and publishes them.

### Add a New Post Directly on GitHub
1. Open **`src/content/blog/`** in your GitHub repository.
2. Click **Add file → Create new file** (or **Upload files** to drop in an existing `.md` file).
3. Name the file using a date prefix and URL slug, for example:
   `src/content/blog/2026-12-05-my-article-title.md`
4. Paste your frontmatter and Markdown content using the template below, then commit to `main`:

```markdown
---
title: Your Article Title
date: 2026-12-05
summary: A concise 1–2 sentence preview shown on the Blog index.
draft: false
---

Write your opening paragraph here.

## Section Heading

- Bullet points with **bold** and *italic* formatting
- Inline `code` and [external links](https://example.com)

> Callouts and blockquotes render with clean editorial framing.

```sql
SELECT * FROM my_table LIMIT 10;
```
```

### Supported Frontmatter Fields
| Field | Required | Description |
| --- | --- | --- |
| `title` | Yes | Headline displayed on the index and article page |
| `date` | Yes | Publication date in `YYYY-MM-DD` format (controls newest-first sorting) |
| `summary` | Optional | Short preview excerpt (auto-generated from the first paragraph if omitted) |
| `readTime` | Optional | Custom label (e.g. `4 min read`); auto-estimated from word count if omitted |
| `slug` | Optional | Custom URL slug (`#blog/<slug>`); defaults to the filename without the date prefix |
| `draft` | Optional | Set `draft: true` to hide an unfinished post from the live site |

### Edit or Delete an Existing Post
- **Edit:** Click any `.md` file in **`src/content/blog/`**, click the pencil (**Edit**) icon, and commit to `main`.
- **Delete:** Open the `.md` file and select **Delete file** from the `...` menu, or set `draft: true` to unpublish it temporarily.

---

## How to Update Your Portfolio Info Directly on GitHub

### 1. Personal Summary, Education, Experience, Showcase & Contact
Open **`src/content/profile.ts`** and edit `PORTFOLIO_PROFILE`:

- **Summary & Education:** `name`, `role`, `location`, `educationBadge`, `summaryHeadline`, `summaryBody`, `coreStack`, `education` (`institution`, `program`, `years`)
- **Experience:** Add or edit entries inside `RAW_EXPERIENCES` in any order—they are **automatically sorted reverse-chronologically** (most recent leftmost/first) based on `period` (or optional `startDate`/`endDate` ISO overrides)
- **Showcase (Skills & Previous Projects):** Update `showcaseItems` (`title`, `category`, `detail`, and optional `link` / `linkLabel` for project URLs)
- **Contact & Meta:** `email`, `phoneDisplay`, `phoneHref`, `linkedinUrl`, `linkedinHandle`, `languages`, `interests`

All desktop, tablet, and mobile views update automatically from `src/content/profile.ts`.

### 2. Resume PDF
1. Upload your new PDF into **`public/`** (e.g., `public/Ruilei-Ma-CV.pdf`, or replace `public/assets/aistudio/MMA-Ruilei-Ma_01da6d9f.pdf`).
2. Update `cvPdfUrl` in **`src/content/profile.ts`** to match the path under `public/`.

### 3. Colors & Time-of-Day Themes
Open **`src/theme/timePalette.ts`** to adjust any time stop's paper, ink, accent, sky, or water colors.

### 4. Browser Tab Title & Social Preview
Open **`index.html`** and update `<title>`, `<meta name="description">`, `og:title`, and `og:description`.

---

## Blog URL & Subdomain Options (`blog.rl-ma.github.io` vs Custom Domain)

GitHub Pages **does not support nested sub-subdomains under `*.github.io`** (such as `blog.rl-ma.github.io`). Working options:

1. **Free on `github.io`:**
   - **Single-repo Blog route:** `https://rl-ma.github.io/#blog` (live now, zero extra maintenance).
   - **Subpath project repo:** Create a separate repo named `blog` under `rl-ma`, served at `https://rl-ma.github.io/blog/`.
2. **True `blog.` Subdomain (Custom Domain):**
   - Point your apex domain (e.g. `yourdomain.com`) to `rl-ma/rl-ma.github.com` via GitHub Pages `A` records.
   - Add a DNS **`CNAME`** record for **`blog`** pointing to **`rl-ma.github.io`**.
   - **Built-in subdomain detection:** `src/hooks/usePortfolioRouter.ts` automatically detects any `blog.*` hostname and opens straight into the **Blog** section locked at **05:30 Dawn**.

---

## GitHub Pages Deployment

The included workflow at **`.github/workflows/deploy.yml`** builds the Vite app (`npm run build` → `dist/`) and publishes to GitHub Pages on every push to `main` (or `master`).

1. Push this project to `https://github.com/rl-ma/rl-ma.github.com`.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push any commit to publish automatically.

---

## Local Development

```bash
npm install
npm run dev      # Starts dev server on http://localhost:3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # Production build into dist/
npm run preview  # Preview production build locally
```
