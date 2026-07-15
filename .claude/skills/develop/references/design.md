# /develop Reference: DESIGN Orchestration

For DESIGN-intent requests (brand assets, add-icon, or visual-style exploration). You (the `/develop` orchestrator) triage and align direction with the user, then dispatch the **`designer`** agent for actual asset production, and finish with Review & Deliver. **Never create SVG / `.pen` / design assets yourself** — the `designer` agent does, routing internally by asset type (see `.claude/agents/designer.md`). See `SKILL.md` §2 for stop discipline.

## Mode triage

| User says | Mode |
| --- | --- |
| 「我要 favicon / touch icon / OG image / banner / logo」 | **Brand assets** — specific list |
| 「幫專案設計品牌資源」 | **Brand assets** — full set |
| 「我需要一個 download icon」「Header 多加一個 search icon」 | **Add icon** — single UI icon |
| 「不喜歡現在的風格 / 配色」「想討論視覺方向」「不確定該用什麼」 | **Style consultation** |

---

## Mode 1: Brand Assets

### Phase 1 — Scope & Brief
1. **Confirm the asset list** — only what the user asked for. Map each to how the `designer` agent will make it（favicon/logo/touch icon = SVG via logo ref; UI icon set = SVG via icon ref; README banner / OG = SVG via banner ref）.
2. **Check existing brand** — `ls public/ public/images/ src/icons/ 2>/dev/null`; extract the existing logo, brand colors（`src/styles/global.css` 的 `@theme` token）, icon style. Reuse — don't recreate what exists.
3. **Compile a focused brief**: existing brand（logo path / `--color-primary` 系列 / style）, assets to create, spec constraints（OG 1200×630、touch icon 180×180、sprite icon 為單色 currentColor）.
4. **Present the brief. Wait for user confirmation.**

### Phase 2 — Delegate to `designer`
- **Logo needed (none exists / 佔位要換):** dispatch `designer` for the logo first → present → user approves → then dispatch the rest in parallel carrying the approved brand forward.
- **Logo exists (reuse):** dispatch the needed `designer` calls in parallel, each given the existing logo/colors as `context`.
- Dispatch template — pass `request`（the specific asset）+ `context`（project, brand reference path, palette, style keywords）.

→ Continue to **Review & Deliver**.

---

## Mode 2: Add Icon

### Phase 1 — Context check
1. Find the existing set: `ls src/icons/ 2>/dev/null`.
2. Have the `designer` agent（or a quick read）extract current style: stroke width, linecap/linejoin, viewBox, color approach（本專案慣例：24 viewBox、`currentColor`、stroke-width 2）, filled/outlined.
3. Present findings（location, count, style, grid）+ the requested icon. Confirm if non-trivial; skip the ceremony if straightforward.

### Phase 2 — Delegate
Dispatch `designer` with the specific icon(s), explicit style-matching instructions, and the path to existing icons for reference. For a single icon it produces 2–3 targeted options rather than a full set.

→ Continue to **Review & Deliver**.

---

## Mode 3: Style Consultation

### Phase 1 — Understand the concern (don't jump to solutions)
Ask open-ended: 「現在的風格哪裡不對？太嚴肅？太花？太無聊？」「想要的感覺是？」「有沒有喜歡的網站風格？」. Audit existing `@theme` tokens（colors, fonts, spacing）, existing assets, UI components. Identify the gap.

### Phase 2 — Explore directions
Present **3 distinct text mood boards**（Colors / Font / Feel / Icons / Similar-to）. You may produce these yourself — they are text, not assets.

### Phase 3 — Refine
Mix/iterate per feedback（"A 的配色 + B 的 icon 風格"）; propose 3 new if all rejected. Iterate until 「OK, 就這個」.

### Phase 4 — Produce (optional)
Ask 「要開始製作嗎？需要哪些資產？」. Yes → switch to **Mode 1** with the agreed direction as the brief（dispatch `designer`）. No → persist the agreed direction by dispatching the `designer` agent with the decided palette / font / icon-style / references as `context`, asking it to write `docs/design/style-direction.md`.（`/develop` never writes files itself — see `SKILL.md` §1; the `designer` agent has `Write`.）

→ If producing, continue to **Review & Deliver**.

---

## Review & Deliver (shared — always the final stage)

### Review
After the `designer` agent(s) return:
1. **Asset inventory** table — asset / file / status.
2. **Consistency check**（multiple assets）: same palette? compatible weight/style? logo recognizable at all sizes?
3. **Integration checklist** — only items relevant to what was produced: favicon `<link>`（BaseHead 已有，通常只需換檔）、touch icon、OG image（1200×630，`SITE.ogImage`）、README banner markdown、sprite icon（放進 `src/icons/` 後 `pnpm sprite` 重建、`/demo/icons.html` 確認）。
4. **Present. Wait for approval.**

### Deliver
1. **Copy assets** to project（suggest paths, confirm with user）: `public/favicon.svg`、`public/images/logo.svg`、`public/images/og-img.png`、`public/images/touch-icon.png`、`src/icons/*.svg`。
2. **Generate integration snippets** — only for approved assets; 若換色系同步提醒更新 `@theme` 的 `--color-*`。
3. **Ask the user about committing** the new assets.（Designs iterate — never commit without go-ahead.）
4. **Retro offer (once).** After the commit decision, ask ONCE whether to run a retrospective of this run. Declined → drop it silently, never re-offer, NEVER auto-run. Accepted → `Read` `references/retro.md` and follow it in this session（conclusions only — applying proposals is `/distill`'s job）.

## Rules
- **Never create assets directly** — always dispatch the `designer` agent.
- **Always triage first.** **Check existing assets** before creating. **Review & Deliver is mandatory.**
- Don't over-ask in Add-icon; don't under-ask in Style consultation.
- **Carry brand forward** — first asset's approved style informs the rest.
