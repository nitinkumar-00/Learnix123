const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerStudent(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    data: result,
    message: 'Account registered successfully',
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    data: result,
    message: 'Login successful',
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    data: { user },
    message: 'Current user fetched',
  });
});

const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    data: null,
    message: 'Logged out successfully',
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    data: result,
    message: 'Password updated successfully',
  });
});

module.exports = {
  register,
  login,
  me,
  logout,
  changePassword,
};
