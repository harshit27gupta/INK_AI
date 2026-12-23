InkAI:

AI-powered Blogging Platform
Overview
InkAI is a next-generation, AI-powered blogging platform designed to make content creation, 
sharing, and discovery smarter and more accessible for everyone. Whether you're a writer, reader, or community builder, InkAI provides a seamless, modern experience for all.
Successfully deployed backend on render,frontend on vercel and kept my backend alive using UptimeRobot

UptimeRobot website: https://uptimerobot.com/

My Website: https://ink-ai-1.vercel.app/

Features:

AI-Powered Blog Generation: Instantly generate professional blog content using advanced AI models.
AI Moderation: All comments are checked by AI before being published. If the AI is unsure or unavailable, the comment waits for the admin.
Role-Based Dashboards: Separate admin and user dashboards for tailored experiences.
Infinite Scroll & Pagination: The server sends 12 posts at a time, with a short excerpt instead of the whole post.
Search & Categories: Search titles, subtitles and categories on the server.
Newsletter Subscription: Stay updated with the latest posts and news.
Performance Optimizations: React Query caching, MongoDB indexing, and code splitting for a fast, smooth experience.
Modern UI/UX: Beautiful, responsive design with dark mode, skeleton loaders, and accessibility best practices.
Secure Authentication: Hashed passwords, expiring sessions and limits on login attempts.
Admin Controls: Publish, unpublish or delete any blog, and approve comments the AI is unsure about.
Drafts: Save a post as a private draft and publish it later.


Tech Stack
Frontend: React, Vite, Tailwind CSS
State Management: React Context, React Query
Backend: Node.js, Express, MongoDB 
AI Integration: Blog content generation and comment moderation

Desktop-Only Notice
> Note:
> InkAI is currently optimized for desktop view only. Please avoid opening it on your phone, as the UI may break on smaller screens.

Getting Started
Clone the repository: 
   Navigate to client and server 

Install dependencies:

with npm install

Copy Server/.env.example to Server/.env and client/.env.example to client/.env, and fill in the values.
The server needs Node.js 22.12 or newer (22 or 24).

Run the development server (npm run server in Server, npm run dev in client):

client runs in port 5173
and server in 3000

Open in your browser:   http://localhost:5173

Tests

cd Server
npm test

The tests start the real server with an in-memory MongoDB. They never call Gemini, ImageKit or a mail server.
To use your own test database instead: TEST_MONGO_URI=mongodb://localhost:27017/inkai_test npm test
Never point this at real data: the tests delete everything in it.

Feedback

I’d love to hear your thoughts and feedback! If you have suggestions or spot any issues, please open an issue or submit a pull request—your input will help make InkAI even better.
