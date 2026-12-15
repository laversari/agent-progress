import { expect, test } from 'claude-code/testing'

import { bar, brief, duration, folders, label, parse, slug } from './progress'

test('slug lowercases, strips accents and joins with dashes', async () => {
  expect(slug('Migrar 5 serviços: lote 3')).toBe('migrar-5-servicos-lote-3')
  expect(slug('  Build & publish  ')).toBe('build-publish')
})

test('bar and duration format progress', async () => {
  expect(bar(5, 10)).toBe('▓▓▓▓▓░░░░░')
  expect(bar(15, 10)).toBe('▓▓▓▓▓▓▓▓▓▓')
  expect(duration(70 * 60000)).toBe('1h10')
  expect(duration(20 * 1000)).toBe('1min')
  expect(duration(2 * 3600000)).toBe('2h')
})

test('parse rejects bad files', async () => {
  expect(parse('not json')).toBeUndefined()
  expect(parse('{"total":0,"done":0}')).toBeUndefined()
  expect(parse('{"total":4,"done":1,"step":"build"}')).toEqual({
    total: 4,
    done: 1,
    step: 'build',
    startedAt: undefined,
    updatedAt: undefined,
  })
})

test('label estimates the remaining time from the pace so far', async () => {
  const start = 0
  const now = 30 * 60000
  expect(label({ total: 10, done: 3, step: 'deploy api' }, start, now)).toBe('▓▓▓░░░░░░░ 3/10 · ~1h10 · deploy api')
  expect(label({ total: 2, done: 2 }, start, now)).toBe('▓▓▓▓▓▓▓▓▓▓ 2/2 · done')
})

test('folders default to the home folders or a configured one', async () => {
  expect(folders('C:\\Users\\dev', undefined)).toEqual(['C:/Users/dev/.agent-progress', 'C:/Users/dev/.claude/agent-progress'])
  expect(folders('/home/dev', ' /tmp/progress/ ')).toEqual(['/tmp/progress'])
  expect(folders(undefined, '')).toEqual([])
})

test('brief appends the progress instruction once', async () => {
  const file = '/home/dev/.agent-progress/migrate-5-services.json'
  const once = brief('Migrate 5 services.', file)
  expect(once.startsWith('Migrate 5 services.')).toBe(true)
  expect(once.includes(file)).toBe(true)
  expect(brief(once, file)).toBe(once)
  expect(brief(`Report to ${file}.`, file)).toBe(`Report to ${file}.`)
})
