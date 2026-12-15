export type Progress = {
  total: number
  done: number
  step?: string
  startedAt?: string
  updatedAt?: string
}

export const slug = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const bar = (done: number, total: number, width = 10): string => {
  const filled = Math.round((Math.min(Math.max(done, 0), total) / total) * width)
  return '▓'.repeat(filled) + '░'.repeat(width - filled)
}

export const duration = (ms: number): string => {
  const minutes = Math.max(1, Math.round(ms / 60000))
  if (minutes < 60) return `${minutes}min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, '0')}`
}

export const parse = (text: string): Progress | undefined => {
  try {
    const value = JSON.parse(text)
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
  } catch {
    return undefined
  }
}

export const label = (progress: Progress, startedMs: number, nowMs: number): string => {
  const { total, done, step } = progress
  const began = progress.startedAt ? Date.parse(progress.startedAt) : startedMs
  const elapsed = nowMs - (Number.isFinite(began) ? began : startedMs)
  const eta = done > 0 && done < total && elapsed > 0 ? ` · ~${duration((elapsed / done) * (total - done))}` : ''
  const head = done >= total ? `${bar(total, total)} ${total}/${total} · done` : `${bar(done, total)} ${done}/${total}${eta}`
  return step ? `${head} · ${step}` : head
}

export const folders = (home: string | undefined, configured: string | undefined): string[] => {
  const custom = (configured ?? '').trim()
  if (custom !== '') return [custom.replace(/\\/g, '/').replace(/\/+$/, '')]
  if (!home) return []
  const base = home.replace(/\\/g, '/').replace(/\/+$/, '')
  return [`${base}/.agent-progress`, `${base}/.claude/agent-progress`]
}

export const MARKER = 'agent-progress:'

export const brief = (prompt: string, file: string): string => {
  if (prompt.includes(MARKER) || prompt.includes(file)) return prompt
  return `${prompt}

---
${MARKER} you run in the background. If this task has more than 3 steps, keep ${file} updated as JSON {"total": N, "done": n, "step": "<short text, max 30 chars, in the user's language>", "startedAt": "<ISO time>", "updatedAt": "<ISO time>"}. Write it right after you plan (done 0), after each finished step, and at the end (done = total, step "done"). Write the whole file each time, create the folder if missing, and never put secrets in it. Skip this for short tasks.`
}
