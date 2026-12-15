"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const {isStageWatchPage,stagePlaybackProbe} = require("../src/stage-native-playback");
test("probe is restricted to the selected official watch page",()=>{
  assert.equal(isStageWatchPage("https://live.nicovideo.jp/watch/lv123?popup=on&screenmode=2","lv123"),true);
  assert.equal(isStageWatchPage("https://live2.nicovideo.jp/watch/lv123","lv123"),true);
  for(const url of ["https://live.nicovideo.jp/watch/lv124","https://live.nicovideo.jp.evil.test/watch/lv123","http://live.nicovideo.jp/watch/lv123","https://live.nicovideo.jp/login","https://live.nicovideo.jp:8443/watch/lv123","https://user@live.nicovideo.jp/watch/lv123","not a URL"]) assert.equal(isStageWatchPage(url,"lv123"),false,url);
});
test("loaded HTML or a paused video is not playing",()=>{
  const probe=videos=>vm.runInNewContext(stagePlaybackProbe,{document:{querySelectorAll:s=>{assert.equal(s,"video");return videos;}}});
  const video={readyState:4,videoWidth:1280,videoHeight:720,paused:false,ended:false,seeking:false};
  assert.equal(probe([]),false);
  for(const patch of [{paused:true},{ended:true},{seeking:true},{readyState:1},{videoWidth:0},{videoHeight:0}]) assert.equal(probe([{...video,...patch}]),false);
  assert.equal(probe([video]),true);
});