'use strict'

const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')

const ap = require('./agent-progress.js')

test('slug', () => {
  assert.strictEqual(ap.slug('Migrar 5 serviços: lote 3'), 'migrar-5-servicos-lote-3')
})

test('bar and duration', () => {
  assert.strictEqual(ap.bar(5, 10, 10), '▓▓▓▓▓░░░░░')
  assert.strictEqual(ap.duration(70 * 60000), '1h10')
})

test('eta from pace', () => {
  assert.strictEqual(ap.eta({ total: 10, done: 3 }, 0, 30 * 60000), 70 * 60000)
  assert.strictEqual(ap.eta({ total: 10, done: 0 }, 0, 1000), undefined)
  assert.strictEqual(ap.eta({ total: 2, done: 2 }, 0, 1000), undefined)
})

test('folders honor AGENT_PROGRESS_DIR', () => {
  assert.deepStrictEqual(ap.folders({ AGENT_PROGRESS_DIR: '/x' }, '/home/dev'), ['/x'])
  assert.deepStrictEqual(ap.folders({}, '/home/dev'), [
    path.join('/home/dev', '.agent-progress'),
    path.join('/home/dev', '.claude', 'agent-progress'),
  ])
})

test('set writes a file that list reads back', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-progress-'))
  const file = ap.write([dir], ['Migrate 5 services', '2', '5', 'deploy', 'api'])
  assert.strictEqual(path.basename(file), 'migrate-5-services.json')
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'))
  assert.strictEqual(saved.step, 'deploy api')
  const rows = ap.collect([dir])
  assert.strictEqual(rows.length, 1)
  assert.match(rows[0], /migrate-5-services .* 2\/5 .*deploy api/)
  fs.rmSync(dir, { recursive: true, force: true })
})

test('bad files are skipped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-progress-'))
  fs.writeFileSync(path.join(dir, 'broken.json'), '{nope')
  assert.deepStrictEqual(ap.collect([dir]), [])
  fs.rmSync(dir, { recursive: true, force: true })
})
