import jwt from "jsonwebtoken";
import Blog from "../Models/Blog.js";
import Comment from "../Models/Comments.js";
import { HttpError } from "../Middleware/errors.js";
import { validate, schemas } from "../Middleware/validate.js";

export const adminLogin = async (req, res) => {
  const { email, password } = validate(schemas.login, req.body);
  if (email !== process.env.ADMIN_EMAIL?.toLowerCase() || password !== process.env.ADMIN_PASSWORD) {
    throw new HttpError(401, "Invalid credentials");
  }
  const token = jwt.sign({ email, role: "admin" }, process.env.JWT_SECRET, { expiresIn: "1h" });
  res.status(200).json({ success: true, message: "Admin logged in successfully", token });
};

export const getAllBlogsAdmin = async (req, res) => {
  const { page, limit } = validate(schemas.page, req.query);
  const [blogs, total] = await Promise.all([
    Blog.find({})
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("title subTitle category author createdAt isPublished")
      .lean(),
    Blog.countDocuments(),
  ]);
  res.status(200).json({ success: true, blogs, total, page, pages: Math.ceil(total / limit) });
};

export const getAllCommentsAdmin = async (req, res) => {
  const { page, limit, approved } = validate(schemas.commentList, req.query);
  const filter = approved === undefined ? {} : { isApproved: approved };
  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .populate("blog", "title")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Comment.countDocuments(filter),
  ]);
  res.status(200).json({ success: true, comments, total, page, pages: Math.ceil(total / limit) });
};

export const getDashboard = async (req, res) => {
  const [recentBlogs, blogs, comments, drafts] = await Promise.all([
    Blog.find({}).sort({ createdAt: -1 }).limit(5).select("title createdAt isPublished").lean(),
    Blog.countDocuments(),
    Comment.countDocuments(),
    Blog.countDocuments({ isPublished: false }),
  ]);
  res.status(200).json({ success: true, dashboardData: { recentBlogs, blogs, comments, drafts } });
};

export const deleteCommentById = async (req, res) => {
  const { id } = validate(schemas.id, req.body);
  if (!await Comment.findByIdAndDelete(id)) throw new HttpError(404, "Comment not found");
  res.status(200).json({ success: true, message: "Comment deleted successfully" });
};

export const approveComment = async (req, res) => {
  const { id } = validate(schemas.id, req.body);
  if (!await Comment.findByIdAndUpdate(id, { isApproved: true })) throw new HttpError(404, "Comment not found");
  res.status(200).json({ success: true, message: "Comment approved successfully" });
};
