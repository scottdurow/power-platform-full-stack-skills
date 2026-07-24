# Copilot Studio Browser Execution Record

## Run Metadata

- Request:
- Date/time:
- Operator:
- Tenant:
- Environment:
- Account display identity:
- Experience:
- Scope: sandbox / development / test / production
- Browser page/profile:

## Artifact Contract

- Intended agent outcome:
- Intended workflow outcome:
- Data and connection boundaries:
- Test identities and destinations:
- Intended channels and audience:
- Explicit exclusions:

## Artifact Register

| Type | Name | Stable ID or URL | Owner | Solution/schema | State | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Agent | | | | | | |
| Workflow | | | | | | |

## Connections and Sources

| Component | Display identity/source | Read scope | Write scope | Authentication | Verified |
| --- | --- | --- | --- | --- | --- |

Do not record credentials, tokens, secrets, or private payloads.

## Approvals

| Time | Action | Artifact | Identity/destination | External effect | Decision |
| --- | --- | --- | --- | --- | --- |

## Agent Test Evidence

| Case | Expected calls | Forbidden calls | Conversation/evaluation ID | Result | Notes |
| --- | --- | --- | --- | --- | --- |

## Workflow Test Evidence

| Test type | Redacted inputs | Connection | Run ID | Path/status | External result |
| --- | --- | --- | --- | --- | --- |

## Error-Handling Evidence

- Intended contract: unhandled / recovered / controlled result / canceled / rethrown
- Fallible node and expected error:
- Scope and expected aggregate status:
- Catch Run After states:
- Finally Run After states:
- Respond or End configuration:
- Overall expected status:

| Run ID | Overall | Failed child | Scope | Recovery | Finally | Respond/End | External effects |
| --- | --- | --- | --- | --- | --- | --- | --- |

For workflow tools called by agents, also record:

| Conversation ID | Tool calls | Retries | Input | Card output/error | Final response | Correlated workflow run |
| --- | --- | --- | --- | --- | --- | --- |

## Human-in-the-Loop Evidence

- Mechanism: native Human review / inline Agent assistance / agent-called workflow / connector card / approval / live-agent handoff
- Reviewer and delivery channel:
- Connection display identity and ID:
- Title, message, card version, and input schema:
- Retry, timeout, async pattern, and Run After:
- Expected waiting and timeout behavior:

| Run ID | Waiting node | Overall | Submitted values | Responder | Downstream result | External message/card |
| --- | --- | --- | --- | --- | --- | --- |

For agent-driven review, also record:

| Conversation ID | Tool calls | Retries | Caller latency | Reviewer response time versus caller deadline | Tool output/error | Callback resumed |
| --- | --- | --- | --- | --- | --- | --- |

- Post-submit state: replaced / disabled / still actionable
- Duplicate or unintended requests:
- Monitor propagation:

## Release Evidence

- Agent published version/state:
- Workflow published version/state:
- Channel connected state:
- Private installation result:
- Teams test result:
- Microsoft 365 Copilot test result:
- Access scope:
- Store/catalog state:
- Admin submission/approval state:

## UI and Capability Drift

- Labels or paths that differed from the skill baseline:
- Tenant-dependent capabilities found or missing:
- Preview limitations encountered:

## Remaining Work

- Blocked or pending items:
- Resume location and next check:
- Required user/admin action:

## Cleanup

- Test conversations/evaluations:
- Workflow runs and external test records:
- Files/messages/review requests:
- Connections:
- Installations/sharing/catalog entries:
- Draft or published artifacts:
- Approval required before cleanup:
