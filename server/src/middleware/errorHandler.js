const mongoose = require('mongoose');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

// Translates known library errors into ApiErrors so the response shape is uniform.
const normalize = (err) => {
  if (err instanceof ApiError) return err;

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new ApiError(400, 'Validation failed', errors);
  }

  if (err instanceof mongoose.Error.CastError) {
    return new ApiError(400, `Invalid ${err.path === '_id' ? 'id' : err.path}`);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0] || 'field';
    const message = field === 'email' ? 'Email already registered' : `Duplicate value for ${field}`;
    return new ApiError(409, message, [{ field, message }]);
  }

  if (err.name === 'TokenExpiredError') return new ApiError(401, 'Token expired');
  if (err.name === 'JsonWebTokenError') return new ApiError(401, 'Invalid token');

  if (err.type === 'entity.parse.failed') return new ApiError(400, 'Malformed JSON body');

  return null;
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const apiError = normalize(err);
  const statusCode = apiError ? apiError.statusCode : 500;

  if (!apiError && !env.isTest) console.error(err);

  const body = {
    success: false,
    message: apiError ? apiError.message : 'Internal server error',
  };
  if (apiError && apiError.errors) body.errors = apiError.errors;
  if (!apiError && !env.isProduction && !env.isTest) body.stack = err.stack;

  res.status(statusCode).json(body);
};

module.exports = errorHandler;
