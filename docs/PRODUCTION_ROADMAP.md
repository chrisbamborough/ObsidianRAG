# Production Roadmap

This document is a handoff for future LLM chats and maintainers. It describes where the project is today, what "connected to Obsidian" should mean, and how to turn the current semantic-search prototype into a fuller local RAG system.

## Current Baseline

The project currently has:

- Express server in `src/server.js`.
- Markdown parsing in `src/markdown_processor.js`.
- Demo hash-based embeddings in `src/embedding.js`.
- In-memory vector search in `src/vector_store.js`.
- Static browser UI in `public/index.html`.
- Automated core tests in `test/rag.test.js`.

The current system can index markdown files from a supplied directory and search them by vector similarity. It does not yet persist the index, watch a real Obsidian vault, call an LLM, generate answers, or cite retrieved notes.

## Product Goal

Build a local-first Obsidian RAG assistant that can:

- Connect to a user-selected Obsidian vault.
- Index notes, metadata, links, tags, headings, aliases, and backlinks.
- Keep the index up to date as notes change.
- Retrieve the most relevant note chunks for a natural-language query.
- Generate a grounded answer from retrieved context.
- Show citations back to exact note paths, headings, and chunks.
- Keep private vault content local unless the user explicitly configures a remote model provider.

## Obsidian Connection Strategy

Use the Obsidian vault folder as the primary integration point. Obsidian vaults are directories of markdown files, so production read-only integration does not need an Obsidian plugin.

Recommended implementation:

1. Add configuration for `OBSIDIAN_VAULT_PATH`.
2. Add a UI setting to choose or paste the vault path.
3. Resolve the configured path with `fs.realpathSync`.
4. Only index files under that resolved vault root.
5. Ignore `.obsidian/`, `.trash/`, hidden system files, binary files, and large files above a configurable limit.
6. Add a file watcher for incremental indexing.
7. Support explicit reindexing from the UI and API.

Optional later integration:

- Obsidian Local REST API plugin for active-file context, command execution, or write workflows.
- Custom Obsidian plugin only if the app needs deeper UI integration inside Obsidian.

Do not add note-writing features until read-only indexing, retrieval, citations, and safety boundaries are solid.

## Target Architecture

Suggested modules:

- `src/config.js`: environment and runtime configuration.
- `src/obsidian_vault.js`: vault discovery, path validation, ignore rules, file watching.
- `src/markdown_processor.js`: markdown, frontmatter, headings, tags, wikilinks, backlinks.
- `src/chunker.js`: chunk notes into retrievable passages with parent note metadata.
- `src/embedding_provider.js`: provider interface for local or remote embeddings.
- `src/index_store.js`: persistent document, chunk, metadata, and index state.
- `src/retriever.js`: hybrid semantic and lexical retrieval.
- `src/reranker.js`: optional reranking stage.
- `src/answer_generator.js`: LLM answer generation from retrieved context.
- `src/citations.js`: citation formatting and source attribution.
- `src/server.js`: API composition only, with business logic delegated to modules.

## RAG Flow

Production `/api/ask` flow:

1. Validate the question.
2. Embed the question.
3. Retrieve candidate chunks from the vector index.
4. Combine with lexical search over titles, headings, tags, and exact terms.
5. Rerank candidates if a reranker is configured.
6. Build a compact context window with note title, path, heading, chunk text, and stable chunk ID.
7. Ask the configured LLM to answer only from provided context.
8. Return:
   - `answer`
   - `citations`
   - `retrievedChunks`
   - `model`
   - `warnings` for missing context or low confidence

Search-only `/api/search` should remain available for debugging and direct retrieval.

## Indexing Plan

Move from note-level indexing to chunk-level indexing:

- Parse each markdown note into structured sections by heading.
- Preserve note-level metadata: path, title, aliases, tags, frontmatter, modified time, content hash.
- Create chunks around headings and paragraphs.
- Keep each chunk linked to its parent note and heading.
- Use deterministic chunk IDs based on file path, heading path, chunk index, and content hash.
- Re-embed only chunks whose content hash changed.
- Remove deleted files and stale chunks from the index.

Suggested chunking defaults:

- 500 to 1,000 tokens per chunk.
- 50 to 150 token overlap.
- Keep headings with every chunk.
- Split very large code blocks or tables carefully.

## Storage Plan

Replace the in-memory vector store with persistent storage.

Minimum production shape:

- SQLite or similar local database for notes, chunks, metadata, hashes, and indexing state.
- Vector index adapter behind a stable interface.
- Migrations for schema changes.
- Backup and rebuild path for corrupted indexes.

Tables or collections to plan for:

