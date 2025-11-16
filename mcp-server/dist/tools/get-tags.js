export async function getTags(params, searchIndex) {
    try {
        const { minCount = 1 } = params;
        // Validate minCount
        if (minCount < 1) {
            return {
                success: false,
                error: 'Parameter "minCount" must be 1 or greater',
            };
        }
        const tags = await searchIndex.getTags(minCount);
        return {
            success: true,
            data: {
                tags,
            },
        };
    }
    catch (error) {
        return {
            success: false,
            error: `Failed to get tags: ${error instanceof Error ? error.message : String(error)}`,
        };
    }
}
//# sourceMappingURL=get-tags.js.map