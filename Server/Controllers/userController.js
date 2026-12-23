import User from '../Models/User.js';
import Blog from '../Models/Blog.js';
import Comment from '../Models/Comments.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { HttpError } from '../Middleware/errors.js';
import { validate, schemas } from '../Middleware/validate.js';
import { createBlog, listBlogs } from '../Services/blogs.js';

const session = (user) => ({
  token: jwt.sign({ id: user._id, email: user.email, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1d' }),
  user: { _id: user._id, name: user.name, email: user.email },
});

export const register = async (req, res) => {
  const { name, email, password } = validate(schemas.register, req.body);
  // Comments show this name, so it must not look like the site's admin.
  if (name.toLowerCase() === 'admin') throw new HttpError(400, 'Please choose a different name');
  if (await User.exists({ email })) throw new HttpError(409, 'Email already registered');
  let user;
  try {
    user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  } catch (error) {
    // A double click sends the form twice, and both can pass the check above.
    if (error.code === 11000) throw new HttpError(409, 'Email already registered');
    throw error;
  }
  res.status(201).json({ success: true, message: 'User registered successfully', ...session(user) });
};

export const login = async (req, res) => {
  const { email, password } = validate(schemas.login, req.body);
  const user = await User.findOne({ email });
  if (!user || !await bcrypt.compare(password, user.password)) throw new HttpError(401, 'Invalid credentials');
  res.status(200).json({ success: true, message: 'Login successful', ...session(user) });
};

export const userDashboard = async (req, res) => {
  const blogs = await Blog.find({ author: req.user.id })
    .sort({ createdAt: -1 })
    .select('title createdAt isPublished')
    .lean();
  const dashboardData = {
    blogs: blogs.length,
    comments: await Comment.countDocuments({ blog: { $in: blogs.map((blog) => blog._id) } }),
    drafts: blogs.filter((blog) => !blog.isPublished).length,
    recentBlogs: blogs.slice(0, 5),
  };
  res.status(200).json({ success: true, dashboardData });
};

export const addBlog = async (req, res) => {
  const blog = await createBlog(req, req.user.id);
  res.status(201).json({ success: true, message: 'Blog added successfully', blog });
};

// The author's own posts, drafts included.
export const yourBlogs = async (req, res) => {
  const { page, limit } = validate(schemas.page, req.query);
  res.status(200).json({ success: true, ...await listBlogs({ author: req.user.id }, { page, limit }) });
};
