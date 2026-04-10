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
| **power-apps-genpage** | Generative pages for model-driven apps: React v17 + Fluent UI V9 single-file pages |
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

## Agent Hierarchy

Which agents spawn which — showing the delegation and orchestration chains:

```mermaid
graph TD
    PM["🎯 Consultant<br/><i>Orchestrator</i>"]

    PM -->|"routes work"| DEV["💻 Developer"]
    PM -->|"routes work"| SA["🏗️ Solution Architect"]
    PM -->|"routes work"| TW["📝 Technical Writer"]
    PM -->|"routes work"| CR["🔍 Code Reviewer"]
    PM -->|"routes work"| ALM["⚙️ ALM Engineer"]
    PM -->|"via team-planning"| DM["📊 Data Modeler"]
    PM -->|"via team-planning"| UX["🎨 UX Designer"]
    PM -->|"via team-planning"| TST["🧪 Tester"]
    PM -->|"via team-planning"| TC["👹 The Critic"]

    DEV -->|"pre-completion gate"| CR
    TST -->|"usability testing"| UO["👁️ Usability Engineer"]
    UO -->|"one task at a time"| AU["🙋 Average User"]

    subgraph planning ["Team Planning Session"]
        DM
        UX
        TST
        TC
    end

    subgraph usability ["Usability Study"]
        UO
        AU
    end

    style PM fill:#4A90D9,color:#fff
    style DEV fill:#7B68EE,color:#fff
    style planning fill:#f0f4ff,stroke:#4A90D9,stroke-dasharray:5 5
    style usability fill:#fff4f0,stroke:#D94A4A,stroke-dasharray:5 5
```

## Agent ↔ Skill Relationships

How agents and skills connect — agents use skills, and skills reference other skills:

```mermaid
graph LR
    %% Agents
    PM["🎯 Consultant"]
    DEV["💻 Developer"]
    DM["📊 Data Modeler"]
    UX["🎨 UX Designer"]
    TST["🧪 Tester"]
    TC["👹 The Critic"]
    CR["🔍 Code Reviewer"]
    SA["🏗️ Solution Architect"]
    TW["📝 Technical Writer"]
    UO["👁️ Usability Engineer"]
    ALM_A["⚙️ ALM Engineer"]

    %% Skills
    TP["team-planning"]
    WS["workflow-state"]
    BA["browser-automation"]
    CRS["code-review"]
    IOC["ioc-development-pattern"]
    PACA["power-apps-code-apps"]
    PP["power-pages"]
    VR["vite-react"]
    UIF["ui-fluentui-react"]
    UIWr["ui-wireframes"]
    UIW["ui-website"]
    DSWA["dataverse-solution-web-api"]
    DDR["dataverse-data-review"]
    DP["dataverse-prerequisites"]
    PALM["powerplatform-alm"]

    %% Agent → Skill links
    PM --> TP & CRS & WS & BA & PALM
    DEV --> WS & BA & IOC & CRS
    DM --> WS & DSWA
    UX --> WS & UIWr & IOC & UIF
    TST --> WS & IOC & BA
    TC --> WS
    CR --> CRS & WS
    SA --> WS
    TW --> WS
    UO --> WS
    ALM_A --> PALM & WS

    %% Skill → Skill links (orchestrator skills referencing others)
    TP -.-> DSWA & DDR & IOC & UIF & UIWr
    PACA -.-> TP & DSWA & VR & IOC & UIF & DP & BA & PALM & WS
    PP -.-> TP & DSWA & DP & IOC & VR & UIW & BA & WS

    %% Styles
    style PM fill:#4A90D9,color:#fff
    style DEV fill:#7B68EE,color:#fff
    style DM fill:#5BA85B,color:#fff
    style UX fill:#E8A838,color:#fff
    style TST fill:#D94A8C,color:#fff
    style TC fill:#D94A4A,color:#fff
    style CR fill:#8B6914,color:#fff
    style SA fill:#6A5ACD,color:#fff
    style TW fill:#2E8B57,color:#fff
    style UO fill:#CD853F,color:#fff
    style ALM_A fill:#708090,color:#fff

    style TP fill:#E8F0FE,stroke:#4A90D9
    style WS fill:#E8F0FE,stroke:#4A90D9
    style BA fill:#E8F0FE,stroke:#4A90D9
    style CRS fill:#E8F0FE,stroke:#4A90D9
    style IOC fill:#E8F0FE,stroke:#4A90D9
    style PACA fill:#FFF3E0,stroke:#E8A838
    style PP fill:#FFF3E0,stroke:#E8A838
    style VR fill:#E8F0FE,stroke:#4A90D9
    style UIF fill:#E8F0FE,stroke:#4A90D9
    style UIWr fill:#E8F0FE,stroke:#4A90D9
    style UIW fill:#E8F0FE,stroke:#4A90D9
    style DSWA fill:#E8F0FE,stroke:#4A90D9
    style DDR fill:#E8F0FE,stroke:#4A90D9
    style DP fill:#E8F0FE,stroke:#4A90D9
    style PALM fill:#E8F0FE,stroke:#4A90D9
```

**Legend:** Solid arrows = agent uses skill directly. Dashed arrows = skill references/depends on another skill. Colored nodes = agents. Light nodes = skills. Orange-bordered skills = end-to-end orchestrators.

## Credits

These skills draw inspiration from and build on work in the Power Platform community:

- [microsoft/power-platform-skills](https://github.com/microsoft/power-platform-skills) — Microsoft's official Power Platform skills
- [microsoft/PowerAppsCodeApps](https://github.com/microsoft/PowerAppsCodeApps/tree/main/plugin) — Microsoft's Code Apps plugin reference
- [DanielKerridge/claude-code-power-platform-skills](https://github.com/DanielKerridge/claude-code-power-platform-skills)

## License

MIT
