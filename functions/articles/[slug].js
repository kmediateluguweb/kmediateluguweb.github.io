const SUPABASE_URL = "https://mewyojxgsuceppsauesh.supabase.co";
const SUPABASE_KEY = "sb_publishable_-ee5Pt9U0ZvZuUkipLcq-Q_KBXKsEDa";
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function bodyHtml(v){
 return String(v??"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>{
  const h=x.match(/^#{1,3}\s+(.+)$/);
  return h?"<h2>"+esc(h[1])+"</h2>":"<p>"+esc(x).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>")+"</p>";
 }).join("");
}
function render(article,canonical,origin){
 const title=String(article.title||"K Media Telugu తాజా వార్తలు");
 const desc=String(article.summary||article.content||title).replace(/\s+/g," ").slice(0,280);
 const image=String(article.featured_image||"https://kmediatelugu.com/K%20Media%20Logo.jpg");
 const shareImage=article.id?origin+"/og-image?id="+encodeURIComponent(String(article.id)):image;
 const imageType=/\\.jpe?g(?:\\?|$)/i.test(image)?"image/jpeg":/\\.webp(?:\\?|$)/i.test(image)?"image/webp":"image/png";
 const date=article.published_at?new Date(article.published_at).toLocaleString("te-IN",{timeZone:"Asia/Kolkata"}):"";
 const html=`<!doctype html><html lang="te"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | K Media Telugu</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${esc(canonical)}"><meta property="og:site_name" content="K Media Telugu"><meta property="og:type" content="article"><meta property="og:locale" content="te_IN"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(shareImage)}"><meta property="og:image:secure_url" content="${esc(shareImage)}"><meta property="og:image:type" content="${esc(imageType)}"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(shareImage)}">
<style>body{margin:0;background:#fff8fc;color:#292333;font-family:Arial,'Noto Sans Telugu',sans-serif}.top{padding:16px max(18px,calc((100% - 760px)/2));background:white;border-bottom:1px solid #eee}.logo{font-weight:900;color:#21172b;text-decoration:none}.logo span{color:#ed174c}main{max-width:760px;margin:24px auto;padding:0 14px}.card{background:#fff;padding:22px;border:1px solid #f0e1eb;border-radius:12px}h1{font-size:clamp(22px,4vw,32px);line-height:1.4;margin:8px 0 12px}img{display:block;width:100%;height:auto;max-height:480px;object-fit:cover;border-radius:8px;margin:12px 0}.meta{color:#777;font-size:13px;border-bottom:1px solid #eee;padding-bottom:12px}.summary{font-size:17px;line-height:1.7}.content{font-size:16px;line-height:1.8}.content p{margin:0 0 12px}.content h2{font-size:19px;margin:18px 0 8px}footer{text-align:center;color:#888;padding:24px;font-size:12px}</style></head><body><header class="top"><a class="logo" href="/">K MEDIA <span>TELUGU</span></a></header><main><article class="card"><h1>${esc(title)}</h1><div class="meta">${esc(date)} · K Media Telugu</div><img src="${esc(image)}" alt="${esc(title)}"><p class="summary">${esc(article.summary||"")}</p><div class="content">${bodyHtml(article.content)}</div><p><a href="/">← హోమ్‌కు తిరిగి వెళ్లండి</a></p></article></main><footer>© 2026 K Media Telugu</footer></body></html>`;
 return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=60, s-maxage=300","x-content-type-options":"nosniff"}});
}
export async function onRequest(context){
 const slug=String(context.params.slug||"");const m=slug.match(/^news-([a-f0-9]{8})$/i);
 if(!m)return new Response("వార్త అందుబాటులో లేదు.",{status:404});
 try{
  const q=new URLSearchParams({select:"id,title,summary,content,featured_image,published_at,status",status:"eq.published",order:"published_at.desc",limit:"1000"});
  const r=await fetch(SUPABASE_URL+"/rest/v1/news_articles?"+q,{headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+SUPABASE_KEY}});
  if(!r.ok)return new Response("వార్తను లోడ్ చేయలేకపోయాం ("+r.status+").",{status:502});
  const rows=await r.json();const a=Array.isArray(rows)?rows.find(x=>String(x.id).replace(/[^a-f0-9]/gi,"").slice(0,8).toLowerCase()===m[1].toLowerCase()):null;
  if(!a)return new Response("వార్త అందుబాటులో లేదు.",{status:404});
  return render(a,"https://kmediatelugu.com/articles/"+slug+"/",new URL(context.request.url).origin);
 }catch(e){return new Response("వార్తను లోడ్ చేయలేకపోయాం.",{status:502});}
}