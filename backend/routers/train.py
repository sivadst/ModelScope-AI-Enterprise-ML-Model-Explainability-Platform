import os
import json
import joblib
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
import pandas as pd
from typing import Dict, Any, Optional
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_curve, precision_recall_curve, confusion_matrix, brier_score_loss
)
from sklearn.calibration import calibration_curve

router = APIRouter()

PROCESSED_DIR = "processed"
MODELS_DIR = "models"
os.makedirs(MODELS_DIR, exist_ok=True)

class Hyperparameters(BaseModel):
    n_estimators: Optional[int] = 100
    max_depth: Optional[int] = None
    learning_rate: Optional[float] = 0.1
    C: Optional[float] = 1.0
    max_iter: Optional[int] = 100

class TrainRequest(BaseModel):
    file_id: str
    model_type: str = Field(..., pattern="^(Logistic Regression|Random Forest|XGBoost)$")
    hyperparameters: Optional[Hyperparameters] = Hyperparameters()

@router.post("/train")
def train_model(req: TrainRequest):
    train_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_train.csv")
    test_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_test.csv")
    meta_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_meta.json")
    
    if not os.path.exists(train_path) or not os.path.exists(test_path) or not os.path.exists(meta_path):
        raise HTTPException(status_code=404, detail="Processed dataset not found. Please preprocess first.")
        
    with open(meta_path, 'r') as f:
        meta = json.load(f)
        
    target_col = meta["target_column"]
    
    train_df = pd.read_csv(train_path)
    test_df = pd.read_csv(test_path)
    
    y_train = train_df[target_col]
    X_train = train_df.drop(columns=[target_col])
    
    y_test = test_df[target_col]
    X_test = test_df.drop(columns=[target_col])
    
    params = req.hyperparameters
    
    if req.model_type == "Logistic Regression":
        model = LogisticRegression(C=params.C, max_iter=params.max_iter, random_state=42)
    elif req.model_type == "Random Forest":
        model = RandomForestClassifier(n_estimators=params.n_estimators, max_depth=params.max_depth, random_state=42)
    elif req.model_type == "XGBoost":
        model = XGBClassifier(n_estimators=params.n_estimators, max_depth=params.max_depth or 6, learning_rate=params.learning_rate, use_label_encoder=False, eval_metric="logloss", random_state=42)
    else:
        raise HTTPException(status_code=400, detail="Invalid model type.")
        
    # Train
    model.fit(X_train, y_train)
    
    # Predict
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1] if hasattr(model, "predict_proba") else y_pred
    
    # Calculate metrics
    accuracy = accuracy_score(y_test, y_pred)
    precision = precision_score(y_test, y_pred, zero_division=0)
    recall = recall_score(y_test, y_pred, zero_division=0)
    f1 = f1_score(y_test, y_pred, zero_division=0)
    
    # ROC
    fpr, tpr, roc_thresholds = roc_curve(y_test, y_prob)
    roc_data = {"fpr": fpr.tolist(), "tpr": tpr.tolist()}
    
    # PR Curve
    prec_curve, rec_curve, pr_thresholds = precision_recall_curve(y_test, y_prob)
    pr_data = {"precision": prec_curve.tolist(), "recall": rec_curve.tolist()}
    
    # Confusion Matrix
    cm = confusion_matrix(y_test, y_pred)
    cm_data = [[int(val) for val in row] for row in cm.tolist()]
    
    # Calibration Curve
    prob_true, prob_pred = calibration_curve(y_test, y_prob, n_bins=10)
    calib_data = {"prob_true": prob_true.tolist(), "prob_pred": prob_pred.tolist()}
    
    # Feature Importance
    feat_importance = []
    if hasattr(model, "feature_importances_"):
        importance = model.feature_importances_
        features = X_train.columns
        feat_importance = [{"feature": f, "importance": float(imp)} for f, imp in zip(features, importance)]
        feat_importance = sorted(feat_importance, key=lambda x: x["importance"], reverse=True)
    elif hasattr(model, "coef_"):
        importance = model.coef_[0]
        features = X_train.columns
        feat_importance = [{"feature": f, "importance": float(abs(imp))} for f, imp in zip(features, importance)]
        feat_importance = sorted(feat_importance, key=lambda x: x["importance"], reverse=True)
        
    # Save model
    model_id = f"{req.file_id}_{req.model_type.replace(' ', '')}"
    joblib.dump(model, os.path.join(MODELS_DIR, f"{model_id}.pkl"))
    
    return {
        "model_id": model_id,
        "metrics": {
            "accuracy": accuracy,
            "precision": precision,
            "recall": recall,
            "f1": f1
        },
        "charts": {
            "roc": roc_data,
            "pr": pr_data,
            "confusion_matrix": cm_data,
            "calibration": calib_data,
            "feature_importance": feat_importance[:20]  # top 20
        }
    }
