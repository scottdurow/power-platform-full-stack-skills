# pac copilot + Dataverse Web API — Authoring an Agent Programmatically

The SDK-first surfaces for authoring agents. Prefer the CLI; use the Web API when you need row-level control
or automation the CLI doesn't expose. For token/auth basics see the full-stack `dataverse-prerequisites`
skill.

## pac copilot (Power Platform CLI)

```powershell
# Auth once (device code or interactive)
pac auth create --environment https://<org>.crm.dynamics.com/

# Create a new agent workspace (writes YAML files you keep in source control)
pac copilot init --name "Hiring Agent" --publisher-prefix ppa --template default `
  --instructions "You help with hiring inquiries and application intake."

# Or pull an existing agent down to edit locally
pac copilot clone            # full workspace
pac copilot pull             # merge remote changes into the local workspace

# Edit the workspace files, then push + publish
pac copilot push             # push local changes to Copilot Studio
pac copilot publish          # make the draft live

# Package for ALM, list, poll status
pac copilot pack             # -> solution .zip
pac copilot list --environment <envId>
pac copilot status
```

| Command | Purpose |
|---|---|
| `init` | New agent workspace from a template (`--name`, `--publisher-prefix`, `--environment`, `--instructions`, `--schema-name`, `--template default\|minimal`). |
| `clone` / `pull` / `push` | Sync between the local workspace and Copilot Studio. |
| `init-skills` | Extract the agent's skill files to `.github/skills` — see [agent-skills.md](agent-skills.md). |
| `pack` / `publish` | Package into a solution zip / publish the draft. |
| `list` / `status` / `delete` | Inventory and lifecycle. |
| `extract-template` / `create` | Template round-trip (extract from an agent; create from a template file). |
| `model list` / `model predict` | AI Builder models / send a prompt. |

## Dataverse tables (Web API)

When the CLI isn't enough, the agent and its parts are Dataverse rows at
`https://<org>.crm.dynamics.com/api/data/v9.2`:

| Table | EntitySet | What it holds |
|---|---|---|
| **`bot`** | `bots` | The agent (name, language, settings). One row per agent. |
| **`botcomponent`** | `botcomponents` | The agent's parts. `componenttype` choices include `0=Topic`, `1=Skill`, `13=Skill (V2)`, `16=Knowledge Source`, `18=Copilot Settings`. Content in `content` / `data` (OBI format, memo up to 1 MB); `parentbotid` lookup → `bot`. |
| **`conversationtranscript`** | — | Test/usage transcripts (read for analytics/debugging). |

Notes:

- **Permissions:** authoring needs **Environment Maker** (User CRUD on `bot`/`botcomponent`). System
  Customizer/Administrator get Organization scope.
- Creating an agent also creates a **team** and shares the agent + its components with it.
- The Web API is the right place for bulk edits, scripted config, or reading/patching a specific
  `botcomponent` — but prefer `pac copilot` for whole-agent authoring so the workspace stays coherent.

## Calling a published agent from code (not authoring)

The **Agent Framework** invokes a *published* agent remotely — use it to consume an agent, not to build one:

```bash
pip install agent-framework-copilotstudio --pre
# env: COPILOTSTUDIOAGENT__ENVIRONMENTID, __SCHEMANAME, __AGENTAPPID, __TENANTID
```

```python
from agent_framework.microsoft import CopilotStudioAgent
agent = CopilotStudioAgent()
print(await agent.run("What are our remote-work policies?"))
```

The agent's behaviour (instructions, tools, knowledge, skills, MCP servers) is configured on the agent
itself — the client just calls it.
