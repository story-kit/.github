---
type: Reference
title: "Repository baseline and agent rules"
description: "Purpose of story-kit/.github and the agent identity, attribution, signature and review rules."
x-sk-decision: 78
sources:
  - resource: "https://github.com/story-kit/.github/blob/main/README.md"
    x-sk-git-blob: "f09b503a3d7363e78fa679595f91cefc160d5735"
  - resource: "https://github.com/story-kit/.github/blob/main/AGENTS.md"
    x-sk-git-blob: "0af7b083985362437bdfd77743d0d6d8183dfb54"
  - resource: "https://github.com/story-kit/.github/blob/main/.gitignore"
    x-sk-git-blob: "c2658d7d1b31848c3b71960543cb0368e56cd4c7"
---

# Repository baseline and agent rules

The [README](https://github.com/story-kit/.github/blob/main/README.md) states the repository's purpose: the org-level devops baseline and issue tracking for story-kit. The [agent rules](https://github.com/story-kit/.github/blob/main/AGENTS.md) are authoritative for agent work here: the default acting identity, the signed owner-credential fallback, attribution, the public-safe signature line (#78), the owner review gate, push-back on risky or wrong instructions (#14), and milestone mode. This concept points to those rules and does not restate them; if they conflict, AGENTS.md wins. The [ignore file](https://github.com/story-kit/.github/blob/main/.gitignore) keeps installed validator dependencies out of commits.
