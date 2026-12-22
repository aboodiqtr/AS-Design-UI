# AS Design UI

One brand colour becomes a complete light and dark website theme, with components, a motion library, a motion studio, a client brief tool, an MCP server for AI assistants and a Figma plugin.

Designed and built by [Abdulrahman Sharaf Addin](https://aboodiqtr.github.io/).

## Try it

**[aboodiqtr.github.io/AS-Design-UI-Preview](https://aboodiqtr.github.io/AS-Design-UI-Preview/)**: the live site. Pick a brand colour or a preset and switch light and dark; every page follows it.

| Page | What it does |
|---|---|
| [Home](https://aboodiqtr.github.io/AS-Design-UI-Preview/#home) | The website starter: hero, work, services and contact in your theme. |
| [Theme Studio](https://aboodiqtr.github.io/AS-Design-UI-Preview/#theme-studio) | Brand colour, type, corners, density and elevation; contrast check; export CSS for both themes. |
| [Components](https://aboodiqtr.github.io/AS-Design-UI-Preview/#components) | Buttons, inputs, switches, badges, progress and avatars with copyable HTML. |
| [Motion Library](https://aboodiqtr.github.io/AS-Design-UI-Preview/#motion) | 21 original motion presets and the three curves behind them. |
| [Motion Studio](https://aboodiqtr.github.io/AS-Design-UI-Preview/#studio) | Turns a logo, illustration or photo into motion graphics and exports a video. |
| [Docs](https://aboodiqtr.github.io/AS-Design-UI-Preview/#docs) | From one colour to a first interface. |
| [Start a project](https://aboodiqtr.github.io/AS-Design-UI-Preview/#brief) | A brief for clients with no technical background (see below). |

The Motion Library is also a standalone page: [aboodiqtr.github.io/AS-Design-UI-Preview/motion](https://aboodiqtr.github.io/AS-Design-UI-Preview/motion/).

## What is in this repository

| Path | What it is |
|---|---|
| `Website Starter.html` | The whole site in one self-contained file. Works offline. |
| `Motion Library.html` | The standalone Motion Library. |
| `Open Theme.html` | A minimal theme preview. |
| `Theme.css`, `light.tokens.json`, `dark.tokens.json` | The default theme as CSS and design tokens. |
| `palette.js` | The generator: `generatePalette('#1016da')` returns the brand, accent and gray scales (50–950, OKLCH) and the semantic roles for both modes. |
| `motion/` | The motion runtime (`as-motion.css`, `as-motion.js`) and Motion Studio (`as-studio.js`). |
| `brief/` | The Start a project server (Cloudflare Worker). |
| `mcp/` | The MCP server for AI assistants (Cloudflare Worker). |
| `AS-Design-UI-Figma/`, `AS-Design-UI-Figma.zip` | The Figma plugin. |
| `src/` | The sources the pages are built from, and the build scripts. |

## Use the theme on a page

1. Export the CSS from Theme Studio (or take `Theme.css`) and link it in the page's `<head>`.
2. Style everything with the semantic roles: `--background`, `--surface`, `--text`, `--muted`, `--border`, `--primary`, `--on-primary`, `--focus-ring`, `--accent`.
3. Set `data-theme="dark"` on `<html>` for the dark theme.
4. For motion, add `motion/as-motion.css` and `motion/as-motion.js`, then paste a preset's HTML from the Motion Library. Every preset shows its end state when the visitor prefers reduced motion.

## Motion Studio

An editor: stage, inspector and a layer timeline.

- **Graphics** are split into their shapes automatically. **Photos** are cut out with an AI model (Google MediaPipe) when you click the things in them.
- Nine presets on real springs (spring pop, assemble, gravity, 3D flip, wipe, pixel build, glitch, orbit, focus pull), four feels, idle motion, hold or exit endings.
- Scene effects: camera, depth, motion blur, shadows, film grain, vignette, light sweep.
- Layers can be merged, hidden or deleted. Export as MP4 or WebM. Images never leave the browser.

The motion direction follows the principles of [iart-ai/motion-skills](https://github.com/iart-ai/motion-skills) (MIT).

## Start a project (client brief)

Clients answer plain questions in English or Arabic: what to build, the idea, who uses it, features, look and feel, timing and contact. The server writes six planning documents from the answers:

1. Product requirements
2. Technical requirements
3. App flow
4. Design brief (with an AS Design UI palette from the client's colour)
5. Backend schema (PostgreSQL, ER diagram, API)
6. Implementation plan

The owner reads them on a private page, `https://as-design-ui-briefs.3boodi-y7ia.workers.dev/admin` (also the **Owner** link in the site footer), downloads them as a zip or copies them for an AI assistant. The password is changed on that page and needs the current password.

## MCP server

AI assistants (Claude, Cursor and others) can build with AS Design UI through `https://as-design-ui-mcp.3boodi-y7ia.workers.dev/mcp`. Tools: `get_design_guide`, `get_theme`, `check_contrast`, `list_motion_presets`, `get_motion_preset`, `get_motion_runtime`, `plan_motion`. See [mcp/README.md](mcp/README.md).

Claude Code:

```bash
claude mcp add --transport http as-design-ui https://as-design-ui-mcp.3boodi-y7ia.workers.dev/mcp
```

## Figma plugin

1. Download and extract [AS-Design-UI-Figma.zip](AS-Design-UI-Figma.zip), or use the [AS-Design-UI-Figma](AS-Design-UI-Figma/) folder.
2. In Figma Desktop open a Design file and choose **Plugins > Development > Import plugin from manifest**. Select the extracted `manifest.json`.
3. Run **AS Design UI — One Color**, pick a brand colour and turn on **Live sync**.
4. Choose **Website Starter** to create light and dark prototypes for desktop (1200 × 900) and mobile (390 × 844), then **Present**. If it looks cropped, set the page's prototype device to **No device**.

For existing artwork, select frames and use **Apply Theme** to review the suggested bindings before connecting them. See the [plugin guide](AS-Design-UI-Figma/README.txt) for variable modes, updates and limits.

Files themed with an earlier version keep working: the plugin finds its variables and styles by its own stored IDs, not by their names.

## Build

The pages are built from `src/`:

```bash
npm run pages
```

That runs `src/sync_motion.py` (Motion section and Motion Studio into the Website Starter) and `src/build_motion.py` (the standalone Motion Library). `src/screens.py` and `src/brief.py` sync the extra pages and the brief into `Website Starter.html`.

Pushing to `main` publishes `Website Starter.html` and `Motion Library.html` to the preview site.

The two servers deploy to Cloudflare with Wrangler:

```bash
npm run brief:data && cd brief && npx wrangler deploy
```

```bash
npm run mcp:data && cd mcp && npx wrangler deploy
```

© Abdulrahman Sharaf Addin. All rights reserved.
