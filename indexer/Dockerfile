FROM python:3.11-slim

WORKDIR /app

# Install dependencies using pip (uv not needed for this simple case)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy indexer script and tests
COPY indexer.py .
COPY test_chunking.py .
COPY test_integration.py .

# Make scripts executable
RUN chmod +x indexer.py test_chunking.py test_integration.py

CMD ["python", "indexer.py"]
