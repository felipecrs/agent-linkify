import type { PluginOptions, Register } from 'claude-code'

export type Config = {
  jiraPrefixes: string[]
  jiraUrl: string
  prUrl: string
  singleWordRepos: string[]
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Spans left untouched: inline code, markdown links, autolinks, bare URLs.
const PROTECTED = /`[^`]*`|\[[^\]]*\]\([^)]*\)|<[^>\s]+>|https?:\/\/\S+/g
const FENCE = /^\s*(```|~~~)/

const list = (v: unknown): string[] =>
  typeof v === 'string' ? v.split(',').map(s => s.trim()).filter(s => s !== '') : []

// Options become a config only when each feature is complete: Jira needs prefixes and a {key}
// template, pull requests a {repo} and {n} template; half-set options link nowhere, and with
// nothing set the plugin stays inert.
export const config = (options: PluginOptions): Config | null => {
  const jiraUrl = typeof options.jira_url === 'string' && options.jira_url.includes('{key}') ? options.jira_url : ''
  const prUrl = typeof options.pr_url === 'string' && options.pr_url.includes('{repo}') && options.pr_url.includes('{n}') ? options.pr_url : ''
  const jiraPrefixes = jiraUrl ? list(options.jira_prefixes) : []
  const singleWordRepos = prUrl ? list(options.single_word_repos) : []
  if (jiraPrefixes.length === 0 && !prUrl) return null
  return { jiraPrefixes, jiraUrl, prUrl, singleWordRepos }
}

const refRegex = (cfg: Config) => {
  // No word, path, dash or # before; no dash, word or `.word` after (branches, file names).
  const parts: string[] = []
  if (cfg.jiraPrefixes.length > 0) {
    parts.push(`(?<key>(?:${cfg.jiraPrefixes.map(esc).join('|')})-\\d+)`)
  }
  if (cfg.prUrl) {
    const single = cfg.singleWordRepos.map(esc).join('|')
    const repo = `(?<repo>[a-z][a-z0-9]*(?:-[a-z0-9]+)+${single ? `|${single}` : ''})`
    parts.push(`${repo}#(?<n>\\d+)`)
  }
  return new RegExp(`(?<![\\w/.\\-#])(?:${parts.join('|')})(?![\\w\\-]|\\.\\w)`, 'g')
}

export const linkify = (text: string, cfg: Config): string => {
  const rx = refRegex(cfg)
  const sub = (...args: unknown[]) => {
    const g = args[args.length - 1] as Record<string, string | undefined>
    if (g.key) {
      return `[${g.key}](${cfg.jiraUrl.replace('{key}', g.key)})`
    }
    const url = cfg.prUrl.replace('{repo}', g.repo!).replace('{n}', g.n!)
    return `[${g.repo}#${g.n}](${url})`
  }
  const line = (s: string) => {
    let out = ''
    let pos = 0
    for (const p of s.matchAll(PROTECTED)) {
      out += s.slice(pos, p.index).replace(rx, sub) + p[0]
      pos = p.index + p[0].length
    }
    return out + s.slice(pos).replace(rx, sub)
  }
  let inFence = false
  return text
    .split('\n')
    .map(l => {
      if (FENCE.test(l)) {
        inFence = !inFence
        return l
      }
      return inFence ? l : line(l)
    })
    .join('\n')
}

export const register: Register = (on, options) => {
  const cfg = config(options)
  if (!cfg) return
  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    const text = linkify(e.props.text, cfg)
    return next(text === e.props.text ? e : { ...e, props: { ...e.props, text } })
  })
}