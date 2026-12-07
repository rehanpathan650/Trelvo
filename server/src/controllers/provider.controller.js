import Provider from '../models/Provider.js';
import User from '../models/User.js';
import ApiError from '../lib/ApiError.js';
import { asyncHandler } from '../lib/helpers.js';
import { saveBuffer, removeFile } from '../services/storage.service.js';
import { mail } from '../services/email.service.js';
import { STATUS, MAX_DOCUMENTS } from '../config/constants.js';

async function loadOwnProfile(userId) {
  const provider = await Provider.findOne({ user: userId });
  if (!provider) throw ApiError.notFound("We couldn't find your provider profile");
  return provider;
}

function assertEditable(provider) {
  if (!provider.isEditable) {
    throw ApiError.conflict('Your profile is already approved. Contact support if something needs to change.');
  }
}

const present = (provider) => ({
  success: true,
  provider,
  completion: provider.completion(),
});

export const getMyProfile = asyncHandler(async (req, res) => {
  const provider = await loadOwnProfile(req.user._id);
  res.json(present(provider));
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const provider = await loadOwnProfile(req.user._id);
  assertEditable(provider);

  const { location, hourlyRate, ...rest } = req.body;

  provider.set(rest);
  if (location) {
    for (const [key, value] of Object.entries(location)) provider.set(`location.${key}`, value);
  }
  if (hourlyRate !== undefined) provider.hourlyRate = hourlyRate ?? undefined;

  await provider.save();

  if (rest.fullName && rest.fullName !== req.user.name) {
    await User.updateOne({ _id: req.user._id }, { name: rest.fullName });
  }

  res.json(present(provider));
});

export const uploadPhoto = asyncHandler(async (req, res) => {
  const provider = await loadOwnProfile(req.user._id);
  assertEditable(provider);

  const { buffer, detected, safeName, size } = req.file;
  const storedName = await saveBuffer(buffer, detected.ext, detected.mime);
  const previous = provider.photo?.storedName;

  provider.photo = { storedName, originalName: safeName, mimeType: detected.mime, size };
  try {
    await provider.save();
  } catch (err) {
    await removeFile(storedName);
    throw err;
  }
  await removeFile(previous);

  res.status(201).json(present(provider));
});

export const uploadDocument = asyncHandler(async (req, res) => {
  const provider = await loadOwnProfile(req.user._id);
  assertEditable(provider);

  if (provider.documents.length >= MAX_DOCUMENTS) {
    throw ApiError.badRequest(`You can upload up to ${MAX_DOCUMENTS} documents. Remove one first.`);
  }

  const { kind } = req.body;
  const { buffer, detected, safeName, size } = req.file;
  const storedName = await saveBuffer(buffer, detected.ext, detected.mime);

  // Only one ID proof and one address proof at a time; uploading again replaces it.
  const replaced = ['id_proof', 'address_proof'].includes(kind)
    ? provider.documents.filter((d) => d.kind === kind)
    : [];
  for (const d of replaced) provider.documents.pull(d._id);

  provider.documents.push({ kind, storedName, originalName: safeName, mimeType: detected.mime, size });

  try {
    await provider.save();
  } catch (err) {
    await removeFile(storedName);
    throw err;
  }
  await Promise.all(replaced.map((d) => removeFile(d.storedName)));

  res.status(201).json(present(provider));
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const provider = await loadOwnProfile(req.user._id);
  assertEditable(provider);

  const doc = provider.documents.id(req.params.docId);
  if (!doc) throw ApiError.notFound('Document not found');

  const { storedName } = doc;
  provider.documents.pull(doc._id);
  await provider.save();
  await removeFile(storedName);

  res.json(present(provider));
});

export const submitApplication = asyncHandler(async (req, res) => {
  const provider = await loadOwnProfile(req.user._id);

  if (provider.status === STATUS.PENDING) throw ApiError.conflict('Your application is already under review');
  if (provider.status === STATUS.APPROVED) throw ApiError.conflict('You are already approved');
  if (!req.user.emailVerifiedAt) {
    throw ApiError.forbidden(
      'Confirm your email address before submitting. Check your inbox for the link.',
      'email_unverified',
    );
  }

  const completion = provider.completion();
  if (!completion.ready) {
    throw ApiError.badRequest(
      'Your profile is not complete yet',
      completion.missing.map((m) => ({ field: m.key, message: `${m.label} is missing` })),
    );
  }

  const resubmission = provider.status === STATUS.REJECTED;
  provider.status = STATUS.PENDING;
  provider.submittedAt = new Date();
  provider.rejectionReason = undefined;
  provider.history.push({
    status: STATUS.PENDING,
    note: resubmission ? 'Resubmitted for review' : 'Submitted for review',
    by: req.user._id,
  });
  await provider.save();

  mail.applicationSubmitted(provider);

  res.json(present(provider));
});
