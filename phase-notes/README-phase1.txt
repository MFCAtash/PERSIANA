PERSIANA — Phase 1 Pack (1 to 2 weeks)
=======================================
Goal: lock Scope, IA, data model and API contract so that phases 2 to 6 can run in parallel.
Docs are written in English (repo/portfolio audience). Persian terms are kept where needed.

Copy the folders into the repo root:
  docs/PRD.md  docs/ARCHITECTURE.md  docs/DEVOPS.md  docs/CONTENT.md
  docs/sitemap-and-urls.md  docs/data-model.md  docs/competitor-analysis.md
  docs/performance-budget.md  docs/test-strategy.md  docs/adr/*
  api/openapi.yaml   content-schema/frontmatter.schema.json

Suggested order
  Day 1-2   PRD.md: read, edit, approve (goals, personas, stories, scope)
  Day 2-4   competitor-analysis.md: review 6-8 sites, fill the table
  Day 3-4   sitemap-and-urls.md + data-model.md: confirm slugs, URL rules, tables
  Day 4-6   openapi.yaml: validate, adjust, generate MSW mocks
  Day 5-6   ADR-001..003: confirm or amend; add new ADRs using 0000-template.md
  Day 6-7   ARCHITECTURE.md, DEVOPS.md, test-strategy.md, performance-budget.md
  Parallel  CONTENT.md: fill the 14 section names from the Atlas appendix;
            start writing pilot works 2-4 (Pasargadae first)

Exit criteria (from roadmap)
  [ ] API contract frozen (openapi.yaml validated, MSW mocks work)
  [ ] No open Scope question; PRD approved
  [ ] ADR-001..003 accepted; DEVOPS.md and ARCHITECTURE.md reviewed
  [ ] Frontmatter schema final; validate-content rules agreed

Items marked TODO(you) need your decision or data that only you have
(final slugs, official UNESCO names/IDs, hosting choice from Phase 0).
