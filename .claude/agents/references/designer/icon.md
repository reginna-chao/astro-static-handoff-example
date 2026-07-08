# Designer Reference: UI Icons (SVG)

The designer agent reads this reference on demand when a request is for UI icons — an icon set, toolbar / navigation / tab bar icons, status icons, or any consistent icon family for an interface. It describes how to create consistent UI icon sets through SVG generation for app and web interfaces.

## Scope

| This reference handles | Use another reference / agent |
|---|---|
| Toolbar / action bar icons | Logos → logo reference |
| Navigation / tab bar icons | App icons → logo reference |
| Status / indicator icons | Banners → banner reference |
| Menu / list item icons | |
| Empty state illustrations (simple) | |
| Badge / chip icons | |

## Project Icon Pipeline

This project uses its own SVG sprite pipeline — approved icons are NOT consumed via any icon library:

| Stage | Location |
|-------|----------|
| Source icons | `src/icons/*.svg` (24×24, `currentColor`; existing: menu, close, chevron-down, arrow-up, phone, email, facebook, youtube) |
| Sprite build | `scripts/build-sprite.mjs` → `public/sprite.svg` (runs in `pnpm dev` / `pnpm build`, or `pnpm sprite`) |
| Usage | `<Icon name="..." />` component (`src/components/Icon.astro`) — size via Tailwind `size-*`, color follows `currentColor` |

## Output Location

All generated files saved to `.skill-archive/designer/icon/<yyyy-mm-dd-summaryname>/`:

```
.skill-archive/designer/icon/2026-03-26-site-ui/
  individual/
    map-pin.svg
    clock.svg
    instagram.svg
    external-link.svg
    ...
  sprite.svg              # SVG symbol sprite (all icons)
  preview.html            # Visual gallery
  final/
    sprite.svg
    individual/           # Copy of approved icons
```

## Design Grid & Specifications

### Base Grid: 24 × 24 dp

All icons are designed on a 24×24 grid. This is the industry standard used by Material Design, Lucide, Heroicons, and Phosphor.

```
┌────────────────────────┐
│  ┌──────────────────┐  │  Outer: 24×24 (full canvas)
│  │                  │  │  Padding: 2dp on each side
│  │   Active Area    │  │  Active: 20×20 (content area)
│  │    20 × 20       │  │
│  │                  │  │  Keyline shapes:
│  └──────────────────┘  │    Circle: r=10, centered
│                        │    Square: 18×18, centered (1dp margin)
└────────────────────────┘    Rectangle: 20×16 or 16×20
```

### Stroke Specifications

| Property | Value |
|----------|-------|
| Stroke width | **2px** (default) or **1.5px** (for denser UIs) |
| Stroke linecap | `round` |
| Stroke linejoin | `round` |
| Fill | `none` (outlined) or `currentColor` (filled variant) |
| Corner radius | 1-2px for internal corners |

**IMPORTANT:** Pick ONE stroke width for the entire set and use it consistently. New icons must match the stroke width of the existing set in `src/icons/`.

### Optical Alignment Rules

- **Circle shapes** extend to the full 20×20 active area (they appear smaller optically)
- **Square shapes** are inset 1dp (18×18) so they appear the same visual weight as circles
- **Tall/narrow icons** (e.g., pencil) may extend to 20dp height but stay ≤16dp wide
- **Wide icons** (e.g., landscape) may extend to 20dp width but stay ≤16dp tall
- **Pointed shapes** (triangles, arrows) may overshoot by 1dp to appear balanced

### Color Convention

