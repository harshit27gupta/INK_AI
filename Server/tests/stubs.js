// Loaded before the server in tests (node --import) so that no test ever calls
// Gemini, ImageKit or a real mail server.
import fs from 'node:fs';
import ImageKit from 'imagekit';
import nodemailer from 'nodemailer';

ImageKit.prototype.upload = async ({ fileName }) => ({ filePath: `/blogs/${fileName}` });

nodemailer.createTransport = () => ({
  sendMail: async (mail) => {
    if (process.env.TEST_MAIL_FILE) fs.appendFileSync(process.env.TEST_MAIL_FILE, `${JSON.stringify(mail)}\n`);
  },
});

const realFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (!String(url?.url ?? url).includes('generativelanguage.googleapis.com')) return realFetch(url, options);
  const prompt = String(options?.body ?? '');
  let text = '# Generated post\n\nHello.';
  if (/moderat/i.test(prompt)) {
    if (prompt.includes('BADWORDS')) text = 'disapprove';
    else if (prompt.includes('UNSURE')) text = 'cannot say';
    else text = 'Approve.\n';
  }
  return new Response(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text }] } }] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
};
