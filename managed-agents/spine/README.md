# Spine

Claude Managed Agent that writes the InveX portfolio digest: market backdrop,
return drivers, top movers, per-holding insights and upcoming events.

| File                  | What                                               |
| --------------------- | -------------------------------------------------- |
| `system-prompt.md`    | Paste into the agent's system prompt in the Console |
| `test-portfolio.json` | The 10 sample holdings (same as the dashboard)      |
| `test-messages.md`    | Messages to paste into test sessions, with checks   |
| `skills/market-quotes/` | Custom skill: one command for prices and performance |

The output shape is the JSON object at the end of `system-prompt.md`.

## Console settings

- Model: `claude-opus-5-5`
- Tools: the built-in agent toolset with `web_search` and `web_fetch` on.
  Spine also uses `bash` for the date and the arithmetic.
- Skills: upload `skills/market-quotes/SKILL.md` as a custom skill and attach it.
  The script is inside the file, so there is nothing else to upload.
  Its script needs the environment to reach `query1.finance.yahoo.com`.
- Environment: any cloud environment. The web tools run on Anthropic's
  servers, so the environment's network setting does not block them unless it
  is `limited` with no allowed hosts.
