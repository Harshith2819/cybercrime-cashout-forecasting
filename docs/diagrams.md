# Architecture and UML Diagrams

Render these Mermaid diagrams in GitHub or Mermaid Live.

```mermaid
flowchart LR
  CSV[Event and cell CSV files] --> NB[Jupyter analysis]
  CSV --> API[FastAPI model service]
  API --> WEB[React dashboard]
  WEB --> MAP[Map and reports]
```

```mermaid
flowchart TD
  U[User] --> W[Website]
  W --> A[FastAPI]
  A --> F[Feature engineering]
  F --> M[Classifier and regressor]
  M --> R[Risk and count response]
```

```mermaid
sequenceDiagram
  participant U as User
  participant W as React Website
  participant A as FastAPI
  participant M as ML Models
  U->>W: Submit scenario
  W->>A: POST scenario
  A->>M: Build features and score
  M-->>A: Probability and count
  A-->>W: Explanation response
  W-->>U: Map and decision-support view
```

```mermaid
flowchart LR
  Browser --> React
  React --> FastAPI
  FastAPI --> Models[Joblib model artifacts]
  FastAPI --> MySQL[(MySQL optional persistence)]
```
