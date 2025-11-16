#!/usr/bin/env python3
"""
AI-Docs Indexer Service

Reads markdown files, generates embeddings, and stores them in ChromaDB.
Uses chunk-level embeddings to avoid truncation of long documents.

Run this whenever documents are updated.
"""

import os
import sys
import glob
import re
from pathlib import Path
from datetime import datetime
from typing import List, Tuple
import chromadb
from chromadb.config import Settings
import requests
import yaml
from sentence_transformers import SentenceTransformer


def parse_frontmatter(content: str) -> tuple[dict, str]:
    """Parse YAML frontmatter from markdown content."""
    if not content.startswith('---'):
        return {}, content

    parts = content.split('---', 2)
    if len(parts) < 3:
        return {}, content

    try:
        frontmatter = yaml.safe_load(parts[1]) or {}
        markdown_content = parts[2].strip()
        return frontmatter, markdown_content
    except yaml.YAMLError:
        return {}, content


def extract_title(frontmatter: dict, content: str, filepath: str) -> str:
    """Extract title from frontmatter or first heading."""
    if 'title' in frontmatter:
        return frontmatter['title']

    # Try to find first # heading
    match = re.search(r'^#\s+(.+)$', content, re.MULTILINE)
    if match:
        return match.group(1).strip()

    # Fallback to filename
    return Path(filepath).stem.replace('-', ' ').title()


def generate_embeddings_batch(texts: List[str], embedding_url: str) -> List[List[float]]:
    """Generate embeddings for multiple texts using the embedding service (batch mode)."""
    response = requests.post(
        f"{embedding_url}/embed/batch",
        json={"texts": texts},
        headers={"Content-Type": "application/json"},
        timeout=60
    )
    response.raise_for_status()
    return response.json()["embeddings"]


def chunk_text_by_tokens(
    text: str,
    tokenizer,
    chunk_size: int = 300,
    overlap: int = 50
) -> List[Tuple[str, int, int]]:
    """
    Split text into overlapping chunks based on token count.

    Uses the same tokenizer as the embedding model (MiniLM) to avoid truncation.
    MiniLM has a 512 token max, so we use 300 tokens per chunk with 50 token overlap.

    Args:
        text: The text to chunk
        tokenizer: The tokenizer from the embedding model
        chunk_size: Target tokens per chunk (default: 300)
        overlap: Overlap between chunks in tokens (default: 50)

    Returns:
        List of (chunk_text, start_token_idx, end_token_idx) tuples
    """
    # Tokenize the entire text
    tokens = tokenizer.encode(text, add_special_tokens=False)

    if len(tokens) <= chunk_size:
        # Document is small enough, return as single chunk
        return [(text, 0, len(tokens))]

    chunks = []
    start_idx = 0

    while start_idx < len(tokens):
        # Define the end index for this chunk
        end_idx = min(start_idx + chunk_size, len(tokens))

        # Extract token IDs for this chunk
        chunk_tokens = tokens[start_idx:end_idx]

        # Decode tokens back to text
        chunk_text = tokenizer.decode(chunk_tokens, skip_special_tokens=True)

        chunks.append((chunk_text, start_idx, end_idx))

        # Move start forward by (chunk_size - overlap) to create overlap
        start_idx += (chunk_size - overlap)

        # Stop if we've covered the entire text
        if end_idx >= len(tokens):
            break

    return chunks


def slug_from_path(filepath: str, docs_root: str) -> str:
    """Generate slug from file path."""
    rel_path = Path(filepath).relative_to(docs_root)
    slug = str(rel_path.with_suffix('')).replace(os.sep, '/')
    return slug


