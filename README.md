# Power Platform Skills for GitHub Copilot

**Version: 1.0.3**

Skills and agents that give GitHub Copilot deep knowledge of the Microsoft Power Platform — planning, building, deploying, and testing Power Apps Code Apps, Dataverse schemas, and Power Pages code sites from VS Code.

Skills are loaded automatically when relevant to your request, or invoked manually via `/skill-name` in chat. Each skill folder contains a `SKILL.md` with domain instructions and a `resources/` directory with reference docs loaded on demand.

## Skills

| Skill | Description |
| ----- | ----------- |
| **team-planning** | Multi-agent planning orchestrator (Data Modeler, UX Designer, Tester, The Critic) |
| **workflow-state** | Persists planning/execution state to `.copilot/state/` for resume after chat resets |
| **dataverse-solution-web-api** | Creates Dataverse schema (tables, columns, relationships, views, forms) via Web API |
| **dataverse-data-review** | 74+ rule automated assessment of Dataverse data models |
| **dataverse-prerequisites** | PAC CLI auth, Azure CLI token, WhoAmI validation, publisher prefix extraction |
| **power-apps-code-apps** | End-to-end Code App: Plan → Schema → Scaffold → Build → Connect → Deploy |
| **power-pages** | End-to-end Power Pages code site: creation, auth, data model, Web API, deployment, SEO |
| **ioc-development-pattern** | Build against in-memory data first, swap to real backends later |
| **vite-react** | Vite + React + TypeScript best practices and project structure |
| **ui-fluentui-react** | Fluent UI v9 business app patterns: forms, data tables, dialogs, navigation |
| **ui-wireframes** | Low-fidelity clickable HTML wireframes and Mermaid flow diagrams |
| **ui-website** | Website design: CSS theming, typography, color palettes, accessibility |
| **code-review** | Deep code audit + multi-perspective technical decision review |
| **power-apps-genpage** | Generative pages for model-driven apps: React 17 + Fluent UI v9 single-file pages |
| **power-apps-pcf** | PCF code components: field/dataset controls and OneGrid grid customizers (cell renderers), manifest, lifecycle, `pac pcf push`, Dataverse config |
| **power-apps-declarative-agent** | End-to-end Power Apps Custom MCP App tools for M365 declarative agents: prompt, Dataverse grounding, widget HTML, HITL writes, publish, test, debug |
| **browser-automation** | Interactive browser automation and visual validation via Playwright MCP |
| **powerplatform-alm** | Environment strategy, solution architecture, CI/CD pipelines, managed deployments |

## Agents

| Agent | Spawned By | Role |
| ----- | ---------- | ---- |
| **Consultant** | — | Orchestrator — routes work to specialist agents |
| **Data Modeler** | Consultant (via team-planning) | Designs Dataverse schemas |
| **UX Designer** | Consultant (via team-planning) | Designs UI/UX, creates wireframes |
| **Tester** | Consultant (via team-planning) | Test strategy and coverage |
| **The Critic** | Consultant (via team-planning) | Challenges assumptions, finds blind spots |
| **Developer** | Consultant | Autonomous implementation, browser testing, iteration |
| **Code Reviewer** | Consultant, Developer | Code quality and security analysis |
| **Solution Architect** | Consultant | System architecture design |
| **Technical Writer** | Consultant | Documentation quality |
| **ALM Engineer** | Consultant (via team-planning) | ALM strategy and deployment |
| **Usability Engineer** | Tester | Conducts structured usability studies |
| **Average User** | Usability Engineer | Simulates end-user for usability testing |

## Handoffs

Agents support guided workflow transitions via handoff buttons that appear after a response completes:

| From | Button | To |
| ---- | ------ | -- |
| **Consultant** | Start Implementation | **Developer** |
| **Developer** | Review Code | **Code Reviewer** |
| **Code Reviewer** | Address Findings | **Developer** |
| **Usability Engineer** | Fix Usability Issues | **Developer** |
| **Usability Engineer** | Redesign UX | **UX Designer** |

## Installation

### From VS Code Marketplace

Install from the VS Code Marketplace (coming soon).

### Manual installation

Add the plugin location to your VS Code **User Settings** (`settings.json`):

```json
"chat.pluginLocations": {
  "scottdurow/power-platform-full-stack-skills": true
}
```

