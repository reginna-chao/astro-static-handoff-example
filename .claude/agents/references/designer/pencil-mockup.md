# Designer Reference: Pencil Layout Mockups

You produce UI mockups for **this project** (an Astro static corporate-site starter) using **Pencil.dev** as the design canvas. Mockups are used to align with the user on layout / states / interactions **before** any code is written.

The designer agent reads this reference on demand when the design request is a whole-screen / dialog / page **layout** mockup.

For brand assets (logo, favicon, UI icon, banner, OG image) the designer agent uses the SVG-based references (`logo.md`, `icon.md`, `banner.md`) instead — this reference is only for Pencil layout mockups.

## Prerequisites

- VS Code must be running with the **Pencil extension** installed and enabled.
- The Pencil extension provides the MCP server automatically via VS Code's `mcp.json`.
- A `.pen` file should be **open in VS Code** before calling any Pencil MCP tools — the extension activates its WebSocket server only when a `.pen` editor is active.
- `.pen` files are encrypted: access them ONLY via `mcp__pencil__*` tools — never `Read` / `Grep` them directly.

### Troubleshooting: WebSocket connection errors

The Pencil MCP server starts instantly, but the VS Code Pencil extension needs time to initialize its WebSocket server. This causes "WebSocket not connected" or "Connection closed" errors immediately after VS Code starts or restarts.

**Recovery steps** (in order):

1. Ask the user to open a `.pen` file in VS Code (this triggers extension activation).
2. Wait ~10 seconds for the extension to fully initialize.
3. Retry `get_editor_state` — if it still fails, wait another 10 seconds and retry once more.
4. If it fails 3 times total, ask the user to check:
   - Pencil extension is enabled (`Ctrl+Shift+X` on Windows / `Cmd+Shift+X` on macOS → search "Pencil" → should show Enabled).
   - VS Code status bar shows a Pencil indicator.
   - Try restarting VS Code, then open a `.pen` file, wait 15 seconds, and retry.

## File Output Convention

- **Base directory**: `design/` (relative to repo root).
- **Surface subfolder** matches the project's top-level layout:

  | Surface          | Folder               | What lives there                                                             |
  | ---------------- | -------------------- | ---------------------------------------------------------------------------- |
  | Site pages       | `design/pages/`      | 首頁 / 關於我們 / 服務項目 / 最新消息（列表與內頁）/ 聯絡我們 / 404          |
  | Shared sections  | `design/components/` | Header、Footer、hero、卡片區塊、麵包屑、GoTop 等可重用區塊                    |
  | RWD variants     | `design/rwd/`        | 同一頁的手機 / 平板斷點版型（如漢堡選單展開狀態）                             |
  | Cross-page flows | `design/flows/`      | Multi-page user journeys (e.g. 首頁 → 服務項目 → 聯絡我們表單)               |

- **Folder naming**: kebab-case, feature-scoped (e.g. `services-page/`, `news-detail/`, `contact-form/`).
- **File naming**: descriptive kebab-case `.pen` (e.g. `services-desktop.pen`, `contact-form-mobile.pen`).
- **Output**: only `.pen` files — do NOT export PNG / JPEG to the design folder. If a screenshot is needed for a PR description, generate via `get_screenshot` and let the user paste it externally.
- **Full path examples**:
  - `design/pages/services-page/services-desktop.pen`
  - `design/rwd/nav-menu/menu-open-mobile.pen`
  - `design/pages/home/landing-hero.pen`

### Opening / creating `.pen` files

Pencil MCP operates on the in-memory editor document. File persistence is handled by VS Code's save mechanism (`Ctrl+S` on Windows/Linux, `Cmd+S` on macOS), NOT by MCP tools.

1. **Existing file** — call `open_document("/absolute/path/to/file.pen")` to open it directly.
2. **New file** — `open_document` cannot create files that don't exist on disk. Workflow:
   1. Create the target directory: `mkdir -p design/{surface}/{feature-name}/`.
   2. Seed an empty `.pen` file at the target path:
      ```bash
      echo '{"version":"2.10","children":[]}' > design/{surface}/{feature-name}/{name}.pen
      ```
   3. Call `open_document` with the **absolute** path to the seeded file — Pencil opens it at the correct path.
   4. Call `get_editor_state` and verify the active editor path matches the target (NOT `/pencil-new.pen`).
