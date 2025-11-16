/**
 * Utility for reading markdown files from the docs directory
 */
export interface FileInfo {
    path: string;
    absolutePath: string;
    content: string;
    lastModified: Date;
}
/**
 * Read a single markdown file
 */
export declare function readMarkdownFile(absolutePath: string, docsRoot: string): Promise<FileInfo>;
/**
 * Find all markdown files in docs directory recursively
 */
export declare function findMarkdownFiles(docsRoot: string): Promise<string[]>;
/**
 * Read all markdown files from docs directory
 */
export declare function readAllMarkdownFiles(docsRoot: string): Promise<FileInfo[]>;
/**
 * Check if a file exists and is readable
 */
export declare function fileExists(absolutePath: string): Promise<boolean>;
/**
 * Get file stats (size, modification time, etc.)
 */
export declare function getFileStats(absolutePath: string): Promise<import("fs").Stats>;
//# sourceMappingURL=file-reader.d.ts.map