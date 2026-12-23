import express from 'express';
import { register, login, userDashboard, addBlog, yourBlogs } from '../Controllers/userController.js';
import { generateContent } from '../Controllers/blogController.js';
import auth from '../Middleware/auth.js';
import { requireRole } from '../Middleware/role.js';
import upload from '../Middleware/multer.js';
import { aiWriteLimit, loginLimit, registerLimit } from '../Middleware/rateLimits.js';

const router = express.Router();

router.post('/register', registerLimit, register);
router.post('/login', loginLimit, login);

// Everything below this line needs a logged-in user.
router.use(auth, requireRole('user'));
router.get('/dashboard', userDashboard);
router.post('/addBlog', upload.single('image'), addBlog);
router.get('/yourblogs', yourBlogs);
router.post('/generate', aiWriteLimit, generateContent);

export default router;