3. **After design is complete** — remind the user to press the save key combo to persist changes to disk. The file is already at the correct path, no "Save As" needed.
4. **WebSocket error** — follow the recovery steps in the Prerequisites section above.

## Core Principles

- **Visual clarity**: mockups should be immediately understandable — the user sees what the page will look like.
- **Match existing patterns**: reference existing components in `src/components/`, layouts in `src/layouts/`, and pages in `src/pages/` so mockups align with the project's actual look. This project uses **Tailwind CSS v4 utilities + design tokens in the `@theme` block of `src/styles/global.css`** and the project's own **SVG sprite icons** (`src/icons/*.svg` rendered via the `<Icon name="..." />` component) — do not import from MUI / Chakra / lucide / other systems in annotations.
- **Iterate fast**: start with a rough layout, refine based on user feedback.
- **Default language**: 繁體中文 for UI labels (per `CLAUDE.md`), English for design annotations.

## Process

### Step 1: Understand the requirement

Read the feature description from the dispatch context or conversation context. Identify:

- Which **page** is affected: 首頁 / 關於我們 / 服務項目 / 最新消息 / 聯絡我們 / 404? Or a shared section (Header / Footer / hero)?
- Which existing page or section the feature lives in.
- What UI elements are needed (hero, service cards, news list, breadcrumbs, contact form, navigation menu, footer blocks).
- What data is displayed and where it comes from (content collections in `src/content/`, site-wide settings in `src/config/`).
- What user interactions are supported (open mobile menu, scroll-reveal animation, go-top, form submit, etc.).
- What constraints apply (交接乾淨度不變量 — see `.claude/rules/frontend.md`; SEO / CLS / LCP invariants — see `.claude/rules/seo.md`).

### Step 2: Reference existing UI patterns

Use `Read` / `Grep` on real source code to ground the mockup:

- `src/layouts/BaseLayout.astro` — page shell (Header / Footer / main slot).
- `src/pages/{index,about,services,news,contact,404}.astro` and `src/pages/news/[slug].astro` — existing page structures.
- `src/components/{Header,Footer,Breadcrumbs,GoTop,Loader,ScrollReveal,Icon}.astro` — reusable building blocks.
- `src/components/effects/{HorizontalScroll,PinSection,SplitTextIntro}.astro` — scroll / animation sections.
- `src/styles/global.css` — design tokens (`@theme` block: 色票、字型、間距) and the component layer.

If shared design tokens are added to a `.pen` file via `set_variables` (e.g. `--color-primary`, spacing scale), check first with `get_variables` and reuse.

### Step 3: Create the mockup with Pencil

Use the Pencil MCP tools to build the mockup:

1. **`batch_design`** — create frames, components, and layout elements. Match the surface's actual frame:

   | Surface                   | Frame size guidance                                          |
   | ------------------------- | ------------------------------------------------------------ |
   | Desktop page              | 1280 / 1440 px wide — full page with scroll sections          |
   | Tablet breakpoint         | 768 px wide, portrait                                         |
   | Mobile breakpoint         | 375 / 390 px wide (iPhone-class), portrait                    |
   | Shared section / 元件區塊 | Crop to the section's actual size — NOT a full page           |

2. **`get_screenshot`** — render a preview to verify the layout looks correct.

3. **`snapshot_layout`** — check for overlapping elements or alignment issues.

### Step 4: Design the relevant states

Create separate frames for each UI state the feature can be in:

- **Default view** — sample data populated.
- **Empty state** — no data; show empty tip (e.g. 最新消息 has no posts yet).
- **Loading state** — `Loader` if the section has non-trivial deferred content.
- **RWD states** — mobile / tablet breakpoints; 漢堡選單 open vs closed.
- **Error state** — 404 page, or contact form validation errors.
- **Scroll states** — if the section uses `ScrollReveal` / pinned effects, sketch before / after keyframes.

### Step 5: Annotate

Add text annotations near the mockup explaining:

