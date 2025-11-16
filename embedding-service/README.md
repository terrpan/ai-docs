# Embedding Service

Fast HTTP service for generating text embeddings using sentence-transformers.

## Features

- **Model**: `sentence-transformers/all-MiniLM-L6-v2` (384-dimensional embeddings)
- **API**: FastAPI with automatic OpenAPI documentation
- **Performance**: Model loaded once at startup, stays in memory
- **Endpoints**:
  - `POST /embed` - Single text embedding
  - `POST /embed/batch` - Batch embedding (more efficient)
  - `GET /health` - Health check

## Usage

### Single Embedding

```bash
curl -X POST http://localhost:8001/embed \
  -H "Content-Type: application/json" \
  -d '{"text": "How to deploy with Docker?"}'
```

Response:

```json
{
  "embedding": [0.123, -0.456, ...],
  "dimensions": 384
}
```

### Batch Embedding

```bash
curl -X POST http://localhost:8001/embed/batch \
  -H "Content-Type: application/json" \
  -d '{"texts": ["First doc", "Second doc"]}'
```

Response:

```json
{
  "embeddings": [[0.123, ...], [-0.456, ...]],
  "dimensions": 384,
  "count": 2
}
```

## Development

### Run Locally

```bash
pip install -r requirements.txt
python server.py
```

### Run with Docker

```bash
docker build -t embedding-service .
docker run -p 8001:8001 embedding-service
```

### API Documentation

Visit http://localhost:8001/docs for interactive API documentation.

## Performance

- **Model loading**: ~2-3 seconds (once at startup)
- **Embedding generation**: ~50-100ms per text
- **Batch processing**: ~30-50ms per text (more efficient)

## Architecture

```
Client → HTTP Request → FastAPI
                          ↓
                    SentenceTransformer (in memory)
                          ↓
                    384-dim embedding
                          ↓
                    HTTP Response
```
