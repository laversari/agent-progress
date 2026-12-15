<p align="center"><img src=".claude-plugin/icon.png" width="96" alt="agent-progress icon"></p>

<h1 align="center">agent-progress</h1>

<p align="center"><b>Progress bars and ETAs for background AI agents.</b><br>
See how far along each long-running agent is, and how long it has left, without interrupting it.</p>

<p align="center">
  <a href="https://github.com/laversari/agent-progress/actions/workflows/ci.yml"><img src="https://github.com/laversari/agent-progress/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT"></a>
</p>

---

Background agents are great until you have three of them running and no idea which one is about to finish. `agent-progress` gives every agent a tiny, shared way to report progress, and shows it where you already look:

```
● migrate-5-services   ▓▓▓▓▓▓░░░░ 6/10 · ~25min · deploy api
● refactor-auth        ▓▓▓▓▓▓▓▓░░ 8/10 · ~4min · run tests
```

## What is in the box

| Piece | What it does | Works with |
|---|---|---|
| **Agent Skill** (`skills/agent-progress`) | Teaches the agent to write `~/.agent-progress/<task>.json` with `total`, `done` and `step` as it works | Any agent that loads Agent Skills or reads `AGENTS.md` |
| **Claude Code mod** (`hooks/`) | Rewrites each running background agent row with a bar, `done/total`, ETA and the current step | Claude Code |
| **Terminal viewer** (`cli/`) | `agent-progress watch` shows every progress file with bars and ETAs; `agent-progress set` writes one | Any terminal with Node 18+ |

The in-row bar is a Claude Code feature (it uses the Claude Code plugin API). Other agents get the same progress files through the skill, and you watch them with the terminal viewer.

## How it works

1. The agent plans its work and writes a small JSON file:

   ```json
   { "total": 10, "done": 6, "step": "deploy api", "startedAt": "2026-01-31T14:00:00Z" }
   ```

2. It rewrites the file after each step.
3. Readers compute the ETA from the pace so far: average time per finished step × steps left.

The file name is the slug of the task's description (`Migrate 5 services` → `migrate-5-services.json`). In Claude Code the mod matches it against the description of each background agent, so nothing else needs wiring.

Folders read, in order: `$AGENT_PROGRESS_DIR` if set, else `~/.agent-progress/` and `~/.claude/agent-progress/`.

## Install

### Claude Code (mod + skill)

At the Claude Code prompt:

```
/plugin marketplace add laversari/agent-progress
/plugin install agent-progress@agent-progress
```

Or from a shell:

```bash
claude plugin marketplace add laversari/agent-progress
claude plugin install agent-progress@agent-progress
```

The plugin ships the mod and the skill. To use another folder, set the plugin option `progressDir` in `/plugin` or define `AGENT_PROGRESS_DIR`.

**On by default.** Once installed, every background agent gets a progress bar with no extra briefing: the mod appends a short instruction to each background agent's prompt, naming the exact progress file for its description. Agents skip it for short tasks. To turn it off, set the plugin option `autoBrief` to false in `/plugin`; the bar still shows for agents you brief yourself.

Skill only (no row bar): copy `skills/agent-progress` to `~/.claude/skills/agent-progress` (personal) or `.claude/skills/agent-progress` (project).

When you brief a background agent, tell it the task description it runs under, or point it at the skill:

> Use the agent-progress skill and report progress for this run.

### GitHub Copilot (VS Code agent mode, Copilot CLI, coding agent)

Copy the skill folder to one of the skill locations Copilot reads:

- project: `.github/skills/agent-progress/`
- personal: `~/.copilot/skills/agent-progress/`

Then watch with `npx github:laversari/agent-progress`.

### OpenAI Codex CLI

Copy the skill to `~/.codex/skills/agent-progress/` (or the `skills` folder under your `CODEX_HOME`). If your version does not load skills, paste the "Schema" and "When to write" sections of `SKILL.md` into your `AGENTS.md`.

### Cursor, Gemini CLI and other agents

Copy the skill folder where your agent loads Agent Skills (for example `.cursor/skills/` or `~/.gemini/skills/` where supported). Otherwise add this to `AGENTS.md`, `GEMINI.md` or your rules file:

```markdown
## Progress reporting
For tasks with more than 3 steps, keep `~/.agent-progress/<task-slug>.json` updated with
`{"total": N, "done": n, "step": "<short text>", "startedAt": "<ISO time>", "updatedAt": "<ISO time>"}`.
Write it after planning and after each step; at the end set done = total or delete it.
```

Skill locations change quickly between agent versions; check your agent's docs if a folder above is not picked up.

### Terminal viewer

No install needed:

```bash
npx github:laversari/agent-progress          # watch, redraws every 2s
npx github:laversari/agent-progress list     # print once
npx github:laversari/agent-progress set "Migrate 5 services" 3 10 deploy api
npx github:laversari/agent-progress clear "Migrate 5 services"
```

Or clone and run `node cli/agent-progress.js`.

## Tips for good estimates

- Make steps roughly the same size; the ETA assumes a steady pace.
- Re-plan honestly: raising `total` mid-run is fine and keeps the bar truthful.
- Keep `step` short (about 30 characters), so it fits in the row.
- Never put secrets or private data in a progress file.

## Development

```bash
npm test                          # viewer tests (node:test, no dependencies)
claude plugin validate .          # plugin manifest and hooks module
claude plugin test .              # mod tests against the Claude Code engine
```

## License

[MIT](LICENSE) © 2026 Lucas Aversari

---

## Português

**agent-progress** mostra barra de progresso e tempo estimado para agentes de IA rodando em segundo plano.

- A **skill** ensina qualquer agente (Claude Code, Copilot, Codex, Cursor, Gemini CLI) a gravar `~/.agent-progress/<tarefa>.json` com `total`, `done` e `step` a cada etapa.
- O **mod do Claude Code** mostra a barra, `feito/total`, o ETA e a etapa atual na linha de cada agente em segundo plano.
- O **visualizador de terminal** (`npx github:laversari/agent-progress`) mostra todos os arquivos de progresso, para agentes sem essa interface.

Instalação no Claude Code: `/plugin marketplace add laversari/agent-progress` e depois `/plugin install agent-progress@agent-progress`.

Depois de instalado, todo agente em segundo plano recebe a instrução de reportar progresso, sem precisar pedir. Para desligar, use a opção `autoBrief` em `/plugin`.
