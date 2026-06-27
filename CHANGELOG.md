# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - Initial Release

### Added
- **Frontend Dashboard:** Built with Next.js 15, TailwindCSS, and shadcn/ui.
- **Dataset Upload & Preprocessing:** Support for CSV upload, automated imputation, standard scaling, and one-hot encoding.
- **Model Training:** Integrated Logistic Regression, Random Forest, and XGBoost with hyperparameter configuration.
- **Evaluation Dashboard:** Added standard metric displays (Accuracy, Precision, Recall, F1) alongside Plotly-powered ROC, PR, Confusion Matrix, and Calibration charts.
- **Explainability:** Implemented SHAP-based global feature importance and local sample explanation.
- **Bias & Drift Analysis:** Added fairness metric evaluations and Population Stability Index (PSI) drift detection.
- **AI Reviewer:** Added a rule-based automated evaluation report for assessing model deployment readiness.
- **Backend API:** Built with FastAPI, utilizing a modular routing structure.
