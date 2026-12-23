// End-to-end API tests: they start the real server and talk to it over HTTP.
// Uses TEST_MONGO_URI when set, otherwise an in-memory MongoDB.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import Blog from '../Models/Blog.js';
import Comment from '../Models/Comments.js';
import User from '../Models/User.js';
import Subscriber from '../Models/Subscriber.js';

const serverDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4100 + Math.floor(Math.random() * 800);
const API = `http://127.0.0.1:${PORT}/api`;
const ADMIN = { email: 'admin@test.local', password: 'admin-password' };
const PASSWORD = 'correct-horse-battery';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'inkai-test-'));
const uploadsDir = path.join(tmp, 'uploads');
const mailFile = path.join(tmp, 'mail.log');

let server;
let memoryDb;
let logs = '';
let ipCounter = 1;
let alice;
let mallory;
let admin;

// Every call uses its own client IP unless a test asks for a fixed one, so rate
// limits only apply where a test is about rate limits.
const call = async (method, url, { body, token, ip, form } = {}) => {
  const headers = { 'x-forwarded-for': ip ?? `10.0.${ipCounter >> 8}.${ipCounter++ & 255}` };
  if (token) headers.authorization = token;
  if (body) headers['content-type'] = 'application/json';
  const res = await fetch(`${API}${url}`, { method, headers, body: form ?? (body && JSON.stringify(body)) });
  const text = await res.text();
  let data = text;
  try { data = JSON.parse(text); } catch { /* plain text reply */ }
  return { status: res.status, data, text };
};

const register = async (name) => {
  const { data } = await call('POST', '/user/register', { body: { name, email: `${name.toLowerCase()}@test.local`, password: PASSWORD } });
  assert.equal(data.success, true, `could not register ${name}: ${data.message}`);
  return data;
};

const post = (overrides = {}) => Blog.create({
  title: 'A post', subTitle: 'Sub', description: '<p>Hello</p>', category: 'Technology', image: 'https://img.test/a.png',
  isPublished: true, author: alice.user._id, ...overrides,
});

const blogForm = (overrides = {}, file = { type: 'image/png', name: 'a.png', size: 10 }) => {
  const form = new FormData();
  form.append('blog', JSON.stringify({ title: 'T', subTitle: 'S', description: '<p>D</p>', category: 'Technology', isPublished: true, ...overrides }));
  if (file) form.append('image', new Blob([new Uint8Array(file.size)], { type: file.type }), file.name);
  return form;
};

before(async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryDb = await MongoMemoryServer.create();
    uri = memoryDb.getUri('inkai_test');
  }
  fs.mkdirSync(uploadsDir);
  server = spawn(process.execPath, ['--import', new URL('./stubs.js', import.meta.url).href, 'server.js'], {
    cwd: serverDir,
    env: {
      ...process.env, PORT: String(PORT), MONGO_URI: uri, JWT_SECRET: 'test-secret', TMPDIR: uploadsDir,
      ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password, ADMIN_ID: '665000000000000000000001', GEMINI_API_KEY: 'test',
      IMAGEKIT_PUBLIC_KEY: 'x', IMAGEKIT_PRIVATE_KEY: 'x', IMAGEKIT_URL_ENDPOINT: 'https://ik.test/x',
      EMAIL_USER: 'x', EMAIL_PASS: 'x', FRONTEND_URL: 'http://localhost:5173/', TEST_MAIL_FILE: mailFile,
    },
  });
  server.stdout.on('data', (d) => { logs += d; });
  server.stderr.on('data', (d) => { logs += d; });
  await mongoose.connect(uri);
  await Promise.all([Blog, Comment, User, Subscriber].map((m) => m.deleteMany({})));
  for (let i = 0; i < 100; i++) {
    try { await fetch(`http://127.0.0.1:${PORT}/`); break; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  alice = await register('Alice');
  mallory = await register('Mallory');
  admin = (await call('POST', '/admin/login', { body: ADMIN })).data;
  assert.ok(admin.token, `admin login failed. Server said: ${logs}`);
});

beforeEach(async () => {
  await Promise.all([Blog, Comment, Subscriber].map((m) => m.deleteMany({})));
});

