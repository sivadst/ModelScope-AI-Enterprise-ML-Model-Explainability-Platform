# API Documentation

The backend is built with FastAPI. Interactive documentation (Swagger UI) is available at `http://localhost:8000/docs` when the server is running.

## Endpoints

### 1. `POST /api/upload`
- **Description:** Uploads a raw CSV dataset.
- **Payload:** `multipart/form-data` (file)
- **Response:** File ID, row count, and column type/missing values metadata.

### 2. `POST /api/preprocess`
- **Description:** Cleans, scales, encodes, and splits the data.
- **Payload:** JSON containing `file_id` and `target_column`.
- **Response:** Preprocessing summary and target mapping.

### 3. `POST /api/train`
- **Description:** Trains a binary classification model.
- **Payload:** JSON containing `file_id`, `model_type`, and `hyperparameters`.
- **Response:** Calculated test metrics and data for rendering ROC, PR, Confusion Matrix, and Calibration charts.

### 4. `POST /api/explain`
- **Description:** Generates SHAP explainability insights.
- **Payload:** JSON containing `file_id`, `model_id`, and `sample_index`.
- **Response:** Global feature importances and local SHAP values for the specified instance.

### 5. `POST /api/bias`
- **Description:** Calculates fairness metrics across a sensitive attribute.
- **Payload:** JSON containing `file_id`, `model_id`, and `sensitive_attribute`.
- **Response:** Group-wise accuracy, precision, recall, and positive prediction rates.

### 6. `POST /api/drift`
- **Description:** Compares production data against training data to find distribution shifts.
- **Payload:** `multipart/form-data` containing `base_file_id` and `prod_file`.
- **Response:** PSI scores and severity mappings per feature.

### 7. `POST /api/reviewer`
- **Description:** Generates a rule-based AI review report based on model evaluations.
- **Payload:** JSON containing compiled `metrics`, `drift_summary`, and `bias_metrics`.
- **Response:** Executive summary, strengths, weaknesses, and a deployment recommendation.
