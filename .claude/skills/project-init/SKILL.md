---
name: project-init
description: >
  Meta-skill: reads project architecture docs and plan, then adapts all base .claude/skills/ and .claude/rules/
  templates to fit the specific project's tech stack, structure, and conventions.
  TRIGGER when: user explicitly invokes /project-init, or asks to customize/adapt the .claude skills/rules for a new project.
  DO NOT TRIGGER when: user is working on features, writing code, or reviewing — this is a one-time setup tool.
  Also distinct from /starter-init, which swaps brand placeholders and cleans starter traces — /project-init
  re-targets the agent orchestration templates themselves (rules, agents, skills) for a different tech stack.
argument-hint: "(no arguments needed, reads project context automatically)"
allowed-tools: Read, Write, Edit, Grep, Glob, Bash(cat*), Bash(ls*)
model: opus
---

# Project Init — Adapt Skills & Rules to a New Project

## Role

Meta-skill that reads a project's architecture docs and plan, then adapts the base `.claude/skills/` and `.claude/rules/` templates to fit the specific project.

## When to Use

When you copy this `.claude/` skeleton into a new project（尤其是技術棧不同於本 starter 的專案）and need to customize the skills and rules for that project's tech stack, structure, and conventions. 若只是「用本 starter 開新客戶站」（同技術棧、換品牌），用 `/starter-init` 即可，不需要本 skill。

## Invocation

```
/project-init
```

No arguments needed. The skill reads project context automatically.

## Process

### Step 1: Discover Project Context

Read the following files (skip if not found):

1. `AGENTS.md` or `CLAUDE.md` — repo guidelines
2. `README.md` / `docs/` — project overview, tech stack, roadmap
3. `package.json` — dependencies, scripts
4. `tsconfig.json` / framework config（`astro.config.mjs`、`vite.config.ts`…）— build configuration

### Step 2: Analyze & Map

From the discovered context, extract:

| Item | Where to Apply |
| --- | --- |
| **Tech stack**（framework, language, hosting） | Rules: `frontend.md`（+ 若有後端，新增 `backend.md`） |
| **Project structure**（directory layout） | Rules: `frontend.md` |
| **Build/dev commands** | Rules: all; Agents: `coder`, `tester`; Skill: `develop` |
| **Testing tools** | Rules: `test.md`; Agent: `tester` |
| **不變量**（本 starter 的交接乾淨度/SEO；其他專案的等價紀律） | Rules: `frontend.md` / 專屬檔; Agents: `reviewer`, `auditor` |
| **UI patterns**（styling approach, tokens） | Rules: `frontend.md`; Agent: `designer`（grounding） |
| **CI/CD pipeline** | Rules: `global.md`; `AGENTS.md` |
| **Naming conventions** | Rules: `global.md` |

### Step 3: Propose Changes

Present a table of proposed changes to the user:

```
| File | Section | Action | Summary |
|------|---------|--------|---------|
| .claude/rules/frontend.md | Tech Stack | Update | Astro 6 → <new stack> |
| .claude/agents/coder.md | Verify Command | Update | <new commands> |
| ... | ... | ... | ... |
```

**Wait for user confirmation before applying.**

### Step 4: Apply Changes

Update each file according to the approved changes. For each file:

1. Read the current base template content.
2. Replace project-specific sections（tech stack, structure, commands, invariants, patterns）.
3. Keep generic sections intact（workflow phases, role definitions, review dimensions, Fix Cycle）.
4. Write the updated file.

### Step 5: Verify & Report

1. List all files updated.
2. Highlight any gaps（e.g., "No testing framework detected — `test.md` left as placeholder"）.
3. Suggest next steps（e.g., "Run `/develop` to start your first task"）.

## What This Skill Updates

- **Rules**: `global.md`（語言/commit 慣例/決策框架）、`frontend.md`（技術棧/結構/慣例/不變量）、`seo.md`（若新專案仍是網站；否則替換為對應的品質不變量檔）、`test.md`。
- **Agents**: `coder`（rules 清單、verify command、hard boundaries）、`tester`（test stack、locations）、`reviewer`（技術維度）、`auditor`（稽核維度 — 本 starter 的 `handoff`/`seo` 維度換成新專案的等價面向）、`designer`（grounding：token 來源、icon 系統、資產路徑）。
- **Skills**: `develop`（intent 訊號的路徑、phase commands）、`bump-ver`（版本檔清單）。

## What This Skill Does NOT Change

- Workflow phases（the development lifecycle is universal）.
- Role boundaries（coders don't test, testers don't code, reviewer is read-only, auditor is read-only）.
- Review output format（CRITICAL / SUGGESTION structure、🟢🟡🔴 TL 建議）.
- Orchestration model（`develop` dispatches agents; the Fix Cycle lives in `develop`）.
- `project-init`（this file — stays unchanged）.

## Template Base

This skill assumes the `.claude/` directory follows this base structure（本 starter 的「Astro 靜態單一 scope、交接優先」骨架）:

```
.claude/
├── rules/
│   ├── global.md
│   ├── frontend.md      # 含交接乾淨度不變量
│   ├── seo.md
│   └── test.md
├── agents/
│   ├── coder.md  tester.md  reviewer.md  auditor.md  designer.md
│   └── references/designer/{pencil-mockup,logo,icon,banner}.md
├── hooks/block-ps-herestring.js
└── skills/
    ├── develop/           # SKILL.md (router) + references/{code-cycle,design}.md
    ├── bump-ver/
    ├── starter-init/      # 本 starter 專屬（開新客戶站）；換技術棧時評估保留或移除
    └── project-init/SKILL.md    # this file (stays unchanged)
```

To use on a new project: copy the entire `.claude/` directory, then run `/project-init`.
