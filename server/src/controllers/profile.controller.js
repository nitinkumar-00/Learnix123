const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const profileService = require('../services/profile.service');

const getProfile = asyncHandler(async (req, res) => {
  const data = await profileService.getProfile(req.user.id);
  return sendSuccess(res, { data, message: 'Profile fetched' });
});

const updateProfile = asyncHandler(async (req, res) => {
  const data = await profileService.updateProfile(req.user.id, req.body);
  return sendSuccess(res, { data, message: 'Profile updated successfully' });
});

const getProfileSummary = asyncHandler(async (req, res) => {
  const data = await profileService.getProfileSummary(req.user.id);
  return sendSuccess(res, { data, message: 'Profile summary fetched' });
});

module.exports = {
  getProfile,
  updateProfile,
  getProfileSummary,
};
