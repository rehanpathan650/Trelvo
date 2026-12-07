import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import env, { SERVER_ROOT } from '../config/env.js';
import logger from '../lib/logger.js';

// Uploaded files are private. Nothing serves them statically; the only way
// back out is the authenticated /api/files route, which checks ownership.
// Two drivers share one tiny interface: save / remove / stream / exists.

const KEY_PATTERN = /^[a-f0-9]{32}\.(jpg|png|webp|pdf)$/;

function assertKey(key) {
  // Keys are always generated here, but be paranoid anyway.
  if (!KEY_PATTERN.test(key)) throw new Error(`Refusing to touch suspicious file key: ${key}`);
  return key;
}

const newKey = (ext) => `${crypto.randomBytes(16).toString('hex')}.${ext}`;

function localDriver() {
  const root = path.resolve(SERVER_ROOT, env.UPLOAD_DIR);
  const full = (key) => path.join(root, assertKey(key));
  return {
    name: 'local',
    async init() {
      await fs.mkdir(root, { recursive: true });
    },
    async save(buffer, ext) {
      const key = newKey(ext);
      await fs.writeFile(full(key), buffer, { flag: 'wx', mode: 0o640 });
      return key;
    },
    async remove(key) {
      try {
        await fs.unlink(full(key));
      } catch (err) {
        if (err.code !== 'ENOENT') throw err;
      }
    },
    async stream(key) {
      return createReadStream(full(key));
    },
    async exists(key) {
      try {
        await fs.access(full(key));
        return true;
      } catch {
        return false;
      }
    },
  };
}

async function s3Driver() {
  // Imported lazily so the AWS SDK is only needed when it's actually used:
  // npm install @aws-sdk/client-s3
  const { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand, HeadObjectCommand } =
    await import('@aws-sdk/client-s3');
  const client = new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: Boolean(env.S3_ENDPOINT),
  });
  const Bucket = env.S3_BUCKET;
  return {
    name: 's3',
    async init() {},
    async save(buffer, ext, mime) {
      const key = newKey(ext);
      await client.send(
        new PutObjectCommand({ Bucket, Key: key, Body: buffer, ContentType: mime, ServerSideEncryption: 'AES256' }),
      );
      return key;
    },
    async remove(key) {
      await client.send(new DeleteObjectCommand({ Bucket, Key: assertKey(key) }));
    },
    async stream(key) {
      const out = await client.send(new GetObjectCommand({ Bucket, Key: assertKey(key) }));
      return out.Body;
    },
    async exists(key) {
      try {
        await client.send(new HeadObjectCommand({ Bucket, Key: assertKey(key) }));
        return true;
      } catch {
        return false;
      }
    },
  };
}

// Files live inside MongoDB (GridFS, 255 KB chunks). Made for free hosts like
// Render, whose disk is wiped on every restart: uploads survive with no extra
// account or bucket. Uploads are capped at a few MB, so this is fine here.
function gridfsDriver() {
  let bucket = null;
  const get = () => {
    if (!mongoose.connection.db) throw new Error('MongoDB is not connected yet');
    bucket ??= new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' });
    return bucket;
  };
  const findOne = async (key) => (await get().find({ filename: assertKey(key) }).limit(1).toArray())[0];
  return {
    name: 'gridfs',
    async init() {},
    async save(buffer, ext, mime) {
      const key = newKey(ext);
      await new Promise((resolve, reject) => {
        const up = get().openUploadStream(key, { metadata: { contentType: mime } });
        up.once('finish', resolve).once('error', reject).end(buffer);
      });
      return key;
    },
    async remove(key) {
      const file = await findOne(key);
      if (file) await get().delete(file._id);
    },
    async stream(key) {
      return get().openDownloadStreamByName(assertKey(key));
    },
    async exists(key) {
      return Boolean(await findOne(key));
    },
  };
}

let driver = null;

const pick = async () => {
  if (env.STORAGE_DRIVER === 's3') return s3Driver();
  if (env.STORAGE_DRIVER === 'gridfs') return gridfsDriver();
  return localDriver();
};

export async function initStorage() {
  driver = await pick();
  await driver.init();
  logger.info(`File storage: ${driver.name}`);
}

const ready = () => {
  driver ??= env.STORAGE_DRIVER === 'gridfs' ? gridfsDriver() : localDriver();
  return driver;
};

export const saveBuffer = (buffer, ext, mime) => ready().save(buffer, ext, mime);
export const openReadStream = (key) => ready().stream(key);
export const fileExists = (key) => ready().exists(key);

export async function removeFile(key) {
  if (!key) return;
  try {
    await ready().remove(key);
  } catch (err) {
    logger.warn(`Could not delete ${key}`, { err });
  }
}
