const Application = require('../models/Application');
const { STATUSES } = require('../constants/statuses');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');

const EDITABLE_FIELDS = [
  'company',
  'role',
  'jobLink',
  'location',
  'stipend',
  'status',
  'deadline',
  'notes',
];
const UPCOMING_WINDOW_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

// Copies whitelisted fields from the request body; '' / null clear optional fields.
const applyEditableFields = (doc, source) => {
  EDITABLE_FIELDS.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(source, field)) return;
    const value = source[field];
    doc.set(field, value === '' || value === null ? undefined : value);
  });
};

// Every lookup is scoped to the owner, so another user's id behaves like a missing one (404).
const findOwnedOrThrow = async (id, userId) => {
  const application = await Application.findOne({ _id: id, user: userId });
  if (!application) throw ApiError.notFound('Application not found');
  return application;
};

const buildFilter = (userId, { status, search }) => {
  const filter = { user: userId };
  if (status) filter.status = status;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }];
  }
  return filter;
};

// GET /api/applications?status=&search=&sort=deadline|newest
const listApplications = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.user._id, req.query);

  let applications;
  if (req.query.sort === 'deadline') {
    // Ascending deadline, but applications without a deadline go last (Mongo puts nulls first).
    applications = await Application.aggregate([
      { $match: filter },
      { $addFields: { hasDeadline: { $cond: [{ $ifNull: ['$deadline', false] }, 1, 0] } } },
      { $sort: { hasDeadline: -1, deadline: 1, createdAt: -1 } },
      { $project: { hasDeadline: 0, __v: 0 } },
    ]);
  } else {
    applications = await Application.find(filter).sort({ createdAt: -1 });
  }

  res.json({ success: true, data: applications });
});

// GET /api/applications/stats
const getStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + UPCOMING_WINDOW_DAYS * DAY_MS);

  const [grouped, upcomingDeadlines] = await Promise.all([
    Application.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.find({ user: req.user._id, deadline: { $gte: now, $lte: windowEnd } })
      .sort({ deadline: 1 })
      .select('company role status deadline'),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  grouped.forEach(({ _id, count }) => {
    byStatus[_id] = count;
  });
  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  res.json({ success: true, data: { total, byStatus, upcomingDeadlines } });
});

// POST /api/applications
const createApplication = asyncHandler(async (req, res) => {
  const application = new Application({ user: req.user._id });
  applyEditableFields(application, req.body);
  await application.save();
  res.status(201).json({ success: true, data: application });
});

// GET /api/applications/:id
const getApplication = asyncHandler(async (req, res) => {
  const application = await findOwnedOrThrow(req.params.id, req.user._id);
  res.json({ success: true, data: application });
});

// PUT /api/applications/:id
const updateApplication = asyncHandler(async (req, res) => {
  const application = await findOwnedOrThrow(req.params.id, req.user._id);
  applyEditableFields(application, req.body);
  await application.save(); // pre-save hook records a status change, if any
  res.json({ success: true, data: application });
});

// PATCH /api/applications/:id/status
const updateStatus = asyncHandler(async (req, res) => {
  const application = await findOwnedOrThrow(req.params.id, req.user._id);
  if (application.status !== req.body.status) {
    application.status = req.body.status;
    await application.save();
  }
  res.json({ success: true, data: application });
});

// DELETE /api/applications/:id
const deleteApplication = asyncHandler(async (req, res) => {
  const application = await findOwnedOrThrow(req.params.id, req.user._id);
  await application.deleteOne();
  res.json({ success: true, data: { id: application._id } });
});

module.exports = {
  listApplications,
  getStats,
  createApplication,
  getApplication,
  updateApplication,
  updateStatus,
  deleteApplication,
};
