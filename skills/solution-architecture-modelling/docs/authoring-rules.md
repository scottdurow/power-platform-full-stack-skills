# Authoring rules

## Plan first

Start with the problem, objectives, scope, requirements, assumptions, and open questions. Do not start by listing products.

## Keep four statements distinct

For every scenario stage, distinguish:

- the outcome the institution promises
- the actors responsible for doing or coordinating the work
- the one role accountable for that outcome
- the actors consulted before or during the work
- the actors informed of progress or outcome
- the people or systems performing the work
- the technology realizing the work

Combining these produces diagrams that look precise while concealing responsibility.

Use stage-level RACI explicitly. `responsible`, `consulted`, and `informed` are actor ID lists; `accountable` is one actor ID. Keep empty consulted or informed lists as `[]` so reviewers can distinguish “none” from “not considered.” A stage needs at least one responsible actor. The same actor may be both responsible and accountable, but do not assign one actor conflicting consulted or informed roles in that stage.

RACI does not replace `performedBy`. RACI names human or business actors; `performedBy` records the actors and technology components that execute the stage. Automation may perform work, but it cannot carry accountability.

## State the reason beside the technology

Each realization implementation needs a role and a reason. “Copilot Studio Workflow” is a product label. “Dispatch orchestration providing idempotency, retries, reconciliation, and node-level testing” explains the design.

## Use current code-first Power Platform surfaces

For new designs, do not use Canvas Apps, Custom Pages, Power Fx, classic Agent Flows, or Power Automate cloud flows. Use Generative Pages, MCP Apps widgets, PCF controls, Code Apps, Power Pages, and the new Copilot Studio agent and Workflow experiences according to the architecture need.

An older surface requires a `legacyException` with an owner, replacement, retirement plan, date, and approved or temporary status.

## Model uncertainty honestly

Use assumptions for facts believed but unverified. Use open questions for unresolved choices. Do not resolve uncertainty by silently choosing a component.

## Separate AI proposal from human decision

Where AI prepares advice that a human must own, model separate proposal and decision records. Preserve source, generation metadata, reviewer identity, final outcome, and rationale.

## Classify logic determinism explicitly

Every prompt, agent, classifier, AI Builder prompt, generative extraction, or Microsoft Foundry invocation declares `logic.determinism` as `probabilistic` or `hybrid`. Do not call prompt-based behavior deterministic because temperature is low, output is structured, or a workflow invokes it consistently.

Probabilistic or hybrid logic also declares:

- mechanism
- prompt and model references
- evaluation references that explicitly target the component
- deterministic guard components
- human-review policy
- prohibited consequential uses
- structured output contract

For referenced test cases and fitness checks, declare `evaluatedComponents` and `evaluationClaims`. Across a component's references, cover at least `task-quality` and `authority-boundary`; add grounding, robustness/safety, review effectiveness, and control conformance where the risk requires them. Verified reference evidence must target the exact component and declare the claims it supports. An existing test in the same scenario is not evaluation evidence unless it identifies that component.

Model deterministic retrieval, validation, schema enforcement, authorization, idempotency, persistence, and human-review orchestration as separate deterministic components. For every `guardComponents` entry, add exactly one matching `guards` relationship from the deterministic guard to the probabilistic or hybrid component. Its `guard` claim declares the component's output contract, an enforcement data flow, a control objective, and a fail-closed action. The enforcement flow includes the guard, guarded component, and output contract. A nearby review surface, shared scenario, or advisory policy is not a guard unless it is on that output path.

Put every declared logic component and guard in one required `logicDeterminism` view. Each probabilistic component must realize a scenario stage so its responsibility and accountability are traceable through RACI.

Reserve the purple-pink-blue gradient glow for probabilistic and hybrid nodes. Do not use it for ordinary components or deterministic MCP rendering.

## Model messages separately from records

An outbound contractor command, its response, a work-order entity, a tenant notification, and a communication audit record are different schemas even when one orchestration touches all of them.

## Make Dataverse joins explicit

Do not rely on field names or relationship labels to imply a lookup. State `sourceField` and `targetField`, mark the source field as foreign, and ensure the field types match.

## Prototype by stable ID

Use semantic IDs rather than visual positions. A storyboard references `screen-work-order-review`, not “the third screen” or “the blue card.”

## Treat lint as a design conversation

Fix hard errors. Review warnings. Keep assumptions visible until evidence resolves them. Do not suppress a warning by inventing certainty.
