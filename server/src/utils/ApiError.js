class ApiError extends Error {
  /**
   * @param {number} statusCode HTTP status to send
   * @param {string} message human-readable message
   * @param {Array<{field: string, message: string}>} [errors] field-level details
   */
  constructor(statusCode, message, errors) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    if (errors) this.errors = errors;
  }

  static badRequest(message, errors) {
    return new ApiError(400, message, errors);
  }

  static unauthorized(message = 'Not authorized') {
    return new ApiError(401, message);
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(404, message);
  }
}

module.exports = ApiError;
