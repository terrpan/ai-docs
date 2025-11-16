#!/usr/bin/env python3
"""
Embedding service using sentence-transformers
Generates embeddings for markdown content
"""

import sys
import json
from sentence_transformers import SentenceTransformer

# Load model (384-dimensional embeddings)
model = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')

def generate_embedding(text: str) -> list:
    """Generate embedding for text"""
    embedding = model.encode(text, convert_to_numpy=True)
    return embedding.tolist()

def main():
    """Read from stdin, output embeddings to stdout"""
    try:
        for line in sys.stdin:
            if not line.strip():
                continue

            data = json.loads(line)
            text = data.get('text', '')

            if not text:
                print(json.dumps({'error': 'No text provided'}), flush=True)
                continue

            embedding = generate_embedding(text)
            result = {
                'embedding': embedding,
                'dimensions': len(embedding)
            }

            print(json.dumps(result), flush=True)

    except Exception as e:
        print(json.dumps({'error': str(e)}), file=sys.stderr, flush=True)
        sys.exit(1)

if __name__ == '__main__':
    main()
