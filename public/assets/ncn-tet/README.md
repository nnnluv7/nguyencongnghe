# Bộ mẫu Tết 2027

The print artwork and programme copy were adapted from
https://ntb-thietke.pages.dev/tet on 1 January 2027. Original artwork credit:
27791 – NGUYỄN QUỐC DŨNG. The original input interface, global listeners,
storage and whole-page printing are not included.

NCN provides the Liquid Glass catalogue and the shared direct editor, catalogue
navigation, spreadsheet loader and passive print-frame lifecycle. The public
entry point is `/tet/`. Drafts stay on the visitor's browser under
`ncn-tet-workspace-v1`; spreadsheet imports do not leave the browser.

`templates.js` retains all 42 models and their physical dimensions. `core.js`
adapts the 51 size variants to A4 portrait/landscape sheets, validates quantities
and prices, scopes SVG identifiers, and adds editable price fields to previews.
Unfilled example labels are blank in exported documents.

The fonts are local WOFF2 versions of the original Google Fonts families:
Be Vietnam Pro, Baloo 2, Pacifico and Paytone One. Their original SIL Open Font
Licenses are in `fonts/`. Print/export embeds the fonts, so saved HTML files do
not need the source website or Google Fonts. Thumbnails are screenshots of the
retained print artwork, not replacement print assets.

Verification: `node --test tests/ncn-tet.test.mjs`, the normal shared page and
asset checks, and `node scripts/build-public.mjs`.