- `notes`: path, title, frontmatter, tags, aliases, modified time, content hash.
- `chunks`: chunk ID, note path, heading path, text, token count, content hash.
- `embeddings`: chunk ID, provider, model, dimension, vector, created time.
- `links`: source note, target note, link text, resolved status.
- `index_jobs`: status, started time, finished time, counts, errors.

## Model Provider Plan

Use provider interfaces instead of hard-coding one model:

- Embedding provider:
  - `embedText(text)`
  - `embedBatch(texts)`
  - returns dimension, provider name, model name, vector.
- Chat provider:
  - `generateAnswer(messages, options)`
  - supports local and remote backends.

Keep the demo hash embedding only for tests and offline smoke checks. Production embeddings should come from a real embedding model. The app should make privacy implications explicit when remote providers are used.

## API Roadmap

Recommended endpoints:

- `GET /api/status`: health, configured vault, index status, provider status.
- `POST /api/config/vault`: set or update vault path.
- `GET /api/config`: return safe configuration fields.
- `POST /api/index`: full or incremental reindex.
- `GET /api/index/status`: current and latest index job details.
- `POST /api/search`: return ranked chunks and notes.
- `POST /api/ask`: return generated answer with citations.
- `GET /api/notes`: paginated note list.
- `GET /api/notes/:id`: note detail and indexed chunks.

All endpoints accepting file paths must validate that paths are inside the configured vault root.

## UI Roadmap

The UI should support:

- Vault path setup.
- Index button and indexing progress.
- Search mode for raw retrieval.
- Ask mode for generated answers.
- Citation display with note title, path, heading, and score.
- Empty, loading, error, and low-confidence states.
- Provider configuration status without exposing secrets.

Do not expose raw environment variables or API keys to the browser.

## Testing Roadmap

Keep the existing `node --test` suite and expand it in layers:

- Unit tests for path validation and vault ignore rules.
- Unit tests for frontmatter, tags, wikilinks, aliases, headings, and block IDs.
- Chunking tests with stable expected chunk IDs.
- Incremental indexing tests for create, update, delete, and rename.
- Retrieval quality tests against a small fixed fixture vault.
- API tests for `/api/index`, `/api/search`, and `/api/ask`.
- Failure tests for invalid vault paths, missing providers, empty indexes, and model errors.
- UI smoke tests once the browser flow grows beyond a simple static page.

Each production feature should include a fixture vault case under `test/fixtures/`.

## Security And Privacy

Production requirements:

- Treat vault contents as private by default.
- Never send note content to a remote provider unless explicitly configured.
- Validate and canonicalize all filesystem paths.
- Prevent indexing outside the configured vault root.
- Redact secrets from logs and API responses.
- Add request size limits.
- Avoid storing API keys in frontend code.
- Consider local-only mode as the default setup path.

## Implementation Phases

### Phase 1: Vault Configuration And Safer Indexing

- Add `src/config.js`.
- Add configured vault path support.
- Add path validation and ignore rules.
- Update `/api/index` to default to the configured vault.
- Add tests for invalid paths and ignored directories.

### Phase 2: Metadata-Aware Markdown Processing

- Parse frontmatter.
- Extract tags, aliases, headings, wikilinks, backlinks, and block IDs.
- Add note metadata tests.
- Keep existing plain text extraction as a fallback.

### Phase 3: Chunking And Persistent Storage

- Add `src/chunker.js`.
- Add deterministic chunk IDs.
- Add persistent local storage.
- Reindex only changed chunks.
- Add delete and rename handling.

### Phase 4: Real Embeddings And Retrieval

- Add embedding provider interface.
- Add batch embedding.
- Store provider, model, and dimension with each vector.
- Add hybrid retrieval using semantic score plus lexical signals.
- Add retrieval quality tests.

### Phase 5: Full RAG Answers

- Add chat provider interface.
- Add `/api/ask`.
- Construct grounded prompts with retrieved chunks.
- Return citations and low-confidence warnings.
- Add tests with a deterministic fake chat provider.

### Phase 6: Obsidian-Like UX

- Add UI vault setup.
- Add index status and progress.
- Add ask/search tabs.
- Add citation cards with paths and headings.
- Add note preview snippets.

### Phase 7: Production Hardening

- Add logging with redaction.
- Add request limits and robust error responses.
- Add database migrations.
- Add index rebuild command.
- Add packaging notes for local desktop use.

## Future LLM Handoff Notes

When continuing this project in another LLM chat:

- Read this file first.
- Run `npm test` before and after code changes.
- Preserve the local-first privacy stance.
- Prefer small provider interfaces over hard-coded model calls.
- Keep the hash embedding path for tests, but do not mistake it for production retrieval.
- Do not replace the whole app with a framework migration unless the user asks for it.
- Start with Phase 1 unless the user explicitly chooses a later phase.
