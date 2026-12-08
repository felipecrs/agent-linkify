# agent-linkify

A Claude Code plugin that turns bare references in assistant replies into links: Jira keys (`KEY-123`) and pull request references (`repo#N`), on every surface, display-only (the transcript and the model keep the original text).

## Install

At the prompt of a terminal session:

```
/plugin install agent-linkify --marketplace felipecrs/agent-linkify
```

From a shell:

```
claude plugin install agent-linkify --marketplace felipecrs/agent-linkify
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `felipecrs/agent-linkify`, then Add plugin.

## Setup

The plugin does nothing until its options are set (`/plugin` or `/config`):

| Option | What it does |
| --- | --- |
| `jira_prefixes` | Comma-separated Jira project prefixes, e.g. `ABC,DEF`. Every `KEY-123` in a reply becomes a link. |
| `jira_url` | Jira link template containing `{key}`, e.g. `https://yourcompany.atlassian.net/browse/{key}`. |
| `pr_url` | Pull request link template containing `{repo}` and `{n}`, e.g. `https://bitbucket.org/yourworkspace/{repo}/pull-requests/{n}` or `https://github.com/yourorg/{repo}/pull/{n}`. Every `repo#N` becomes a link. |
| `single_word_repos` | Comma-separated single-word repo names that `repo#N` may reference. Hyphenated names match by default; single words need this list. |

Each feature activates only when its template is complete: Jira linking needs both `jira_prefixes` and a `jira_url` with `{key}`; pull request linking needs a `pr_url` with `{repo}` and `{n}`.

## How it matches

- Jira keys match their configured prefixes exactly (`ABC-123`, not any uppercase-word-digits pattern).
- Pull request references need a hyphenated repo name (`web-app#42`) or a name from `single_word_repos`.
- References inside inline code, existing markdown links, autolinks and bare URLs are left as written, and so are fenced code blocks.
- Anything that looks like a branch (`user/ABC-3-fix`), a file name (`ABC-3.md`) or a non-reference (`SHA-256`, `C#`) stays untouched.

## Development

`claude plugin validate` and `claude plugin test` run against the repository root.

MIT licensed, see LICENSE.