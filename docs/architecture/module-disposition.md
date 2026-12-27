# Production module disposition

The 2.1.1 audit listed duplicate or disconnected generated modules. The
production source now has one canonical owner for each capability; none of the
old AI duplicates, alternate snapshot wrapper, or tab re-export remains as an
independently editable implementation.

| Audited module | Canonical production disposition |
| --- | --- |
| `src/ai/guardrails.ts` | Guardrail behavior is owned by `src/guardrails.ts` and enforced by `CrawlOrchestrator`. |
| `src/ai/manualPromise.ts` | Coordination is owned by `src/manualPromise.ts`, used by the canonical HTTP and browser-context paths. |
| `src/ai/memory.ts` | Durable crawl state is owned by `src/memory.ts`; connector configuration is connection-scoped and unsupported remote connectors fail explicitly. |
| `src/ai/ml-scorer.ts` | Its heuristic goal, URL, and element scoring behavior is deterministic planner logic in `src/planner.ts`; it is not advertised as a trained model. |
| `src/ai/orchestrator-tools.ts` | Crawl observation, real screenshots, reports, and guardrail-checked actions are implemented directly by `src/orchestrator.ts`; no synthetic artifact success is retained. |
| `src/ai/orchestrator.ts` | Autonomous lifecycle coordination is owned by `src/orchestrator.ts`. |
| `src/ai/planner.ts` | Queue ordering, scoring, depth, page limits, domain filtering, and duplicate suppression are owned by `src/planner.ts`. |
| `src/ai/reporter.ts` | Finalized crawl state reporting is owned by `src/reporter.ts`. |
| `src/guardrails.ts` | Registered autonomous actions instantiate and enforce `GuardrailSystem`; every recorded navigation is an actually completed action. |
| `src/memory.ts` | Local persistence, hashing, restart reads, retention, disabled behavior, and explicit connector errors are covered by the canonical memory manager. |
| `src/orchestrator.ts` | `browser_start_autonomous_crawl` starts the real orchestrator and supports status, cancellation, and awaited finalization in one tool contract. |
| `src/planner.ts` | The canonical BFS/DFS/focused planner receives normalized observations and publishes deterministic depth/queue statistics. |
| `src/reporter.ts` | Reports contain recorded states, verified screenshots, graph edges, errors, and finalized statistics. |
| `src/browserServer.ts` | The supported `darbot-browser-server` package binary starts the validated, authenticated browser launch service. |
| `src/httpServer.ts` | The HTTP server provides production routing, bounded request support, range serving, and socket-aware shutdown for the browser service. |
| `src/edge/workspaces.ts` | Read-only copy-first Edge Workspace discovery, import, and HTTP(S) open operations are exposed as MCP tools and resources. |
| `src/resources/resource.ts` | Resource provider contracts are registered through `src/connection.ts` with Edge workspace and session-workspace providers. |
| `src/tools/pageSnapshot.ts` | Public snapshots have one owner: `src/pageSnapshot.ts`, which uses Playwright's native `ariaSnapshot({ mode: 'ai' })` API. |
| `src/tools/tab.ts` | Tab behavior has one owner: `src/tab.ts`; `Context` registers and reuses the canonical wrapper for every page. |

Release verification must clean-build the package and confirm all compiled
modules are reachable from `lib/program.js`, `lib/index.js`,
`lib/browserServer.js`, or `lib/ai/index.js`. The validated package registry is
the 64-name surface in `tool-atlas.csv`; duplicate registration now throws
instead of being silently deduplicated.
