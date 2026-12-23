import sanitizeHtml from "sanitize-html";

// Keeps what the Quill editor and the AI writer produce and removes everything
// that could run code in a reader's browser.
export const cleanHtml = (html) => sanitizeHtml(html, {
  allowedTags: ["h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "strong", "b", "em", "i", "u", "s", "sub", "sup",
    "blockquote", "pre", "code", "ol", "ul", "li", "a", "img", "span", "div", "table", "thead", "tbody", "tr", "th", "td"],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "width", "height"],
    li: ["data-list"],
    "*": ["class"],
  },
  allowedClasses: { "*": ["ql-*"] },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https", "data"] }, // data: = images pasted into the editor,
  transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow" }) },
});

// Short plain text for cards in the post list.
export const excerpt = (html, length = 100) => {
  const text = sanitizeHtml(html.replace(/<\/(p|h\d|li|div|tr)>|<br\s*\/?>/gi, " "), {
    allowedTags: [], allowedAttributes: {}, textFilter: (t) => t,
  })
    .replace(/&nbsp;|\u00a0/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").trim();
  return text.length > length ? `${text.slice(0, length).trimEnd()}...` : text;
};
