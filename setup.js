#!/usr/bin/env node

// Simple setup and test script for the Obsidian RAG system
const fs = require('fs');
const path = require('path');

// Create a simple test directory structure if it doesn't exist
const testDir = path.join(__dirname, 'test-notes');

function createTestNotes() {
    // Create test directory
    if (!fs.existsSync(testDir)) {
        fs.mkdirSync(testDir, { recursive: true });
    }

    // Create some sample markdown notes
    const notes = [
        {
            filename: 'project-plan.md',
            content: `# Project Plan

This is a sample project plan for the RAG system.

## Goals
- Implement vector storage
- Add embedding capabilities
- Create search functionality

## Timeline
The project should be completed by the end of this week.
`
        },
        {
            filename: 'meeting-notes.md',
            content: `# Meeting Notes - July 5, 2026

This meeting discussed implementing the RAG system.

## Action Items
- [ ] Create vector database
- [ ] Implement embedding logic
- [ ] Add API endpoints

## Decisions
We decided to use Node.js for backend implementation.
`
        },
        {
            filename: 'technical-specs.md',
            content: `# Technical Specifications

For the RAG system, we need:
1. Markdown processing capabilities
2. Vector storage
3. Embedding generation
4. Search algorithms

## Requirements
- Fast search performance
- Support for large datasets
- Easy to integrate with Obsidian
`
        }
    ];

    // Write the test notes
    notes.forEach(note => {
        const filePath = path.join(testDir, note.filename);
        fs.writeFileSync(filePath, note.content);
        console.log(`Created test note: ${note.filename}`);
    });

    console.log('Test notes created successfully!');
}

// Main execution
console.log('Setting up Obsidian RAG system...');

try {
    createTestNotes();
    
    // In a real system, we would now index these notes:
    // const { execSync } = require('child_process');
    // console.log('Indexing test notes...');
    // execSync('node src/indexer.js --dir test-notes', { stdio: 'inherit' });
    
    console.log('Setup complete!');
} catch (error) {
    console.error('Setup failed:', error);
    process.exit(1);
}