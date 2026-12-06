# Milestone mode

Use this mode when the operator assigns a native GitHub milestone and asks the agent to pursue it. The agent plans and executes within the milestone's stated latitude and ends the run with one review issue for the owner.

## Milestone description template

Write the milestone description with these four parts, in this order:

```markdown
**Outcome:** <what is true when the milestone is done, in one or two sentences>

**Done when:** <observable conditions, as a list or a sentence>

**Latitude:** <what the agent may decide or change without asking. Write "PRs only" if no live changes are allowed.>

**Out of scope:** <what the agent must not touch or decide>
```

- **Latitude** defaults to **PRs only**. If the description omits Latitude, the agent treats it as PRs only: it may open and update PRs in the milestone's issues and nothing else.
- The agent makes a **live settings change** (a change applied outside a PR, such as a repository or organization setting) only when Latitude lists that change. Each such change is recorded in the review issue.

## How the agent runs the milestone

1. **Read the milestone.** Confirm the four parts exist. If Done when or Latitude is missing, ask the operator before starting. A missing Latitude means PRs only.
2. **Decompose into issues.** Break the Outcome into issues assigned to the agent, following [hierarchical implementation planning](../SKILL.md#hierarchical-implementation-planning). Attach each issue to the milestone and use native sub-issues and blocked-by links.
3. **Record choices, do not hide them.** A choice the agent makes under Latitude is recorded as a Decision sub-issue for the owner to ratify later. The agent does not treat it as a settled default. Follow [decisions](decisions.md) for the format.
4. **Gate every PR.** Each PR still needs owner approval under the review gate in the repository's AGENTS.md. This applies in milestone mode as in every other mode.
5. **Close with one review issue.** The last issue is titled `Milestone review: <milestone title>`. Closing it closes the milestone.

## Manual work is not a conflict

The owner or any other contributor may work on milestone issues at any time. This is not a mode switch. The agent does not treat manual work as a conflict. It re-reads the issue state before its next action and continues from there.

## Review issue template

Write the review issue in this form. Fill every section. Write "None" when a section is empty.

```markdown
# Milestone review: <milestone title>

## Outcomes

- <outcome 1, with the issue or PR that delivers it>
- <outcome 2>

## Live changes

| When | Change | Actor | Source |
|---|---|---|---|
| YYYY-MM-DD | <setting or change applied outside a PR> | agent-hachi | <issue or PR link> |

## Decisions to ratify

- <link to Decision sub-issue>: <one-line summary of the choice made under Latitude>

## Known gaps

- <gap that remains, and why>
```

Keep the review issue factual. List only what happened. Put the owner's next steps in the Decision sub-issues and the open PRs, not in this issue.
