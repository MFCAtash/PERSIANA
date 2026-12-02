# ADR-0003: One fixed theme per page
Status: accepted (draft) · Date: 2026-11-01
## Context
Two themes × two languages × several breakpoints multiplies design and test effort.
## Decision
Each page has one fixed theme set on the layout root via data-theme (no Section-level exceptions in MVP). Dark Luxury: Home, Listing, Explore, Gallery, error pages. Editorial: Detail, Architecture, Journal, About, Contact, Privacy. Components are designed and tested in both themes in Storybook; page-level visual tests run only in the page's own theme. No flash between pages (SSR attribute, critical CSS).
## Consequences
+ Roughly halves the page QA matrix. − Detail pages cannot mix dark sections; use overlays instead.
## Verification
Visual regression matrix; Storybook theme toggle; e2e transition check.
