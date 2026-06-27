# ModelScope AI

ModelScope AI is an enterprise-grade Machine Learning Explainability Platform that empowers data scientists and ML engineers to train, evaluate, and deeply understand their models. It brings together standard metrics, SHAP-based feature importance, fairness analysis, data drift detection, and an automated rule-based AI Reviewer into a single cohesive dashboard.

## Features

- **Dataset Management:** Upload CSV datasets, automatically infer types, and execute standard preprocessing pipelines (imputation, scaling, one-hot encoding).
- **Model Training:** Train robust baseline models (Logistic Regression, Random Forest, XGBoost) with customizable hyperparameters.
- **Evaluation Dashboard:** Visualize model performance using ROC curves, Precision-Recall curves, Confusion Matrices, and Calibration plots.
- **Explainability (SHAP):** Uncover the "why" behind model decisions with Global Feature Importance and Local Prediction Explanations.
- **Bias & Fairness Dashboard:** Define sensitive attributes and analyze parity in positive prediction rates and group-wise accuracy.
- **Data Drift Detection:** Compare production data against the training baseline to calculate Population Stability Index (PSI) and identify shifted features.
- **AI Model Reviewer:** Get an automated, rule-based executive summary evaluating model strengths, weaknesses, risks, and deployment readiness.

## Technology Stack

### Frontend
- Next.js 15
- React 19
- TypeScript
- TailwindCSS
- shadcn/ui
- Plotly (react-plotly.js)
- Zustand (State Management)

### Backend
- FastAPI
- Python 3.12
- pandas, scikit-learn, xgboost
- shap (Explainability)
- SQLite (Local metadata)

## Getting Started

Please see `DEPLOYMENT.md` for instructions on how to build and run the application locally or in production.

## License

This project is licensed under the MIT License - see the `LICENSE` file for details.
