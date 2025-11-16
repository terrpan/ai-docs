#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const DOCS_DIR = '/Users/danielterry/git/ai-docs/wiki/docs';

// Docusaurus strips numbered prefixes from URLs
// So 01-onboarding/file.md becomes /onboarding/file
// But we may have some old links that need updating

const urlMappings = {
  // These mappings handle URLs without the numbered prefix
  // (Docusaurus automatically strips them)
};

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

// Function to check links in content
function checkLinks(content, filePath) {
  const issues = [];

  // Check for old-style links that still reference non-numbered paths
  // that should now be numbered paths
  const oldPatterns = [
    /\(\/languages-frameworks\//g,
    /\(\/frontend\//g,
    /\(\/databases\//g,
  ];

  oldPatterns.forEach(pattern => {
    const matches = content.match(pattern);
    if (matches) {
      issues.push(`Found old-style link in ${path.relative(DOCS_DIR, filePath)}: ${matches[0]}`);
    }
  });

  return issues;
}

// Main execution
console.log('Checking for link issues...\n');

const markdownFiles = getAllMarkdownFiles(DOCS_DIR);
const allIssues = [];

markdownFiles.forEach(filePath => {
  const content = fs.readFileSync(filePath, 'utf8');
  const issues = checkLinks(content, filePath);
  allIssues.push(...issues);
});

if (allIssues.length > 0) {
  console.log('⚠️  Found potential issues:\n');
  allIssues.forEach(issue => console.log(`  ${issue}`));
  console.log(`\nTotal issues: ${allIssues.length}`);
} else {
  console.log('✅ No link issues found!');
}

console.log(`\nNote: Docusaurus automatically strips numbered prefixes from URLs.`);
console.log(`Files: 01-onboarding/file.md → URLs: /onboarding/file`);
