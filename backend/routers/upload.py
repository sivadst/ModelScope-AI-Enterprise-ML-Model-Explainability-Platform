import os
from fastapi import APIRouter, UploadFile, File, HTTPException
import pandas as pd
import uuid

router = APIRouter()

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")
    
    file_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{file_id}.csv")
    
    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)
        
    try:
        df = pd.read_csv(file_path)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {str(e)}")
        
    columns = []
    for col in df.columns:
        dtype = str(df[col].dtype)
        col_type = "numerical" if "int" in dtype or "float" in dtype else "categorical"
        
        # Heuristic: if a numerical column has very few unique values, treat as categorical
        if col_type == "numerical" and df[col].nunique() <= 10:
             col_type = "categorical"
             
        columns.append({
            "name": str(col),
            "type": str(col_type),
            "missing": int(df[col].isnull().sum()),
            "unique": int(df[col].nunique())
        })
        
    return {
        "file_id": file_id,
        "filename": file.filename,
        "rows": len(df),
        "columns": columns
    }
