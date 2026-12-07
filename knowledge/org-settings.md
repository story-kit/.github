---
type: Reference
title: "Org settings"
description: "Live story-kit organization settings applied outside Git, with who applied them and how to read them back."
---

# Org settings

These settings live in GitHub, not in this repository. Read them back from GitHub instead of trusting this page. Decided in [#16](https://github.com/story-kit/.github/issues/16) (rows D1, D6).

| Setting | Value | Read back with |
|---|---|---|
| Issue types | Feature, Bug, Task, Decision (no Epic) | `gh api orgs/story-kit/issue-types` |
| Base repository permission | `read` | `gh api orgs/story-kit --jq .default_repository_permission` |
| Code security configuration | "GitHub recommended" attached to all repositories and the default for new ones: dependency graph, Dependabot alerts, secret scanning with push protection, CodeQL default setup, private vulnerability reporting | `gh api orgs/story-kit/code-security/configurations/defaults` |
| Actions | all repos, default workflow token read-only, Actions cannot approve PRs | `gh api orgs/story-kit/actions/permissions/workflow` |
| Discussions | Enabled for the org; source repository story-kit/.github (Discussions enabled on that repo, default categories). Public, because .github is public. | `gh api repos/story-kit/.github --jq .has_discussions` (repo level). The org source-repository choice has no API read-back; it is visible only at https://github.com/organizations/story-kit/settings/discussions |

Applied on 2026-12-02 by an agent under the owner's credentials, because the machine user `agent-hachi` is an org member, not an owner. The base permission and Actions values were already set and were not changed.

Discussions were applied by the owner via org and repo settings, tracked in [#35](https://github.com/story-kit/.github/issues/35).

Left to the owner: requiring two-factor authentication for members, and the org description and profile details.
