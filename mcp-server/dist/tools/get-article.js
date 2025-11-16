export async function getArticle(params, searchIndex) {
    try {
        const { identifier } = params;
        if (!identifier || identifier.trim().length === 0) {
            return {
                success: false,
                error: 'Parameter "identifier" is required and cannot be empty',
            };
        }
        // Find article by slug or title
        const article = await searchIndex.findArticle(identifier);
        if (!article) {
            return {
                success: false,
                error: `Article not found: ${identifier}`,
            };
        }
        return {
            success: true,
            data: article,
        };
    }
    catch (error) {
        return {
            success: false,
            error: `Failed to fetch article: ${error instanceof Error ? error.message : String(error)}`,
        };
    }
}
//# sourceMappingURL=get-article.js.map