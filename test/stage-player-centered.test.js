"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const {buildStagePlayerFocusScript}=require("../src/stage-player-focus");
function fixture({readyState=4,paused=false,videoWidth=1280,recognized=true}={}){
 const attrs=new Map(),vattrs=new Map();
 let style=null,tick;
 const root={isConnected:true,parentElement:null,getBoundingClientRect:()=>({left:0,top:0,right:800,bottom:450,width:800,height:450}),querySelector:()=>null,contains:v=>v===video,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
 let centered=true;
 const video={isConnected:true,readyState,paused,ended:false,videoWidth,getBoundingClientRect:()=>centered?{left:0,top:0,width:800,height:450}:{left:0,top:0,width:400,height:225},closest:()=>recognized?root:null,setAttribute:(k,v)=>vattrs.set(k,v),removeAttribute:k=>vattrs.delete(k)};
 const document={body:{},documentElement:{},querySelectorAll:()=>[video],getElementById:()=>style,createElement:()=>({remove(){style=null;}}),head:{appendChild(el){style=el;}},elementFromPoint:()=>video};
 const context={document,location:{protocol:"https:",hostname:"live.nicovideo.jp",pathname:"/watch/lv123"},window:{innerWidth:800,innerHeight:450},getComputedStyle:()=>({display:"block",visibility:"visible"}),setInterval(fn){tick=fn;},requestAnimationFrame(fn){fn();}};
 vm.runInNewContext(buildStagePlayerFocusScript(),context);
 return {attrs,vattrs,get style(){return style;},offset(){centered=false;tick();}};
}
test("focus centers only the selected video and preserves aspect ratio",()=>{
 const f=fixture();
 assert.equal(f.attrs.has("data-kananeo-stage-focus"),true);
 assert.equal(f.vattrs.has("data-kananeo-stage-video"),true);
 assert.match(f.style.textContent,/object-fit:contain/);
 assert.match(f.style.textContent,/object-position:center center/);
});
test("misaligned layout restores the official page",()=>{
 const f=fixture();f.offset();
 assert.equal(f.attrs.size,0);
 assert.equal(f.vattrs.size,0);
 assert.equal(f.style,null);
});
test("official player is centered immediately even before media metadata or playback",()=>{
 const f=fixture({readyState:0,paused:true,videoWidth:0});
 assert.equal(f.attrs.has("data-kananeo-stage-focus"),true);
 assert.equal(f.vattrs.has("data-kananeo-stage-video"),true);
});
test("unknown markup is not forced into a player layout",()=>{
 const f=fixture({readyState:0,paused:true,videoWidth:0,recognized:false});
 assert.equal(f.attrs.size,0);
 assert.equal(f.style,null);
});
