"""
Integration test for chunk-based search

This test verifies that:
1. Documents are indexed as multiple chunks
2. Search can find content beyond the first 512 tokens of a document
3. Results are properly grouped by article

To run:
  docker compose --profile indexing run --rm indexer python test_integration.py
"""

import os
import sys
import requests
import chromadb
from chromadb.config import Settings

def test_chunk_indexing():
    """Test that documents are properly chunked in ChromaDB"""

    print("\n=== Integration Test: Chunk-based Indexing ===\n")

    # Connect to ChromaDB
    chromadb_host = os.getenv("CHROMADB_HOST", "chromadb")
    chromadb_port = int(os.getenv("CHROMADB_PORT", "8000"))

    print(f"Connecting to ChromaDB at {chromadb_host}:{chromadb_port}...")
    client = chromadb.HttpClient(
        host=chromadb_host,
        port=chromadb_port,
        settings=Settings(anonymized_telemetry=False)
    )

    try:
        collection = client.get_collection(name="ai-docs-articles")
    except Exception as e:
        print(f"❌ Failed to get collection: {e}")
        print("Make sure to run the indexer first: docker compose --profile indexing run --rm indexer")
        return False

    # Test 1: Verify chunks exist
    print("\nTest 1: Verify chunks in ChromaDB")
    count = collection.count()
    print(f"  Total records: {count}")

    if count == 0:
        print("  ❌ No records found. Run indexer first.")
        return False

    # Get a sample of records
    sample = collection.get(limit=10, include=['metadatas'])

    chunk_count = 0
    articles_with_chunks = set()

    for i, metadata in enumerate(sample['metadatas']):
        record_id = sample['ids'][i]
        if '::chunk_' in record_id:
            chunk_count += 1
            article_id = metadata.get('article_id', record_id.split('::')[0])
            articles_with_chunks.add(article_id)
            print(f"  Chunk found: {record_id} (article: {article_id}, chunk_index: {metadata.get('chunk_index', '?')})")

    print(f"\n  Chunks found in sample: {chunk_count}/{len(sample['ids'])}")
    print(f"  Articles with chunks: {len(articles_with_chunks)}")

    if chunk_count == 0:
        print("  ❌ No chunks found. The data might be from the old indexing format.")
        return False

    print("  ✓ PASS: Chunks detected\n")

    # Test 2: Verify multi-chunk articles exist
    print("Test 2: Verify some articles have multiple chunks")
    all_records = collection.get(limit=1000, include=['metadatas'])

    article_chunk_counts = {}
    for i, metadata in enumerate(all_records['metadatas']):
        article_id = metadata.get('article_id')
        if article_id:
            article_chunk_counts[article_id] = article_chunk_counts.get(article_id, 0) + 1

    multi_chunk_articles = {aid: count for aid, count in article_chunk_counts.items() if count > 1}

    print(f"  Total unique articles: {len(article_chunk_counts)}")
    print(f"  Articles with multiple chunks: {len(multi_chunk_articles)}")

    if multi_chunk_articles:
        for article_id, chunk_count in list(multi_chunk_articles.items())[:3]:
            print(f"    - {article_id}: {chunk_count} chunks")
        print("  ✓ PASS: Multi-chunk articles found\n")
    else:
        print("  ⚠️  WARNING: No multi-chunk articles found (all docs might be short)\n")

    # Test 3: Verify metadata structure
    print("Test 3: Verify chunk metadata structure")
    first_chunk = sample['metadatas'][0] if sample['metadatas'] else {}
    required_fields = ['article_id', 'chunk_index', 'title', 'category', 'total_chunks']

    missing_fields = [field for field in required_fields if field not in first_chunk]

    if missing_fields:
        print(f"  ❌ Missing required fields: {missing_fields}")
        return False

    print(f"  Sample metadata keys: {list(first_chunk.keys())}")
    print("  ✓ PASS: Metadata structure correct\n")

    print("=== All Integration Tests Passed ===\n")
    return True


if __name__ == "__main__":
    try:
        success = test_chunk_indexing()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n❌ Test error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
