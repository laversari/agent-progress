#!/usr/bin/env node
'use strict'

const fs = require('fs')
const os = require('os')
const path = require('path')

const slug = text =>
  String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const bar = (done, total, width = 20) => {
  const filled = Math.round((Math.min(Math.max(done, 0), total) / total) * width)
  return '▓'.repeat(filled) + '░'.repeat(width - filled)
}

const duration = ms => {
  const minutes = Math.max(1, Math.round(ms / 60000))
  if (minutes < 60) return `${minutes}min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, '0')}`
}

const parse = text => {
  let value
  try {
    value = JSON.parse(text)
  } catch {
    return undefined
  }
  if (typeof value !== 'object' || value === null) return undefined
  const total = Number(value.total)
  const done = Number(value.done)
  if (!(total > 0) || !(done >= 0)) return undefined
  return {
    total,
    done,
    step: typeof value.step === 'string' ? value.step : undefined,
    startedAt: typeof value.startedAt === 'string' ? value.startedAt : undefined,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : undefined,
  }
}

const folders = (env = process.env, home = os.homedir()) => {
  if (env.AGENT_PROGRESS_DIR) return [env.AGENT_PROGRESS_DIR]
  return [path.join(home, '.agent-progress'), path.join(home, '.claude', 'agent-progress')]
}

const eta = (progress, startedMs, nowMs) => {
  const { total, done } = progress
  if (!(done > 0) || done >= total) return undefined
  const began = progress.startedAt ? Date.parse(progress.startedAt) : startedMs
  const elapsed = nowMs - (Number.isFinite(began) ? began : startedMs)
  return elapsed > 0 ? (elapsed / done) * (total - done) : undefined
}

const line = (name, progress, startedMs, nowMs) => {
  const { total, done, step } = progress
  const left = eta(progress, startedMs, nowMs)
  const status = done >= total ? 'done' : left === undefined ? '' : `~${duration(left)}`
  return [name.padEnd(28).slice(0, 28), bar(done, total), `${Math.min(done, total)}/${total}`.padStart(7), status.padEnd(8), step || '']
    .join('  ')
    .trimEnd()
}

const collect = (dirs, nowMs = Date.now()) => {
  const rows = []
  for (const dir of dirs) {
    let names
    try {
      names = fs.readdirSync(dir).filter(name => name.endsWith('.json'))
    } catch {
      continue
    }
    for (const name of names.sort()) {
      const file = path.join(dir, name)
      let text
      let stat
      try {
        text = fs.readFileSync(file, 'utf8')
        stat = fs.statSync(file)
      } catch {
        continue
      }
      const progress = parse(text)
      if (!progress) continue
      const startedMs = stat.birthtimeMs > 0 ? stat.birthtimeMs : stat.mtimeMs
      rows.push(line(name.replace(/\.json$/, ''), progress, startedMs, nowMs))
    }
  }
  return rows
}

const write = (dirs, args) => {
  const [task, done, total, ...stepWords] = args
  if (!task || done === undefined || total === undefined) {
    throw new Error('usage: agent-progress set <task> <done> <total> [step]')
  }
  const dir = dirs[0]
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `${slug(task)}.json`)
  let startedAt = new Date().toISOString()
  try {
    const previous = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (typeof previous.startedAt === 'string') startedAt = previous.startedAt
  } catch {}
  const body = {
    total: Number(total),
    done: Number(done),
    step: stepWords.join(' ') || undefined,
    startedAt,
    updatedAt: new Date().toISOString(),
  }
  if (!parse(JSON.stringify(body))) throw new Error('total must be > 0 and done >= 0')
  fs.writeFileSync(file, `${JSON.stringify(body)}\n`)
  return file
}

const HELP = `agent-progress — progress bars and ETAs for AI agents

Usage:
  agent-progress [watch]                  redraw every 2 seconds (Ctrl+C to quit)
  agent-progress list                     print once
  agent-progress set <task> <done> <total> [step]
                                          write or update a progress file
  agent-progress clear <task>             delete a progress file

Folders: $AGENT_PROGRESS_DIR, else ~/.agent-progress and ~/.claude/agent-progress`

const main = argv => {
  const [command = 'watch', ...rest] = argv
  const dirs = folders()
  if (command === 'help' || command === '--help' || command === '-h') return console.log(HELP)
  if (command === 'set') return console.log(write(dirs, rest))
  if (command === 'clear') {
    for (const dir of dirs) fs.rmSync(path.join(dir, `${slug(rest.join(' '))}.json`), { force: true })
    return
  }
  const render = () => {
    const rows = collect(dirs)
    return rows.length ? rows.join('\n') : `No progress files in ${dirs.join(' or ')}`
  }
  if (command === 'list') return console.log(render())
  if (command !== 'watch') {
    console.error(HELP)
    process.exitCode = 1
    return
  }
  const draw = () => process.stdout.write(`\x1b[2J\x1b[H${render()}\n\n(refreshing every 2s, Ctrl+C to quit)\n`)
  draw()
  setInterval(draw, 2000)
}

module.exports = { slug, bar, duration, parse, folders, eta, line, collect, write }

if (require.main === module) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
