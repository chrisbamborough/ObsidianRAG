// Vector storage for Obsidian notes
const { v4: uuidv4 } = require('uuid');

class VectorStore {
    constructor() {
        this.vectors = []; // Store embeddings and metadata
        this.notes = new Map(); // Store full note data by ID
    }

    /**
     * Add a note to the vector store with its embedding
     * @param {Object} note - Processed note object
     * @param {Array} embedding - Vector embedding of the note content
     */
    addNote(note, embedding) {
        const id = uuidv4();
        this.vectors.push({
            id: id,
            embedding: embedding,
            noteId: note.id
        });
        this.notes.set(note.id, note);
        return id;
    }

    /**
     * Search for similar notes using vector similarity
     * @param {Array} queryEmbedding - Embedding of the search query
     * @param {number} limit - Maximum number of results to return
     * @returns {Array} Similar notes with scores
     */
    search(queryEmbedding, limit = 5) {
        // Calculate cosine similarity for all vectors
        const similarities = this.vectors.map(vector => {
            const score = this.cosineSimilarity(queryEmbedding, vector.embedding);
            return {
                score: score,
                noteId: vector.noteId,
                id: vector.id
            };
        });

        // Sort by similarity score (highest first)
        similarities.sort((a, b) => b.score - a.score);

        // Get top results
        const topResults = similarities.slice(0, limit).filter(item => item.score > 0.1);

        // Add actual note data to results
        return topResults.map(item => {
            const note = this.notes.get(item.noteId);
            return {
                score: item.score,
                note: note
            };
        });
    }

    /**
     * Calculate cosine similarity between two vectors
     * @param {Array} a - First vector
     * @param {Array} b - Second vector
     * @returns {number} Cosine similarity score (0-1)
     */
    cosineSimilarity(a, b) {
        const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
        const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
        const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
        
        if (magnitudeA === 0 || magnitudeB === 0) {
            return 0;
        }
        
        return dotProduct / (magnitudeA * magnitudeB);
    }

    /**
     * Get all notes from the store
     * @returns {Array} All stored notes
     */
    getAllNotes() {
        return Array.from(this.notes.values());
    }

    /**
     * Clear all data from the vector store
     */
    clear() {
        this.vectors = [];
        this.notes.clear();
    }
}

module.exports = VectorStore;