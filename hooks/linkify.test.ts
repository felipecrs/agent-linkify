import { expect, test } from 'claude-code/testing'

const JIRA = 'https://jira.example.com/browse/{key}'
const PR = 'https://bitbucket.org/acme/{repo}/pull-requests/{n}'
const OPTIONS = { jira_prefixes: 'ABC,DEF', jira_url: JIRA, pr_url: PR, single_word_repos: 'docs,api' }
const jiraLink = (k: string) => `[${k}](https://jira.example.com/browse/${k})`
const prLink = (r: string, n: string) => `[${r}#${n}](https://bitbucket.org/acme/${r}/pull-requests/${n})`

// What the engine beneath the plugin is asked to draw: call spy(on) before the first $.
const spy = (on: any) => {
  const box = { seen: '' }
  on('ui.render', { component: 'AssistantMessage' }, (_: any, e: any, next: any) => {
    box.seen = e.props.text
    return next(e)
  })
  return box
}

const draw = async ($: any, box: { seen: string }, text: string) => {
  const ui = await $.ui.mount({
    plugin: 'agent-linkify',
    surface: 'desktop',
    component: 'AssistantMessage',
    props: { text, isFirstOfReply: true },
  })
  await ui.unmount()
  return box.seen
}

test('Jira keys become links', { options: OPTIONS }, async ($: any, on: any) => {
  const out = await draw($, spy(on), 'Jira edits: ABC-1793 to In Progress, and demoting DEF-1233, ABC-7636 and ABC-1528')
  expect(out).toBe(`Jira edits: ${jiraLink('ABC-1793')} to In Progress, and demoting ${jiraLink('DEF-1233')}, ${jiraLink('ABC-7636')} and ${jiraLink('ABC-1528')}`)
})

test('pull request references become links', { options: OPTIONS }, async ($: any, on: any) => {
  expect(await draw($, spy(on), 'see web-app#42.')).toBe(`see ${prLink('web-app', '42')}.`)
})

test('single-word repos on the list link too', { options: OPTIONS }, async ($: any, on: any) => {
  expect(await draw($, spy(on), 'docs#962 and api#12800')).toBe(`${prLink('docs', '962')} and ${prLink('api', '12800')}`)
})

test('code, links, lookalikes, branches and fences stay as written', { options: OPTIONS }, async ($: any, on: any) => {
  const box = spy(on)
  for (const s of [
    'SHA-256 and UTF-8 and C# and issue#3',
    '[ABC-1](https://x.y/z) and `ABC-2` and `web-app#3`',
    'user/ABC-3-fix and ABC-3.md and https://a.b/ABC-4',
    '```bash\nABC-5 web-app#6\n```',
  ]) {
    expect(await draw($, box, s)).toBe(s)
  }
})

test('without options the text is untouched', async ($: any, on: any) => {
  expect(await draw($, spy(on), 'ABC-1 and web-app#2')).toBe('ABC-1 and web-app#2')
})

test('a pull request template without {n} links nothing', { options: { jira_prefixes: 'ABC', jira_url: JIRA, pr_url: 'https://bitbucket.org/acme/{repo}/pull-requests/' } }, async ($: any, on: any) => {
  expect(await draw($, spy(on), 'web-app#42 and ABC-1')).toBe(`web-app#42 and ${jiraLink('ABC-1')}`)
})