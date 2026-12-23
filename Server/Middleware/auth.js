import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const readUser = (req) => {
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  if (!token) return null;
  const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  const role = decoded.role ?? "user";
  if (role !== "admin" && !mongoose.isValidObjectId(decoded.id)) throw new Error("Token has no user");
  return { id: decoded.id, email: decoded.email, role };
};

// The request must come from a logged-in user or the admin.
const auth = (req, res, next) => {
  try {
    req.user = readUser(req);
  } catch {
    return res.status(401).json({ success: false, message: "Invalid token" });
  }
  if (!req.user) return res.status(401).json({ success: false, message: "Unauthorized" });
  next();
};

// Public pages that show more to some users: a missing or old token is a visitor.
export const optionalAuth = (req, res, next) => {
  try {
    req.user = readUser(req);
  } catch {
    req.user = null;
  }
  next();
};

export default auth;
