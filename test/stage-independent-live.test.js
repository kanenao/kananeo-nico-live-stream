"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createIndependentLive,playbackArgs,ffmpegArgs}=require("../src/stage-independent-live");
test("only validated Nico Live IDs and scoped cookie path are accepted",()=>{
 assert.throws(()=>playbackArgs("lv1; other command"),/INVALID_PROGRAM_ID/);
 assert.deepEqual(playbackArgs("lv123","private-cookie-file").slice(-3),["--stdout","https://live.nicovideo.jp/watch/lv123","best"]);
 assert.ok(playbackArgs("lv123","private-cookie-file").includes("--http-cookies-file"));
 assert.ok(ffmpegArgs.includes("webm"));
});
test("independent player is a private local page without official iframe or scripts",async()=>{
 let spawned=false;
 const engine=await createIndependentLive({programId:"lv123",spawnProcess:()=>{spawned=true;throw new Error("unexpected");}});
 try{
  assert.match(engine.url,/^http:\/\/127\.0\.0\.1:\d+\/[a-f0-9-]+\/$/);
  const response=await fetch(engine.url);
  assert.equal(response.status,200);
  assert.match(response.headers.get("content-security-policy"),/default-src 'none'/);
  const html=await response.text();
  assert.match(html,/<video autoplay playsinline controls src="media">/);
  assert.doesNotMatch(html,/<iframe|<script|https:\/\//);
  assert.equal((await fetch(new URL("/wrong/media",engine.url))).status,404);
  assert.equal((await fetch(engine.url,{method:"POST"})).status,403);
  assert.equal(spawned,false);
 }finally{await engine.close();}
});