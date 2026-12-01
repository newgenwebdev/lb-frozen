/**
 * The article module stores tags as `{ items: string[] }` (JSON column).
 * Expose them to the admin as a plain string array so editing doesn't drop them.
 */
export function serializeArticle<T extends Record<string, any> | null | undefined>(article: T): T {
  if (!article) return article
  const raw = (article as any).tags
  let tags: string[] = []
  if (Array.isArray(raw)) tags = raw
  else if (raw && Array.isArray(raw.items)) tags = raw.items
  else if (typeof raw === "string" && raw) tags = raw.split(",").map((t) => t.trim()).filter(Boolean)
  return { ...article, tags }
}
