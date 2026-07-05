# Obsidian RAG System

A local Retrieval-Augmented Generation (RAG) system for processing and searching through Obsidian notes.

## Features

- Process markdown files from Obsidian vaults
- Convert notes into vector representations for similarity search
- Search through notes using natural language queries
- Web UI for interacting with the system

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd obsidian-rag

# Install dependencies
npm install
```

## Usage

1. **Start the server:**
```bash
npm start
```

2. **Create test notes (optional):**
```bash
npm run setup
```

3. **Index your Obsidian notes:**
Access the web UI at `http://localhost:3000` and use the "Index Notes" button, or make an API call:
```bash
curl -X POST http://localhost:3000/api/index \
  -H "Content-Type: application/json" \
  -d '{"directoryPath": "/path/to/your/obsidian/vault"}'
```

## API Endpoints

- `GET /api/status` - Check system status
- `POST /api/search` - Search through notes with a query
- `POST /api/index` - Index markdown files from a directory

## Implementation Details

The system uses:
- Markdown processing with marked.js
- Simple vector embeddings (hash-based for demo)
- In-memory vector store with cosine similarity search
- Express.js for the web server

## Project Structure

```
obsidian-rag/
├── src/
│   ├── server.js          # Main server entry point
│   ├── markdown_processor.js  # Markdown processing utilities
│   ├── vector_store.js    # Vector storage and search
│   └── embedding.js       # Embedding generation
├── public/
│   └── index.html         # Web UI
├── setup.js               # Setup and test script
└── package.json
```

## Development

To run in development mode:
```bash
npm run dev
```

To run the automated test suite:
```bash
npm test
```

## Roadmap

See [docs/PRODUCTION_ROADMAP.md](docs/PRODUCTION_ROADMAP.md) for the production plan to connect a real Obsidian vault and evolve this prototype into a fuller RAG system with persistent indexing, retrieval, answer generation, and citations.

## TODO

- [ ] Connect to proper embedding models (sentence-transformers, etc.)
- [ ] Add support for persistent storage (SQLite, PostgreSQL)
- [ ] Implement more sophisticated similarity algorithms
- [ ] Add authentication and user management
- [ ] Support for note tagging and metadata
