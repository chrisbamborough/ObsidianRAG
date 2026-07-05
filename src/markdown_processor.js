// Markdown processing utilities for Obsidian notes
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

class MarkdownProcessor {
    constructor() {
        // Configure marked for better markdown processing
        marked.setOptions({
            gfm: true,
            breaks: true
        });
    }

    /**
     * Process a single markdown file
     * @param {string} filePath - Path to the markdown file
     * @returns {Object} Processed note data
     */
    processMarkdownFile(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const filename = path.basename(filePath, '.md');
            
            // Parse markdown to HTML for better content extraction
            const htmlContent = marked.parse(content);
            
            // Extract title (first heading)
            const titleMatch = content.match(/^# (.*)$/m);
            const title = titleMatch ? titleMatch[1] : filename;
            
            // Extract text content by removing markdown syntax
            const textContent = this.extractTextFromMarkdown(content);
            
            return {
                id: filePath,
                title: title,
                filename: filename,
                content: content,
                htmlContent: htmlContent,
                textContent: textContent,
                path: filePath,
                modified: fs.statSync(filePath).mtime
            };
        } catch (error) {
            console.error(`Error processing file ${filePath}:`, error);
            return null;
        }
    }

    /**
     * Extract plain text from markdown content
     * @param {string} markdown - Markdown content
     * @returns {string} Plain text content
     */
    extractTextFromMarkdown(markdown) {
        // Remove markdown syntax to get plain text
        let text = markdown
            .replace(/[#*`~_]/g, '')  // Remove common markdown characters
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')  // Remove links
            .replace(/!\[[^\]]*\]\([^)]+\)/g, '')  // Remove images
            .replace(/\n{2,}/g, '\n\n');  // Normalize line breaks
        
        return text.trim();
    }

    /**
     * Process all markdown files in a directory
     * @param {string} directoryPath - Path to directory containing markdown files
     * @returns {Array} Array of processed note objects
     */
    processDirectory(directoryPath) {
        const notes = [];
        
        try {
            const items = fs.readdirSync(directoryPath);
            
            for (const item of items) {
                const fullPath = path.join(directoryPath, item);
                const stat = fs.statSync(fullPath);
                
                if (stat.isDirectory()) {
                    // Recursively process subdirectories
                    notes.push(...this.processDirectory(fullPath));
                } else if (stat.isFile() && item.endsWith('.md')) {
                    const note = this.processMarkdownFile(fullPath);
                    if (note) {
                        notes.push(note);
                    }
                }
            }
        } catch (error) {
            console.error(`Error processing directory ${directoryPath}:`, error);
        }
        
        return notes;
    }
}

module.exports = MarkdownProcessor;
