#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const DOCS_DIR = '/Users/danielterry/git/ai-docs/wiki/docs';
const MAPPINGS_FILE = '/Users/danielterry/git/ai-docs/scripts/link-mappings.json';

// Load mappings
const mappings = JSON.parse(fs.readFileSync(MAPPINGS_FILE, 'utf8')).mappings;

// Function to recursively get all markdown files
function getAllMarkdownFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);

  files.forEach(file => {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getAllMarkdownFiles(filePath, fileList);
    } else if (file.endsWith('.md')) {
      fileList.push(filePath);
    }
  });

  return fileList;
}

// Function to update links in content
function updateLinks(content) {
  let updatedContent = content;
  let changeCount = 0;

  // Update absolute links: [text](/old/path) -> [text](/new/path)
  for (const [oldPath, newPath] of Object.entries(mappings)) {
    const patterns = [
      // Markdown links: [text](/old/path)
      new RegExp(`\\]\\(${oldPath.replace(/\//g, '\\/')}\\)`, 'g'),
      // Markdown links with .md extension: [text](/old/path.md)
      new RegExp(`\\]\\(${oldPath.replace(/\//g, '\\/')}\\.md\\)`, 'g'),
    ];

    patterns.forEach(pattern => {
      const matches = updatedContent.match(pattern);
      if (matches) {
        changeCount += matches.length;
        updatedContent = updatedContent.replace(pattern, `](${newPath})`);
      }
    });
  }

  return { content: updatedContent, changes: changeCount };
}

// Main execution
console.log('Starting link update process...\n');

const markdownFiles = getAllMarkdownFiles(DOCS_DIR);
console.log(`Found ${markdownFiles.length} markdown files\n`);

let totalChanges = 0;
let filesModified = 0;

markdownFiles.forEach(filePath => {
  const content = fs.readFileSync(filePath, 'utf8');
  const { content: updatedContent, changes } = updateLinks(content);

  if (changes > 0) {
    fs.writeFileSync(filePath, updatedContent, 'utf8');
    const relativePath = path.relative(DOCS_DIR, filePath);
    console.log(`✓ ${relativePath}: ${changes} link(s) updated`);
    totalChanges += changes;
    filesModified++;
  }
});

console.log(`\n=== Summary ===`);
console.log(`Files scanned: ${markdownFiles.length}`);
console.log(`Files modified: ${filesModified}`);
console.log(`Total links updated: ${totalChanges}`);