after(async () => {
  server?.kill();
  await mongoose.disconnect();
  await memoryDb?.stop();
  fs.rmSync(tmp, { recursive: true, force: true });
});

// --- Admin access ---------------------------------------------------------

for (const [name, who] of [['a visitor', () => undefined], ['a normal user', () => mallory.token]]) {
  test(`${name} cannot use any admin endpoint`, async () => {
    const blog = await post();
    const comment = await Comment.create({ blog: blog._id, name: 'Bob', content: 'hi' });
    const token = who();
    const expected = token ? 403 : 401;
    for (const url of ['/admin/blogs', '/admin/comments', '/admin/dashboard']) {
      assert.equal((await call('GET', url, { token })).status, expected, url);
    }
    for (const url of ['/admin/approve-comment', '/admin/delete-comment']) {
      assert.equal((await call('POST', url, { token, body: { id: comment._id } })).status, expected, url);
    }
    assert.equal((await Comment.findById(comment._id)).isApproved, false);
  });
}

test('the admin can still read, approve and delete', async () => {
  const blog = await post();
  const comment = await Comment.create({ blog: blog._id, name: 'Bob', content: 'hi' });
  const { token } = admin;
  assert.equal((await call('GET', '/admin/blogs', { token })).data.total, 1);
  assert.equal((await call('GET', '/admin/comments', { token })).data.comments[0].blog.title, 'A post');
  assert.equal((await call('GET', '/admin/dashboard', { token })).data.dashboardData.comments, 1);
  assert.equal((await call('POST', '/admin/approve-comment', { token, body: { id: comment._id } })).status, 200);
  assert.equal((await Comment.findById(comment._id)).isApproved, true);
  assert.equal((await call('POST', '/admin/delete-comment', { token, body: { id: comment._id } })).status, 200);
  assert.equal(await Comment.countDocuments(), 0);
});

// --- Ownership ------------------------------------------------------------

test('a user cannot delete or unpublish someone else\'s post', async () => {
  const blog = await post();
  assert.equal((await call('POST', '/blog/delete', { token: mallory.token, body: { blog_id: blog._id } })).status, 403);
  assert.equal((await call('POST', '/blog/toggle-publish', { token: mallory.token, body: { blog_id: blog._id } })).status, 403);
  assert.equal((await Blog.findById(blog._id))?.isPublished, true);
});

test('the owner and the admin can unpublish and delete a post, with its comments', async () => {
  for (const token of [alice.token, admin.token]) {
    const blog = await post();
    await Comment.create({ blog: blog._id, name: 'Bob', content: 'hi' });
    assert.equal((await call('POST', '/blog/toggle-publish', { token, body: { blog_id: blog._id } })).status, 200);
    assert.equal((await Blog.findById(blog._id)).isPublished, false);
    assert.equal((await call('POST', '/blog/delete', { token, body: { blog_id: blog._id } })).status, 200);
    assert.equal(await Blog.countDocuments(), 0);
    assert.equal(await Comment.countDocuments(), 0);
  }
});

test('a normal user cannot publish a post as the admin', async () => {
  const { status } = await call('POST', '/blog/add', { token: mallory.token, form: blogForm() });
  assert.equal(status, 403);
  assert.equal(await Blog.countDocuments(), 0);
});

// --- Comments -------------------------------------------------------------

test('calling yourself "Admin" does not skip moderation or change the shown name', async () => {
  const blog = await post();
  await call('POST', '/blog/add-comment', { token: mallory.token, body: { blog: blog._id, name: 'Admin', content: 'BADWORDS' } });
  assert.equal(await Comment.countDocuments(), 0, 'a rejected comment was stored');
  await call('POST', '/blog/add-comment', { token: mallory.token, body: { blog: blog._id, name: 'Admin', content: 'nice post' } });
  assert.equal((await Comment.findOne()).name, 'Mallory');
});

test('nobody can register with the name "Admin"', async () => {
  const { data } = await call('POST', '/user/register', { body: { name: ' ADMIN ', email: 'fake@test.local', password: PASSWORD } });
  assert.notEqual(data.success, true);
});

