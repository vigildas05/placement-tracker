const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const authResponse = (res, statusCode, user) =>
  res.status(statusCode).json({
    success: true,
    data: { user, token: generateToken(user._id) },
  });

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const user = await User.create({ name, email, password }); // duplicate email -> 409 via errorHandler
  authResponse(res, 201, user);
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  // Same message for unknown email and wrong password, to avoid account enumeration.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  authResponse(res, 200, user);
});

// GET /api/auth/me
const me = (req, res) => {
  res.json({ success: true, data: { user: req.user } });
};

module.exports = { register, login, me };
