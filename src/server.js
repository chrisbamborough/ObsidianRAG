// Server entry point for Obsidian RAG system
const express = require('express');
const path = require('path');
const fs = require('fs');

// Import our components
const MarkdownProcessor = require('./markdown_processor');
const VectorStore = require('./vector_store');
const Embedding = require('./embedding');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize system components
const markdownProcessor = new MarkdownProcessor();
const vectorStore = new VectorStore();

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// API endpoints
app.get('/api/status', (req, res) => {
    res.json({ status: 'RAG system is running' });
});

app.get('/api/notes', (req, res) => {
    try {
        // In a real implementation, we'd load from a configured directory
        // For now, let's provide a placeholder route that returns the vector store data
        const allNotes = vectorStore.getAllNotes();
        res.json({ notes: allNotes });
    } catch (error) {
        console.error('Error fetching notes:', error);
        res.status(500).json({ error: 'Failed to fetch notes' });
    }
});

// Search endpoint 
app.post('/api/search', async (req, res) => {
    try {
        const { query } = req.body;
        
        if (!query || typeof query !== 'string') {
            return res.status(400).json({ error: 'Valid query is required' });
        }
        
        // Create embedding for the query
        const queryEmbedding = Embedding.generate(query);
        
        // Search through vector store
        const results = vectorStore.search(queryEmbedding, 5);
        
        res.json({ results });
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ error: 'Search failed' });
    }
});

// Endpoint to process and index notes 
app.post('/api/index', async (req, res) => {
    try {
        const { directoryPath } = req.body;
        
        if (!directoryPath) {
            return res.status(400).json({ error: 'Directory path is required' });
        }
        
        // Process the directory to get all markdown notes
        const notes = markdownProcessor.processDirectory(directoryPath);
        
        // Create embeddings for each note and store in vector database
        notes.forEach(note => {
            if (note.textContent) {
                const embedding = Embedding.generate(note.textContent);
                vectorStore.addNote(note, embedding);
            }
        });
        
        res.json({ 
            message: `Successfully indexed ${notes.length} notes`,
            count: notes.length 
        });
    } catch (error) {
        console.error('Indexing error:', error);
        res.status(500).json({ error: 'Failed to index notes' });
    }
});

app.listen(PORT, () => {
    console.log(`Obsidian RAG server running on port ${PORT}`);
});
