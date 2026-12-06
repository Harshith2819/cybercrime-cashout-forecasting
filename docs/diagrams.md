# Architecture and UML Diagrams

Render these Mermaid diagrams in GitHub or Mermaid Live.

```mermaid
flowchart LR
  CSV[Bundled synthetic event and cell CSV files] --> WEB[React/Vite dashboard]
  CSV --> NB[Jupyter analysis and model evaluation]
  WEB --> MAP[Map, charts, alerts and CSV validation]
```

```mermaid
flowchart TD
  U[User] --> W[Static website on Vercel]
  W --> D[Browser-side CSV loader]
  D --> A[Aggregations and illustrative rankings]
  A --> R[Dashboard, map and explanation view]
```

```mermaid
sequenceDiagram
  participant U as User
  participant W as React Website
  participant C as Bundled CSV Files
  U->>W: Open dashboard or submit scenario
  W->>C: Load synthetic project data
  C-->>W: Event and cell records
  W-->>U: Browser-side academic visualisation
```
