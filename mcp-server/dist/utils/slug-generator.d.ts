/**
 * Utility for generating URL-safe slugs from filenames and paths
 */
/**
 * Convert a string to a URL-safe slug
 */
export declare function slugify(text: string): string;
/**
 * Generate slug from filename
 * e.g., "getting-started.md" → "getting-started"
 */
export declare function slugFromFilename(filename: string): string;
/**
 * Generate full slug from relative path
 * e.g., "guides/getting-started.md" → "guides/getting-started"
 * e.g., "getting-started/intro.md" → "getting-started/intro"
 */
export declare function slugFromPath(relativePath: string): string;
/**
 * Generate category slug from path
 * e.g., "guides/getting-started.md" → "guides"
 * e.g., "getting-started/intro.md" → "getting-started"
 */
export declare function categoryFromPath(relativePath: string): string;
/**
 * Get category name from path (with proper capitalization)
 * e.g., "guides/advanced.md" → "Guides"
 * e.g., "getting-started/intro.md" → "Getting Started"
 */
export declare function categoryNameFromPath(relativePath: string): string;
/**
 * Check if two slugs match (case-insensitive, flexible matching)
 */
export declare function slugsMatch(slug1: string, slug2: string): boolean;
/**
 * Generate a unique slug by appending a number if needed
 */
export declare function makeUniqueSlug(slug: string, existingSlugs: string[]): string;
/**
 * Extract breadcrumb from path for display
 * e.g., "guides/advanced/docker.md" → ["Guides", "Advanced", "Docker"]
 */
export declare function breadcrumbFromPath(relativePath: string): string[];
//# sourceMappingURL=slug-generator.d.ts.map