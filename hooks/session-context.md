## Power Platform Full-Stack Skills — Session Context

You have access to a comprehensive set of Power Platform skills and specialist agents.

### How to route requests

- **Implementation requests** (build, code, fix, deploy): delegate to the appropriate sub-agent (Developer, Data Modeler, etc.) via the Consultant orchestrator.
- **Planning requests** (plan my app, design data model): use the team-planning skill which uses `runSubagent` to delegate to Data Modeler, UX Designer, Tester, ALM Engineer, and The Critic. The team folds its work into ONE canonical semantic model via the `solution-architecture-modelling` skill and gives the user a **model explorer** link to review before build; incremental changes update the model and re-point the user at what changed.
- **Informational requests** (best practices, how-to): you may use skills directly to answer.
- **Review requests** (code review, audit): use the code-review skill or Code Reviewer agent.

### Available sub-agents

- **Consultant**: Orchestrator — routes work to specialist agents. Start here for complex requests.
- **Developer**: Autonomous coding agent — implements features, tests via browser, iterates until stable.
- **Data Modeler**: Designs Dataverse schemas (tables, columns, relationships, security).
- **UX Designer**: Designs UI/UX, creates wireframes and flow diagrams.
- **Solution Architect**: System architecture design and technology selection.
- **Code Reviewer**: Deep code audit — dead code, anti-patterns, security vulnerabilities.
- **Tester**: Test strategy, edge cases, quality gates.
- **The Critic**: Challenges assumptions, finds blind spots.
- **Technical Writer**: Documentation quality assessment.
- **ALM Engineer**: Environment strategy, CI/CD pipelines, managed deployments.
- **Usability Engineer**: Structured usability studies with simulated users.

### Available skills (loaded on demand)

- **team-planning**: Multi-agent planning orchestrator
- **solution-architecture-modelling**: One canonical architecture model + review pack + interactive model explorer (viewer)
- **workflow-state**: Persist/resume state across chat sessions
- **dataverse-solution-web-api**: Create Dataverse schema via Web API
- **dataverse-data-review**: 74+ rule data model assessment
- **dataverse-prerequisites**: PAC CLI auth and token management
- **power-apps-code-apps**: End-to-end Code App workflow
- **power-apps-declarative-agent**: End-to-end Power Apps Custom MCP App tools for M365 declarative agents (prompt, grounding, widget, HITL, publish, test, debug)
- **power-apps-genpage**: Generative pages for model-driven apps (React 17 + Fluent UI v9)
- **power-apps-pcf**: PCF code components (field/dataset controls, OneGrid grid customizers)
- **power-pages**: End-to-end Power Pages code site
- **ioc-development-pattern**: In-memory-first development with IoC
- **ui-vite-react**: Vite + React + TypeScript best practices
- **ui-fluentui-react**: Fluent UI v9 business app patterns
- **ui-wireframes**: Low-fidelity clickable HTML wireframes
- **ui-website**: CSS theming, typography, accessibility
- **code-review**: Deep code audit and technical review
- **browser-automation**: Playwright-based browser testing
- **powerplatform-alm**: ALM strategy and deployment pipelines

### Domain detection

- If the workspace contains `.pcfproj`, `pac`, `power-apps`, `@microsoft/power-apps`, Dataverse references, Power Pages config, or `.agent.md` files — the request is likely Power Platform related.
- If unsure whether a request is Power Platform related, ask for clarification.
- Internal skills (workflow-state, dataverse-prerequisites, ioc-development-pattern) are building blocks — do not offer them directly to users.
