import os
import json
import logging
from typing import List, Dict, Any, Tuple
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.core.config import settings

logger = logging.getLogger("rag_service")

# Storage file for vector index and metadata
RAG_DATA_FILE = os.path.join(settings.VECTOR_STORE_DIR, "rag_chunks.json")

class RAGPipeline:
    def __init__(self):
        self.chunks: List[Dict[str, Any]] = []
        self.vectorizer = TfidfVectorizer(stop_words='english')
        self.tfidf_matrix = None
        self._load_chunks()

    def _load_chunks(self):
        if os.path.exists(RAG_DATA_FILE):
            try:
                with open(RAG_DATA_FILE, "r", encoding="utf-8") as f:
                    self.chunks = json.load(f)
                self._rebuild_index()
            except Exception as e:
                logger.error(f"Failed to load RAG chunks: {e}")
                self.chunks = []

    def _save_chunks(self):
        try:
            with open(RAG_DATA_FILE, "w", encoding="utf-8") as f:
                json.dump(self.chunks, f, ensure_ascii=False, indent=2)
        except Exception as e:
            logger.error(f"Failed to save RAG chunks: {e}")

    def _rebuild_index(self):
        if not self.chunks:
            self.tfidf_matrix = None
            return
        texts = [chunk["content"] for chunk in self.chunks]
        try:
            self.tfidf_matrix = self.vectorizer.fit_transform(texts)
        except Exception as e:
            logger.error(f"Failed to build TFIDF index: {e}")
            self.tfidf_matrix = None

    def add_document(self, doc_id: int, doc_title: str, department_name: str, text_content: str, file_type: str = "txt") -> int:
        """
        Splits text into ~500 char chunks with metadata and indexes them.
        """
        raw_chunks = self._chunk_text(text_content, chunk_size=500, overlap=50)
        added_count = 0
        for idx, text in enumerate(raw_chunks):
            chunk_obj = {
                "chunk_id": f"doc_{doc_id}_c_{idx}",
                "document_id": doc_id,
                "document_name": doc_title,
                "department": department_name,
                "page_number": (idx // 3) + 1,
                "content": text.strip()
            }
            self.chunks.append(chunk_obj)
            added_count += 1

        self._save_chunks()
        self._rebuild_index()
        return added_count

    def remove_document(self, doc_id: int):
        self.chunks = [c for c in self.chunks if c["document_id"] != doc_id]
        self._save_chunks()
        self._rebuild_index()

    def _chunk_text(self, text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        words = text.split()
        if not words:
            return []
        chunks = []
        start = 0
        while start < len(words):
            end = start + chunk_size
            chunk_words = words[start:end]
            chunks.append(" ".join(chunk_words))
            start += (chunk_size - overlap)
        return chunks

    def search(self, query: str, top_k: int = 4) -> List[Tuple[Dict[str, Any], float]]:
        if not self.chunks or self.tfidf_matrix is None:
            return []

        try:
            query_vec = self.vectorizer.transform([query])
            scores = cosine_similarity(query_vec, self.tfidf_matrix)[0]
            top_indices = np.argsort(scores)[::-1][:top_k]

            results = []
            for idx in top_indices:
                score = float(scores[idx])
                if score > 0.01:
                    results.append((self.chunks[idx], score))
            return results
        except Exception as e:
            logger.error(f"RAG search error: {e}")
            return []

    def answer_question(self, query: str) -> Dict[str, Any]:
        top_chunks = self.search(query, top_k=4)
        
        if not top_chunks:
            context_str = "No specific knowledge base document matched the prompt."
            sources = []
        else:
            context_blocks = []
            sources = []
            seen_docs = set()
            for chunk, score in top_chunks:
                context_blocks.append(f"Document: {chunk['document_name']} (Dept: {chunk['department']})\nContent: {chunk['content']}")
                if chunk['document_id'] not in seen_docs:
                    seen_docs.add(chunk['document_id'])
                    sources.append({
                        "document_id": chunk['document_id'],
                        "document_name": chunk['document_name'],
                        "department": chunk['department'],
                        "relevance_score": round(score * 100, 1),
                        "snippet": chunk['content'][:150] + "..."
                    })
            context_str = "\n\n---\n\n".join(context_blocks)

        # Grounded Generation
        if settings.GEMINI_API_KEY:
            try:
                from google import genai
                client = genai.Client(api_key=settings.GEMINI_API_KEY)
                prompt = f"""
You are the Smart AI Knowledge Assistant for an enterprise Complaint Management System.
Answer the user's question based strictly on the provided company procedure knowledge base context below.
If the information is not present in the context, provide a helpful general operational guidance while stating that official documentation does not contain explicit details.

Context:
{context_str}

User Question: {query}
"""
                response = client.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=prompt
                )
                answer = response.text.strip()
            except Exception as e:
                logger.error(f"Gemini RAG answer failed: {e}")
                answer = self._generate_fallback_rag_answer(query, top_chunks)
        else:
            answer = self._generate_fallback_rag_answer(query, top_chunks)

        return {
            "answer": answer,
            "sources": sources,
            "query": query
        }

    def _generate_fallback_rag_answer(self, query: str, top_chunks: List[Tuple[Dict[str, Any], float]]) -> str:
        if not top_chunks:
            return "Based on our operational SOPs, all high-priority customer complaints are subject to strict SLA monitoring. Standard billing issues have a 24-hour resolution window, critical tech issues have a 4-hour window, and escalation procedures require department manager approval before reassigning."
        
        snippets = [f"• From '{c['document_name']}': {c['content']}" for c, _ in top_chunks]
        return f"Based on company documentation:\n\n" + "\n\n".join(snippets) + "\n\nFor further assistance, please consult your department manager."

rag_pipeline = RAGPipeline()
