---
type: Reference
title: "Vendored workflow"
description: "Pinned, digest-locked copy of story-kit/workflow v1.1.0 in this repository, and how to update it."
---

# Vendored workflow

story-kit/.github keeps no code of its own for OKF validation or the issue-lifecycle skill. It carries a copy of [story-kit/workflow](https://github.com/story-kit/workflow) at tag `v1.1.0` (commit `79b723abcf1591df7cda2d10bc138fbb8b60d60a`). Decided in [#54](https://github.com/story-kit/.github/issues/54), implemented in [#47](https://github.com/story-kit/.github/issues/47). story-kit/workflow is private, so links to it are dead for readers outside the organization.

## What is vendored

Every file is copied byte-for-byte from the tag:

- `src/okf/`: `validate.mts`, `validate.test.mts`, `decision-pr-gate.mts`, `decision-pr-gate.test.mts`, `package.json`, `package-lock.json`, `tsconfig.json`.
- `tsconfig.base.json` at the repository root, which `src/okf/tsconfig.json` extends.
- `skills/issue-lifecycle/**` from the source, placed at `.agents/skills/issue-lifecycle/**` so agents still discover it there. See [Issue lifecycle](issue-lifecycle.md).

## Lock

- `.story-kit/vendor.json` records the source repository, tag and commit.
- `.story-kit/vendor.sha256` lists one `sha256sum` line per vendored file, sorted by path. The first step of the `validate-okf` job runs `sha256sum --strict -c .story-kit/vendor.sha256`, so any local edit or missing file fails CI.

The `validate-okf` workflow stays a direct job in this repository, not a caller of the reusable workflow, because the live ruleset requires that exact status check context (see [Main protection](main-protection.md)). It is not part of the vendored set. Coverage is off here: `knowledge/index.md` sets `x-sk-repository: story-kit/.github` and no `x-sk-coverage`.

## Update procedure

1. Pick the new reviewed release tag of story-kit/workflow and resolve its commit.
2. In an issue-linked branch, re-copy every vendored file from that tag, deleting files the tag no longer has.
3. Update `tag` and `commit` in `.story-kit/vendor.json`.
4. Regenerate the lock: `sha256sum` over the vendored paths, sorted, written to `.story-kit/vendor.sha256`; check it with `sha256sum --strict -c`.
5. Refresh blob pins of concepts whose sources changed, and update this concept.
6. Review the whole diff in a PR. Never edit vendored files by hand; fix them upstream.
