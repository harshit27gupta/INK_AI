import multer from "multer";
import { HttpError } from "./errors.js";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

// Images go straight to ImageKit, so they stay in memory and never touch the disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    if (IMAGE_TYPES.includes(file.mimetype)) return done(null, true);
    done(new HttpError(400, "The thumbnail must be a JPG, PNG, WebP, GIF or AVIF image"));
  },
});

export default upload;
