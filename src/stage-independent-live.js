"use strict";
const http=require("node:http");
const fs=require("node:fs/promises");
const os=require("node:os");
const path=require("node:path");
const {randomUUID}=require("node:crypto");
const {spawn}=require("node:child_process");
function playbackArgs(programId,cookieFile){
 if(!/^lv\d{1,20}$/.test(programId))throw new Error("INVALID_PROGRAM_ID");
 return ["--no-config","--loglevel","error",...(cookieFile?["--http-cookies-file",cookieFile]:[]),"--stdout","https://live.nicovideo.jp/watch/"+programId,"best"];
}
const ffmpegArgs=["-hide_banner","-loglevel","error","-i","pipe:0","-map","0:v:0","-map","0:a:0?","-vf","scale=-2:trunc(min(ih\\,720)/2)*2","-c:v","libvpx","-deadline","realtime","-cpu-used","6","-b:v","1800k","-c:a","libopus","-f","webm","-live","1","-cluster_time_limit","1000","pipe:1"];
const html='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>STAGE / 01 独自プレイヤー</title><style>html,body{width:100%;height:100%;margin:0;background:#05080c;overflow:hidden}video{width:100%;height:100%;object-fit:contain;object-position:center;display:block}video::-webkit-media-controls-fullscreen-button{display:none}</style><video autoplay playsinline controls src="media"></video></html>';
async function createIndependentLive({programId,cookies=[],onError=()=>{},spawnProcess=spawn}){
 playbackArgs(programId);
 let dir=null,cookieFile=null,closed=false,active=null,server;
 const stop=()=>{if(!active)return;const job=active;active=null;clearTimeout(job.timer);for(const p of job.children){try{p.kill();}catch{}}try{job.res.destroy();}catch{}};
 const close=async()=>{if(closed)return;closed=true;stop();if(server){server.closeAllConnections?.();server.close();}if(dir)await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});};
 try{
  const cookie=cookies.find(c=>c.name==="user_session"&&typeof c.value==="string"&&c.value&&!/[\r\n\t]/.test(c.value));
  if(cookie){dir=await fs.mkdtemp(path.join(os.tmpdir(),"kananeo-live-"));cookieFile=path.join(dir,"cookies.txt");await fs.writeFile(cookieFile,"# Netscape HTTP Cookie File\n.nicovideo.jp\tTRUE\t/\tTRUE\t0\tuser_session\t"+cookie.value+"\n",{mode:0o600,flag:"wx"});}
  const token=randomUUID(),base="/"+token+"/";
  server=http.createServer((req,res)=>{
   const reject=(status)=>{res.writeHead(status,{"Cache-Control":"no-store"});res.end();};
   if(closed||req.method!=="GET"||req.headers.host!=="127.0.0.1:"+server.address().port)return reject(403);
   if(req.url===base){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; media-src 'self'; frame-ancestors 'none'","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"});res.end(html);return;}
   if(req.url!==base+"media")return reject(404);
   stop();const job={children:[],res,timer:null};active=job;
   const fail=message=>{if(active!==job||closed)return;onError(message);stop();};
   let source,encoder;
   try{
    source=spawnProcess("streamlink",playbackArgs(programId,cookieFile),{windowsHide:true,stdio:["ignore","pipe","ignore"]});job.children.push(source);
    source.on("error",()=>fail("Streamlinkを起動できません。インストールとPATHを確認してください。"));
    encoder=spawnProcess("ffmpeg",ffmpegArgs,{windowsHide:true,stdio:["pipe","pipe","ignore"]});job.children.push(encoder);
    encoder.on("error",()=>fail("FFmpegを起動できません。インストールとPATHを確認してください。"));
   }catch{fail("映像再生エンジンを起動できません。");return;}
   res.writeHead(200,{"Content-Type":"video/webm","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
   source.stdout.on("error",()=>fail("ニコニコ生放送との接続が切れました。"));
   encoder.stdin.on("error",()=>fail("映像の変換に失敗しました。"));
   encoder.stdout.on("error",()=>fail("映像の出力に失敗しました。"));
   source.on("exit",code=>{if(code!==0)fail("視聴できる映像を取得できません。放送状態・視聴権限を確認してください。");});
   encoder.on("exit",code=>{if(code!==0)fail("映像の変換に失敗しました。");});
   res.on("close",()=>{if(active===job)stop();});
   job.timer=setTimeout(()=>fail("映像の取得がタイムアウトしました。再読み込みしてください。"),45000);
   encoder.stdout.once("data",()=>clearTimeout(job.timer));
   source.stdout.pipe(encoder.stdin);encoder.stdout.pipe(res);
  });
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  return {url:"http://127.0.0.1:"+server.address().port+base,close};
 }catch(error){await close();throw error;}
}
module.exports={createIndependentLive,playbackArgs,ffmpegArgs};