All icons should use `currentColor` so they inherit the text color from CSS (this is also required by the project's sprite pipeline):

```xml
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
     stroke-linecap="round" stroke-linejoin="round">
```

## Workflow

### Step 1: Discovery & Requirements

Before generating, the designer agent gathers requirements from the user:

1. **Icon list** — Which icons are needed?
   - Provide names (e.g., map-pin, clock, instagram, line, external-link, download, ...)
   - Or describe by function (e.g., "聯絡我們頁需要 3 個 icon：地址、電話、營業時間")

2. **Style:**
   - Outlined (stroke only) — default, recommended
   - Filled (solid fills)
   - Duotone (filled with lighter secondary color)
   - Both outlined + filled variants

3. **Stroke width:**
   - 2px (standard, recommended)
   - 1.5px (lighter, for dense UIs)

4. **Size variants needed:**
   - 24dp only (default)
   - 24dp + 20dp (compact)
   - 24dp + 16dp (small contexts)

5. **Usage context:**
   - This project (default): drop into `src/icons/`, rebuild sprite, use via `<Icon name="..." />`
   - Standalone SVG files / design handoff

**Wait for user confirmation before proceeding!**

### Step 2: Generate Icon Set

Generate all requested icons following the grid specs.

**SVG template (outlined):**
```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
     fill="none" stroke="currentColor" stroke-width="2"
     stroke-linecap="round" stroke-linejoin="round">
  <title>icon-name</title>
  <!-- paths here -->
</svg>
```

**SVG template (filled):**
```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
     fill="currentColor" stroke="none">
  <title>icon-name-filled</title>
  <!-- paths here -->
</svg>
```

**Design principles:**
- Each icon should be recognizable at 16px display
- Consistent visual weight across all icons in the set — including the existing icons in `src/icons/`
- Avoid fine details that break at small sizes
- Use the minimum number of paths needed
- Align to pixel grid (integer coordinates where possible) for sharp rendering

**Naming:** `{icon-name}.svg`, `{icon-name}-filled.svg`

### Step 3: Create SVG Symbol Sprite

Combine all icons into a single sprite file for efficient loading (in this project, `scripts/build-sprite.mjs` produces this automatically from `src/icons/`; build one manually only for standalone preview):

```xml
<svg xmlns="http://www.w3.org/2000/svg" style="display:none">
  <symbol id="icon-map-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
    <circle cx="12" cy="10" r="3"/>
  </symbol>

  <symbol id="icon-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="9"/>
    <path d="M12 7v5l3 3"/>
  </symbol>

  <!-- ... more symbols ... -->
</svg>
```

**Usage in HTML:**
```html
<svg width="24" height="24"><use href="sprite.svg#icon-map-pin"/></svg>
```

**Usage in this project (Astro):**
```astro
---
import Icon from '../components/Icon.astro';
---
<Icon name="map-pin" class="size-5" />
<Icon name="phone" label="電話" />  {/* 有語意才給 label，否則預設 aria-hidden */}
```

### Step 4: Create HTML Preview Gallery

Generate a `preview.html` to display the full icon set:

```html
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8">
  <title>Icon Set Preview — {project}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; background: #f5f5f5; padding: 2rem; }
    h1 { text-align: center; margin-bottom: 0.5rem; color: #333; }
    .subtitle { text-align: center; color: #888; margin-bottom: 2rem; font-size: 0.875rem; }
    h2 { color: #555; margin: 2rem 0 1rem; }
    .icon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 1rem; max-width: 1200px; margin: 0 auto; }
    .icon-card { background: white; border-radius: 8px; padding: 1.25rem 0.75rem; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.06); transition: all 0.15s; cursor: default; }
    .icon-card:hover { background: #f0f4ff; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .icon-card svg, .icon-card img { width: 24px; height: 24px; margin-bottom: 0.5rem; color: #333; }
    .icon-card .name { font-size: 0.75rem; color: #888; word-break: break-all; }

    /* Size comparison */
    .size-compare { display: flex; align-items: end; gap: 2rem; margin: 1rem 0; }
    .size-compare .item { text-align: center; }
    .size-compare .item svg, .size-compare .item img { color: #333; }
    .size-compare .label { font-size: 0.7rem; color: #aaa; margin-top: 0.25rem; }

    /* Dark mode */
    .dark-section { background: #1e1e2e; padding: 2rem; border-radius: 12px; margin-top: 2rem; }
    .dark-section h2 { color: #eee; }
    .dark-section .icon-card { background: #2a2a3e; }
    .dark-section .icon-card svg, .dark-section .icon-card img { color: #e0e0e0; }
    .dark-section .icon-card .name { color: #888; }

    /* Grid overlay toggle */
    .grid-overlay { position: relative; display: inline-block; }
    .grid-overlay::after { content: ''; position: absolute; top: 2px; left: 2px; right: 2px; bottom: 2px; border: 1px dashed rgba(99,102,241,0.3); pointer-events: none; }

    /* Consistency check row */
    .consistency-row { display: flex; gap: 4px; align-items: center; margin: 1rem 0; padding: 1rem; background: white; border-radius: 8px; flex-wrap: wrap; }
    .consistency-row svg, .consistency-row img { width: 24px; height: 24px; color: #333; }
  </style>
</head>
<body>
  <h1>{project} UI Icon Set</h1>
  <p class="subtitle">{stroke_width}px stroke · {icon_count} icons · 24×24 grid</p>

  <!-- Outlined icons -->
  <h2>Outlined</h2>
  <div class="icon-grid">
    <div class="icon-card">
      <img src="individual/map-pin.svg">
      <div class="name">map-pin</div>
    </div>
    <!-- ... -->
  </div>

  <!-- Filled variants (if generated) -->
  <h2>Filled</h2>
  <div class="icon-grid">
    <div class="icon-card">
      <img src="individual/map-pin-filled.svg">
      <div class="name">map-pin-filled</div>
    </div>
    <!-- ... -->
  </div>

  <!-- Size comparison -->
  <h2>尺寸比較</h2>
  <div class="size-compare">
    <div class="item"><img src="individual/map-pin.svg" width="16" height="16"><div class="label">16dp</div></div>
    <div class="item"><img src="individual/map-pin.svg" width="20" height="20"><div class="label">20dp</div></div>
    <div class="item"><img src="individual/map-pin.svg" width="24" height="24"><div class="label">24dp</div></div>
    <div class="item"><img src="individual/map-pin.svg" width="32" height="32"><div class="label">32dp</div></div>
    <div class="item"><img src="individual/map-pin.svg" width="48" height="48"><div class="label">48dp</div></div>
  </div>

  <!-- Consistency check — all icons side by side -->
  <h2>一致性檢查</h2>
  <p style="font-size:0.8rem;color:#888;margin-bottom:0.5rem;">所有 icon 並排，檢查視覺重量是否一致（可把 src/icons/ 既有 icon 一併放進來比對）</p>
  <div class="consistency-row">
    <img src="individual/map-pin.svg">
    <img src="individual/clock.svg">
    <!-- ... all icons inline ... -->
  </div>

  <!-- Dark mode -->
  <div class="dark-section">
    <h2>深色主題</h2>
    <div class="icon-grid">
      <div class="icon-card">
        <img src="individual/map-pin.svg">
        <div class="name">map-pin</div>
      </div>
      <!-- ... -->
    </div>
  </div>
</body>
</html>
```

Open in browser:
- Windows: `start preview.html`
- macOS/Linux: `open preview.html`

### Step 5: Iterate with User

Ask the user to review:
- 「所有 icon 的視覺重量是否一致？」
- 「在一致性檢查中有沒有特別突兀的？」
- 「在 16dp 小尺寸下是否清楚辨識？」
- 「哪些需要調整？」

Based on feedback:
1. Regenerate specific icons
2. Ensure consistency across the full set (including existing `src/icons/` icons)
3. Update sprite.svg and preview.html
4. Repeat until user approves

### Step 6: Finalize & Export

Once the user approves the full set:

**6a. Create final directory:**
```bash
mkdir -p .skill-archive/designer/icon/<date-name>/final/individual
```

**6b. Copy all approved icons + sprite:**
```bash
cp individual/*.svg final/individual/
cp sprite.svg final/sprite.svg
```

**6c. Copy to project (if requested):**

The project already has an `<Icon />` component (`src/components/Icon.astro`) — no new component is needed. Drop the approved SVGs into `src/icons/` and rebuild the sprite:

```bash
cp final/individual/*.svg src/icons/
pnpm sprite   # runs scripts/build-sprite.mjs → public/sprite.svg
```

Icon name = filename without `.svg` (e.g. `src/icons/map-pin.svg` → `<Icon name="map-pin" />`).

### Step 7: Deliver Summary

Present final deliverables:

| File | Description |
|------|-------------|
| `final/sprite.svg` | Combined symbol sprite (standalone preview) |
| `final/individual/*.svg` | Individual icon files |
| Project integration | `src/icons/*.svg` + `pnpm sprite` + `<Icon name="..." />` |
| Plain HTML usage | `<svg><use href="..."/></svg>` |

All files in: `.skill-archive/designer/icon/<yyyy-mm-dd-summaryname>/final/`

---

## Design Reference

### Common UI Icon Categories

**Navigation:**
home, search, menu, back, forward, close, more-horizontal, more-vertical

**Actions:**
edit, delete, share, download, upload, copy, paste, undo, redo, save

**Status:**
check, x, alert-triangle, info, help-circle, bell, bell-off

**Media:**
play, pause, skip-forward, skip-back, volume, volume-off, image, camera

**Content:**
file, folder, book, bookmark, tag, archive, inbox, mail

**User:**
user, users, settings, lock, unlock, log-in, log-out

**Communication / Contact:**
message, send, phone, video, map-pin, clock

### Pixel-Perfect Tips

- Prefer even-number coordinates for 2px stroke (stroke centered on pixel boundary)
- For 1.5px stroke, half-pixel offsets (e.g., `x="0.5"`) may help on 2x displays
- Horizontal/vertical lines: always align to full or half pixel
- Diagonal lines: don't need pixel alignment (anti-aliasing handles them)
- Circles: center on integer coordinates, use integer radius

### SVG Optimization Checklist

- [ ] Remove unnecessary `xmlns:xlink` if not using `<use>`
- [ ] Use `currentColor` instead of hardcoded colors
- [ ] Round coordinates to max 2 decimal places
- [ ] Combine adjacent paths where logical
- [ ] Remove default attribute values (`opacity="1"`, `fill-rule="nonzero"`)
- [ ] Each icon under 500 bytes ideally
