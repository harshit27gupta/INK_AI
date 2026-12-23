import multer from "multer";

// Throw this from a controller to send a clear message to the user.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const UPLOAD_ERRORS = {
  LIMIT_FILE_SIZE: "The thumbnail must be smaller than 5 MB",
  LIMIT_FIELD_VALUE: "This post is too large. Pictures pasted into the text must be under about 700 KB in total.",
};

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
};

// Express 5 sends errors thrown in async controllers here, so controllers do not
// need their own try/catch. Unexpected errors are logged but never shown to users.
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, message: UPLOAD_ERRORS[err.code] ?? "The upload was not valid" });
  }
  // Only our own errors and Express's request errors (err.expose) are meant for users.
  // Gemini and ImageKit errors also have a status, but a 401 from them must not
  // reach the site: it would log the user out.
  if (err instanceof HttpError || (err.expose && err.status < 500)) {
    return res.status(err.status).json({ success: false, message: err.message });
  }
  console.error(`${req.method} ${req.path} failed:`, err);
  res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
};
