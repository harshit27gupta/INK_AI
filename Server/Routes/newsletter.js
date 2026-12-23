import express from 'express';
import crypto from 'crypto';
import Subscriber from '../Models/Subscriber.js';
import sendMail from '../Configs/sendMail.js';
import { validate, schemas } from '../Middleware/validate.js';
import { newsletterLimit } from '../Middleware/rateLimits.js';

const router = express.Router();

// Subscribe endpoint
router.post('/subscribe', newsletterLimit, async (req, res) => {
  const { email } = validate(schemas.subscribe, req.body);
  let subscriber = await Subscriber.findOne({ email });
  if (subscriber?.isConfirmed) return res.json({ success: false, message: 'Already subscribed.' });

  const confirmToken = crypto.randomBytes(32).toString('hex');
  subscriber ??= new Subscriber({ email });
  subscriber.confirmToken = confirmToken;
  await subscriber.save();

  // Send confirmation email
  const confirmUrl = `${process.env.FRONTEND_URL.replace(/\/$/, '')}/newsletter/confirm/${confirmToken}`;
  await sendMail(email, 'Confirm your subscription', `Click to confirm: ${confirmUrl}`);
  res.json({ success: true, message: 'Confirmation email sent. Please check your inbox. If you cannot find it, check your spam folder.' });
});

// Confirm endpoint
router.get('/confirm/:token', async (req, res) => {
  const subscriber = await Subscriber.findOne({ confirmToken: req.params.token });
  if (!subscriber) return res.send('Invalid or expired confirmation link.');

  subscriber.isConfirmed = true;
  subscriber.confirmToken = undefined;
  await subscriber.save();
  res.send('Subscription confirmed! You will now receive updates.');
});

export default router;