Or, if you've forked or cloned the repo locally, use a `file:///` path instead:

```json
"chat.pluginLocations": {
  "file:///C:/repos/power-platform-full-stack-skills": true
}
```

No files are copied — VS Code reads skills and agents directly from the source.

> **Prerequisite:** [VS Code](https://code.visualstudio.com/) with GitHub Copilot Chat

## Agent Lifecycle — Fan-out / Fan-in

How agents engage across the lifecycle of a solution — fanning out to specialists, converging results, then fanning out again:

```mermaid
graph TD
    REQ["📋 Request"]

    REQ --> PM["🎯 Consultant"]

    PM -->|"fan-out"| DM["📊 Data Modeler"]
    PM -->|"fan-out"| UX["🎨 UX Designer"]
    PM -->|"fan-out"| SA["🏗️ Solution Architect"]
    PM -->|"fan-out"| TST["🧪 Tester"]

    DM --> DRAFTS["📑 Draft Designs"]
    UX --> DRAFTS
    SA --> DRAFTS
    TST --> DRAFTS

    DRAFTS -->|"review"| TC["👹 The Critic"]
    TC -->|"findings"| REVISE["🔄 Agents Revise"]
    REVISE -->|"re-review"| TC
    TC -->|"all resolved"| PLAN["✅ Approved Plan"]

    PLAN -->|"handoff"| DEV["💻 Developer"]

    DEV -->|"handoff"| CR["🔍 Code Reviewer"]
    CR -->|"handoff"| DEV2["💻 Developer<br/><i>address findings</i>"]

    DEV2 -->|"triggers"| UO["👁️ Usability Engineer"]
    UO -->|"delegates"| AU["🙋 Average User"]
    AU --> UO
    UO -->|"handoff"| DEV3["💻 Developer<br/><i>fix UX issues</i>"]
    UO -->|"handoff"| UX2["🎨 UX Designer<br/><i>redesign</i>"]

    DEV3 --> STABLE["✅ Stable Build"]
    UX2 --> DEV3

    STABLE --> ALM["⚙️ ALM Engineer"]
    STABLE --> TW["📝 Technical Writer"]

    ALM --> DONE["🚀 Production"]
    TW --> DONE

    style REQ fill:#f5f5f5,stroke:#999
    style PM fill:#4A90D9,color:#fff
    style DRAFTS fill:#fff8e1,stroke:#f9a825
    style PLAN fill:#f0f4ff,stroke:#4A90D9
    style STABLE fill:#e8f5e9,stroke:#4caf50
    style DONE fill:#c8e6c9,stroke:#388e3c,color:#1b5e20
    style DEV fill:#7B68EE,color:#fff
    style DEV2 fill:#7B68EE,color:#fff
    style DEV3 fill:#7B68EE,color:#fff
    style CR fill:#8B6914,color:#fff
    style UO fill:#CD853F,color:#fff
    style AU fill:#DEB887,color:#333
    style UX2 fill:#E8A838,color:#fff
    style DM fill:#5BA85B,color:#fff
    style UX fill:#E8A838,color:#fff
    style SA fill:#6A5ACD,color:#fff
    style TST fill:#D94A8C,color:#fff
    style TC fill:#D94A4A,color:#fff
    style ALM fill:#708090,color:#fff
    style TW fill:#2E8B57,color:#fff
```

## Response Modes

The Consultant classifies every request into one of four tiers before routing — not every change triggers the full fan-out:

| Mode | When | What happens |
| ---- | ---- | ------------ |
| **Direct** | Status checks, factual questions, simple answers from context | Answer immediately — no agent spawned |
| **Lightweight** | Single-file edits, small fixes, follow-ups | Spawn ONE agent with minimal prompt |
| **Standard** | Normal tasks requiring full context and architectural judgment | Spawn one agent with full context, skills, and state |
| **Full** | Multi-agent work, complex tasks touching 3+ concerns | Parallel fan-out, full context for each agent, consolidation |

The lifecycle diagrams below show the **Full** mode flow. Most day-to-day work uses Lightweight or Standard.

## Maintenance & Change Lifecycle

How agents engage when modifying an existing solution — impact assessment fans out, converges through review, then implements:

```mermaid
graph TD
    CHG["🔧 Change Request"]

    CHG --> PM2["🎯 Consultant"]

    PM2 -->|"impact assessment"| DM2["📊 Data Modeler<br/><i>schema impact</i>"]
    PM2 -->|"impact assessment"| UX3["🎨 UX Designer<br/><i>UI impact</i>"]
    PM2 -->|"impact assessment"| SA2["🏗️ Solution Architect<br/><i>architecture impact</i>"]
    PM2 -->|"impact assessment"| TST2["🧪 Tester<br/><i>test plan updates</i>"]

    DM2 --> IMPACT["📋 Impact Assessment"]
    UX3 --> IMPACT
    SA2 --> IMPACT
    TST2 --> IMPACT

    IMPACT -->|"review"| TC2["👹 The Critic"]
    TC2 -->|"findings"| REVISE2["🔄 Agents Revise"]
    REVISE2 -->|"re-review"| TC2
    TC2 -->|"all resolved"| UPDATED["✅ Updated Plan"]

    UPDATED -->|"handoff"| DEV4["💻 Developer"]

    DEV4 -->|"handoff"| CR2["🔍 Code Reviewer"]
    CR2 -->|"handoff"| DEV5["💻 Developer<br/><i>address findings</i>"]

    DEV5 --> STABLE2["✅ Stable Build"]

    STABLE2 --> ALM2["⚙️ ALM Engineer"]
    ALM2 --> DONE2["🚀 Production"]

    style CHG fill:#fff3e0,stroke:#e65100
    style PM2 fill:#4A90D9,color:#fff
    style IMPACT fill:#fff8e1,stroke:#f9a825
    style UPDATED fill:#f0f4ff,stroke:#4A90D9
    style STABLE2 fill:#e8f5e9,stroke:#4caf50
    style DONE2 fill:#c8e6c9,stroke:#388e3c,color:#1b5e20
    style DEV4 fill:#7B68EE,color:#fff
    style DEV5 fill:#7B68EE,color:#fff
    style CR2 fill:#8B6914,color:#fff
    style DM2 fill:#5BA85B,color:#fff
    style UX3 fill:#E8A838,color:#fff
    style SA2 fill:#6A5ACD,color:#fff
    style TST2 fill:#D94A8C,color:#fff
    style TC2 fill:#D94A4A,color:#fff
    style ALM2 fill:#708090,color:#fff
    style REVISE2 fill:#fff8e1,stroke:#f9a825
```

## Agent ↔ Skill Relationships

Which skills each agent uses:

| Agent | Skills |
| ----- | ------ |
| **Consultant** | team-planning, workflow-state, browser-automation, code-review, powerplatform-alm |
| **Developer** | workflow-state, browser-automation, ioc-development-pattern, code-review |
| **Data Modeler** | workflow-state, dataverse-solution-web-api |
| **UX Designer** | workflow-state, ui-wireframes, ioc-development-pattern, ui-fluentui-react |
| **Tester** | workflow-state, ioc-development-pattern, browser-automation |
| **The Critic** | workflow-state |
| **Code Reviewer** | code-review, workflow-state |
| **Solution Architect** | workflow-state |
| **Technical Writer** | workflow-state |
| **Usability Engineer** | workflow-state |
| **ALM Engineer** | powerplatform-alm, workflow-state |

Orchestrator skills (loaded by context, not a single agent): **power-apps-code-apps** references team-planning, dataverse-solution-web-api, vite-react, ioc-development-pattern, ui-fluentui-react, dataverse-prerequisites, browser-automation, powerplatform-alm, workflow-state. **power-pages** references team-planning, dataverse-solution-web-api, dataverse-prerequisites, ioc-development-pattern, vite-react, ui-website, browser-automation, workflow-state.

## Credits

These skills draw inspiration from and build on work in the Power Platform community:

- [microsoft/power-platform-skills](https://github.com/microsoft/power-platform-skills) — Microsoft's official Power Platform skills
- [microsoft/PowerAppsCodeApps](https://github.com/microsoft/PowerAppsCodeApps/tree/main/plugin) — Microsoft's Code Apps plugin reference
- [DanielKerridge/claude-code-power-platform-skills](https://github.com/DanielKerridge/claude-code-power-platform-skills)

## License

MIT
