---
type: Reference
title: "Repository baseline and agent rules"
description: "Purpose of story-kit/.github and the agent identity, attribution and review rules."
sources:
  - resource: "https://github.com/story-kit/.github/blob/main/README.md"
    x-sk-git-blob: "f09b503a3d7363e78fa679595f91cefc160d5735"
  - resource: "https://github.com/story-kit/.github/blob/main/AGENTS.md"
    x-sk-git-blob: "26148a8cf806e8baf0a5f7bddcd6ad5edf5b8629"
  - resource: "https://github.com/story-kit/.github/blob/main/.gitignore"
    x-sk-git-blob: "c2658d7d1b31848c3b71960543cb0368e56cd4c7"
---

# Repository baseline and agent rules

The [README](https://github.com/story-kit/.github/blob/main/README.md) states the repository's purpose: the org-level devops baseline and issue tracking for story-kit. The [agent rules](https://github.com/story-kit/.github/blob/main/AGENTS.md) are authoritative for agent work here: the default acting identity, no silent credential substitution, attribution, and the owner review gate. This concept points to those rules and does not restate them; if they conflict, AGENTS.md wins. The [ignore file](https://github.com/story-kit/.github/blob/main/.gitignore) keeps installed validator dependencies out of commits.
