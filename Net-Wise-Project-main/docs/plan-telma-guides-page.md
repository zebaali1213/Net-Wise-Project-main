# Plan: Telma device hardening guides page

## Goal

Replace the Zeba-style “start scan” flow on Telma with a **responsive grid of seven guide cards**. Each card: icon (emoji), title, short description, **link styled as primary button** to the matching `.docx` in `project_files/`. Styling must stay aligned with [css/global.css](css/global.css) tokens (`--color-primary`, `.btn-primary`, card borders/shadows like existing Telma results).

## Files to touch

| File | Action |
|------|--------|
| [telma.html](telma.html) | Remove overlay, popup, old tool area; add guides section + seven cards; drop `js/telma.js` script tag; update `<title>` / meta / header copy |
| [css/telma.css](css/telma.css) | Remove obsolete rules (`#telma-tool-area`, start/results/popup); add `.telma-guides`, `.telma-guides-grid`, `.telma-guide-card` (+ BEM modifiers), responsive `grid-template-columns` |
| [js/telma.js](js/telma.js) | Replace body with empty IIFE **or** delete file and remove script tag (prefer remove script tag + delete/minimal `telma.js` to avoid 404 if others reference it—**only** `telma.html` references it) |
| [css/global.css](css/global.css) | Remove `#telma-popup` from the three popup selector groups (~lines 713, 750, 763) so dead selectors are not left behind |

Optional: remove duplicate [Css/telma.css](Css/telma.html) if the repo uses it elsewhere (currently [telma.html](telma.html) links to `css/telma.css` only).

## Document paths (verified)

- `project_files/AccountProtection.docx`
- `project_files/AppBrowser.docx`
- `project_files/DeviceSecurity.docx`
- `project_files/Firewall.docx`
- `project_files/OsSecurity.docx`
- `project_files/Virus-ThreatProtection.docx`
- `project_files/Wi-FiSecurity.docx`

## Layout / CSS behaviour

- **Container:** `max-width: 880px`, horizontal padding matching `#telma-header`, bottom margin ~56px.
- **Grid:** `display: grid; gap: 1.25rem; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));` so wide view shows multiple columns; narrow view collapses to one column (vertical stack).
- **Card:** white background, `border-radius: 12px`, `border: 1px solid var(--color-border)`, `box-shadow: var(--shadow-sm)`, internal `display: flex; flex-direction: column;` with `min-height` optional; **push CTA to bottom** with `margin-top: auto` on the link wrapper or on the anchor when it’s the last flex child.
- **Icon row:** circular area mirroring `.telma-icon-circle` but smaller (e.g. 56px), `background-color: var(--color-primary-light)` or primary with white emoji—keep accessible contrast.
- **CTA:** `<a class="btn-primary telma-guide-card__link" href="...">Open guide</a>` — reuse global `.btn-primary`; add a class if you need `text-align: center` or full-width on mobile (`width: 100%` in `@media (max-width: 480px)`).

## HTML structure

- Keep existing nav + footer.
- Remove: `#tool-running-overlay`, `#telma-popup`, `#telma-tool-area` (start button, results).
- `<main>`: keep `#telma-header` (update subtitle + intro paragraph); add `<section id="telma-guides" class="telma-guides">` with `<h2 class="visually-hidden">…</h2>` and `<ul class="telma-guides-grid">` containing seven `<li><article class="telma-guide-card">…</article></li>` for valid list semantics.

## Accessibility

- Card titles as `<h3>` (outline: h1 Telma → h2 in header could stay “Device hardening guides” visible, guides section uses visually hidden h2).
- Link text “Open guide” is repetitive; acceptable if each card’s `<h3>` precedes it in DOM. Alternatively: “Open Account protection guide” per card.

## Execution order

1. Update `telma.html`.
2. Rewrite `css/telma.css` for guides (preserve `#telma-header` / `.telma-icon-circle` rules).
3. Edit `global.css` to strip `#telma-popup` selectors.
4. Remove `telma.js` script from `telma.html`; delete or empty `js/telma.js`.

---

## Appendix A: Proposed `css/telma.css` (replace file)

Keep header block; replace tool/popup/results rules with:

```css
/* Guides section + responsive grid */
.telma-guides {
  max-width: 880px;
  margin: 0 auto 56px;
  padding: 0 32px;
}

.telma-guides-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-lg);
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}

.telma-guide-card {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  background-color: var(--color-white);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: var(--space-lg);
  box-shadow: var(--shadow-sm);
}

.telma-guide-card__icon {
  width: 56px;
  height: 56px;
  margin: 0 auto var(--space-md);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.75rem;
  background-color: var(--color-primary-light);
  border-radius: var(--radius-full);
  border: 1px solid rgba(33, 126, 170, 0.12);
}

.telma-guide-card__title {
  margin: 0 0 var(--space-sm);
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--color-dark);
  text-align: center;
}

.telma-guide-card__desc {
  margin: 0 0 var(--space-lg);
  flex: 1 1 auto;
  font-size: var(--font-size-sm);
  color: var(--color-text-light);
  line-height: 1.55;
  text-align: center;
}

.telma-guide-card__link {
  margin-top: auto;
  width: 100%;
  box-sizing: border-box;
  text-decoration: none;
}

@media (max-width: 768px) {
  .telma-guides {
    padding: 0 20px;
  }
}

@media (max-width: 600px) {
  .telma-guides-grid {
    grid-template-columns: 1fr;
  }
}
```

(Merge with existing `#telma-header` / `.telma-icon-circle` rules from current `telma.css`; remove `#telma-tool-area`, `#telma-start-btn`, `#telma-results`, `#telma-popup` blocks.)

## Appendix B: `global.css` edits

In the three comma-separated selector lists that include `#telma-popup`, remove `#telma-popup` and `#telma-popup[hidden]` as appropriate so lists stay valid (no double commas).

## Appendix C: `telma.html`

Remove: `tool-running-overlay`, `telma-popup`, `telma-tool-area` (entire section), `<script src="js/telma.js" defer></script>`.

Add guides section HTML as described in the table above (seven `<li>`/`<article>` cards with `href` paths from the Document paths section).

---

*This file was generated in Plan mode. Switch to **Agent mode** and ask to “implement docs/plan-telma-guides-page.md” to apply changes automatically.*
