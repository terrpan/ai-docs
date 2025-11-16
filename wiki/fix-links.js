/**
 * Link fixing script for AI-Docs
 * Fixes internal links after directory reorganization
 */

const fs = require('fs');
const path = require('path');

const DOCS_DIR = path.join(__dirname, 'docs');

// Map of old paths to new paths
const PATH_MAPPINGS = {
  // Blogs moved to separate plugin, links should use /blogs/ prefix
  './blogs/': '/blogs/',
  '../blogs/': '/blogs/',

  // Fix relative paths that may have broken
  './guides/': '/guides/',
  '../guides/': '/guides/',
  './kubernetes/': '/kubernetes/',
  '../kubernetes/': '/kubernetes/',
  './docker/': '/docker/',
  '../docker/': '/docker/',
  './cicd/': '/cicd/',
  '../cicd/': '/cicd/',
  './getting-started/': '/getting-started/',
  '../getting-started/': '/getting-started/',
  './reference/': '/reference/',
  '../reference/': '/reference/',
};

/**
 * Fix links in a markdown file
 */
function fixLinksInFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf-8');
    let changed = false;
    const originalContent = content;

    // Fix markdown links [text](path)
    content = content.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, text, url) => {
      // Skip external links
      if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('#')) {
        return match;
      }

      // Apply path mappings
      for (const [oldPath, newPath] of Object.entries(PATH_MAPPINGS)) {
        if (url.startsWith(oldPath)) {
          const fixedUrl = url.replace(oldPath, newPath);
          changed = true;
          return `[${text}](${fixedUrl})`;
        }
      }

      // Fix .md extensions in internal links (Docusaurus doesn't need them)
      if (url.endsWith('.md') && !url.startsWith('http')) {
        const fixedUrl = url.replace(/\.md$/, '');
        changed = true;
        return `[${text}](${fixedUrl})`;
      }

      return match;
    });

    if (changed) {
      fs.writeFileSync(filePath, content);
      return { changed: true, file: filePath };
    }

    return { changed: false, file: filePath };
  } catch (error) {
    console.error(`Error processing ${filePath}:`, error.message);
    return { changed: false, file: filePath, error: error.message };
  }
}

/**
 * Process all markdown files recursively
 */
function processDirectory(dir, results = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
        processDirectory(fullPath, results);
      }
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(fixLinksInFile(fullPath));
    }
  }

  return results;
}

/**
 * Main execution
 */
function main() {
  console.log('Fixing internal links...\n');

  const results = processDirectory(DOCS_DIR);

  const changed = results.filter(r => r.changed);
  const unchanged = results.filter(r => !r.changed && !r.error);
  const errors = results.filter(r => r.error);

  console.log('Summary:');
  console.log(`✓ ${changed.length} files with fixed links`);
  console.log(`✓ ${unchanged.length} files with no changes needed`);

  if (errors.length > 0) {
    console.log(`✗ ${errors.length} files with errors`);
    errors.forEach(e => console.log(`  - ${e.file}: ${e.error}`));
  }

  if (changed.length > 0) {
    console.log('\nUpdated files:');
    changed.forEach(f => console.log(`  - ${path.relative(DOCS_DIR, f.file)}`));
  }

  console.log('\n✓ Link fixing complete!');
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { fixLinksInFile };
