const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const MAX_BYTES = env.maxUploadMb * 1024 * 1024;

const uploadPdfMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.mimetype !== 'application/pdf' || ext !== '.pdf') {
      return cb(ApiError.badRequest('Only PDF files (.pdf) are allowed'));
    }
    return cb(null, true);
  },
});

function hasPdfMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

async function validateAndSavePdf(file) {
  if (!file || !file.buffer) {
    throw ApiError.badRequest('No PDF file uploaded');
  }

  if (!hasPdfMagicBytes(file.buffer)) {
    throw ApiError.badRequest('Invalid PDF file content (failed PDF signature check)');
  }

  await fs.mkdir(env.uploadDir, { recursive: true });
  const storedName = `${crypto.randomUUID()}.pdf`;
  const fullPath = path.join(env.uploadDir, storedName);
  await fs.writeFile(fullPath, file.buffer);

  return {
    originalName: path.basename(file.originalname || 'resume.pdf').slice(0, 255),
    storedName,
    mimeType: 'application/pdf',
    size: file.size || file.buffer.length,
    fullPath,
  };
}

async function deleteStoredPdf(storedName) {
  if (!storedName) return;
  const safeName = path.basename(storedName);
  const fullPath = path.join(env.uploadDir, safeName);
  try {
    await fs.unlink(fullPath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

function getStoredPdfPath(storedName) {
  return path.join(env.uploadDir, path.basename(storedName));
}

module.exports = {
  uploadPdfMiddleware,
  hasPdfMagicBytes,
  validateAndSavePdf,
  deleteStoredPdf,
  getStoredPdfPath,
};
