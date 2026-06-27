import os
import json
import joblib
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import pandas as pd
import shap
import numpy as np

router = APIRouter()

PROCESSED_DIR = "processed"
MODELS_DIR = "models"

class ExplainRequest(BaseModel):
    file_id: str
    model_id: str
    sample_index: int = 0

@router.post("/explain")
def explain_model(req: ExplainRequest):
    test_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_test.csv")
    meta_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_meta.json")
    model_path = os.path.join(MODELS_DIR, f"{req.model_id}.pkl")
    
    if not os.path.exists(test_path) or not os.path.exists(model_path):
        raise HTTPException(status_code=404, detail="Test dataset or model not found.")
        
    with open(meta_path, 'r') as f:
        meta = json.load(f)
        
    target_col = meta["target_column"]
    test_df = pd.read_csv(test_path)
    X_test = test_df.drop(columns=[target_col])
    
    model = joblib.load(model_path)
    
    # Subsample for SHAP to avoid long computation times
    sample_size = min(200, len(X_test))
    X_sample = X_test.sample(n=sample_size, random_state=42)
    
    try:
        # Tree-based models
        explainer = shap.TreeExplainer(model)
        shap_values = explainer.shap_values(X_sample)
        # Random Forest shap_values is a list of arrays (one for each class), XGBoost is just one array
        if isinstance(shap_values, list):
            shap_values = shap_values[1] # Use positive class
    except Exception:
        # Linear/Kernel Explainer fallback
        explainer = shap.LinearExplainer(model, X_sample)
        shap_values = explainer.shap_values(X_sample)
        
    # Global feature importance (mean absolute SHAP)
    # If shap_values comes out as a 3D array (samples, features, classes), extract class 1
    if hasattr(shap_values, "ndim") and shap_values.ndim == 3:
        shap_values = shap_values[:, :, 1]
        
    mean_abs_shap = np.abs(shap_values).mean(axis=0)
    # mean_abs_shap might still be 2d if not extracted correctly
    if hasattr(mean_abs_shap, "ndim") and mean_abs_shap.ndim > 1:
        mean_abs_shap = mean_abs_shap[:, 1] if mean_abs_shap.shape[1] > 1 else mean_abs_shap[:, 0]
    global_importance = [{"feature": f, "importance": float(imp)} for f, imp in zip(X_sample.columns, mean_abs_shap)]
    global_importance = sorted(global_importance, key=lambda x: x["importance"], reverse=True)[:20]
    
    # Local explanation
    if req.sample_index >= len(X_test):
        raise HTTPException(status_code=400, detail="Sample index out of bounds.")
        
    x_local = X_test.iloc[req.sample_index:req.sample_index+1]
    
    try:
        local_shap = explainer.shap_values(x_local)
        if isinstance(local_shap, list):
            local_shap = local_shap[1]
        elif hasattr(local_shap, "ndim") and local_shap.ndim == 3:
            local_shap = local_shap[:, :, 1]
    except Exception:
        local_shap = explainer.shap_values(x_local)
        
    local_shap_array = local_shap[0]
    if hasattr(local_shap_array, "ndim") and local_shap_array.ndim > 1:
        local_shap_array = local_shap_array[:, 1] if local_shap_array.shape[1] > 1 else local_shap_array[:, 0]
        
    local_explanation = [{"feature": f, "value": float(val), "shap_value": float(imp)} 
                         for f, val, imp in zip(X_test.columns, x_local.iloc[0].values, local_shap_array)]
    
    return {
        "global_importance": global_importance,
        "local_explanation": {
            "index": req.sample_index,
            "prediction_probability": float(model.predict_proba(x_local)[0][1]) if hasattr(model, "predict_proba") else None,
            "features": sorted(local_explanation, key=lambda x: abs(x["shap_value"]), reverse=True)[:15]
        }
    }
