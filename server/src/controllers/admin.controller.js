import Provider from '../models/Provider.js';
import ApiError from '../lib/ApiError.js';
import { asyncHandler, escapeRegex, paginate } from '../lib/helpers.js';
import { mail } from '../services/email.service.js';
import { audit } from '../services/audit.service.js';
import AuditLog from '../models/AuditLog.js';
import ContactMessage from '../models/ContactMessage.js';
import env from '../config/env.js';
import { STATUS } from '../config/constants.js';

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name: { fullName: 1 },
  submitted: { submittedAt: -1, createdAt: -1 },
};

// Fields the list view actually renders. Keeps the payload small.
const LIST_PROJECTION =
  'fullName email phone headline categories skills experienceYears location.city location.state status submittedAt reviewedAt createdAt photo';

export const listProviders = asyncHandler(async (req, res) => {
  const { page, limit, search, status, category, city, sort } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (category) filter.categories = category;
  if (city) filter['location.city'] = new RegExp(`^${escapeRegex(city)}`, 'i');
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ fullName: rx }, { email: rx }, { phone: rx }, { skills: rx }, { 'location.city': rx }];
  }

  const [items, total] = await Promise.all([
    Provider.find(filter)
      .select(LIST_PROJECTION)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Provider.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getProvider = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id)
    .populate('reviewedBy', 'name email')
    .populate('history.by', 'name role');
  if (!provider) throw ApiError.notFound('Provider not found');

  audit(req, 'application.viewed', { target: provider._id, targetType: 'provider', summary: provider.fullName });
  res.json({ success: true, provider, completion: provider.completion() });
});

export const reviewProvider = asyncHandler(async (req, res) => {
  statsCache = null;
  const { status, remarks } = req.body;

  const provider = await Provider.findById(req.params.id);
  if (!provider) throw ApiError.notFound('Provider not found');

  if (provider.status !== STATUS.PENDING) {
    throw ApiError.conflict(`Only pending applications can be reviewed. This one is "${provider.status}".`);
  }

  provider.status = status;
  provider.reviewedAt = new Date();
  provider.reviewedBy = req.user._id;
  provider.rejectionReason = status === STATUS.REJECTED ? remarks : undefined;
  provider.history.push({
    status,
    note: remarks || (status === STATUS.APPROVED ? 'Approved' : undefined),
    by: req.user._id,
  });
  await provider.save();

  if (status === STATUS.APPROVED) mail.applicationApproved(provider);
  else mail.applicationRejected(provider, remarks);

  audit(req, status === STATUS.APPROVED ? 'application.approved' : 'application.rejected', {
    target: provider._id,
    targetType: 'provider',
    summary: status === STATUS.APPROVED ? provider.fullName : `${provider.fullName}: ${remarks}`.slice(0, 300),
  });

  await provider.populate([
    { path: 'reviewedBy', select: 'name email' },
    { path: 'history.by', select: 'name role' },
  ]);

  res.json({ success: true, provider, completion: provider.completion() });
});

// The dashboard aggregates scan the whole collection. A few seconds of
// staleness is fine, so each process reuses the result briefly; reviews
// clear it so an admin's own action shows up at once.
const STATS_TTL_MS = 15_000;
let statsCache = null;

export const getStats = asyncHandler(async (_req, res) => {
  if (statsCache && !env.isTest && Date.now() - statsCache.at < STATS_TTL_MS) {
    return res.json(statsCache.body);
  }
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 13);

  const [byStatus, byCategory, submissions, reviewTime, recentPending] = await Promise.all([
    Provider.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),

    Provider.aggregate([
      { $unwind: '$categories' },
      { $group: { _id: '$categories', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),

    Provider.aggregate([
      { $match: { submittedAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),

    Provider.aggregate([
      { $match: { reviewedAt: { $ne: null }, submittedAt: { $ne: null } } },
      { $project: { hours: { $divide: [{ $subtract: ['$reviewedAt', '$submittedAt'] }, 3_600_000] } } },
      { $group: { _id: null, avg: { $avg: '$hours' } } },
    ]),

    Provider.find({ status: STATUS.PENDING })
      .select('fullName email categories location.city submittedAt photo')
      .sort({ submittedAt: 1 })
      .limit(5),
  ]);

  const counts = Object.fromEntries(Object.values(STATUS).map((s) => [s, 0]));
  for (const row of byStatus) counts[row._id] = row.count;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const reviewed = counts.approved + counts.rejected;

  // Fill gaps so the chart always has 14 bars.
  const perDay = new Map(submissions.map((s) => [s._id, s.count]));
  const timeline = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    return { date: key, count: perDay.get(key) ?? 0 };
  });

  const body = {
    success: true,
    stats: {
      total,
      byStatus: counts,
      approvalRate: reviewed ? Math.round((counts.approved / reviewed) * 100) : 0,
      avgReviewHours: reviewTime[0] ? Math.round(reviewTime[0].avg * 10) / 10 : null,
      byCategory: byCategory.map((c) => ({ category: c._id, count: c.count })),
      timeline,
      recentPending,
    },
  };
  statsCache = { at: Date.now(), body };
  res.json(body);
});

export const listActivity = asyncHandler(async (req, res) => {
  const { page, limit, action } = req.query;
  const filter = action ? { action } : {};
  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ at: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean({ virtuals: false }),
    AuditLog.countDocuments(filter),
  ]);
  res.json({
    success: true,
    items: items.map(({ _id, __v, ...rest }) => ({ id: _id.toString(), ...rest })),
    pagination: paginate(page, limit, total),
  });
});

export const listMessages = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const [items, total] = await Promise.all([
    ContactMessage.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ContactMessage.countDocuments(),
  ]);
  res.json({ success: true, items, pagination: paginate(page, limit, total) });
});