test('moderation: safe is published, unsure waits for the admin, unsafe is rejected', async () => {
  const blog = await post();
  const add = (content, token = mallory.token) => call('POST', '/blog/add-comment', { token, body: { blog: blog._id, name: 'x', content } });
  assert.equal((await add('nice post')).data.success, true);
  assert.equal((await Comment.findOne({ content: 'nice post' })).isApproved, true);
  assert.equal((await add('UNSURE')).data.success, true);
  assert.equal((await Comment.findOne({ content: 'UNSURE' })).isApproved, false);
  assert.equal((await add('BADWORDS')).data.success, false);
  assert.equal((await add('from the admin', admin.token)).data.success, true);
  assert.equal((await Comment.findOne({ content: 'from the admin' })).name, 'Admin');
  const { data } = await call('POST', '/blog/comments', { body: { blog_id: blog._id } });
  assert.deepEqual(data.comments.map((c) => c.content).sort(), ['from the admin', 'nice post']);
});

// --- Drafts and privacy ---------------------------------------------------

test('a draft is visible only to its author and the admin', async () => {
  const draft = await post({ isPublished: false });
  const get = (token) => call('GET', `/blog/${draft._id}`, { token });
  assert.equal((await get()).status, 404);
  assert.equal((await get(mallory.token)).status, 404);
  assert.equal((await get(alice.token)).status, 200);
  assert.equal((await get(admin.token)).status, 200);
});

test('a public post shows the author\'s name but never their email', async () => {
  const blog = await post();
  const { data, text } = await call('GET', `/blog/${blog._id}`);
  assert.equal(data.blog.author.name, 'Alice');
  assert.ok(!text.includes('alice@test.local'), 'the email was in the response');
});

test('a post can be saved as a draft and its author can find it again', async () => {
  const { status, data } = await call('POST', '/user/addBlog', { token: alice.token, form: blogForm({ isPublished: false, title: 'My draft' }) });
  assert.equal(status, 201, data.message);
  const mine = await call('GET', '/user/yourblogs', { token: alice.token });
  assert.deepEqual(mine.data.blogs.map((b) => [b.title, b.isPublished]), [['My draft', false]]);
  assert.equal((await call('GET', '/blog/all')).data.total, 0);
});

test('the user dashboard counts comments and drafts', async () => {
  const blog = await post();
  await post({ isPublished: false });
  await Comment.create([{ blog: blog._id, name: 'a', content: '1' }, { blog: blog._id, name: 'b', content: '2' }]);
  const { data } = await call('GET', '/user/dashboard', { token: alice.token });
  assert.equal(data.dashboardData.blogs, 2);
  assert.equal(data.dashboardData.drafts, 1);
  assert.equal(data.dashboardData.comments, 2);
});

// --- Harmful content and uploads ------------------------------------------

test('scripts are removed from posts, normal formatting is kept', async () => {
  const description = '<h2>Title</h2><p>Hi <strong>there</strong> <a href="https://a.test">link</a></p>'
    + '<ol><li data-list="bullet">one</li></ol><img src=x onerror="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">bad</a>';
  const { data } = await call('POST', '/user/addBlog', { token: alice.token, form: blogForm({ description }) });
  assert.equal(data.success, true, data.message);
  const saved = (await Blog.findOne()).description;
  assert.doesNotMatch(saved, /<script|onerror|javascript:/i);
  for (const kept of ['<h2>Title</h2>', '<strong>there</strong>', 'https://a.test', 'data-list="bullet"']) assert.ok(saved.includes(kept), kept);
});

test('uploads need a login first, must be images, and are limited in size', async () => {
  assert.equal((await call('POST', '/blog/add', { form: blogForm() })).status, 401);
  assert.equal((await call('POST', '/user/addBlog', { token: alice.token, form: blogForm({}, { type: 'text/html', name: 'a.html', size: 10 }) })).status, 400);
  assert.equal((await call('POST', '/user/addBlog', { token: alice.token, form: blogForm({}, { type: 'image/png', name: 'a.png', size: 6 * 1024 * 1024 }) })).status, 400);
  assert.equal((await call('POST', '/user/addBlog', { token: alice.token, form: blogForm({}, null) })).status, 400);
  assert.equal((await call('POST', '/user/addBlog', { token: alice.token, form: blogForm() })).status, 201);
  assert.deepEqual(fs.readdirSync(uploadsDir), [], 'uploaded files were left on the server\'s disk');
});