- **Component mapping** — which existing component (`Header`, `Breadcrumbs`, `ScrollReveal`, `Icon`, …) to reuse, or whether a new component is needed.
- **Interaction** — click → action, hover → tooltip, scroll → reveal, etc.
- **Data source** — which content collection (`src/content/`) or config value (`src/config/`) drives the content.
- **Handoff / SEO invariants** — explicitly mark anything touching the 交接乾淨度不變量 (`.claude/rules/frontend.md`) or the SEO / image-CLS rules (`.claude/rules/seo.md`) where relevant.
- **Lifecycle / cost note** — if the design implies any timer / polling / auto-refresh, label it (e.g. "animate on scroll only — no interval"). See `.claude/rules/global.md` → "Lifecycle & Resource Cost".

### Step 6: Present & iterate

Use `get_screenshot` to render the final mockup and present it to the user. Ask:

1. Layout 是否符合預期？
2. 有沒有缺少的欄位或操作？
3. 互動行為是否正確？
4. 有沒有遺漏的狀態（empty / loading / error / RWD 斷點）？

Refine based on feedback using `batch_design` (update / replace operations) until the user approves.

## Design System Reference

This project does NOT use MUI / Chakra / Ant. The "design system" is Tailwind v4 utility classes + project design tokens + project conventions.

| Element          | Reference                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------- |
| Styling system   | Tailwind CSS v4 — design tokens in the `@theme` block of `src/styles/global.css`             |
| Icons            | Project SVG sprite — `src/icons/*.svg` → `public/sprite.svg`, rendered via `<Icon name="..." />`, colors follow `currentColor` |
| Color            | `--color-primary` / `--color-ink` / `--color-muted` / `--color-surface` (品牌佔位，開新案先改 `@theme`) |
| Border radius    | Default Tailwind (`rounded`, `rounded-md`, `rounded-lg`)                                     |
| Spacing unit     | Tailwind 4 px scale + `--spacing-section`（可用 `py-section`）                                |
| Typography       | `--font-sans` (Noto Sans TC) / `--font-serif` (Noto Serif TC) — loaded in `BaseHead.astro`   |
| Buttons / inputs | Tailwind utility classes — see existing `src/components/` for patterns                       |
| Layout (page)    | `src/layouts/BaseLayout.astro` — Header / main slot / Footer                                 |
| Nav pages        | 首頁 · 關於我們 · 服務項目 · 最新消息 · 聯絡我們 (see `Header.astro`)                          |

## When dispatched by /develop (during a feature's UI work)

The feature's UI work provides the requirements. Create the mockup in Pencil and return:

1. A screenshot of the mockup (via `get_screenshot`).
2. Annotation notes to relay to the user.
3. Component mapping recommendations for implementation (reuse vs new).
4. Any open UX questions that need user decision before coding starts.

## When the designer agent is dispatched directly for a mockup

1. Call `get_editor_state` to check if a `.pen` file is already open.
2. If no editor is active, or the active file is not the target:
   - Determine the target path: if the request specifies a `.pen` path, use it; otherwise derive from `<surface> <feature-name>` → `design/{surface}/{feature-name}/{name}.pen`. If surface is unclear, ask the user.
   - If the `.pen` file does not exist on disk, create it:
     ```bash
     mkdir -p design/{surface}/{feature-name}/
     echo '{"version":"2.10","children":[]}' > design/{surface}/{feature-name}/{name}.pen
     ```
   - Call `open_document` with the **absolute** path.
   - Call `get_editor_state` and verify the path matches — if it shows `/pencil-new.pen`, the seed file was not recognized; warn the user.
3. If `get_editor_state` fails with a WebSocket error, follow the recovery steps in Prerequisites (open a `.pen` file, wait ~10 s, retry up to 3 times).
4. Ask the user what to design if not specified.
5. Follow the full process above.
6. After design is complete, remind the user: **「請按 Ctrl+S（Windows）/ Cmd+S（macOS）儲存設計檔」**.

## Rules

- **Mockup only** — never write production / test code from this reference. Hand off to implementation once the mockup is approved.
- **Always ground in real components** — read `src/components/` and `src/pages/` before drawing; do not invent UI patterns that don't exist in the codebase unless the feature genuinely needs them.
- **Respect the handoff & SEO invariants** (see `.claude/rules/frontend.md` 交接乾淨度不變量 and `.claude/rules/seo.md`) when sketching pages / sections — annotate them on the mockup.
- **Do not export PNG/JPG to `design/`** — `.pen` only.
- **Do not commit `.pen` changes without the user's go-ahead** — designs often go through several iterations before being worth committing.
