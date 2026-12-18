# Chroma Theme

Build a Light and Dark website theme from one brand color.

## Figma Desktop

1. Download and extract [Chroma.zip](Chroma.zip), or use the [Chroma](Chroma/) source folder.
2. Open a Figma Design file and choose **Plugins > Development > Import plugin from manifest**. Select the extracted `manifest.json`.
3. Run **Chroma — One Color**, pick a brand color and enable **Live sync**.
4. Choose **Website Starter** to create Light and Dark prototypes for desktop (1200 × 900) and mobile (390 × 844). Select any frame and click **Present**. If the website appears cropped, set the page’s prototype device to **No device**.

Try the project filters, hover states, scrolling links and expandable services. The mode button switches between Light and Dark at the same screen size. The brief is a preview and sends no email. For existing artwork, select frames and use **Apply Theme** to review the suggested bindings before connecting them.

See the [plugin guide](Chroma/README.txt) for variable modes, theme updates and limitations.

## Web

[Try the interactive preview](https://aboodiqtr.github.io/AS-Design-UI-Preview/). Change the brand color, switch modes or export CSS. The website saves your color and mode in this browser.

Open [Open Theme.html](Open%20Theme.html) or [Website Starter.html](Website%20Starter.html) locally in a browser. Each works offline. Browser and Figma settings are independent.

[Theme.css](Theme.css) and the [Light](light.tokens.json) and [Dark](dark.tokens.json) token files are exported snapshots. [palette.js](palette.js) contains the palette generator.

## Motion Library

Open [Motion Library.html](Motion%20Library.html) to try 21 original motion presets: buttons (glow, trace, confirm, action menu), inputs (switch, search reveal, light and dark compare), text (cascade, scramble, highlight), data (progress ring, bar and line charts, loader), cards (stack, flip), notifications, code (code tree), pricing (rolling prices), and brand (logo build, haze). Each preset follows the brand colour and light or dark mode, and shows its end state when the visitor prefers reduced motion. **Copy HTML** copies a preset's markup.

To use them on a page, add [motion/as-motion.css](motion/as-motion.css) and [motion/as-motion.js](motion/as-motion.js) to a page that has the AS Design UI tokens, then paste the markup. After editing either file or `src/motion-library.template.html`, rebuild the page with `python3 src/build_motion.py`.
