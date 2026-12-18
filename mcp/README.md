# AS Design UI · MCP server

A remote MCP server (Streamable HTTP) on Cloudflare Workers, so AI assistants (Claude, Cursor and others) can
build pages with AS Design UI: its theme, its rules and its motion.

## Tools
| Tool | What it does |
|---|---|
| `get_design_guide` | The rules: tokens, type, layout, motion and the quality floor. |
| `get_theme` | Light and dark theme from one brand colour, as CSS or JSON. |
| `check_contrast` | WCAG contrast of two colours. |
| `list_motion_presets` | The 21 motion presets by category. |
| `get_motion_preset` | The HTML for one preset. |
| `get_motion_runtime` | The motion CSS and JS the presets need. |
| `plan_motion` | Timing for an entrance: the hero leads, the stagger stays under ~700 ms. |

The data comes from the library itself: `npm run mcp:data` rebuilds `src/data.js` and `src/palette.js` from
`palette.js`, `motion/` and the Motion Library, so the server always matches the pages.

## Deploy (free Cloudflare account)
```bash
npm run mcp:data
cd mcp && npx wrangler deploy
```
The server is then at `https://as-design-ui-mcp.<your-subdomain>.workers.dev/mcp`.
To keep it private, add a token: `npx wrangler secret put ACCESS_TOKEN`.

## Connect a client
Claude Code:
```bash
claude mcp add --transport http as-design-ui https://as-design-ui-mcp.<your-subdomain>.workers.dev/mcp
```
With a token, add `--header "Authorization: Bearer <token>"`. Other clients: add a remote MCP server with the URL.
