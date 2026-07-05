const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const Embedding = require('../src/embedding');
const MarkdownProcessor = require('../src/markdown_processor');
const VectorStore = require('../src/vector_store');

function createTempVault(t) {
    const vaultPath = fs.mkdtempSync(path.join(os.tmpdir(), 'obsidian-rag-test-'));
    const nestedPath = path.join(vaultPath, 'nested');
    fs.mkdirSync(nestedPath);

    fs.writeFileSync(
        path.join(vaultPath, 'project-plan.md'),
        `# Project Plan

This plan covers search functionality and project timeline.

## Goals
- Implement vector storage
- Create search functionality
`
    );

    fs.writeFileSync(
        path.join(nestedPath, 'meeting-notes.md'),
        `# Meeting Notes

Discussed Node.js backend implementation.

## Action Items
- [ ] Add API endpoints
- [ ] Implement embedding logic
`
    );

    fs.writeFileSync(
        path.join(vaultPath, 'technical-specs.md'),
        `# Technical Specifications

The RAG system needs markdown processing, vector storage, and search algorithms.
`
    );

    fs.writeFileSync(path.join(vaultPath, 'ignore.txt'), 'Not a markdown note');
    t.after(() => fs.rmSync(vaultPath, { recursive: true, force: true }));

    return vaultPath;
}

test('markdown processor recursively loads only markdown notes', (t) => {
    const vaultPath = createTempVault(t);
    const processor = new MarkdownProcessor();

    const notes = processor.processDirectory(vaultPath);
    const titles = notes.map(note => note.title).sort();

    assert.deepEqual(titles, [
        'Meeting Notes',
        'Project Plan',
        'Technical Specifications'
    ]);
    assert.equal(notes.length, 3);
    assert.ok(notes.every(note => note.path.endsWith('.md')));
});

test('markdown processor extracts readable text and html', (t) => {
    const vaultPath = fs.mkdtempSync(path.join(os.tmpdir(), 'obsidian-rag-markdown-'));
    const filePath = path.join(vaultPath, 'linked-note.md');
    t.after(() => fs.rmSync(vaultPath, { recursive: true, force: true }));

    fs.writeFileSync(filePath, '# Linked Note\n\nA [helpful link](https://example.com) with **bold** text.\n\n![diagram](diagram.png)');

    const note = new MarkdownProcessor().processMarkdownFile(filePath);

    assert.equal(note.title, 'Linked Note');
    assert.match(note.htmlContent, /<h1>Linked Note<\/h1>/);
    assert.match(note.textContent, /helpful link/);
    assert.match(note.textContent, /bold text/);
    assert.doesNotMatch(note.textContent, /https:\/\/example\.com/);
    assert.doesNotMatch(note.textContent, /diagram\.png/);
});

test('embedding generation is deterministic and normalized', () => {
    const vector = Embedding.generate('API endpoints API endpoints search');
    const duplicate = Embedding.generate('API endpoints API endpoints search');
    const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));

    assert.equal(vector.length, 100);
    assert.deepEqual(vector, duplicate);
    assert.ok(Math.abs(magnitude - 1) < 1e-12);
    assert.deepEqual(Embedding.generate(''), new Array(100).fill(0));
});

test('vector store returns the most similar notes first', () => {
    const store = new VectorStore();
    const notes = [
        { id: 'api', title: 'API Work', textContent: 'Add API endpoints and backend routes' },
        { id: 'timeline', title: 'Project Timeline', textContent: 'Project plan and end of week timeline' },
        { id: 'technical', title: 'Technical Specs', textContent: 'Markdown processing and search algorithms' }
    ];

    notes.forEach(note => store.addNote(note, Embedding.generate(note.textContent)));

    const results = store.search(Embedding.generate('API endpoints'), 2);

    assert.ok(results.length > 0);
    assert.ok(results.length <= 2);
    assert.equal(results[0].note.title, 'API Work');
    assert.deepEqual(store.search(Embedding.generate(''), 5), []);
});

test('components work together for an in-process RAG query', (t) => {
    const vaultPath = createTempVault(t);
    const processor = new MarkdownProcessor();
    const store = new VectorStore();

    processor.processDirectory(vaultPath).forEach(note => {
        store.addNote(note, Embedding.generate(note.textContent));
    });

    const results = store.search(Embedding.generate('project timeline'), 3);

    assert.ok(results.length > 0);
    assert.equal(results[0].note.title, 'Project Plan');
});
