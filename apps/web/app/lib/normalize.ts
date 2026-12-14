export type ApiFieldErrors = Record<string, string[]>;

/** Laravel may send a single string or an array per field; the UI wants arrays. */
export function normalizeFields(
  fields: Record<string, string[] | string> | undefined,
): ApiFieldErrors {
  if (!fields) return {};

  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, Array.isArray(value) ? value : [value]]),
  );
}
