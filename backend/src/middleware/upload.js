import multer from 'multer';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

const memoryStorage = multer.memoryStorage();

export const upload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES
  },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith('image/')) {
      return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'logo'));
    }
    cb(null, true);
  }
});
