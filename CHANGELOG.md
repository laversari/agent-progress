# Changelog

## 0.2.0 - 2026-12-15

- Progress on by default: the Claude Code mod appends a short progress-reporting instruction to every background agent's prompt, with the exact file path for its description. Plugin option `autoBrief` (default on) turns it off.

## 0.1.0 - 2026-12-13

- Claude Code mod: progress bar, `done/total`, ETA and current step on each running background agent row.
- Agent Skill `agent-progress`: progress file format, slug rule, when to write, Bash and PowerShell helpers.
- Terminal viewer `agent-progress` with `watch`, `list`, `set` and `clear`, no dependencies.
- Plugin option `progressDir` and environment variable `AGENT_PROGRESS_DIR`.
