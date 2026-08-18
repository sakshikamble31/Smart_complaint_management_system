from typing import List, Dict, Any
from sqlalchemy.orm import Session
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.models.complaint import Complaint

def find_similar_complaints(db: Session, current_complaint_id: int, title: str, description: str, limit: int = 3) -> List[Dict[str, Any]]:
    # Fetch historical resolved/closed complaints or all past complaints
    past_complaints = db.query(Complaint).filter(Complaint.id != current_complaint_id).order_by(Complaint.id.desc()).limit(150).all()
    
    if not past_complaints:
        return []

    texts = [(c.title + " " + c.description) for c in past_complaints]
    target_text = title + " " + description

    try:
        vectorizer = TfidfVectorizer(stop_words='english')
        matrix = vectorizer.fit_transform([target_text] + texts)
        
        scores = cosine_similarity(matrix[0:1], matrix[1:])[0]
        
        results = []
        for idx, score in enumerate(scores):
            similarity_pct = round(float(score) * 100, 1)
            if similarity_pct >= 15.0: # threshold
                cmp = past_complaints[idx]
                results.append({
                    "id": cmp.id,
                    "tracking_number": cmp.tracking_number,
                    "title": cmp.title,
                    "category_name": cmp.category.name if cmp.category else "General",
                    "status": cmp.status,
                    "priority": cmp.priority,
                    "similarity_score": similarity_pct,
                    "resolution": cmp.recommended_action or cmp.summary or "Resolved per standard procedure.",
                    "created_at": cmp.created_at.strftime("%Y-%m-%d")
                })
        
        # Sort by similarity
        results.sort(key=lambda x: x["similarity_score"], reverse=True)
        return results[:limit]
    except Exception as e:
        return []
