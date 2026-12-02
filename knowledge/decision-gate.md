---
type: Reference
title: "Decision OKF gate"
description: "PR check requiring that a PR to main which closes a Decision also adds or modifies an OKF concept."
---

# Decision OKF gate

A step in the `validate-okf` check runs `src/okf/decision-pr-gate.mts`, ported unchanged in rule from attention-spa/newsq. For a PR into `main`, it collects the open issues the PR closes and their native sub-issues. If any of them has type Decision, the PR must add, modify or rename at least one concept (a Markdown file with `type` in its frontmatter, other than `index.md`, `log.md` or `README.md`) in each required bundle. The bundle must also pass the OKF structural validator.

- The default bundle is `knowledge/`. A Decision or one of its ancestors can declare another bundle with a line `OKF bundle: <path>/` in its issue body; the nearest declaration wins.
- It reads issues and PR files with the workflow's read-only token. Cross-repository issue hierarchies fail closed.
- It runs when a PR is opened, updated or its body is edited. Adding a sub-issue later does not rerun it; push or edit the PR to recheck.
- It does not require any particular record format, such as an `x-sk-` key. Recording the outcome in a matching concept is left to review.
