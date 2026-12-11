import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ApiError } from '../utils/ApiError.js';

const publicUploadDir = path.resolve(process.cwd(), 'uploads');
const privateDealerDir = path.resolve(process.cwd(), 'private_uploads', 'dealer-docs');

if (!fs.existsSync(publicUploadDir)) fs.mkdirSync(publicUploadDir, { recursive: true });
if (!fs.existsSync(privateDealerDir)) fs.mkdirSync(privateDealerDir, { recursive: true });

const publicStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, publicUploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const privateDealerStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'logo') {
      cb(null, publicUploadDir);
    } else {
      cb(null, privateDealerDir);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const imageFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new ApiError(400, 'Only JPEG, PNG, WebP, or SVG image uploads are allowed'), false);
};

const dealerDocFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new ApiError(400, 'Only PDF, JPEG, PNG, or WebP files are allowed for verification'), false);
};

export const upload = multer({
  storage: publicStorage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const dealerUpload = multer({
  storage: privateDealerStorage,
  fileFilter: dealerDocFilter,
  limits: { fileSize: 8 * 1024 * 1024 },
});
