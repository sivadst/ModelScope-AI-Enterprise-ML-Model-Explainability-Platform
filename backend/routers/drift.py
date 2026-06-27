import os
import uuid
import json
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
import pandas as pd
import numpy as np

router = APIRouter()

UPLOAD_DIR = "uploads"
PROCESSED_DIR = "processed"

def calculate_psi(expected, actual, buckets=10):
    def scale_range(input, min_val, max_val):
        input += -(np.min(input))
        input /= np.max(input) / (max_val - min_val)
        input += min_val
        return input

    breakpoints = np.arange(0, buckets + 1) / buckets * 100
    breakpoints = np.percentile(expected, breakpoints)
    
    expected_percents = np.histogram(expected, breakpoints)[0] / len(expected)
    actual_percents = np.histogram(actual, breakpoints)[0] / len(actual)
    
    def sub_psi(e_perc, a_perc):
        if a_perc == 0:
            a_perc = 0.0001
        if e_perc == 0:
            e_perc = 0.0001
        return (e_perc - a_perc) * np.log(e_perc / a_perc)
    
    psi_value = np.sum([sub_psi(expected_percents[i], actual_percents[i]) for i in range(len(expected_percents))])
    return float(psi_value)

@router.post("/drift")
async def calculate_drift(
    base_file_id: str = Form(...),
    prod_file: UploadFile = File(...)
):
    if not prod_file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")
        
    base_path = os.path.join(UPLOAD_DIR, f"{base_file_id}.csv")
    if not os.path.exists(base_path):
        raise HTTPException(status_code=404, detail="Base training file not found.")
        
    prod_id = str(uuid.uuid4())
    prod_path = os.path.join(UPLOAD_DIR, f"{prod_id}.csv")
    
    with open(prod_path, "wb") as f:
        f.write(await prod_file.read())
        
    base_df = pd.read_csv(base_path)
    prod_df = pd.read_csv(prod_path)
    
    common_cols = set(base_df.columns).intersection(set(prod_df.columns))
    
    drift_results = []
    
    for col in common_cols:
        if pd.api.types.is_numeric_dtype(base_df[col]) and pd.api.types.is_numeric_dtype(prod_df[col]):
            base_vals = base_df[col].dropna().values
            prod_vals = prod_df[col].dropna().values
            
            if len(base_vals) == 0 or len(prod_vals) == 0:
                continue
                
            psi = calculate_psi(base_vals, prod_vals)
            
            severity = "Low"
            if psi > 0.2:
                severity = "High"
            elif psi > 0.1:
                severity = "Medium"
                
            drift_results.append({
                "feature": col,
                "type": "numeric",
                "psi": psi,
                "severity": severity,
                "base_mean": float(np.mean(base_vals)),
                "prod_mean": float(np.mean(prod_vals))
            })
        else:
            # Categorical PSI based on frequency
            base_counts = base_df[col].value_counts(normalize=True)
            prod_counts = prod_df[col].value_counts(normalize=True)
            
            all_cats = set(base_counts.index).union(set(prod_counts.index))
            psi = 0
            for cat in all_cats:
                e_perc = base_counts.get(cat, 0.0001)
                a_perc = prod_counts.get(cat, 0.0001)
                if e_perc == 0: e_perc = 0.0001
                if a_perc == 0: a_perc = 0.0001
                psi += (e_perc - a_perc) * np.log(e_perc / a_perc)
                
            severity = "Low"
            if psi > 0.2:
                severity = "High"
            elif psi > 0.1:
                severity = "Medium"
                
            drift_results.append({
                "feature": col,
                "type": "categorical",
                "psi": float(psi),
                "severity": severity
            })
            
    # Overall summary
    high_drift = sum(1 for d in drift_results if d["severity"] == "High")
    med_drift = sum(1 for d in drift_results if d["severity"] == "Medium")
    
    overall_status = "Healthy"
    if high_drift > 0 or med_drift > len(drift_results) * 0.3:
        overall_status = "Action Required"
    elif med_drift > 0:
        overall_status = "Warning"
        
    return {
        "status": overall_status,
        "features_analyzed": len(drift_results),
        "high_drift_features": high_drift,
        "medium_drift_features": med_drift,
        "feature_drift": sorted(drift_results, key=lambda x: x["psi"], reverse=True)
    }
