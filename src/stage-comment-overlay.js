"use strict";
const colors={white:"#ffffff",red:"#ff3333",pink:"#ff8080",orange:"#ffc000",yellow:"#ffff00",green:"#00ff00",cyan:"#00ffff",blue:"#3399ff",purple:"#cc66ff",black:"#222222"};
function normalizeStageComment(value){
 if(!value||value.isHistory||!["comment","operatorComment"].includes(value.type))return null;
 const text=String(value.content||"").trim().slice(0,180);
 if(!text)return null;
 const raw=value.commands??value.mail??value.command??[];
 const commands=(Array.isArray(raw)?raw:typeof raw==="string"?raw.split(/\s+/):[]).filter(x=>typeof x==="string");
 return {text,position:commands.includes("ue")||value.type==="operatorComment"?"top":commands.includes("shita")?"bottom":"scroll",color:colors[commands.find(x=>Object.hasOwn(colors,x))]||colors.white,size:commands.includes("big")?1.25:commands.includes("small")?.8:1};
}
function normalizeStageCommentSettings(value={}){
 const number=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):fallback;
 return {enabled:value.enabled!==false,delay:number(value.delay,0,30,5),duration:number(value.duration,4,12,7),opacity:number(value.opacity,.2,1,1),size:number(value.size,18,56,32)};
}
function installOverlay(){
 if(window.__kananeoOverlay)return;
 let settings={enabled:true,delay:5,duration:7,opacity:1,size:32};
 const video=document.querySelector("video");if(!video)return;
 const layer=document.createElement("div");layer.setAttribute("aria-hidden","true");
 Object.assign(layer.style,{position:"fixed",inset:"0",pointerEvents:"none",overflow:"hidden",zIndex:"100"});
 document.body.appendChild(layer);
 let lanes=[],pending=new Set();
 const clear=()=>{for(const id of pending)clearTimeout(id);pending.clear();layer.replaceChildren();lanes=[];};
 function draw(c){
  if(!settings.enabled||video.paused||video.readyState<2||video.ended||layer.childElementCount>=60)return;
  const w=layer.clientWidth,h=layer.clientHeight;
  if(w<100||h<80)return;
  const ratio=video.videoWidth/video.videoHeight;
  const vw=ratio>0?Math.min(w,h*ratio):w;
  const vh=ratio>0?Math.min(h,w/ratio):h;
  const left=(w-vw)/2,top=(h-vh)/2;
  const size=Math.round(settings.size*c.size),height=Math.ceil(Math.max(settings.size*1.25,size)*1.35);
  const count=Math.max(1,Math.floor(vh/height));
  const now=performance.now(),duration=settings.duration*1000;
  const fixed=c.position!=="scroll";
  const indexes=Array.from({length:count},(_,i)=>c.position==="bottom"?count-1-i:i);
  const occupied=(y)=>lanes.some(l=>l.until>now&&y<l.y+l.height&&y+height>l.y);
  const lane=indexes.find(i=>!occupied(top+i*height));if(lane===undefined)return;
  const el=document.createElement("span");el.textContent=c.text;
  Object.assign(el.style,{position:"absolute",whiteSpace:"nowrap",fontFamily:'"Meiryo","Yu Gothic",sans-serif',fontWeight:"bold",fontSize:size+"px",lineHeight:height+"px",color:c.color,opacity:String(settings.opacity),textShadow:"1px 1px 2px #000,-1px -1px 2px #000,1px -1px 2px #000,-1px 1px 2px #000",top:(top+lane*height)+"px",left:fixed?(left+vw/2)+"px":(left+vw)+"px"});
  layer.appendChild(el);
  const ms=fixed?3000:duration;
  // Reserve the entire lane for the animation; safe even for mixed text lengths.
  const reservation={y:top+lane*height,height,until:now+ms};
  lanes=lanes.filter(l=>l.until>now);lanes.push(reservation);
  const frames=fixed?[{transform:"translateX(-50%)"},{transform:"translateX(-50%)"}]:[{transform:"translateX(0)"},{transform:"translateX(-"+(vw+el.offsetWidth)+"px)"}];
  const animation=el.animate(frames,{duration:ms,easing:"linear",fill:"forwards"});
  animation.onfinish=()=>el.remove();animation.oncancel=()=>el.remove();
 }
 window.__kananeoOverlay={configure(value){settings=value;if(!settings.enabled)clear();},push(c){if(!settings.enabled||pending.size>=100)return;const id=setTimeout(()=>{pending.delete(id);draw(c);},settings.delay*1000);pending.add(id);},clear};
 video.addEventListener("pause",clear);video.addEventListener("ended",clear);
 window.addEventListener("resize",clear);
}
const overlayScript="("+installOverlay.toString()+")()";
module.exports={normalizeStageComment,normalizeStageCommentSettings,overlayScript};
