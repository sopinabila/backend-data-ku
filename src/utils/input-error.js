export class InputError extends Error {
  constructor(message, code = 'VALIDATION_ERROR') {
    super(message);
    this.status = 400;
    this.code = code;
  }
}

export class ConflictError extends InputError {
  constructor(message, code = 'RESOURCE_CONFLICT') {
    super(message, code);
    this.status = 409;
  }
}

export class UnauthorizedError extends InputError {
  constructor(message = 'Autentikasi diperlukan.', code = 'UNAUTHENTICATED') {
    super(message, code);
    this.status = 401;
  }
}
