import pytest
from fastapi.testclient import TestClient
import pandas as pd
import os
import json
from main import app

client = TestClient(app)

@pytest.fixture
def sample_csv():
    df = pd.DataFrame({
        "age": [25, 45, 35, 50, 23, 34, 45, 60, 22, 33],
        "gender": ["M", "F", "M", "F", "M", "M", "F", "F", "M", "F"],
        "income": [50000, 80000, 60000, 100000, 40000, 70000, 90000, 120000, 45000, 65000],
        "churn": [0, 1, 0, 1, 0, 0, 1, 1, 0, 1]
    })
    df.to_csv("test_sample.csv", index=False)
    yield "test_sample.csv"
    os.remove("test_sample.csv")
    
@pytest.fixture
def prod_csv():
    df = pd.DataFrame({
        "age": [26, 46, 36, 51, 24, 35, 46, 61, 23, 34],
        "gender": ["M", "F", "M", "F", "M", "M", "F", "F", "M", "F"],
        "income": [52000, 82000, 62000, 102000, 42000, 72000, 92000, 122000, 47000, 67000],
        "churn": [0, 1, 0, 1, 0, 0, 1, 1, 0, 1]
    })
    df.to_csv("test_prod.csv", index=False)
    yield "test_prod.csv"
    os.remove("test_prod.csv")

def test_full_pipeline(sample_csv, prod_csv):
    # 1. Upload
    with open(sample_csv, "rb") as f:
        response = client.post("/api/upload", files={"file": ("test.csv", f, "text/csv")})
    assert response.status_code == 200
    data = response.json()
    file_id = data["file_id"]
    assert "columns" in data
    
    # 2. Preprocess
    response = client.post("/api/preprocess", json={"file_id": file_id, "target_column": "churn"})
    assert response.status_code == 200
    
    # 3. Train
    response = client.post("/api/train", json={
        "file_id": file_id,
        "model_type": "Random Forest",
        "hyperparameters": {"n_estimators": 10, "max_depth": 3}
    })
    assert response.status_code == 200
    model_data = response.json()
    model_id = model_data["model_id"]
    assert "metrics" in model_data
    
    # 4. Explain
    response = client.post("/api/explain", json={
        "file_id": file_id,
        "model_id": model_id,
        "sample_index": 0
    })
    assert response.status_code == 200
    
    # 5. Bias
    response = client.post("/api/bias", json={
        "file_id": file_id,
        "model_id": model_id,
        "sensitive_attribute": "gender"
    })
    assert response.status_code == 200
    bias_data = response.json()
    assert "metrics_by_group" in bias_data
    
    # 6. Drift
    with open(prod_csv, "rb") as f:
        response = client.post("/api/drift", data={"base_file_id": file_id}, files={"prod_file": ("prod.csv", f, "text/csv")})
    assert response.status_code == 200
    drift_data = response.json()
    
    # 7. Reviewer
    response = client.post("/api/reviewer", json={
        "metrics": model_data["metrics"],
        "drift_summary": drift_data,
        "bias_metrics": bias_data["metrics_by_group"]
    })
    assert response.status_code == 200
    review = response.json()
    assert "executive_summary" in review
