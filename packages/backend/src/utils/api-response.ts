export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export const apiResponse = {
  success: <T>(data: T, message: string, statusCode = 200) => ({
    statusCode,
    body: { success: true as const, data, message },
  }),

  error: (
    code: string,
    message: string,
    statusCode: number,
    details?: unknown
  ) => ({
    statusCode,
    body: {
      success: false as const,
      error: { code, message, details },
    },
  }),
};
