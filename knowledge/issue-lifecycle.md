---
type: Reference
title: "Issue lifecycle"
description: "Vendored issue-lifecycle skill pulled from haichi-co/.github, with its declaration and pinned lock."
sources:
  - resource: "https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/SKILL.md"
    x-sk-git-blob: "96d1f76d1d2f28aaa4ddf9725ef68654f23d0d1c"
  - resource: "https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/references/decisions.md"
    x-sk-git-blob: "677cdab014bc322e5d8c53d6ecf306f2776fddb0"
  - resource: "https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/references/delegation.md"
    x-sk-git-blob: "cf205b346c516d58b5fb08c840f3373bd0ca9a44"
  - resource: "https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/references/discussion-screening.md"
    x-sk-git-blob: "4cfc9ae68c0e38e4ddf1d8ae1757d4a0b159a55f"
  - resource: "https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/references/task-readiness.md"
    x-sk-git-blob: "dbbe2917c417188a64451b3dafdfdd2df6999d59"
  - resource: "https://github.com/story-kit/.github/blob/main/.haichi/skills.json"
    x-sk-git-blob: "ac1c68962233cae405553b09cf470d6e43353cef"
  - resource: "https://github.com/story-kit/.github/blob/main/.haichi/skills.lock.json"
    x-sk-git-blob: "90b1c901ab6163ae68436c1d5688f756343daed8"
---

# Issue lifecycle

The [issue-lifecycle skill](https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/SKILL.md) and its references for [decisions](https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/references/decisions.md), [delegation](https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/references/delegation.md), [discussion screening](https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/references/discussion-screening.md) and [task readiness](https://github.com/story-kit/.github/blob/main/.agents/skills/issue-lifecycle/references/task-readiness.md) are vendored copies of the canonical skill in [haichi-co/.github](https://github.com/haichi-co/.github/tree/main/skills/issue-lifecycle). Do not edit them here; change them upstream and pull again.

The [declaration](https://github.com/story-kit/.github/blob/main/.haichi/skills.json) selects the skill and pins the source to an exact commit. The [lock](https://github.com/story-kit/.github/blob/main/.haichi/skills.lock.json) records the applied commit and a SHA-256 digest per file. To update, point the declaration at a newer reviewed commit, then run `node src/skill-pull.ts check <consumer>` and `sync <consumer>` from a trusted checkout of haichi-co/.github, and review the diff in a PR. Local AGENTS.md rules take precedence over the skill.
