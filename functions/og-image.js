const SUPABASE_URL="https://mewyojxgsuceppsauesh.supabase.co";
const SUPABASE_KEY="sb_publishable_-ee5Pt9U0ZvZuUkipLcq-Q_KBXKsEDa";

export async function onRequest(context){
  const id=new URL(context.request.url).searchParams.get("id");
  if(!id||!/^[a-f0-9-]{36}$/i.test(id))return new Response("Not found",{status:404});
  try{
    const q=new URLSearchParams({select:"featured_image,status",id:"eq."+id,status:"eq.published",limit:"1"});
    const rowResponse=await fetch(SUPABASE_URL+"/rest/v1/news_articles?"+q.toString(),{
      headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+SUPABASE_KEY}
    });
    if(!rowResponse.ok)return new Response("Image unavailable",{status:502});
    const rows=await rowResponse.json();
    const row=Array.isArray(rows)?rows[0]:null;
    if(!row||!row.featured_image)return new Response("Image not found",{status:404});
    const source=String(row.featured_image);
    const prefix=SUPABASE_URL+"/storage/v1/object/public/news-images/";
    if(!source.startsWith(prefix))return new Response("Invalid image source",{status:400});
    const upstream=await fetch(source,{redirect:"follow"});
    if(!upstream.ok)return new Response("Image upstream error",{status:502});
    const type=upstream.headers.get("content-type")||"image/png";
    if(!type.startsWith("image/"))return new Response("Invalid image type",{status:415});
    const headers=new Headers({
      "content-type":type,
      "cache-control":"public, max-age=3600, s-maxage=86400",
      "x-content-type-options":"nosniff",
      "access-control-allow-origin":"*"
    });
    const length=upstream.headers.get("content-length");
    if(length)headers.set("content-length",length);
    return new Response(upstream.body,{status:200,headers});
  }catch(error){
    return new Response("Image proxy failed",{status:502});
  }
}