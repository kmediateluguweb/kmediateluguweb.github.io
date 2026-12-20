const SUPABASE_URL = "https://mewyojxgsuceppsauesh.supabase.co";
const SUPABASE_KEY = "sb_publishable_-ee5Pt9U0ZvZuUkipLcq-Q_KBXKsEDa";

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}

function jsonError(message, status = 404) {
  return new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function onRequest(context) {
  const slug = context.params.slug || "";
  const match = String(slug).match(/^news-([a-f0-9]{8})$/i);
  if (!match) return jsonError("వార్త అందుబాటులో లేదు.");

  const shortId = match[1].toLowerCase();
  const lower = shortId + "-0000-0000-0000-000000000000";
  const upper = shortId + "-ffff-ffff-ffff-ffffffffffff";
  const query = new URLSearchParams({
    select: "id,title,summary,content,featured_image,published_at,status",
    status: "eq.published",
    id: "gte." + lower,
    order: "published_at.desc",
    limit: "5"
  });
  query.append("id", "lt." + upper);

  let article;
  try {
    const response = await fetch(SUPABASE_URL + "/rest/v1/news_articles?" + query.toString(), {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: "Bearer " + SUPABASE_KEY
      }
    });
    if (!response.ok) return jsonError("వార్తను లోడ్ చేయలేకపోయాం.", 502);
    const rows = await response.json();
    article = Array.isArray(rows)
      ? rows.find(row => String(row.id).replace(/[^a-f0-9]/gi, "").slice(0, 8).toLowerCase() === shortId)
      : null;
  } catch (error) {
    return jsonError("వార్తను లోడ్ చేయలేకపోయాం.", 502);
  }

  if (!article) return jsonError("వార్త అందుబాటులో లేదు.");

  const title = String(article.title || "K Media Telugu తాజా వార్తలు");
  const description = String(article.summary || article.content || "K Media Telugu తాజా తెలుగు వార్తలు").replace(/\s+/g, " ").slice(0, 280);
  const image = String(article.featured_image || "https://kmediatelugu.com/K%20Media%20Logo.jpg");
  const canonical = "https://kmediatelugu.com/articles/" + slug + "/";
  const destination = "https://kmediatelugu.com/article.html?id=" + encodeURIComponent(article.id);

  const userAgent = context.request.headers.get("user-agent") || "";
  const isPreviewBot = /WhatsApp|facebookexternalhit|Facebot|Twitterbot|TelegramBot|LinkedInBot|Slackbot|Discordbot|Googlebot|bingbot/i.test(userAgent);
  if (!isPreviewBot) return Response.redirect(destination, 302);

  const html = `<!doctype html>
<html lang="te">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | K Media Telugu</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:site_name" content="K Media Telugu">
<meta property="og:type" content="article">
<meta property="og:locale" content="te_IN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:secure_url" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
</head>
<body><p><a href="${esc(destination)}">${esc(title)}</a></p></body>
</html>`;

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60, s-maxage=300",
      "x-content-type-options": "nosniff",
      "vary": "User-Agent"
    }
  });
}