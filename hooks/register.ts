import type { Register } from 'claude-code'

import { brief, folders, label, parse, slug, type Progress } from './progress'

export const register: Register = (on, options) => {
  const configured = typeof options?.progressDir === 'string' ? options.progressDir : undefined
  const autoBrief = options?.autoBrief !== false
  let dirs: string[] | undefined

  on('agent.spawn', async ($, e, next) => {
    if (!autoBrief || !e.background || e.resume || e.workflow) return next(e)
    if (dirs === undefined) {
      const home = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE'))
      dirs = folders(home, configured || (await $.env.get('AGENT_PROGRESS_DIR')))
    }
    const [dir] = dirs
    const name = slug(e.description)
    if (!dir || name === '') return next(e)
    return next({ ...e, prompt: brief(e.prompt, `${dir}/${name}.json`) })
  })

  on('ui.render', { component: 'AgentRow' }, async ($, e, next) => {
    if (e.props.taskStatus !== 'running') return next(e)
    if (dirs === undefined) {
      const home = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE'))
      dirs = folders(home, configured || (await $.env.get('AGENT_PROGRESS_DIR')))
    }
    const names = [`${slug(e.props.description)}.json`, `${e.props.id}.json`]
    let progress: Progress | undefined
    for (const dir of dirs) {
      for (const name of names) {
        try {
          progress = parse(await $.fs.read(`${dir}/${name}`))
        } catch {
          progress = undefined
        }
        if (progress) break
      }
      if (progress) break
    }
    if (!progress) return next(e)
    return next({ ...e, props: { ...e.props, label: label(progress, e.props.startTime, Date.now()) } })
  })
}
