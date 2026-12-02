PERSIANA - Phase 2 Pack (design foundations 2.1 to 2.5) on top of the Phase 1 repo
===================================================================================
Layout (repo root):
  docs/            Phase 1 docs + DESIGN.md + design/01..05 + adr/0004, 0005
  design/          moodboard/, brand/ (logo, favicon, brand sheet), components/, figma/
  packages/design-tokens/   tokens source, build + contrast scripts, dist/
  packages/ui/svg-library/  generator, 33 SVG elements x 3 variants, sprite, manifest, verification
  apps/web/public/          favicon set copied for the Phase 3 app
  api/, content-schema/     unchanged from Phase 1

Run (Node 20+ ; Python 3 + Playwright + Pillow only for raster/verify steps):
  npm run design:build      regenerate everything
  npm run design:check      contrast gate + SVG verification

Open in a browser: design/moodboard/moodboard.html, design/brand/brand-sheet.html,
  packages/ui/svg-library/preview.html, design/components/components-sheet.html

Needs your decision (TODO(you)): keywords sign-off, symbol approval, Persian display font + licence,
licensed reference photos, building the Figma file (see design/figma/README.md).

Roadmap: docs/roadmap/PERSIANA-Final-Roadmap-v5-FrontendFirst.txt (front end first). Status: docs/STATUS.md.
