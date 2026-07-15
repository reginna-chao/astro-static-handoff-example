## Global Development Rules

### Language

- Code identifiers, commit messages, branch names: English.
- User-facing content (UI, docs, comments, and ALL assistant/bot replies — chat, PR, and issue comments): 繁體中文（台灣）.
- Code comments: English for technical, 繁體中文 acceptable for business logic explanations.

### Git Hygiene

- Always `git add` new files before committing (except `.env`, secrets).
- Follow conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- Run `pnpm lint`, `pnpm typecheck`, and `pnpm test` before pushing.

#### Branch & Worktree Hygiene

- **Branch fresh from `origin/main` by default.** Unless the user explicitly names a base or asks you to continue an existing branch, start every task by `git fetch origin` then branching from `origin/main`. Never build your change on top of whatever branch/worktree happens to be checked out.
- **Never inherit another task's commits.** Before your first commit, confirm `git log --oneline origin/main..HEAD` contains only your own work. If the current worktree/branch already carries unrelated in-progress commits, cut a fresh branch from `origin/main` first.
- **Name branches meaningfully:** `<type>/<short-kebab-slug>` — a conventional-commit category plus a concise English task slug (e.g. `feat/news-pagination`, `fix/header-scroll-flicker`). Never keep an opaque auto-generated worktree name as the PR branch.

### Self-Improvement

- When file architecture changes, update the corresponding `.claude/rules/*.md`.
- When adding new patterns or conventions, update `AGENTS.md` accordingly.

### File References

- Always use repo-root relative paths (e.g., `src/components/Header.astro:42`).
- Never use absolute paths in chat or documentation.

### Code Quality

#### Architecture

- Single Responsibility: each function, module, and component does one thing. If a name needs "and" to describe it, split it.
- Explicit layering: keep page composition (`src/pages/`), reusable structure (`src/components/`), configuration (`src/config/`), and pure logic (`src/lib/`) separate. Do not mix concerns in one file.
- Depend on abstractions: brand/site facts live in `src/config/site.ts` and `@theme` tokens — components never hardcode them.
- Prefer composition (slots, props) over deep component hierarchies.
- No god components: if a `.astro` file exceeds ~200 lines, extract sub-components or move logic to `src/lib/`.

#### Performance

- No redundant I/O: never read the same data source (collection, file) multiple times in one render when one read suffices.
- Batch over loop: `getCollection()` once, then map — no per-item reads.
- No unnecessary recomputation: expensive values used more than once are computed once at build time.
- Measure before optimizing: no caching/memoization complexity without evidence of a bottleneck.

#### Lifecycle & Resource Cost（靜態站版）

This is a static site — there is no server budget to burn, but there IS a **visitor budget**: main-thread time, layout shift, and battery. The recurring-cost rules translate as:

- **Core Web Vitals are the cost ceiling.** Any change that risks LCP (hero hidden by an animation initial state), CLS (image without dimensions), or INP (long tasks in component `<script>`) is treated like a budget overrun — fix the design, don't ship it.
- **On-demand over preemptive**: JS runs on interaction or on intersection (`IntersectionObserver`), not on load, unless the effect is genuinely above the fold.
- **Per-page loading**: heavy libraries (GSAP) load only on pages that use them — component `<script>` gives this for free; never move effect imports into `BaseLayout`.
- **Timers & listeners**: every `setInterval` / long-lived listener needs a justification and a cleanup path; scroll/resize handlers must be rAF-throttled and `passive`.
- **prefers-reduced-motion is a hard gate**, not a nice-to-have — every animation respects it.

#### Side Effects

- Component `<script>` blocks are the only place client-side effects live. Make the effect obvious from the component name.
- Entry in, cleanup out: every acquired resource (listener, timer, observer, GSAP context) has a cleanup path.
- No hidden global state: scripts must not mutate `window` except documented, deliberate APIs.
- Build scripts (`scripts/*.mjs`) declare their side effects (files written) in the header comment; core logic stays in exported pure functions.

#### Data Access

- Repeating structured content goes through Content Collections with a schema (`src/content.config.ts`); pages never parse raw files ad-hoc.
- Validate at boundaries: collection schemas validate frontmatter; `src/config/site.ts` is the single source of brand/site facts.
- Do not over-fetch: select only the fields the page renders.

### Decision Framework

Testability > Readability > Simplicity > Consistency > Performance > Maintainability

### Code Modification Workflow (Mandatory)

Any code modification — **regardless of size** — must go through the full cycle:

1. **Write** (coder agent) → 2. **Typecheck/Lint** → 3. **Test** (tester agent, where applicable) → 4. **Review** (reviewer agent) → 5. **Fix cycle** for CRITICAL findings → 6. **Report** to user

"Size too small" is NEVER a valid reason to skip review. A one-line fix is subject to the same cycle as a 500-line feature.

**Only exceptions:**
- Pure typo fixes in user-facing strings.
- Pure comment / doc changes that touch no executable code.
- The user explicitly authorizes bypass ("skip review", "just write the code") — for that task only.

**Enforcement route:**
- `/develop` is the single entry. It runs the full lifecycle in one session, dispatching the `coder` / `tester` / `reviewer` / `auditor` agents, and holds every user gate itself.
- The Fix Cycle lives in `/develop` (`references/code-cycle.md`), not in the agents.
- If the user dispatches a single agent directly, follow that agent's own scope — but still run `pnpm typecheck && pnpm lint` and report issues before finishing.

**Self-check before the final report:** ask yourself "did I skip review because the change was small?" If yes, go back and run review.
