export interface ApiFieldErrors {
  [field: string]: string[];
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields: ApiFieldErrors = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function fieldError(error: unknown, field: string): string | null {
  if (error instanceof ApiError) return error.fields[field]?.[0] ?? null;
  return null;
}

export function messageOf(error: unknown, fallback = "Đã có lỗi xảy ra, vui lòng thử lại."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}