// --- Listing and search ---------------------------------------------------

test('the post list is really paginated and does not send whole posts', async () => {
  const long = `<p>${'word '.repeat(2000)}</p>`;
  for (let i = 0; i < 12; i++) await post({ title: `Post ${i}`, description: long });
  await post({ title: 'Hidden', isPublished: false });
  const page1 = await call('GET', '/blog/all?page=1&limit=10');
  const page2 = await call('GET', '/blog/all?page=2&limit=10');
  assert.equal(page1.data.blogs.length, 10);
  assert.equal(page2.data.blogs.length, 2);
  assert.equal(page1.data.total, 12);
  assert.equal(new Set([...page1.data.blogs, ...page2.data.blogs].map((b) => b._id)).size, 12, 'a post was repeated or skipped');
  assert.ok(page1.text.length < 10_000, `the list was ${page1.text.length} bytes`);
});

test('search and category filters work on the server', async () => {
  await post({ title: 'Learning Kafka', category: 'Technology' });
  await post({ title: 'Saving money', category: 'Finance' });
  await post({ title: 'C++ (part 1)', category: 'Technology' });
  const titles = async (query) => (await call('GET', `/blog/all?${query}`)).data.blogs.map((b) => b.title).sort();
  assert.deepEqual(await titles('q=kafka'), ['Learning Kafka']);
  assert.deepEqual(await titles('category=Finance'), ['Saving money']);
  assert.deepEqual(await titles(`q=${encodeURIComponent('C++ (')}`), ['C++ (part 1)']);
  assert.deepEqual(await titles('q=.*'), []);
  assert.deepEqual(await titles('q=kafka&category=Finance'), []);
});

// --- Limits, logs and errors ----------------------------------------------

for (const [name, url, email] of [['user', '/user/login', 'alice@test.local'], ['admin', '/admin/login', ADMIN.email]]) {
  test(`repeated wrong ${name} passwords are blocked`, async () => {
    const codes = [];
    for (let i = 0; i < 15; i++) codes.push((await call('POST', url, { ip: '9.9.9.9', body: { email, password: 'wrong' } })).status);
    assert.equal(codes[0], 401);
    assert.equal(codes.at(-1), 429);
  });
}

test('AI writing is limited per user', async () => {
  const codes = [];
  for (let i = 0; i < 25; i++) codes.push((await call('POST', '/blog/generate', { token: mallory.token, body: { prompt: 'cats' } })).status);
  assert.equal(codes[0], 200);
  assert.equal(codes.at(-1), 429);
  assert.equal((await call('POST', '/blog/generate', { token: alice.token, body: { prompt: 'cats' } })).status, 200);
});

test('passwords and tokens never reach the logs', () => {
  assert.ok(!logs.includes(PASSWORD), 'a user password was logged');
  assert.ok(!logs.includes(ADMIN.password), 'the admin password was logged');
  assert.ok(!logs.includes(admin.token), 'the admin token was logged');
});

test('bad input gives a clear 4xx error, not a server error', async () => {
  assert.equal((await call('GET', '/blog/not-an-id')).status, 404);
  assert.equal((await call('POST', '/blog/toggle-publish', { token: alice.token, body: { blog_id: '665000000000000000000009' } })).status, 404);
  assert.equal((await call('POST', '/user/login', { body: { email: { $gt: '' }, password: 'x' } })).status, 400);
  assert.equal((await call('GET', '/blog/all?page=-1')).status, 400);
  assert.equal((await call('GET', '/user/dashboard', { token: 'rubbish' })).status, 401);
});

test('newsletter: subscribe, confirm by email link, and reject bad addresses', async () => {
  assert.equal((await call('POST', '/newsletter/subscribe', { body: { email: 'not-an-email' } })).data.success, false);
  assert.equal((await call('POST', '/newsletter/subscribe', { body: { email: 'reader@test.local' } })).data.success, true);
  const [, token] = fs.readFileSync(mailFile, 'utf8').match(/newsletter\/confirm\/([0-9a-f]+)/);
  assert.equal((await call('GET', `/newsletter/confirm/${token}`)).status, 200);
  assert.equal((await Subscriber.findOne()).isConfirmed, true);
});
