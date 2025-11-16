/**
 * Metadata standardization script for AI-Docs
 * Analyzes all markdown files and standardizes frontmatter
 */

const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');

const DOCS_DIR = path.join(__dirname, 'docs');
const BLOGS_DIR = path.join(DOCS_DIR, 'blogs');

// Standard metadata schema for docs
const STANDARD_DOC_FIELDS = [
  'title',
  'description',
  'sidebar_position',
  'category',
  'tags',
];

// Standard metadata schema for blog posts
const STANDARD_BLOG_FIELDS = [
  'slug',
  'title',
  'description',
  'date',
  'authors',
  'tags',
];

/**
 * Get category from file path
 */
function getCategoryFromPath(filePath) {
  const relativePath = path.relative(DOCS_DIR, filePath);
  const parts = relativePath.split(path.sep);

  if (parts.length > 1) {
    const category = parts[0];
    return category.charAt(0).toUpperCase() + category.slice(1);
  }

  return 'General';
}

/**
 * Generate slug from filename
 */
function generateSlug(filename) {
  return filename.replace(/\.md$/, '').toLowerCase();
}

/**
 * Check if file is a blog post
 */
function isBlogPost(filePath) {
  return filePath.includes('/blogs/') && !filePath.endsWith('/index.md');
}

/**
 * Standardize document metadata
 */
function standardizeDocMetadata(filePath, data, content) {
  const filename = path.basename(filePath);
  const category = data.category || getCategoryFromPath(filePath);

  const standardized = {
    title: data.title || data.id || generateTitle(filename),
    description: data.description || '',
    sidebar_position: data.sidebar_position || data.position || 999,
    category: category,
    tags: Array.isArray(data.tags) ? data.tags : [],
  };

  // Add optional fields if they exist
  if (data.slug) standardized.slug = data.slug;
  if (data.sidebar_hidden) standardized.sidebar_hidden = data.sidebar_hidden;

  return standardized;
}

/**
 * Standardize blog post metadata
 */
function standardizeBlogMetadata(filePath, data, content) {
  const filename = path.basename(filePath);
  const slug = data.slug || generateSlug(filename);

  const standardized = {
    slug: slug,
    title: data.title || generateTitle(filename),
    description: data.description || '',
    date: data.date || new Date().toISOString().split('T')[0],
    authors: data.authors || [{ name: 'Platform Team', title: 'Engineering' }],
    tags: Array.isArray(data.tags) ? data.tags : [],
  };

  // Remove doc-specific fields that don't belong in blogs
  delete standardized.sidebar_position;
  delete standardized.category;

  return standardized;
}

/**
 * Generate title from filename
 */
function generateTitle(filename) {
  return filename
    .replace(/\.md$/, '')
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Process a single file
 */
function processFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const { data, content: markdownContent } = matter(content);

    let standardized;
    if (isBlogPost(filePath)) {
      standardized = standardizeBlogMetadata(filePath, data, markdownContent);
    } else {
      standardized = standardizeDocMetadata(filePath, data, markdownContent);
    }

    // Check if changes are needed
    const originalJson = JSON.stringify(data);
    const standardizedJson = JSON.stringify(standardized);

    if (originalJson !== standardizedJson) {
      // Write back with standardized metadata
      const newContent = matter.stringify(markdownContent, standardized);
      fs.writeFileSync(filePath, newContent);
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
      // Skip node_modules, .git, etc.
      if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
        processDirectory(fullPath, results);
      }
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(processFile(fullPath));
    }
  }

  return results;
}

/**
 * Main execution
 */
function main() {
  console.log('Standardizing metadata across all markdown files...\n');

  const results = processDirectory(DOCS_DIR);

  const changed = results.filter(r => r.changed);
  const unchanged = results.filter(r => !r.changed && !r.error);
  const errors = results.filter(r => r.error);

  console.log('Summary:');
  console.log(`✓ ${changed.length} files updated`);
  console.log(`✓ ${unchanged.length} files already standardized`);

  if (errors.length > 0) {
    console.log(`✗ ${errors.length} files with errors`);
    errors.forEach(e => console.log(`  - ${e.file}: ${e.error}`));
  }

  if (changed.length > 0) {
    console.log('\nUpdated files:');
    changed.forEach(f => console.log(`  - ${path.relative(DOCS_DIR, f.file)}`));
  }

  console.log('\n✓ Metadata standardization complete!');
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { processFile, standardizeDocMetadata, standardizeBlogMetadata };
