# Orchestration: delegating leaves to sub-agents

Use this when you orchestrate: you pick ready leaves, hand them to sub-agents, and integrate the results. Read it with [task readiness](task-readiness.md) and [delegation](delegation.md).

## Selection

- Delegate a leaf only when it is ready and every native blocked-by prerequisite is closed. Re-read the links from GitHub just before dispatch; do not infer order from issue numbers.
- Run leaves in parallel when their expected file sets do not overlap. If two sets overlap, run those leaves in sequence or merge them into one leaf.
- Some files are touched by many leaves: indexes, changelogs, concept pins and similar. Treat them as expected merge points. Do not serialize all work to protect them. Reconcile them yourself after each merge.

## Dispatch

Give the sub-agent three things:

1. The issue URL. The issue is the spec. Do not re-summarize it, because a summary drifts from the issue.
2. The tier, read from the issue's "Model tier" field (`small`, `medium` or `frontier`). Identify the option by name only and ignore its color. The [model-tiers concept](https://github.com/story-kit/workflow/blob/main/knowledge/model-tiers.md) maps each tier to models. This reference names no models.
3. The shared execution rules: which identity to act as, the branch name, the verification to run, and the report format you expect back.

## Escalation

- If an executor finds the leaf is beyond its tier, it stops, comments on the issue with the reason, and reports back. It never attempts the work silently.
- The tier is then raised on the issue, and you dispatch again at the new tier.
- You may raise a tier freely. You may lower one only with a comment that gives the reason.

## Data handling

Never send private-repository content or secrets to a model whose provider retains prompts. Check the leaf and its inputs before you choose a model. If a leaf touches private content, route it only to a non-retaining model, whatever its tier.

## Integration

For each PR a sub-agent opens:

1. Review it against the issue's acceptance criteria and the Decisions that apply.
2. Bring the branch up to date with main.
3. Wait for the required checks to pass on the updated head.
4. Only then hand it to the repository's review gate, as defined in its AGENTS.md.
5. After merge, reconcile the issue: close it with evidence, and fix any shared merge-point files.

## Parallel PRs

A PR whose branch conflicts with main gets no `pull_request` CI run. If a PR shows no checks, sync it with main first, then wait for the checks.
