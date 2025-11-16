import { basename, dirname, sep } from 'path';

/**
 * Utility for generating URL-safe slugs from filenames and paths
 */

/**
 * Convert a string to a URL-safe slug
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')        // Replace spaces and underscores with hyphens
    .replace(/[^\w\-]+/g, '')       // Remove non-word characters except hyphens
    .replace(/\-\-+/g, '-')         // Replace multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, '');       // Remove leading/trailing hyphens
}

/**
 * Generate slug from filename
 * e.g., "getting-started.md" → "getting-started"
 */
export function slugFromFilename(filename: string): string {
  const base = basename(filename, '.md').replace(/\.mdx?$/, '');
  return slugify(base);
}

/**
 * Generate full slug from relative path
 * e.g., "guides/getting-started.md" → "guides/getting-started"
 * e.g., "getting-started/intro.md" → "getting-started/intro"
 */
export function slugFromPath(relativePath: string): string {
  // Remove .md extension
  const withoutExt = relativePath.replace(/\.mdx?$/, '');

  // Split by path separator and slugify each part
  const parts = withoutExt.split(sep).filter(part => part.length > 0);
  const slugifiedParts = parts.map(part => slugify(part));

  return slugifiedParts.join('/');
}

/**
 * Generate category slug from path
 * e.g., "guides/getting-started.md" → "guides"
 * e.g., "getting-started/intro.md" → "getting-started"
 */
export function categoryFromPath(relativePath: string): string {
  const dir = dirname(relativePath);

  // If file is in root, no category
  if (dir === '.' || dir === '') {
    return '';
  }

  // Get first directory as category
  const parts = dir.split(sep).filter(part => part.length > 0);
  if (parts.length === 0) {
    return '';
  }

  return slugify(parts[0]);
}

/**
 * Get category name from path (with proper capitalization)
 * e.g., "guides/advanced.md" → "Guides"
 * e.g., "getting-started/intro.md" → "Getting Started"
 */
export function categoryNameFromPath(relativePath: string): string {
  const slug = categoryFromPath(relativePath);

  if (!slug) {
    return 'General';
  }

  // Convert slug to title case
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Check if two slugs match (case-insensitive, flexible matching)
 */
export function slugsMatch(slug1: string, slug2: string): boolean {
  const normalized1 = slugify(slug1);
  const normalized2 = slugify(slug2);

  return normalized1 === normalized2;
}

/**
 * Generate a unique slug by appending a number if needed
 */
export function makeUniqueSlug(slug: string, existingSlugs: string[]): string {
  const normalizedSlug = slugify(slug);
  const existingSet = new Set(existingSlugs.map(s => slugify(s)));

  if (!existingSet.has(normalizedSlug)) {
    return normalizedSlug;
  }

  // Append number until unique
  let counter = 2;
  let uniqueSlug = `${normalizedSlug}-${counter}`;

  while (existingSet.has(uniqueSlug)) {
    counter++;
    uniqueSlug = `${normalizedSlug}-${counter}`;
  }

  return uniqueSlug;
}

/**
 * Extract breadcrumb from path for display
 * e.g., "guides/advanced/docker.md" → ["Guides", "Advanced", "Docker"]
 */
export function breadcrumbFromPath(relativePath: string): string[] {
  const withoutExt = relativePath.replace(/\.mdx?$/, '');
  const parts = withoutExt.split(sep).filter(part => part.length > 0);

  return parts.map(part =>
    part
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  );
}
