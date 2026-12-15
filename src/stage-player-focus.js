"use strict";
// The injected function is self-contained. It neither reads credentials nor
// intercepts network requests. Only the official watch page can be focused.
function installStagePlayerFocus(){
 const here=()=>location.protocol==="https:"&&["live.nicovideo.jp","live2.nicovideo.jp"].includes(location.hostname)&&/^\/watch\/lv\d{1,20}\/?$/.test(location.pathname);
 if(!here()||window.__kananeoStageFocusInstalled)return;
 window.__kananeoStageFocusInstalled=true;
 const mark="data-kananeo-stage-focus";
 const styleId="kananeo-stage-focus-style";
 const videoMark="data-kananeo-stage-video";
 const candidates='[data-player-layout],[data-testid="player-container"],[data-testid="video-player"],[data-testid="live-player"],[class*="PlayerContainer"],[class*="VideoPlayerContainer"],[class*="LivePlayerContainer"]';
 let root=null,video=null;
 const rejected=new WeakMap();
 const viewportKey=v=>[window.innerWidth,window.innerHeight,v?.readyState>=2?"ready":"loading"].join("x");
 function visible(el){
  const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  return r.width>=120&&r.height>=68&&s.display!=="none"&&s.visibility!=="hidden";
 }
 function restore(){
  if(root)root.removeAttribute(mark);
  if(video)video.removeAttribute(videoMark);
  document.getElementById(styleId)?.remove();
  root=null;video=null;
 }
 function selectPlayer(){
  // Focus an identifiable official player as soon as its video element exists.
  // Metadata, playback and a user click are not prerequisites.
  const videos=[...document.querySelectorAll("video")].filter(v=>!v.ended&&visible(v));
  videos.sort((a,b)=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return Number(b.readyState>=2)-Number(a.readyState>=2)||y.width*y.height-x.width*x.height;});
  for(const v of videos){
   const candidate=v.closest(candidates);
   if(!candidate||candidate===document.body||candidate===document.documentElement||!visible(candidate))continue;
   if(rejected.get(candidate)===viewportKey(v))continue;
   if(candidate.querySelector("header,nav,main,[role=banner]"))continue;
   const r=candidate.getBoundingClientRect(),vr=v.getBoundingClientRect();
   if(vr.width*vr.height<r.width*r.height*0.25)continue;
   // Fixed positioning inside a transformed ancestor may not fill the viewport.
   // Do not change such an ancestor; preserve the official popup instead.
   let safe=true;
   for(let p=candidate.parentElement;p&&p!==document.documentElement;p=p.parentElement){
    const s=getComputedStyle(p);
    if(s.transform!=="none"||s.perspective!=="none"||s.filter!=="none"||/paint|layout|strict|content/.test(s.contain||"")){safe=false;break;}
   }
   if(safe)return {root:candidate,video:v};
  }
  return null;
 }
 function coversViewport(el){
  const w=window.innerWidth,h=window.innerHeight;
  if(!(w>0&&h>0))return false;
  const r=el.getBoundingClientRect();
  // Check real post-layout geometry, not merely the CSS we requested.
  if(r.left>4||r.top>4||r.right<w-4||r.bottom<h-4)return false;
  // Check the rendered player is not covered by page chrome or clipped by
  // an ancestor. A player controls overlay still counts as part of the root.
  const points=[[w/2,h/2],[w*.25,h*.25],[w*.75,h*.75]];
  return points.every(([x,y])=>{
   const hit=document.elementFromPoint(x,y);
   return hit&&(hit===el||el.contains(hit));
  });
 }
 function videoCentered(v){
  const w=window.innerWidth,h=window.innerHeight,r=v.getBoundingClientRect();
  if(!(w>0&&h>0))return false;
  return Math.abs(r.left+r.width/2-w/2)<=Math.max(4,w*.025)&&
    Math.abs(r.top+r.height/2-h/2)<=Math.max(4,h*.025)&&
    r.width>=w*.9&&r.height>=h*.9;
 }
 function tick(){
  if(!here()){restore();return;}
  if(root&&(!root.isConnected||!video?.isConnected||!root.contains(video)||video.ended)){restore();}
  if(root){
   // Preserve intentional pause, but roll back if the native layout is
   // obscured, clipped or no longer covers the viewport.
   if(!coversViewport(root)||!visible(video)||!videoCentered(video)){
    rejected.set(root,viewportKey(video));
    restore();
   }
   return;
  }
  const found=selectPlayer();
  if(!found)return; // Unknown DOM, login, waiting, errors: leave the official page intact.
  const css=document.createElement("style");css.id=styleId;
  css.textContent=`
   [${mark}]{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;border-radius:0!important;z-index:2147483646!important;background:#000!important;overflow:hidden!important}
   [${mark}] [${videoMark}]{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;object-fit:contain!important;object-position:center center!important}
  `;
  (document.head||document.documentElement).appendChild(css);
  root=found.root;video=found.video;root.setAttribute(mark,"");video.setAttribute(videoMark,"");
  // Verify after browser layout. A failure returns to the untouched
  // official popup, rather than repeatedly flashing a broken overlay.
  requestAnimationFrame(()=>{if(root===found.root&&video===found.video)tick();});
 }
 // Observe player insertion promptly instead of waiting for playback or a
 // one-second poll. Coalesce mutations into one animation frame.
 let scheduled=false;
 function schedule(){
  if(scheduled)return;
  scheduled=true;
  requestAnimationFrame(()=>{scheduled=false;tick();});
 }
 if(typeof MutationObserver==="function"){
  const observer=new MutationObserver(schedule);
  observer.observe(document.documentElement,{childList:true,subtree:true});
 }
 // Also handle media-state and layout changes when there is no DOM mutation.
 if(typeof document.addEventListener==="function"){
  for(const type of ["loadedmetadata","canplay","playing"])document.addEventListener(type,schedule,true);
 }
 setInterval(tick,250);tick();
}
function buildStagePlayerFocusScript(){return "("+installStagePlayerFocus.toString()+")()";}
function ownLiveStageProgram(info){
 const id=String(info?.programId||"").toLowerCase();
 return /^lv\d{1,20}$/.test(id)&&["ON_AIR","ONAIR"].includes(String(info?.programStatus||"").toUpperCase())?id:"";
}
// Never replace a manually selected view or a view from another account.
// Missing/failed official verification must not be interpreted as an ended frame.
function ownStageTransition(info,current,owner,verification){
 const target=ownLiveStageProgram(info);
 if(!target)return "ignore";
 if(!current?.open)return "open";
 const previous=String(current.programId||"").toLowerCase();
 if(previous===target)return "keep";
 const account=String(info?.userId||"");
 if(!/^\d{1,20}$/.test(account)||!/^lv\d{1,20}$/.test(previous)||
    owner?.programId!==previous||owner?.userId!==account)return "keep";
 if(!verification)return "verify";
 if(verification.ok===true&&String(verification.programId||"").toLowerCase()===previous&&
    ["ENDED","END","CLOSED"].includes(String(verification.programStatus||"").toUpperCase()))return "follow";
 return "wait";
}
if(typeof module==="object"&&module.exports)module.exports={buildStagePlayerFocusScript,ownLiveStageProgram,ownStageTransition};
else window.KananeoStageFocus={ownLiveStageProgram,ownStageTransition};
