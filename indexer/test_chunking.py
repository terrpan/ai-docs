#!/usr/bin/env python3
"""
Test script for chunk-based indexing

Verifies that:
1. Long documents are split into multiple chunks
2. Each chunk is within the 512 token limit
3. Chunks have proper overlap
"""

import sys
from sentence_transformers import SentenceTransformer

# Import the chunking function from indexer
sys.path.insert(0, '/app')
from indexer import chunk_text_by_tokens


def test_chunking():
    """Test the chunking logic with various document sizes"""

    print("=== Chunking Test ===\n")

    # Load tokenizer
    print("Loading tokenizer...")
    model = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
    tokenizer = model.tokenizer
    print("Tokenizer ready\n")

    # Test 1: Short document (should produce 1 chunk)
    print("Test 1: Short document")
    short_text = "This is a short document with only a few words."
    chunks = chunk_text_by_tokens(short_text, tokenizer, chunk_size=300, overlap=50)
    print(f"  Text length: {len(short_text)} chars")
    print(f"  Chunks produced: {len(chunks)}")
    assert len(chunks) == 1, "Short document should produce 1 chunk"
    print("  ✓ PASS\n")

    # Test 2: Long document (should produce multiple chunks)
    print("Test 2: Long document (simulated)")
    # Create a document that will definitely exceed 300 tokens
    long_text = " ".join([f"This is sentence number {i} in a very long document." for i in range(200)])
    chunks = chunk_text_by_tokens(long_text, tokenizer, chunk_size=300, overlap=50)

    print(f"  Text length: {len(long_text)} chars")
    print(f"  Token count: {len(tokenizer.encode(long_text, add_special_tokens=False))} tokens")
    print(f"  Chunks produced: {len(chunks)}")
    assert len(chunks) > 1, "Long document should produce multiple chunks"

    # Verify each chunk is within limits
    all_within_limit = True
    for i, (chunk_text, start_tok, end_tok) in enumerate(chunks):
        token_count = len(tokenizer.encode(chunk_text, add_special_tokens=False))
        if token_count > 512:
            print(f"  ✗ Chunk {i} has {token_count} tokens (exceeds 512 limit)")
            all_within_limit = False
        else:
            print(f"  Chunk {i}: {token_count} tokens, tokens [{start_tok}:{end_tok}]")

    assert all_within_limit, "All chunks should be within 512 token limit"
    print("  ✓ PASS\n")

    # Test 3: Verify overlap
    print("Test 3: Verify chunk overlap")
    if len(chunks) >= 2:
        chunk1_end_tokens = tokenizer.encode(chunks[0][0], add_special_tokens=False)[-20:]
        chunk2_start_tokens = tokenizer.encode(chunks[1][0], add_special_tokens=False)[:20]

        # There should be some overlap in the token sequences
        # Due to decoding/encoding, we check conceptually by verifying adjacent chunks share content
        print(f"  Chunk 0 ends at token {chunks[0][2]}")
        print(f"  Chunk 1 starts at token {chunks[1][1]}")
        print(f"  Overlap region: {chunks[0][2] - chunks[1][1]} tokens")

        # With overlap=50 and stride=250, we expect chunk 1 to start 250 tokens after chunk 0
        expected_stride = 300 - 50  # chunk_size - overlap
        actual_stride = chunks[1][1] - chunks[0][1]
        print(f"  Expected stride: {expected_stride}, Actual stride: {actual_stride}")

        assert abs(actual_stride - expected_stride) <= 5, "Stride should match chunk_size - overlap"
        print("  ✓ PASS\n")

    print("=== All Tests Passed ===")


if __name__ == "__main__":
    try:
        test_chunking()
        sys.exit(0)
    except AssertionError as e:
        print(f"\n❌ Test failed: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        sys.exit(1)
