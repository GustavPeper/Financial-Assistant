# Analysis architecture

```mermaid
flowchart LR
  DB[(Prisma)] --> S[Profile source]
  Preview[Seeded preview] --> S
  S --> M[Financial metrics]
  M --> Overview
  M --> Facts[Evidence registry]
  Facts --> C[Versioned context]
  C --> A{Provider}
  A --> Mock
  A --> OpenAI
  A --> Anthropic
  Mock --> V[Zod and evidence checks]
  OpenAI --> V
  Anthropic --> V
  V --> UI[Swedish report]
  V --> Eval[Evaluation reports]
```

The browser sends only a profileId to POST /api/analysis. The server checks the profile allowlist and loads the ledger again. An absent DATABASE_URL enables the same generator in memory. An unavailable configured database produces an error. Provider settings and credentials stay on the server. No profile-specific answer is stored.

```mermaid
sequenceDiagram
  participant U as Browser
  participant R as Route
  participant E as Engine
  participant P as Provider
  U->>R: POST profileId
  R->>E: Selected transactions
  E-->>R: Metrics and evidence
  alt Fewer than three months
    R-->>U: Insufficient history
  else Adequate history
    R->>P: Instructions and aggregate context
    P-->>R: Structured response and usage
    alt Schema and evidence pass
      R-->>U: Resolved figures and explanations
    else Failure or refusal
      R-->>U: Labeled deterministic fallback
    end
  end
```

## Boundaries

- src/lib/ai/providers.ts defines Generate and the strict Zod contract. The official SDKs load on demand. [OpenAI Responses](https://developers.openai.com/api/docs/guides/structured-outputs) uses responses.parse and zodTextFormat with storage disabled. [Anthropic Messages](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) uses messages.parse and output_config.format with zodOutputFormat.
- src/lib/ai/service.ts selects evidence, builds context, calls one provider and checks its response. The overview is anchored to the leading fact. Insights carry distinct IDs. The action must reference one of the chosen IDs. Consumers get resolved facts. No partial unvalidated stream reaches the page.
- Retries belong to the service. SDK retries are disabled. HTTP 429 and server errors get one delayed retry by default. Per-attempt cancellation and timeout stop retries. Parse failures, refusals and unavailable configuration lead to verified fallback. A failed HTTP request leaves the overview usable.
- /dev/ai reads the latest twelve process-local traces. It requires development mode and a loopback host. Refresh after an analysis. Server restarts and separate worker processes can lose traces. Synthetic demos only.
- Browser results are component state. Switching profile unmounts the component and aborts its pending request. Never deploy a paid endpoint publicly without access control and request limits.
