const CHANNEL_ID="UC0dM3uiSoM9Vhb2ENeUFW2g";
export async function onRequest(context){
  const url=new URL(context.request.url);
  const limit=Math.min(24,Math.max(1,Number(url.searchParams.get("limit"))||12));
  try{
    const upstream=await fetch("https://www.youtube.com/feeds/videos.xml?channel_id="+CHANNEL_ID,{
      headers:{"user-agent":"Mozilla/5.0 KMediaTeluguVideoFeed/1.0","accept":"application/atom+xml,application/xml,text/xml"},
      cf:{cacheTtl:300,cacheEverything:true}
    });
    if(!upstream.ok) return Response.json({error:"YouTube feed unavailable"},{status:502,headers:{"cache-control":"no-store"}});
    const xml=await upstream.text();
    const entries=[...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0,limit);
    const decode=s=>String(s||"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
    const pick=(entry,re)=>{const m=entry.match(re);return m?decode(m[1]):""};
    const videos=entries.map(([_,entry])=>{
      const id=pick(entry,/<yt:videoId>([^<]+)<\/yt:videoId>/);
      const title=pick(entry,/<title>([\s\S]*?)<\/title>/);
      const published=pick(entry,/<published>([^<]+)<\/published>/);
      const thumbnail=pick(entry,/<media:thumbnail[^>]*url=["']([^"']+)["']/);
      return {id,title,published,thumbnail:thumbnail||("https://i.ytimg.com/vi/"+id+"/hqdefault.jpg"),url:"https://www.youtube.com/watch?v="+id};
    }).filter(v=>/^[\w-]{11}$/.test(v.id));
    return Response.json({channel:"K Media Telugu",videos},{headers:{"cache-control":"public, max-age=60, s-maxage=300","access-control-allow-origin":"*","x-content-type-options":"nosniff"}});
  }catch(error){
    return Response.json({error:"Unable to load K Media Telugu videos"},{status:502,headers:{"cache-control":"no-store"}});
  }
}
