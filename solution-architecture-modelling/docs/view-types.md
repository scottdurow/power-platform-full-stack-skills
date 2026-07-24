# Mermaid view types

| View type | Question answered | Mermaid form |
| --- | --- | --- |
| `planTraceability` | Which requirements lead to which capabilities and scenarios? | Flowchart |
| `solutionContext` | Who and what interacts with the solution? | Flowchart |
| `solutionOverview` | What are the principal experiences, automation, data, and integrations? | Grouped flowchart |
| `capabilityResponsibility` | Who is responsible, accountable, consulted, and informed, and what performs each scenario stage? | Flowchart per scenario |
| `runtimeSequence` | What happens at runtime from the root trigger? | Sequence diagram |
| `technologyTraceability` | Which technology realizes each stage and what decision explains it? | Flowchart |
| `logicDeterminism` | Which logic is deterministic, probabilistic, or hybrid; what guards and evaluates it; and which RACI roles own the realized stage? | Flowchart |
| `dataverseErd` | Which persistent Dataverse tables, keys, lookups, and cardinalities exist? | ER diagram |
| `dataModel` | Legacy generic entity model. Prefer `dataverseErd` for Dataverse solutions. | ER diagram |
| `dataFlow` | What data moves, in which schema, through which path? | Flowchart |
| `scenarioStoryboard` | Which prototype screen and action represents each stage? | Flowchart per storyboard |
| `focusedComponentDetail` | What is the detailed structure around one component? | Flowchart |
| `deployment` | How is the solution packaged and promoted through environments? | Flowchart |
| `securityBoundary` | Which identities and data cross which boundaries, and where does the effective identity change? | Boundary flowchart with identity-transition emphasis |

A view definition is curated. It selects only the records required to answer its question.

Every required view also declares:

- `audiences`: stakeholders expected to use the view
- `concerns`: stakeholder concerns the view helps answer
- `purpose`: the exact architectural question

This is a lightweight ISO/IEC/IEEE 42010 alignment: stakeholders, concerns, and view intent are explicit without requiring a second diagram notation or an exhaustive viewpoint catalogue.

A view is not evidence. It displays model claims and links. Suitability requires decisions, verified references, tests, or fitness evidence.

## Security boundary identity transitions

The `securityBoundary` view classifies every crossing by what it does to the effective identity, so a reviewer can see exactly where identity changes between components:

- **establishes** — the source runs under no prior modelled identity, so the crossing mints a new effective identity (for example a workforce user, an application identity, or an integration workload). Rendered in the accent colour.
- **changes** — the source received one effective identity on the way in but presents a different one on the way out (re-delegation or identity swap). Emphasised in amber, because these are the highest-value points to scrutinise.
- **carries** — the same effective identity flows straight through unchanged. Rendered muted.

The identity a component operates under is the effective identity of the crossing that targets it, so the classification is derived deterministically from the modelled crossings. The workbench labels each crossing with the transition and tags each node with the boundary that contains it; the Mermaid diagram draws boundary subgraphs and marks changed crossings with `linkStyle`.

The `capabilityResponsibility` view and generated `raci-matrix.md` are complementary. The view explains stage sequence and execution in context; the matrix supports fast cross-scenario checks for missing or overloaded accountability.

The `logicDeterminism` view is required whenever any component declares `logic`. It includes every declared logic component, every deterministic guard, evaluation references, and each realized scenario stage with RACI. Prompt, agent, classification, extraction, generation, AI Builder prompt, and Microsoft Foundry agent/model/prompt-flow nodes use the reserved purple-pink-blue gradient glow when probabilistic or hybrid. The glow follows those nodes into every workbench view, not only this dedicated view.

Do not infer determinism from the product surface. An MCP App widget that renders a structured tool result may be deterministic; an MCP tool that invokes a prompt or Foundry agent is probabilistic and must model that logic component separately.

In the workbench, `scenarioStoryboard` uses a horizontal frame filmstrip above a large embedded prototype. The inspector is an on-demand overlay for UI views. The expand control hides navigation, inspector, and the descriptive header so reviewers can inspect dense states and capture a legible point-in-time screenshot without losing frame navigation.

Prefer one focused view that answers a real review question over several framework-compliance diagrams. The generated review dashboard and usability tasks should lead human review; diagrams provide explanation after gaps are understood.
