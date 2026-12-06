---
type: Reference
title: "Main protection"
description: "Rulesets and code owners that enforce owner review and integrity on main of story-kit/.github."
sources:
  - resource: "https://github.com/story-kit/.github/blob/main/.github/rulesets/main-integrity.json"
    x-sk-git-blob: "b7b044ed18b3d14dd0da0f873558a128f7be7ccb"
  - resource: "https://github.com/story-kit/.github/blob/main/.github/rulesets/main-owner-review.json"
    x-sk-git-blob: "ed239cd4b397fab097fcfddf0799590b8b534495"
  - resource: "https://github.com/story-kit/.github/blob/main/.github/CODEOWNERS"
    x-sk-git-blob: "aae9f566afa91e543c26aedfdb090f4a50f9e96c"
---

# Main protection

The rulesets enforce the [AGENTS.md](https://github.com/story-kit/.github/blob/main/AGENTS.md) review gate natively. The model is haichi-co/.github's two-ruleset design. Decided in [#16](https://github.com/story-kit/.github/issues/16) (row D4).

- [main-integrity](https://github.com/story-kit/.github/blob/main/.github/rulesets/main-integrity.json) has no bypass for anyone. It blocks deleting and force-pushing `main`, requires a PR, and requires `validate-okf` to pass on an up-to-date branch.
- [main-owner-review](https://github.com/story-kit/.github/blob/main/.github/rulesets/main-owner-review.json) requires one approval, including from a code owner, and dismisses stale approvals. The owner may bypass it only through a PR, so their own PRs are not deadlocked.
- [CODEOWNERS](https://github.com/story-kit/.github/blob/main/.github/CODEOWNERS) makes `@dddominikk` the code owner of everything.

These files are the desired state. The live rulesets were created through the REST API by `agent-hachi`, which is a repository admin. To change protection, edit the JSON in a PR, apply it with `gh api -X PUT repos/story-kit/.github/rulesets/<id> --input <file>`, then read it back: `gh api repos/story-kit/.github/rules/branches/main`. Live settings win over this page; read them, do not infer them.

**Accepted risk.** Because `agent-hachi` is a repository admin, it can edit or disable these rulesets through the API, even though neither ruleset lets it bypass review. The owner accepted this risk on 2026-12-06 and kept `agent-hachi` as admin ([#22](https://github.com/story-kit/.github/issues/22)). Agents change rulesets only through a reviewed PR, as above, and never disable them to merge.
