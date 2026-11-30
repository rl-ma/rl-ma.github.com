# FolioForge — GitHub Personal Website Redesign Studio

FolioForge is a GitHub OAuth-connected workspace that connects directly to your personal website repository, automatically detects its tech stack, and gives you a live visual redesign studio to refine colors, typography, layout structure, and source code before committing or opening a Pull Request.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Your Phase 1 preferences have been locked into this plan. Please review the remaining defaults below before approving so we can begin building.

- **Confirmed Decision 1 (Connection Method)**: Build a GitHub OAuth web application that connects to your GitHub account to browse repositories, inspect files, and push changes back to GitHub.
- **Confirmed Decision 2 (Primary Goal)**: Focus on visual look-and-layout redesign (theme tokens, typography pairings, color palettes, spacing/layout adjustments, and live responsive preview) alongside direct source editing and unified diff review.
- **Confirmed Decision 3 (Unknown Tech Stack)**: Include an automatic repository Stack Analyzer that inspects root configuration files (`package.json`, Astro/Hugo/Jekyll configs, Tailwind stylesheets, or plain `index.html`) to adapt editing and preview behavior automatically.
- **Recommended Default 1 (Safe Publishing)**: Default to creating a new redesign branch (e.g., `redesign/visual-refresh`) and opening a GitHub Pull Request so your live site stays protected until you merge, while still offering direct commits to the active branch when preferred.
- **Recommended Default 2 (Public Repo Inspection Before OAuth)**: Allow entering any public `owner/repo` to inspect its stack and test visual redesigns right away (with CSS/patch download), while signing in via GitHub OAuth unlocks private repos, your full repository list, and direct commits/PRs.

---

## 1. Overview & Core Concept

- **What It Does**: Connects to your GitHub account via a popup OAuth flow, lists your repositories with smart filtering for personal websites (such as `username.github.io` and web projects), detects the site's framework and styling setup automatically, and opens an interactive Visual Redesign Studio with a live responsive preview, design-token controls, code editor, unified diff viewer, and GitHub publishing drawer.
- **Target Audience / Persona**: Developers, designers, and creators who host their personal portfolio or website on GitHub and want a focused visual workbench to modernize its styling and layout without cloning locally or guessing which stylesheet controls what.
- **Key Value**: Bridges visual design iteration and real Git version control—every palette, font, and layout adjustment maps cleanly to inspectable CSS/source changes that you can preview across desktop, tablet, and mobile viewports and publish directly to GitHub as a clean commit or Pull Request.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Connect & Select Repository**:
   - On arrival, users see a clean Repository Launcher with a primary **Connect GitHub** button (opens GitHub OAuth directly in a popup) and a secondary quick-inspect input for any public `owner/repo`.
   - If GitHub OAuth environment secrets are not yet configured in AI Studio, an inline setup guide displays the exact callback URLs and required environment variable names without blocking public repo exploration.
   - Once signed in, the user searches and filters their repositories (`All`, `Public`, `Private`, `Websites`), picks a repository and branch, and launches the studio.
2. **Automatic Tech-Stack Audit**:
   - Upon opening a repository, the Stack Analyzer scans the repository tree and config files to identify the framework (React/Vite, Next.js, Astro, Hugo, Jekyll, or plain HTML/CSS), styling engine (Tailwind CSS, plain CSS, SCSS), entry HTML/layout files, and primary stylesheet targets.
   - A concise summary strip displays the detected stack and primary style files as quiet unboxed metadata (e.g., `Astro · Tailwind CSS · branch: main · 42 files`).
