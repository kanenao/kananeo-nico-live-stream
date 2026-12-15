"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {normalizeStageComment,normalizeStageCommentSettings,overlayScript}=require("../src/stage-comment-overlay");
const {normalizeComment}=require("../src/comment-normalizer");
test("live Nico comments preserve position, basic colors and size",()=>{
 const c=normalizeComment({content:"こんにちは",mail:"ue red big"});
 assert.deepEqual(normalizeStageComment(c),{text:"こんにちは",position:"top",color:"#ff3333",size:1.25});
 assert.equal(normalizeStageComment({type:"comment",content:"test",commands:["shita","small"]}).position,"bottom");
 assert.equal(normalizeStageComment({type:"comment",content:"test"}).position,"scroll");
});
test("old comments, gifts and empty messages never reach the overlay",()=>{
 for(const c of [{type:"comment",content:"old",isHistory:true},{type:"gift",content:"gift"},{type:"comment",content:"  "}])assert.equal(normalizeStageComment(c),null);
});
test("settings clamp and injected script parses",()=>{
 assert.deepEqual(normalizeStageCommentSettings({enabled:false,delay:999,duration:1,opacity:5,size:100}),{enabled:false,delay:30,duration:4,opacity:1,size:56});
 assert.doesNotThrow(()=>new (require("node:vm").Script)(overlayScript));
});