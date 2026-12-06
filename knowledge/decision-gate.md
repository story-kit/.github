---
type: Reference
title: "Decision OKF gate"
description: "PR check requiring that a PR to main which closes a Decision adds or changes an OKF concept with its x-sk-decision record."
x-sk-decision: 23
---

# Decision OKF gate

The gate is vendored from story-kit/workflow (see [Vendored workflow](vendored-workflow.md)); the canonical source is [src/okf/decision-pr-gate.mts](https://github.com/story-kit/workflow/blob/v1.1.0/src/okf/decision-pr-gate.mts) in story-kit/workflow. Do not edit the copy here. The rule below is the one decided in [#23](https://github.com/story-kit/.github/issues/23).

A step in the `validate-okf` check runs `src/okf/decision-pr-gate.mts`. For a PR into `main`, it collects the open issues the PR closes and their native sub-issues. Every one of them that has type Decision must be recorded: the PR must add or change a concept (a Markdown file with `type` in its frontmatter, other than `index.md`, `log.md` or `README.md`) in each required bundle whose frontmatter carries `x-sk-decision` with that Decision's issue number. The bundle must also pass the OKF structural validator.

- **Bundle.** The default bundle is `knowledge/`. A Decision or one of its ancestors can declare another bundle with a line `OKF bundle: <path>/` in its issue body; the nearest declaration wins.
- **Key shape.** `x-sk-decision: 23` for one Decision, or `x-sk-decision: [23, 24]` (or a block list) for several. Values are positive integers; quoted, zero, negative, fractional, empty or duplicated values are rejected by the validator and never count for the gate.
- **Added or changed in this PR.** For each closed Decision N, some concept in the bundle must have N in `x-sk-decision` in its head version and not in its base version. A pure rename or an edit of a concept that already records N does not satisfy the gate. If the base version cannot be read, the gate fails closed.
- **Scope.** It reads issues and PR files with the workflow's read-only token. Cross-repository issue hierarchies fail closed. It runs when a PR is opened, updated or its body is edited; adding a sub-issue later does not rerun it, so push or edit the PR to recheck.
- **Tasks.** A PR that closes only Tasks, Features or Bugs needs no record.
