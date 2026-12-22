AS DESIGN UI / ONE COLOR
In Figma Desktop open an editable Design file. Under Plugins > Development choose Import plugin from manifest and select manifest.json in this folder. Run AS Design UI — One Color.

Choose a color or enter six hex digits. Generate / update theme writes to the current file. Live sync also writes the current preview when enabled and subsequent valid changes after 400 ms. The last applied seed is saved per document. Change the seed through the plugin. Editing Source/Brand directly does not recalculate other variables.

Bind layers to AS Design UI • Theme > Semantic variables and apply AS Design UI paint styles. Set the collection mode on the parent frame to Light or Dark. Unbound fills are untouched. Glass provides tint only, add background blur separately. The original source is preserved while the derived scales normalize lightness. For achromatic seeds, accent uses a fallback hue.

Keep the Light and Dark names. If only one mode is allowed, bind Light/Semantic or Dark/Semantic and use the AS Design UI or AS Design UI/Dark paint styles. Both groups update together. Use Undo after a failed write if needed. Re-running updates plugin-owned tokens and styles, including manual changes to those values.

No build tools or network requests required. This is a local development plugin, not a published Community listing.
Generate Showcase enables Live sync and creates an editable board on the current page. Press it again to focus the same board. Re-enable Live sync after reopening AS Design UI.
Studio edition. New files start with #332D52. Generate Showcase builds an editable Geist and Auto Layout board with local spacing and radius tokens. Existing showcase frames are preserved. For a second board use a blank page. Desktop preview settings and Figma file settings are saved independently.

APPLY THEME
Select one or more frames, groups or layers in an editable Figma Design file. Open AS Design UI and choose the brand color. Leave Live sync off until the first review if the file already uses AS Design UI. Choose Auto mode, Light or Dark. Auto estimates the theme per selected root from its name or a neutral container fill. Select separate Light and Dark frames directly when working with both.

Click Apply Theme to review counts by suggested role. Connect Selection writes the file palette, binds eligible solid fills, strokes and opaque gradient stops, and enables Live sync. Changing the brand then affects all existing AS Design UI bindings in this file. Use Ctrl+Z immediately to undo. Live sync writes can create additional undo steps.

Mapping uses layer names, color and parent context. Check readability, icons and decorative artwork afterwards. Existing styles and variable links are preserved by default. Replace linked colors opts into detaching applicable paint styles and replacing bindings. Master component changes can affect instances. Images, hidden and locked subtrees, masks, mixed paints, transparent gradient stops, effects and generated showcase boards are skipped. Restricted instance overrides may fail. The summary reports paint sets (fills or strokes), not individual pixels.

WEBSITE STARTER
Website Starter builds four linked frames per page. Desktop is 1200 × 900 and Mobile is 390 × 844. Both scroll vertically. Choose a frame and click Present with the prototype device set to No device. Switch modes with the button beside Brand, filter projects, expand services, or preview the brief. Change the brand in AS Design UI with Live sync on. The swatch in the prototype reflects that value. Editing the color and exporting CSS are available in Website Starter.html. The prototype form is illustrative. Reopening Website Starter selects the set without overwriting existing frames. Earlier prototypes are preserved.

The separate Website Starter.html is a self-contained front-end template. Edit the navigation, hero, portfolio cards, service rows, contact block and footer to fit the project. Category tabs, card highlights, button transitions, dialog and toast feedback run in the browser. Reduced motion follows the OS preference. No email service, CMS, checkout, or server is included. The browser and Figma keep independent colors. Export CSS generates both themes from the browser picker.

FORMA
Website Starter generates editable gradient artwork, pill controls, a brand hex readout and interactive project brief in four Website Starter / Forma frames. The prototype's Live site button opens the public AS Design UI demo. The browser keeps its own color. Use Copy CSS in AS Design UI to copy variables for both modes. The project brief expands in place in Figma. Use the browser version to copy its questions.

MOTION
Prototypes use one motion curve, the same as the website: cubic-bezier(.22, 1, .36, 1) (ease-out). Older Figma builds that refuse a custom curve fall back to Ease out.
- Hero intro: the artwork starts gathered in a stack and fans out into its pose 0.15 s after the prototype opens (Smart Animate, 1.1 s). The variants are in the "Hero intro" component set.
- Theme switch: the mode button Smart Animates between the Light and Dark frames (0.45 s), so colours morph instead of cutting.
- Card hover: the artwork fans out shape by shape.
