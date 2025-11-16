export async function getCategories(_params, searchIndex) {
    try {
        const categories = await searchIndex.getCategories();
        return {
            success: true,
            data: {
                categories,
            },
        };
    }
    catch (error) {
        return {
            success: false,
            error: `Failed to get categories: ${error instanceof Error ? error.message : String(error)}`,
        };
    }
}
//# sourceMappingURL=get-categories.js.map