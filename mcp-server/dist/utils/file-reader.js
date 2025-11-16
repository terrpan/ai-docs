import { readFile, stat } from 'fs/promises';
import { join, relative } from 'path';
import { glob } from 'glob';
/**
 * Read a single markdown file
 */
export async function readMarkdownFile(absolutePath, docsRoot) {
    try {
        const content = await readFile(absolutePath, 'utf-8');
        const stats = await stat(absolutePath);
        const relativePath = relative(docsRoot, absolutePath);
        return {
            path: relativePath,
            absolutePath,
            content,
            lastModified: stats.mtime,
        };
    }
    catch (error) {
        throw new Error(`Failed to read file ${absolutePath}: ${error instanceof Error ? error.message : String(error)}`);
    }
}
/**
 * Find all markdown files in docs directory recursively
 */
export async function findMarkdownFiles(docsRoot) {
    try {
        // Use glob to find all .md files, excluding certain patterns
        const pattern = join(docsRoot, '**/*.md');
        console.error(`Searching for markdown files: ${pattern}`);
        const files = await glob(pattern, {
            ignore: [
                '**/node_modules/**',
                '**/_templates/**',
                '**/.docusaurus/**',
                '**/build/**',
            ],
            absolute: true,
        });
        console.error(`Found ${files.length} files. First few: ${files.slice(0, 3).join(', ')}`);
        return files;
    }
    catch (error) {
        throw new Error(`Failed to find markdown files in ${docsRoot}: ${error instanceof Error ? error.message : String(error)}`);
    }
}
/**
 * Read all markdown files from docs directory
 */
export async function readAllMarkdownFiles(docsRoot) {
    const filePaths = await findMarkdownFiles(docsRoot);
    const filePromises = filePaths.map(path => readMarkdownFile(path, docsRoot));
    try {
        return await Promise.all(filePromises);
    }
    catch (error) {
        throw new Error(`Failed to read markdown files: ${error instanceof Error ? error.message : String(error)}`);
    }
}
/**
 * Check if a file exists and is readable
 */
export async function fileExists(absolutePath) {
    try {
        await stat(absolutePath);
        return true;
    }
    catch {
        return false;
    }
}
/**
 * Get file stats (size, modification time, etc.)
 */
export async function getFileStats(absolutePath) {
    try {
        return await stat(absolutePath);
    }
    catch (error) {
        throw new Error(`Failed to get stats for ${absolutePath}: ${error instanceof Error ? error.message : String(error)}`);
    }
}
//# sourceMappingURL=file-reader.js.map