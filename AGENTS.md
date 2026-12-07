# story-kit agent rules

- **Default identity.** For GitHub work in repositories where these instructions apply, agents use the machine user `agent-hachi` as their default acting identity, provided it is configured and authorized for the repository and the requested operation.
- **Owner fallback, never silent.** If `agent-hachi` cannot perform an operation (for example, owner-only org settings) and there is no other way, an agent may use the owner's credentials. Say so explicitly in the session, and sign every record created under them (comment, issue, PR body, commit message) with a final line such as `— Claude Opus 5.5 (agent) via Claude Code, acting under @dddominikk credentials`. Never use another identity, and never hide which identity acted. Decided in #16 (D10).
- **Verify before writing.** Confirm the acting login (`gh api user`) before the first mutation in a session. Select the identity per command (for example `GH_TOKEN` from `gh auth token --user agent-hachi`) rather than switching the global active `gh` account.
- **Push back.** If an instruction, plan or review request looks wrong or risky, contradicts a spec or accepted decision, or has a simpler alternative, say so before acting: state the concern, the evidence and an alternative. If the owner then confirms, follow the decision. If you see no real issue, proceed without ceremony. Never comply silently with something you believe is wrong, and never refuse silently. Push-back never overrides the review gate, the no-secrets rule or the identity rules.
- **Attribution.** Commits are authored as `agent-hachi`; PRs and issues are opened as `agent-hachi`.
- **Automation identity.** The `story-kit-reconciler` GitHub App (#55) is a sanctioned automation identity for baseline reconciliation (settings, security, vendor bumps). Its PRs go through the same review gate.
- **Review gate.** Change via issue-linked topic branches and PRs, never direct pushes to `main`. The human owner is `dddominikk`, who personally reviews and approves a PR; agents never approve or merge as the owner. `agent-hachi` may merge as itself only after personal owner approval and passing required checks.
- **No secrets** in issues, PRs, or committed files.

Interim home: this file. Long-term these rules move into an OKF bundle served on a need-to-know basis via `index.md` (see the out-of-scope issue #12).

## Milestone mode

When the operator assigns a native milestone to pursue, the milestone description sets the latitude; if it names none, the default is PRs only. Follow the [milestones reference](https://github.com/story-kit/workflow/blob/main/skills/issue-lifecycle/references/milestones.md). Every PR still goes through the review gate above (decided in [#16](https://github.com/story-kit/.github/issues/16) D2). Record live changes in the milestone's review issue.
