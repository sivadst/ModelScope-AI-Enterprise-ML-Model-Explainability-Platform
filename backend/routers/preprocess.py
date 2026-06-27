import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
import json

router = APIRouter()

UPLOAD_DIR = "uploads"
PROCESSED_DIR = "processed"
os.makedirs(PROCESSED_DIR, exist_ok=True)

class PreprocessRequest(BaseModel):
    file_id: str
    target_column: str

@router.post("/preprocess")
def preprocess_dataset(req: PreprocessRequest):
    file_path = os.path.join(UPLOAD_DIR, f"{req.file_id}.csv")
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Dataset not found.")
        
    try:
        df = pd.read_csv(file_path)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading dataset: {str(e)}")
        
    if req.target_column not in df.columns:
        raise HTTPException(status_code=400, detail="Target column not found in dataset.")
        
    # Check if target column is binary or can be treated as binary
    target = df[req.target_column]
    if target.nunique() != 2:
        raise HTTPException(status_code=400, detail="Target column must have exactly 2 unique values for binary classification.")
        
    # Convert target to 0/1
    target_mapping = {val: i for i, val in enumerate(target.unique())}
    df[req.target_column] = target.map(target_mapping)
    
    y = df[req.target_column]
    X = df.drop(columns=[req.target_column])
    
    # Identify numerical and categorical columns
    num_cols = X.select_dtypes(include=['int64', 'float64']).columns.tolist()
    cat_cols = X.select_dtypes(include=['object', 'category', 'bool']).columns.tolist()
    
    # Impute missing values
    if num_cols:
        num_imputer = SimpleImputer(strategy='mean')
        X[num_cols] = num_imputer.fit_transform(X[num_cols])
        scaler = StandardScaler()
        X[num_cols] = scaler.fit_transform(X[num_cols])
        
    if cat_cols:
        cat_imputer = SimpleImputer(strategy='most_frequent')
        X[cat_cols] = cat_imputer.fit_transform(X[cat_cols])
        
        # One-hot encoding
        encoder = OneHotEncoder(sparse_output=False, handle_unknown='ignore')
        cat_encoded = encoder.fit_transform(X[cat_cols])
        cat_encoded_df = pd.DataFrame(cat_encoded, columns=encoder.get_feature_names_out(cat_cols))
        
        # Combine
        X = X.drop(columns=cat_cols).reset_index(drop=True)
        cat_encoded_df = cat_encoded_df.reset_index(drop=True)
        X = pd.concat([X, cat_encoded_df], axis=1)
        
    # Train-test split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    # Save processed datasets
    train_df = pd.concat([X_train, y_train], axis=1)
    test_df = pd.concat([X_test, y_test], axis=1)
    
    train_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_train.csv")
    test_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_test.csv")
    
    train_df.to_csv(train_path, index=False)
    test_df.to_csv(test_path, index=False)
    
    # Save metadata
    # convert target mapping to python native types
    safe_target_mapping = {str(k): int(v) for k, v in target_mapping.items()}
    meta_path = os.path.join(PROCESSED_DIR, f"{req.file_id}_meta.json")
    with open(meta_path, 'w') as f:
        json.dump({
            "target_column": req.target_column,
            "target_mapping": safe_target_mapping,
            "features": X.columns.tolist()
        }, f)
        
    return {
        "message": "Preprocessing complete",
        "features_count": int(len(X.columns)),
        "train_samples": int(len(train_df)),
        "test_samples": int(len(test_df)),
        "target_mapping": safe_target_mapping
    }
