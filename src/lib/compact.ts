/**
 * 移除物件中的空值欄位（''、[]、undefined）
 *
 * JSON-LD 輸出用：站台設定未填的欄位不輸出、不填假資料（見 .claude/rules/seo.md）。
 */
export function compact<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => {
      if (value === undefined || value === '') return false;
      if (Array.isArray(value) && value.length === 0) return false;
      return true;
    }),
  ) as Partial<T>;
}