3. **Visual Redesign & Live Preview**:
   - **Visual Studio Mode**: A centered responsive preview canvas (`Desktop 1440px`, `Tablet 768px`, `Mobile 390px`) renders the site live inside a sandboxed iframe with in-memory asset and stylesheet resolution.
   - **Design Inspector (Right Panel)**: Organized into four focused sections—*Style Presets* (curated editorial, minimalist, architectural, and monochrome palettes), *Color Tokens* (canvas, surface, primary ink, muted ink, accent), *Typography* (display/body Google Font pairings, base size, heading scale, measure), and *Layout Geometry* (max container width, section rhythm spacing, corner radius, header alignment).
   - Adjusting any visual control immediately updates the live preview and stages clean, idiomatic CSS custom property / stylesheet changes (either updating detected `:root` tokens or staging a clean `redesign-theme.css` linked cleanly into the site's entry file).
4. **Direct Code Editing & Diff Inspection**:
   - **Code Mode**: Browse the repository file tree in the left sidebar, filter files by name, edit HTML/CSS/JS/TS/Markdown directly in a monospaced editor with line numbers, and see a live count of staged modifications.
   - **Diff Mode**: Inspect every staged file change with clear line-by-line additions and deletions before publishing, with one-click revert per file.
5. **Publish to GitHub**:
   - Click **Publish Changes** to open the publishing drawer, enter a commit message, and choose either **Create Redesign Branch & Open Pull Request** (recommended default) or **Commit Directly to Branch**.
   - On success, display the real GitHub commit or Pull Request link so the user can review and merge immediately.

### Visual Identity & Theme

- **Aesthetic Direction**: Utilitarian editorial developer workbench—crisp, architectural precision inspired by modern code and design tools, putting the user's own website preview at center stage.
- **Color Palette & Mood (60-30-10 Discipline)**:
  - *Light-First Default with Dark Mode Toggle*: Both modes backed by Tailwind v4 `@custom-variant dark` and complete surface/text/border pairs.
  - *60% Neutral Canvas*: `--background` soft alabaster `#FAFAFA` (dark `#0B0F17`).
  - *30% Structural Surfaces*: `--surface` pure white `#FFFFFF` (dark `#111827`) separated by 1px hairline borders `#E4E4E7` (dark `#1F2937`).
  - *10% Accent Budget*: `--primary` Cobalt Ink `#1D4ED8` (dark `#3B82F6`) reserved strictly for primary buttons, active studio tabs, and focus rings; semantic green (`#16A34A`), amber (`#D97706`), and crimson (`#DC2626`) always paired with explicit text labels for git diff and publish states.
- **Typography & Hierarchy**:
  - *Display & UI Headings*: `Plus Jakarta Sans` (SemiBold 600 / Bold 700), tight tracking, `text-wrap: balance`.
  - *Body & Controls*: `DM Sans` (Regular 400 / Medium 500) at 13px–15px for crisp inspector scannability.
  - *Code, Diffs & Metrics*: `JetBrains Mono` with `tabular-nums` for file paths, line numbers, viewport widths, and git counters.
- **Component Styling & Layout**:
  - *Top Bar Contract*: Single-row three-zone header—left brand/repository breadcrumb (`FolioForge / owner / repo`), center single-line mode links (`Studio`, `Code`, `Diff`), right primary CTA (`Publish Changes` or `Connect GitHub`).
  - *Zero-Pill & Single-Elevation Restraint*: All metadata (branch, stack, file counts, timestamps) rendered as clean unboxed text separated by `·`. Flat panels divided by 1px hairlines with zero nested card-in-card clutter or thick left accent stripes.
- **Interactive Feedback & Motion**:
  - Smooth 150ms–200ms transitions on viewport width resizing, inspector section switching, and panel draws using compositor-only `transform`/`opacity` animations.
  - Complete loading skeletons for repo lists and file trees, clear empty states when no files are staged, and non-blocking inline banners for API errors or publish confirmations.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Stack-Aware Preview & Safe CSS Token Injection**
  - *Chosen Approach*: Static HTML/CSS sites render directly in the sandboxed preview with local stylesheets and relative images resolved from the repo; compiled frameworks (React, Next.js, Astro, Hugo) render a live design-system & layout preview hydrated with the repository's real title, navigation, copy, and stylesheet tokens, while writing edits directly to the repository's detected CSS/theme files.
  - *Why*: Running arbitrary third-party build toolchains inside a browser studio is slow and brittle across unknown stacks, whereas stack-aware token extraction + direct CSS/source editing works reliably across every personal website framework.
  - *Alternatives Considered*: Full remote container builds per repo (too slow and unsupported inside a lightweight web studio).

- **Decision 2: Server-Proxied GitHub OAuth & Session Boundary**
  - *Chosen Approach*: An Express backend handles OAuth authorization URL construction, `state` verification, token exchange, and all authenticated GitHub REST API calls, issuing an opaque in-memory session token to the client over verified `postMessage`.
  - *Why*: Keeps `GITHUB_CLIENT_SECRET` and raw GitHub access tokens strictly on the server while remaining immune to third-party cookie blocking inside cross-origin preview iframes.
  - *Alternatives Considered*: Storing tokens in browser `localStorage` (insecure) or relying solely on unpartitioned cookies (prone to silent blocking inside iframes).

- **Decision 3: Pull Request First, Direct Commit Optional**
  - *Chosen Approach*: Default the publish drawer to creating a new branch and opening a GitHub Pull Request, with a toggle for direct branch commits.
  - *Why*: Personal websites often auto-deploy from `main` via GitHub Pages, Vercel, or Netlify; PRs give users a safe preview deployment and easy rollback.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                        Browser Client (React + Vite)                         │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │  Top Bar: [Brand / Repo Breadcrumb] — [Studio | Code | Diff] — [CTA]  │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌──────────────────┐  ┌──────────────────────────────┐  ┌────────────────┐  │
│  │  Left Sidebar    │  │  Central Workspace Viewport  │  │ Right Inspector│  │
│  │  • Repo & Branch │  │  • Live Sandboxed Preview    │  │ • Theme Presets│  │
│  │  • Stack Summary │  │    (Desktop/Tablet/Mobile)   │  │ • Color Tokens │  │
│  │  • File Tree &   │  │  • Code Editor (Line Nums)   │  │ • Typography   │  │
│  │    Search Filter │  │  • Unified Diff Reviewer     │  │ • Layout Scale │  │
│  └────────┬─────────┘  └──────────────┬───────────────┘  └───────┬────────┘  │
│           └───────────────────────────┼──────────────────────────┘           │
│                                       ▼                                      │
│              Client Studio State (In-Memory Auth Token, Active Repo,         │
│              File Cache, Staged Edits Map, Visual Design Token State)        │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │ HTTPS JSON + Bearer Session Token
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                     Express Backend Server (Port 3000)                       │
│                                                                              │
│  ┌─────────────────────────────┐      ┌───────────────────────────────────┐  │
│  │ Auth & Session Controller   │      │ GitHub Repository Proxy API       │  │
│  │ • GET /api/auth/status      │      │ • GET  /api/github/repos          │  │
│  │ • GET /api/auth/github/url  │      │ • GET  /api/github/repo/:o/:r/tree│  │
│  │ • GET /auth/github/callback │      │ • GET  /api/github/repo/:o/:r/file│  │
│  │ • POST /api/auth/logout     │      │ • POST /api/github/repo/:o/:r/pub │  │
│  │ (In-memory CSRF state &     │      │ (Validates owner/repo/path,       │  │
│  │  server-side token store)   │      │  batches Git tree commits & PRs)  │  │
│  └──────────────┬──────────────┘      └─────────────────┬─────────────────┘  │
└─────────────────┼───────────────────────────────────────┼────────────────────┘
                  │                                       │
                  ▼                                       ▼
      GitHub OAuth Endpoints                    GitHub REST API v3
  (authorize & access_token)           (repos, git trees, blobs, refs, pulls)
```

### Data Model & State

- **Auth Session**: `{ sessionId, githubAccessToken, user: { login, name, avatarUrl, htmlUrl }, expiresAt }` stored strictly on the server; client receives only `{ sessionToken, user }` held in React state memory.
- **Repository Snapshot**: `{ owner, name, fullName, defaultBranch, activeBranch, isPrivate, description, htmlUrl, stackProfile, tree: RepoTreeNode[] }`.
- **Stack Profile**: `{ framework, stylingEngine, entryHtmlPath, primaryCssPath, previewMode: 'direct-html' | 'adaptive-studio', detectedFiles: string[] }`.
- **Staged Edit Map**: `Record<filePath, { originalContent, currentContent, sha, isNew }>` tracking all visual-token CSS updates and manual code edits cleanly in one unified changeset.
- **Visual Redesign Tokens**: `{ presetId, canvasBg, surfaceBg, textPrimary, textMuted, accentColor, displayFont, bodyFont, baseFontSize, headingScale, contentMaxWidth, sectionGap, borderRadius, headerLayout }`.

### Interactive Component & State Mapping

- **GitHub OAuth Popup Flow**: Clicking *Connect GitHub* calls `/api/auth/github/url`, opens GitHub's authorize URL directly in a popup, and listens for a verified same-origin `postMessage` from `/auth/github/callback` to populate the in-memory session token and load repositories.
- **Repository Search & Public Repo Loader**: Typing in the search bar filters the user's repos client-side by name/description/visibility; submitting an `owner/repo` string loads any public repository directly through the backend GitHub proxy.
- **Stack Analyzer & File Loader**: Selecting a repo fetches its branch tree and key config files in parallel, populates the Stack Profile, loads the primary HTML and CSS files into the cache, and builds the initial sandboxed preview.
- **Visual Inspector → Staged CSS Sync**: Changing any preset, color, font, or layout slider updates the Visual Redesign Tokens, regenerates the clean CSS block (updating existing `:root` custom properties or staging a dedicated redesign stylesheet linked from the entry HTML), refreshes the live iframe preview immediately, and increments the staged changes counter.
- **Code Editor & Diff Reviewer**: Editing a file updates the Staged Edit Map in real time; switching to *Diff* computes line-level additions/deletions per modified file and provides per-file *Revert* actions.
- **Publish Drawer**: Validates commit message and branch name, sends all staged file modifications in one atomic Git Data API commit (creating blobs, tree, commit, and branch ref), and optionally opens a Pull Request against the base branch, returning the live GitHub URL and clearing staged edits on success.

### Security & Trust Safeguards

- **Server-Side Secret & Token Isolation**: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and every user's GitHub OAuth access token stay exclusively on the Express backend (never exposed to client bundles or browser storage), with `.env.example` documenting only variable placeholders.
- **OAuth CSRF & Origin Verification**: Every GitHub OAuth flow generates a single-use cryptographic `state` nonce verified on callback, and the popup callback delivers the opaque app session token strictly to the application's exact `APP_URL` origin rather than a wildcard.
- **Input Validation & Sandboxed Preview**: Backend proxy routes strictly validate GitHub owner, repository, branch, and file path parameters against allowlisted characters and target only `https://api.github.com`, while live website previews render inside a restricted sandboxed iframe (`sandbox="allow-scripts"`) without `allow-same-origin` so untrusted repository scripts cannot access the studio app or session token.
