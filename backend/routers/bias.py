import os
import json
import joblib
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import pandas as pd
from sklearn.metrics import accuracy_score, precision_score, recall_score, confusion_matrix

router = APIRouter()

PROCESSED_DIR = "processed"
MODELS_DIR = "models"
UPLOAD_DIR = "uploads"

class BiasRequest(BaseModel):
    file_id: str
    model_id: str
    sensitive_attribute: str

@router.post("/bias")
def evaluate_bias(req: BiasRequest):
    test_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_test.csv")
    meta_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_meta.json")
    model_path = os.path.join(MODELS_DIR, f"{req.model_id}.pkl")
    orig_path = os.path.join(UPLOAD_DIR, f"{req.file_id}.csv")
    
    if not os.path.exists(test_path) or not os.path.exists(model_path) or not os.path.exists(orig_path):
        raise HTTPException(status_code=404, detail="Required files not found.")
        
    with open(meta_path, 'r') as f:
        meta = json.load(f)
        
    target_col = meta["target_column"]
    
    # Load original data to get the sensitive attribute (since it might have been encoded/dropped)
    orig_df = pd.read_csv(orig_path)
    if req.sensitive_attribute not in orig_df.columns:
        raise HTTPException(status_code=400, detail="Sensitive attribute not found in original dataset.")
        
    # We need to map the sensitive attribute to the test set instances. 
    # Since we did train_test_split with random_state=42, we can recreate the split indices
    from sklearn.model_selection import train_test_split
    
    # we need to map string/float types correctly since JSON mapping keys are strings
    mapping = meta["target_mapping"]
    def safe_map(val):
        str_val = str(val)
        if str_val in mapping: return mapping[str_val]
        # fallback
        try:
            return mapping[str(int(val))]
        except:
            return mapping.get(val, 0)
            
    y = orig_df[target_col].apply(safe_map)
    X = orig_df.drop(columns=[target_col])
    _, X_test_orig, _, y_test_orig = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    test_df = pd.read_csv(test_path)
    X_test_proc = test_df.drop(columns=[target_col])
    y_test_proc = test_df[target_col]
    
    model = joblib.load(model_path)
    y_pred = model.predict(X_test_proc)
    
    sensitive_values = X_test_orig[req.sensitive_attribute].values
    
    results = []
    groups = pd.Series(sensitive_values).unique()
    
    for group in groups:
        mask = (sensitive_values == group)
        if mask.sum() == 0:
            continue
            
        y_true_g = y_test_proc[mask]
        y_pred_g = y_pred[mask]
        
        acc = accuracy_score(y_true_g, y_pred_g)
        prec = precision_score(y_true_g, y_pred_g, zero_division=0)
        rec = recall_score(y_true_g, y_pred_g, zero_division=0)
        cm = confusion_matrix(y_true_g, y_pred_g, labels=[0, 1]).tolist() if len(y_true_g) > 0 else [[0,0],[0,0]]
        pos_rate = float(y_pred_g.mean())
        
        # Convert any numpy integers to python int in confusion matrix
        cm_safe = [[int(val) for val in row] for row in cm] if cm else [[0,0],[0,0]]
        
        results.append({
            "group": str(group),
            "count": int(mask.sum()),
            "accuracy": float(acc),
            "precision": float(prec),
            "recall": float(rec),
            "positive_rate": float(pos_rate),
            "confusion_matrix": cm_safe
        })
        
    return {
        "sensitive_attribute": req.sensitive_attribute,
        "metrics_by_group": results
    }
