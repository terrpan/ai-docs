import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

/**
 * Dynamic sidebar generation
 * Automatically generates sidebar structure from docs directory
 */

const DOCS_DIR = path.join(__dirname, 'docs');
const EXCLUDE_DIRS = ['_templates', 'blogs'];
const EXCLUDE_FILES = ['index.md'];

function getFileMetadata(filePath: string) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const {data} = matter(content);
    return {
      title: data.title || null,
      position: data.sidebar_position || 999,
      hidden: data.sidebar_hidden || false,
    };
  } catch (error) {
    return {title: null, position: 999, hidden: false};
  }
}

function filenameToTitle(filename: string): string {
  return filename
    .replace(/\.md$/, '')
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getMarkdownFiles(dir: string, baseDir: string = DOCS_DIR): any[] {
  const items: any[] = [];
  const entries = fs.readdirSync(dir, {withFileTypes: true});

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relativePath = path.relative(baseDir, fullPath);

    if (entry.isDirectory()) {
      if (EXCLUDE_DIRS.includes(entry.name)) continue;

      const children = getMarkdownFiles(fullPath, baseDir);
      if (children.length > 0) {
        items.push({
          type: 'category',
          name: entry.name,
          children,
          position: 999,
        });
      }
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      if (EXCLUDE_FILES.includes(entry.name)) continue;

      const metadata = getFileMetadata(fullPath);
      if (metadata.hidden) continue;

      // Docusaurus strips numbered prefixes (00-, 01-, etc.) from document IDs
      // So we need to do the same when building sidebar references
      let docId = relativePath.replace(/\.md$/, '').replace(/\\/g, '/');

      // Strip numbered prefixes from each path segment
      docId = docId.split('/').map(segment => {
        return segment.replace(/^\d{2}-/, '');
      }).join('/');

      items.push({
        type: 'doc',
        name: entry.name,
        docId,
        position: metadata.position,
      });
    }
  }

  items.sort((a, b) => {
    if (a.position !== b.position) {
      return a.position - b.position;
    }
    return a.name.localeCompare(b.name);
  });

  return items;
}

function convertToSidebarFormat(items: any[]): any[] {
  return items.map(item => {
    if (item.type === 'category') {
      return {
        type: 'category',
        label: filenameToTitle(item.name),
        items: convertToSidebarFormat(item.children),
      };
    } else {
      return item.docId;
    }
  });
}

function generateSidebar(): any[] {
  const items = getMarkdownFiles(DOCS_DIR);
  return convertToSidebarFormat(items);
}

const sidebars: SidebarsConfig = {
  docsSidebar: generateSidebar(),
};

export default sidebars;
