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
