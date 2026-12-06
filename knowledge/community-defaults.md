---
type: Reference
title: "Org community defaults"
description: "Issue forms, PR template, contributing guide and security policy inherited by every story-kit repository."
sources:
  - resource: "https://github.com/story-kit/.github/blob/main/.github/ISSUE_TEMPLATE/bug.yml"
    x-sk-git-blob: "a00804c2b253c87019e9c01b7260f3fdd31755ad"
  - resource: "https://github.com/story-kit/.github/blob/main/.github/ISSUE_TEMPLATE/decision.yml"
    x-sk-git-blob: "0d78fc0f5560c5cabfae52f80b270d9d6e46db96"
  - resource: "https://github.com/story-kit/.github/blob/main/.github/ISSUE_TEMPLATE/config.yml"
    x-sk-git-blob: "9e12a1133b95cce24971e23d3de8b539f0f8dd73"
  - resource: "https://github.com/story-kit/.github/blob/main/.github/pull_request_template.md"
    x-sk-git-blob: "d2fdeb832bd451f92fcebb28b0df31bddad849d2"
  - resource: "https://github.com/story-kit/.github/blob/main/CONTRIBUTING.md"
    x-sk-git-blob: "886a7401cb2e475fe1bc7c2947394805d737f8b2"
  - resource: "https://github.com/story-kit/.github/blob/main/SECURITY.md"
    x-sk-git-blob: "17c06a30e61fdb722604bed93cf96a5810e57dd3"
---

# Org community defaults

Files in this repository act as defaults for every story-kit repository that has no file of its own with the same name. Decided in [#16](https://github.com/story-kit/.github/issues/16) (row D3).

- The [Bug form](https://github.com/story-kit/.github/blob/main/.github/ISSUE_TEMPLATE/bug.yml) and [Decision form](https://github.com/story-kit/.github/blob/main/.github/ISSUE_TEMPLATE/decision.yml) come from haichi-co/.github and set the native issue type. Feature and Task have no forms; the [chooser config](https://github.com/story-kit/.github/blob/main/.github/ISSUE_TEMPLATE/config.yml) keeps blank issues enabled for them and links to private security reporting.
- The [PR template](https://github.com/story-kit/.github/blob/main/.github/pull_request_template.md) asks for the closed issue and the verification that was run.
- The [contributing guide](https://github.com/story-kit/.github/blob/main/CONTRIBUTING.md) states the issue → branch → PR → owner review flow.
- The [security policy](https://github.com/story-kit/.github/blob/main/SECURITY.md) routes reports to GitHub private vulnerability reporting, which the org security configuration enables (see [org settings](org-settings.md)).

A repository overrides a default by adding its own file with the same name. Issue templates are the exception: any template or `config.yml` in a repository's own `.github/ISSUE_TEMPLATE/` replaces the whole default folder, so that repository must also copy any default forms and chooser config it still wants ([GitHub docs](https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/creating-a-default-community-health-file)). Deferred until needed: code of conduct, support and funding files, workflow templates and label sets.