def index_documents(docs_path: str, chromadb_host: str, chromadb_port: int, embedding_url: str):
    """
    Index all markdown documents to ChromaDB using chunk-level embeddings.

    This prevents truncation of long documents by splitting them into ~300 token chunks
    with 50 token overlap, matching the MiniLM model's 512 token limit.
    """
    print("=== AI-Docs Indexer (Python - Chunk-based) ===")
    print(f"Source: {docs_path}")
    print(f"ChromaDB: {chromadb_host}:{chromadb_port}")
    print(f"Embedding Service: {embedding_url}")
    print()

    # Load the tokenizer from the embedding model
    print("Loading tokenizer (sentence-transformers/all-MiniLM-L6-v2)...")
    model = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
    tokenizer = model.tokenizer
    print("Tokenizer ready")
    print()

    # Connect to ChromaDB
    print("Connecting to ChromaDB...")
    client = chromadb.HttpClient(
        host=chromadb_host,
        port=chromadb_port,
        settings=Settings(anonymized_telemetry=False)
    )

    # Get or create collection
    collection = client.get_or_create_collection(
        name="ai-docs-articles",
        metadata={"description": "AI-Docs article chunk embeddings"}
    )

    print(f"Collection ready: {collection.name}")
    print()

    # Find all markdown files
    pattern = os.path.join(docs_path, "**", "*.md")
    files = glob.glob(pattern, recursive=True)

    # Filter out excluded patterns
    excluded = ['node_modules', '_templates', '.docusaurus', 'build']
    files = [f for f in files if not any(ex in f for ex in excluded)]

    print(f"Found {len(files)} markdown files to index")
    print()

    indexed_articles = 0
    indexed_chunks = 0
    failed_count = 0

    for filepath in files:
        try:
            # Read file
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()

            # Parse frontmatter
            frontmatter, markdown = parse_frontmatter(content)

            # Extract metadata
            slug = slug_from_path(filepath, docs_path)
            title = extract_title(frontmatter, markdown, filepath)
            description = frontmatter.get('description', '')
            category = frontmatter.get('category', 'General')
            tags = frontmatter.get('tags', [])
            date = frontmatter.get('date', datetime.now().isoformat())

            # Prepare searchable text
            searchable_text = f"{title}\n\n{description}\n\n{markdown}"

            # Chunk the document
            chunks = chunk_text_by_tokens(
                searchable_text,
                tokenizer,
                chunk_size=300,
                overlap=50
            )

            print(f"  Processing: {slug} ({len(chunks)} chunks)")

            # Prepare batch embedding request
            chunk_texts = [chunk_text for chunk_text, _, _ in chunks]

            # Generate embeddings for all chunks at once (batch mode)
            embeddings = generate_embeddings_batch(chunk_texts, embedding_url)

            # Store each chunk separately in ChromaDB
            chunk_ids = []
            chunk_embeddings = []
            chunk_documents = []
            chunk_metadatas = []

            for chunk_idx, ((chunk_text, start_token, end_token), embedding) in enumerate(zip(chunks, embeddings)):
                chunk_id = f"{slug}::chunk_{chunk_idx}"

                # Prepare metadata (ChromaDB only accepts string, int, float, bool)
                metadata = {
                    "article_id": slug,
                    "chunk_index": chunk_idx,
                    "title": title,
                    "description": description,
                    "category": category,
                    "tags": ",".join(tags) if isinstance(tags, list) else str(tags),
                    "date": str(date),
                    "path": str(Path(filepath).relative_to(docs_path)),
                    "start_token": start_token,
                    "end_token": end_token,
                    "total_chunks": len(chunks)
                }

                chunk_ids.append(chunk_id)
                chunk_embeddings.append(embedding)
                chunk_documents.append(chunk_text)
                chunk_metadatas.append(metadata)

            # Batch upsert all chunks for this document
            collection.upsert(
                ids=chunk_ids,
                embeddings=chunk_embeddings,
                documents=chunk_documents,
                metadatas=chunk_metadatas
            )

            indexed_articles += 1
            indexed_chunks += len(chunks)
            print(f"  ✓ Indexed: {slug} ({len(chunks)} chunks)")

        except Exception as e:
            failed_count += 1
            print(f"  ✗ Failed to index {filepath}: {e}")

    print()
    print(f"=== Indexing Complete ===")
    print(f"✓ Articles indexed: {indexed_articles}")
    print(f"✓ Total chunks created: {indexed_chunks}")
    print(f"✗ Failed: {failed_count}")
    print(f"Total records in ChromaDB: {collection.count()}")


if __name__ == "__main__":
    # Get configuration from environment
    docs_path = os.getenv("DOCS_PATH", "/app/docs")
    chromadb_host = os.getenv("CHROMADB_HOST", "chromadb")
    chromadb_port = int(os.getenv("CHROMADB_PORT", "8000"))
    embedding_url = os.getenv("EMBEDDING_SERVICE_URL", "http://embedding-service:8001")

    try:
        index_documents(docs_path, chromadb_host, chromadb_port, embedding_url)
        sys.exit(0)
    except Exception as e:
        print(f"\n❌ Indexing failed: {e}", file=sys.stderr)
        sys.exit(1)
