import DOMPurify from 'dompurify';

// The server already cleans new posts. This also protects readers from posts that
// were saved before that check existed.
export const cleanHtml = (html) => DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'form'], FORBID_ATTR: ['style'] });
