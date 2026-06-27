# Architecture Diagram

```mermaid
graph TD;
    subgraph Frontend [Next.js 15 Client]
        A[Dashboard UI] --> B[Zustand State Store]
        B --> C[Axios HTTP Client]
        A --> D[Plotly.js Visualizations]
    end

    subgraph Backend [FastAPI Backend]
        C -->|HTTP REST| E[FastAPI Router]
        
        E --> F[Upload Module]
        E --> G[Preprocess Module]
        E --> H[Train Module]
        E --> I[Explainability Module]
        E --> J[Bias & Drift Module]
        E --> K[AI Reviewer Module]
        
        F --> L[(Local File System: Uploads)]
        G --> M[(Local File System: Processed)]
        H --> N[(Local File System: Models)]
        
        H --> O[Scikit-learn / XGBoost]
        I --> P[SHAP Explainer]
    end
```

## Data Flow

1. **Upload:** User uploads a CSV. The file is saved to `/uploads`.
2. **Preprocess:** Target is selected. Data is imputed, scaled, one-hot encoded, split, and saved to `/processed`.
3. **Train:** Hyperparameters and algorithm are selected. Scikit-Learn/XGBoost train the model. Metrics are calculated and returned. Model is saved to `/models` via joblib.
4. **Explain:** SHAP computes global feature importances and local values for a given instance using the saved model and test dataset.
5. **Bias/Drift:** Fairness metrics calculated by slicing the test data by sensitive attributes. Drift calculated by computing PSI between the training base and a newly uploaded production dataset.
6. **Reviewer:** A rule-based system aggregates metrics, drift scores, and bias disparities to output an automated executive summary.
