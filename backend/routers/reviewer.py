from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Dict, Any

router = APIRouter()

class ReviewRequest(BaseModel):
    metrics: Dict[str, float]
    drift_summary: Dict[str, Any]
    bias_metrics: List[Dict[str, Any]]

@router.post("/reviewer")
def ai_reviewer(req: ReviewRequest):
    strengths = []
    weaknesses = []
    risk_level = "Low"
    confidence = 100
    
    # 1. Performance
    acc = req.metrics.get("accuracy", 0)
    prec = req.metrics.get("precision", 0)
    rec = req.metrics.get("recall", 0)
    f1 = req.metrics.get("f1", 0)
    
    if acc > 0.85:
        strengths.append("High overall accuracy.")
    elif acc < 0.7:
        weaknesses.append("Poor overall accuracy.")
        confidence -= 20
        
    if prec > 0.85 and rec > 0.85:
        strengths.append("Well-balanced precision and recall.")
    elif prec < 0.6:
        weaknesses.append("Low precision indicates a high false positive rate.")
        confidence -= 15
    elif rec < 0.6:
        weaknesses.append("Low recall indicates the model misses many positive cases.")
        confidence -= 15
        
    # 2. Drift
    if req.drift_summary.get("status") == "Action Required":
        weaknesses.append(f"Significant data drift detected. {req.drift_summary.get('high_drift_features', 0)} features have high drift.")
        risk_level = "High"
        confidence -= 30
    elif req.drift_summary.get("status") == "Warning":
        weaknesses.append("Moderate data drift detected.")
        if risk_level == "Low": risk_level = "Medium"
        confidence -= 10
    else:
        strengths.append("Data distribution is stable between training and production.")
        
    # 3. Bias
    if req.bias_metrics:
        # Check disparities in positive rates or accuracy
        pos_rates = [g.get("positive_rate", 0) for g in req.bias_metrics if g.get("count", 0) > 10]
        if len(pos_rates) > 1:
            max_pr = max(pos_rates)
            min_pr = min(pos_rates)
            if (max_pr - min_pr) > 0.2:
                weaknesses.append("Potential bias detected: Large disparity in positive prediction rates between groups.")
                if risk_level != "High": risk_level = "Medium"
                confidence -= 20
            else:
                strengths.append("Fairness metrics show relatively equal positive prediction rates across groups.")
                
    # Deployment Recommendation
    if risk_level == "High" or confidence < 60:
        recommendation = "Do not deploy. The model requires retraining or significant investigation into bias/drift."
    elif risk_level == "Medium":
        recommendation = "Deploy with caution. Monitor closely in production."
    else:
        recommendation = "Ready for deployment."
        
    return {
        "executive_summary": f"Model Review: {recommendation}",
        "strengths": strengths,
        "weaknesses": weaknesses,
        "risk_level": risk_level,
        "confidence_score": max(0, confidence),
        "deployment_recommendation": recommendation
    }
