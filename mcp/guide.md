# AS Design UI · guide for AI agents

AS Design UI turns one brand colour into a complete light and dark website theme, with components, layered
artwork and a motion system. Use these rules when you build or restyle a page with it.

## Tokens
- Get the theme with `get_theme` for the brand colour. Put the CSS in the page once.
- Style UI chrome only with the semantic roles: `--background`, `--surface`, `--text`, `--muted`, `--border`,
  `--primary`, `--primary-hover`, `--primary-pressed`, `--primary-subtle`, `--focus-ring`, `--accent`, and the
  matching `--on-*` colour for text on each. Use raw scale steps (`--brand-500`) only for artwork and gradients.
- Dark mode is `[data-theme="dark"]` on `<html>`. Never hard-code a colour that has a token.

## Type and layout
- Geist for Latin text; IBM Plex Sans Arabic for Arabic, with `dir="rtl"`, letter-spacing 0 and mirrored arrows.
- Pill buttons (`border-radius:100px`), bordered cards on `--surface`, 1 px `--border` lines between sections.
- Touch targets at least 44 × 44 px; a visible `:focus-visible` ring in `--focus-ring`; no horizontal scroll at 360 px.

## Motion
- One orchestrated entrance when the page loads. After it, motion only answers an action (hover, click, toggle).
  Do not fade every section in on scroll.
- Curves: `--ease: cubic-bezier(.22,1,.36,1)` by default, `--ease-back: cubic-bezier(.34,1.36,.64,1)` for
  indicators, `--ease-spring: cubic-bezier(.5,1.6,.4,.9)` for playful moments.
- One personality per piece. The biggest element leads; smaller ones follow, quicker. Keep a group's stagger
  under about 700 ms. Exits are shorter than entrances and use an ease-in.
- Add the runtime from `get_motion_runtime` once, then presets from `get_motion_preset`.
- `prefers-reduced-motion: reduce` must show every element in its final state with no movement.

## Quality floor
- Text contrast at least 4.5:1 in both modes (the `on-*` tokens pick black or white for that).
- Check the page at 1280 px and 390 px, in light and dark.
