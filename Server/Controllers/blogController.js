import mongoose from "mongoose";
import Blog from "../Models/Blog.js";
import Comment from "../Models/Comments.js";
import User from "../Models/User.js";
import { HttpError } from "../Middleware/errors.js";
import { validate, schemas } from "../Middleware/validate.js";
import { createBlog, findEditableBlog, listBlogs } from "../Services/blogs.js";
import { moderateComment, writeBlog } from "../Services/ai.js";

export const addBlog = async (req, res) => {
  await createBlog(req, process.env.ADMIN_ID);
  res.status(201).json({ success: true, message: "Blog added successfully" });
};

export const getBlogs = async (req, res) => {
  const { q, category, page, limit } = validate(schemas.blogList, req.query);
  const filter = { isPublished: true };
  if (category !== "All") filter.category = category;
  if (q) {
    const text = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ title: text }, { subTitle: text }, { category: text }];
  }
  res.status(200).json({ success: true, ...await listBlogs(filter, { page, limit }) });
};

export const getBlogById = async (req, res) => {
  const { blog_id } = req.params;
  const blog = mongoose.isValidObjectId(blog_id) && await Blog.findById(blog_id).populate("author", "name").lean();
  const canSeeDraft = req.user?.role === "admin" || (req.user && String(blog?.author?._id) === req.user.id);
  if (!blog || (!blog.isPublished && !canSeeDraft)) throw new HttpError(404, "Blog not found");
  res.status(200).json({ success: true, blog });
};

export const deleteBlogById = async (req, res) => {
  const { blog_id } = validate(schemas.blogId, req.body);
  const blog = await findEditableBlog(blog_id, req.user);
  await Comment.deleteMany({ blog: blog._id });
  await blog.deleteOne();
  res.status(200).json({ success: true, message: "Blog deleted successfully" });
};

export const togglePublish = async (req, res) => {
  const { blog_id } = validate(schemas.blogId, req.body);
  const blog = await findEditableBlog(blog_id, req.user);
  blog.isPublished = !blog.isPublished;
  await blog.save();
  res.status(200).json({ success: true, message: "Blog status updated successfully" });
};

export const addComment = async (req, res) => {
  const { blog, content } = validate(schemas.comment, req.body);
  if (!await Blog.exists({ _id: blog, isPublished: true })) throw new HttpError(404, "Blog not found");

  // The name and the right to skip moderation come from the login, never from the form.
  if (req.user.role === "admin") {
    await Comment.create({ blog, name: "Admin", content, isApproved: true });
    return res.status(200).json({ success: true, message: "Comment added and published successfully." });
  }
  const user = await User.findById(req.user.id).select("name").lean();
  if (!user) throw new HttpError(401, "Please login again.");

  const decision = await moderateComment(content);
  if (decision === "disapprove") throw new HttpError(422, "Your comment was rejected for violating our guidelines.");
  const isApproved = decision === "approve";
  await Comment.create({ blog, name: user.name, content, isApproved });
  res.status(200).json({
    success: true,
    message: isApproved ? "Comment added and published successfully." : "Your comment was sent for admin approval.",
  });
};

export const getBlogComments = async (req, res) => {
  const { blog_id } = validate(schemas.blogId, req.body);
  const comments = await Comment.find({ blog: blog_id, isApproved: true }).sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, comments, total: comments.length });
};

export const generateContent = async (req, res) => {
  const { prompt } = validate(schemas.prompt, req.body);
  res.status(200).json({ success: true, content: await writeBlog(prompt) });
};
