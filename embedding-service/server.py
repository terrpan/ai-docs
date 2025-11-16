#!/usr/bin/env python3
"""
Embedding Service for AI-Docs
Provides HTTP API for generating text embeddings using sentence-transformers
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
import uvicorn
import logging
from typing import List

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="AI-Docs Embedding Service",
    description="Generates text embeddings using sentence-transformers",
    version="1.0.0"
)

# Load model at startup (stays in memory)
MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
logger.info(f"Loading model: {MODEL_NAME}")
model = SentenceTransformer(MODEL_NAME)
logger.info("Model loaded successfully")


class EmbedRequest(BaseModel):
    text: str

    class Config:
        json_schema_extra = {
            "example": {
                "text": "How to deploy with Docker?"
            }
        }


class BatchEmbedRequest(BaseModel):
    texts: List[str]

    class Config:
        json_schema_extra = {
            "example": {
                "texts": ["First document", "Second document"]
            }
        }


class EmbedResponse(BaseModel):
    embedding: List[float]
    dimensions: int


class BatchEmbedResponse(BaseModel):
    embeddings: List[List[float]]
    dimensions: int
    count: int


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "AI-Docs Embedding Service",
        "model": MODEL_NAME,
        "dimensions": 384,
        "status": "ready"
    }


@app.get("/health")
async def health():
    """Health check endpoint"""
    return {"status": "healthy", "model_loaded": model is not None}


@app.post("/embed", response_model=EmbedResponse)
async def embed_single(request: EmbedRequest):
    """
    Generate embedding for a single text
    """
    try:
        if not request.text or not request.text.strip():
            raise HTTPException(status_code=400, detail="Text cannot be empty")

        # Generate embedding
        embedding = model.encode(request.text)

        return {
            "embedding": embedding.tolist(),
            "dimensions": len(embedding)
        }

    except Exception as e:
        logger.error(f"Error generating embedding: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/embed/batch", response_model=BatchEmbedResponse)
async def embed_batch(request: BatchEmbedRequest):
    """
    Generate embeddings for multiple texts (more efficient)
    """
    try:
        if not request.texts or len(request.texts) == 0:
            raise HTTPException(status_code=400, detail="Texts list cannot be empty")

        # Validate all texts
        for i, text in enumerate(request.texts):
            if not text or not text.strip():
                raise HTTPException(
                    status_code=400,
                    detail=f"Text at index {i} cannot be empty"
                )

        # Generate embeddings (batched for efficiency)
        embeddings = model.encode(request.texts)

        return {
            "embeddings": [emb.tolist() for emb in embeddings],
            "dimensions": len(embeddings[0]),
            "count": len(embeddings)
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating batch embeddings: {e}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    # Run with uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8001,
        log_level="info"
    )
