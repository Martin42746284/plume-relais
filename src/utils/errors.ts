export interface ApiError {
  message: string;
  code?: string;
  statusCode?: number;
  originalError?: Error;
}

export const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  if (typeof error === 'object' && error !== null) {
    if ('message' in error) {
      return String((error as any).message);
    }
    if ('error_description' in error) {
      return String((error as any).error_description);
    }
  }

  return 'An unexpected error occurred';
};

export const handleAuthError = (error: unknown): string => {
  const message = getErrorMessage(error);

  if (message.includes('Invalid login credentials')) {
    return 'Invalid email or password';
  }

  if (message.includes('User already registered')) {
    return 'This email is already registered';
  }

  if (message.includes('Password should be')) {
    return 'Password must be at least 6 characters';
  }

  return message;
};

export const handleNetworkError = (error: unknown): string => {
  const message = getErrorMessage(error);

  if (message.includes('Network') || message.includes('Failed to fetch')) {
    return 'Network connection error. Please check your internet connection.';
  }

  if (message.includes('timeout')) {
    return 'Request timed out. Please try again.';
  }

  return message;
};

export const handleDatabaseError = (error: unknown): string => {
  const message = getErrorMessage(error);

  if (message.includes('violates unique constraint')) {
    return 'This entry already exists';
  }

  if (message.includes('violates foreign key')) {
    return 'Referenced item not found';
  }

  return message;
};

export const createApiError = (
  message: string,
  code?: string,
  statusCode?: number,
  originalError?: Error
): ApiError => ({
  message,
  code,
  statusCode,
  originalError,
});

export const isNetworkError = (error: unknown): boolean => {
  const message = getErrorMessage(error);
  return (
    message.includes('Network') ||
    message.includes('Failed to fetch') ||
    message.includes('timeout')
  );
};

export const isAuthError = (error: unknown): boolean => {
  const message = getErrorMessage(error);
  return (
    message.includes('Invalid login') ||
    message.includes('not authenticated') ||
    message.includes('unauthorized')
  );
};

export const isDatabaseError = (error: unknown): boolean => {
  const message = getErrorMessage(error);
  return (
    message.includes('violates') ||
    message.includes('duplicate') ||
    message.includes('constraint')
  );
};
