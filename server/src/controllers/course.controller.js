const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const VideoCourse = require('../models/VideoCourse');
const StudentProfile = require('../models/StudentProfile');
const ApiError = require('../utils/ApiError');

const listCourses = asyncHandler(async (req, res) => {
  const filter = { isPublished: true };
  if (req.query.section && ['placement', 'dsa'].includes(req.query.section)) {
    filter.section = req.query.section;
  }

  const [courses, profile] = await Promise.all([
    VideoCourse.find(filter).sort({ section: 1, order: 1, createdAt: 1 }).lean(),
    StudentProfile.findOne({ user: req.user.id }).select('customVideoLinks').lean(),
  ]);

  const overrideMap = new Map(
    (profile?.customVideoLinks || []).map((item) => [item.key, item])
  );

  const merged = courses.map((c) => {
    const custom = overrideMap.get(c.slug);
    return {
      ...c,
      _id: c._id.toString(),
      defaultVideoUrl: c.videoUrl || '',
      videoUrl: custom?.videoUrl || c.videoUrl || '',
      isPersonalOverride: Boolean(custom?.videoUrl),
    };
  });

  return sendSuccess(res, {
    data: { courses: merged },
    message: 'Learning video courses fetched',
  });
});

const updateCourseVideo = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const { videoUrl = '', scope } = req.body;
  const trimmedUrl = String(videoUrl || '').trim();

  if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
    throw ApiError.validation('Please provide a valid URL starting with http:// or https://');
  }

  const course = await VideoCourse.findOne({ slug });
  if (!course) {
    throw ApiError.notFound('Course module not found');
  }

  // Admins can update globally when scope === 'global'; otherwise persist personal link on student profile
  if (req.user.role === 'admin' && scope === 'global') {
    course.videoUrl = trimmedUrl;
    await course.save();
    return sendSuccess(res, {
      data: { course: { ...course.toObject(), isPersonalOverride: false } },
      message: 'Course video link updated globally',
    });
  }

  let profile = await StudentProfile.findOne({ user: req.user.id });
  if (!profile) {
    profile = await StudentProfile.create({ user: req.user.id });
  }

  const nextLinks = (profile.customVideoLinks || []).filter((item) => item.key !== slug);
  if (trimmedUrl) {
    nextLinks.push({ key: slug, title: course.title, videoUrl: trimmedUrl });
  }
  profile.customVideoLinks = nextLinks;
  await profile.save();

  return sendSuccess(res, {
    data: {
      course: {
        ...course.toObject(),
        _id: course._id.toString(),
        defaultVideoUrl: course.videoUrl || '',
        videoUrl: trimmedUrl || course.videoUrl || '',
        isPersonalOverride: Boolean(trimmedUrl),
      },
    },
    message: trimmedUrl ? 'Custom video link saved' : 'Reset to default video link',
  });
});

module.exports = {
  listCourses,
  updateCourseVideo,
};
