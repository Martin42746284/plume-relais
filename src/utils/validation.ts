export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain lowercase letters');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain uppercase letters');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain numbers');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

export const validateUsername = (username: string): { valid: boolean; error?: string } => {
  if (username.length < 3) {
    return { valid: false, error: 'Username must be at least 3 characters' };
  }

  if (username.length > 20) {
    return { valid: false, error: 'Username must not exceed 20 characters' };
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    return { valid: false, error: 'Username can only contain letters, numbers, underscore, and hyphen' };
  }

  return { valid: true };
};

export const validateStoryTitle = (title: string): { valid: boolean; error?: string } => {
  if (title.length < 3) {
    return { valid: false, error: 'Title must be at least 3 characters' };
  }

  if (title.length > 100) {
    return { valid: false, error: 'Title must not exceed 100 characters' };
  }

  return { valid: true };
};

export const validateParagraph = (text: string): { valid: boolean; error?: string } => {
  const trimmed = text.trim();

  if (trimmed.length < 10) {
    return { valid: false, error: 'Paragraph must be at least 10 characters' };
  }

  if (trimmed.length > 5000) {
    return { valid: false, error: 'Paragraph must not exceed 5000 characters' };
  }

  return { valid: true };
};

export const validateComment = (text: string): { valid: boolean; error?: string } => {
  const trimmed = text.trim();

  if (trimmed.length === 0) {
    return { valid: false, error: 'Comment cannot be empty' };
  }

  if (trimmed.length > 1000) {
    return { valid: false, error: 'Comment must not exceed 1000 characters' };
  }

  return { valid: true };
};
