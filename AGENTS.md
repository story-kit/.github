# story-kit agent rules

- **Default identity.** Agents act as the machine user `agent-hachi` for all GitHub work (issues, branches, PRs, comments, merges). The human owner is `dddominikk`.
- **No silent substitution.** Never fall back to the owner's credentials or active `gh` account. If `agent-hachi` is unavailable or lacks access, stop and report; the owner decides. Select the identity per command (for example `GH_TOKEN` from `gh auth token --user agent-hachi`) rather than switching the global active account.
- **Verify before writing.** Confirm the acting login (`gh api user`) before the first mutation in a session.
- **Attribution.** Commits are authored as `agent-hachi`; PRs and issues are opened as `agent-hachi`.
- **Review gate.** Change via issue-linked topic branches and PRs, never direct pushes to `main`. The owner personally reviews and approves a PR; agents never approve or merge as the owner. `agent-hachi` may merge as itself only after personal owner approval and passing required checks.
- **No secrets** in issues, PRs, or committed files.

Interim home: this file. Long-term these rules move into an OKF bundle served on a need-to-know basis via `index.md` (see the out-of-scope issue #12).
