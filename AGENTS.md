# story-kit agent rules

- **Default identity.** For GitHub work in repositories where these instructions apply, agents use the machine user `agent-hachi` as their default acting identity, provided it is configured and authorized for the repository and the requested operation.
- **No silent substitution.** If `agent-hachi` is unavailable or lacks the required permissions, stop and report the limitation. Never silently fall back to the owner's credentials or another identity. The owner decides how to proceed.
- **Verify before writing.** Confirm the acting login (`gh api user`) before the first mutation in a session. Select the identity per command (for example `GH_TOKEN` from `gh auth token --user agent-hachi`) rather than switching the global active `gh` account.
- **Attribution.** Commits are authored as `agent-hachi`; PRs and issues are opened as `agent-hachi`.
- **Review gate.** Change via issue-linked topic branches and PRs, never direct pushes to `main`. The human owner is `dddominikk`, who personally reviews and approves a PR; agents never approve or merge as the owner. `agent-hachi` may merge as itself only after personal owner approval and passing required checks.
- **No secrets** in issues, PRs, or committed files.

Interim home: this file. Long-term these rules move into an OKF bundle served on a need-to-know basis via `index.md` (see the out-of-scope issue #12).
