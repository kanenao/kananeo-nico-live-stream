"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const renderer=read("src/renderer.js");
const index=read("src/index.html");
const packageJson=JSON.parse(read("package.json"));

test("video library autoplay is a separate saved setting and defaults to OFF",()=>{
 assert.match(renderer,/videoLibraryPlayback:\{autoNext:false\}/);
 assert.match(renderer,/loaded\.videoLibraryPlayback=\{\.\.\.initial\.videoLibraryPlayback/);
 assert.match(renderer,/loaded\.videoLibraryPlayback\.autoNext=loaded\.videoLibraryPlayback\.autoNext===true/);
 assert.match(renderer,/id="library-auto-next"/);
 assert.match(renderer,/state\.videoLibraryPlayback\.autoNext=e\.target\.checked===true/);
 assert.equal(packageJson.version,"0.10.0-alpha.112");
});

test("video library uses the sorted filtered list and only reacts to the active ended event",()=>{
 assert.match(index,/video-library-autoplay\.js/);
 assert.ok(index.indexOf("video-library-autoplay.js")<index.indexOf("renderer.js"));
 assert.match(renderer,/getFilteredVideoLibraryItems\(\)/);
 assert.match(renderer,/createVideoLibraryQueue\(getFilteredVideoLibraryItems\(\),videoId\)/);
 assert.match(renderer,/findNextVideoLibraryItem/);
 assert.match(renderer,/shouldAutoAdvance\(status,libraryPlaybackRuntime\.currentVideoId/);
 assert.match(renderer,/status\.videoId===libraryPlaybackRuntime\.currentVideoId/);
 assert.match(renderer,/動画ライブラリの最後まで再生しました/);
});

test("queue and stock preview playback cancels an active library playlist",()=>{
 assert.match(renderer,/libraryPlaybackRuntime\.generation\+\+/);
 assert.match(renderer,/libraryPlaybackRuntime\.active=false;libraryPlaybackRuntime\.queue=\[\]/);
 assert.match(renderer,/async function playQueueItem\(item,queueType="request"\)/);
});
