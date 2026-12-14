---
name: agent-progress
description: Report step-by-step progress of a long task to a small JSON file so people (and tools like the agent-progress Claude Code mod or terminal viewer) can see a progress bar and an ETA. Use when you run a multi-step task expected to take more than a few minutes, when you are a background or sub agent, or when the user asks to track, show or estimate progress.
---

# agent-progress

Keep one JSON file updated while you work on a long, multi-step task. Readers turn it into a bar and an ETA, for example:

```
▓▓▓▓░░░░░░ 4/10 · ~25min · deploy api
```

## Where the file goes

- Folder: `~/.agent-progress/` (create it if missing). If the user or the environment variable `AGENT_PROGRESS_DIR` names another folder, use that one. Claude Code users may also use `~/.claude/agent-progress/`.
- File name: the slug of your task's short description, plus `.json`.
  - Slug rule: lowercase, strip accents, replace every run of characters other than `a-z` and `0-9` with `-`, trim leading and trailing `-`.
  - Example: `Migrate 5 services` becomes `migrate-5-services.json`.
  - In Claude Code, the description is the short `description` of the Agent/Task call that started you, so the mod can match your row. If you were told an exact file path, use it.

## Schema

```json
{
  "total": 10,
  "done": 4,
  "step": "deploy api",
  "startedAt": "2026-01-31T14:00:00Z",
  "updatedAt": "2026-01-31T14:16:40Z"
}
```

- `total` (required): number of planned steps, greater than 0. Re-plan if the work changes; raising `total` is fine.
- `done` (required): steps finished so far, from 0 to `total`.
- `step`: what you are doing now, short (about 30 characters), in the user's language.
- `startedAt`: when you started (ISO 8601). Set it once, at the first write.
- `updatedAt`: when you wrote the file (ISO 8601).

The ETA is the average time per finished step times the steps left, so steps of similar size give better estimates.

## When to write

1. Right after you plan the work: `done: 0`, `total` = planned steps, `step` = the first step.
2. Each time a step finishes: increase `done` and set `step` to the next one.
3. At the end: write `done` = `total` with `step: "done"`, or delete the file. If you stop on an error, keep the file and set `step` to a short reason, such as `blocked: needs login`.

Write the whole file each time. Never put secrets, tokens or private data in it.

## Helpers

Bash:

```bash
progress() { # usage: progress <slug> <done> <total> "<step>"
  dir="${AGENT_PROGRESS_DIR:-$HOME/.agent-progress}"; mkdir -p "$dir"
  printf '{"total":%s,"done":%s,"step":"%s","updatedAt":"%s"}\n' "$3" "$2" "$4" "$(date -u +%FT%TZ)" > "$dir/$1.json"
}
progress migrate-5-services 2 10 "deploy api"
```

PowerShell:

```powershell
function Set-AgentProgress($Slug, $Done, $Total, $Step) {
  $dir = if ($env:AGENT_PROGRESS_DIR) { $env:AGENT_PROGRESS_DIR } else { Join-Path $HOME '.agent-progress' }
  New-Item -ItemType Directory -Force $dir | Out-Null
  @{ total = $Total; done = $Done; step = $Step; updatedAt = (Get-Date).ToUniversalTime().ToString('o') } |
    ConvertTo-Json -Compress | Set-Content -Encoding utf8 (Join-Path $dir "$Slug.json")
}
Set-AgentProgress migrate-5-services 2 10 'deploy api'
```

Or write the JSON with your own file-writing tool.

## Viewing

- Claude Code: install the `agent-progress` plugin; each running background agent row shows the bar.
- Any terminal: `npx github:laversari/agent-progress watch`.
