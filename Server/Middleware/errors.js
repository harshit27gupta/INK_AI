import multer from "multer";

// Throw this from a controller to send a clear message to the user.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
};

// Express 5 sends errors thrown in async controllers here, so controllers do not
// need their own try/catch. Unexpected errors are logged but never shown to users.
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof multer.MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE" ? "The image must be smaller than 5 MB" : "The upload was not valid";
    return res.status(400).json({ success: false, message });
  }
  const status = err.status ?? 500;
  if (status >= 500) {
    console.error(`${req.method} ${req.path} failed:`, err);
    return res.status(status).json({ success: false, message: "Something went wrong. Please try again." });
  }
  res.status(status).json({ success: false, message: err.message });
};
