"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const autoplay=require("../src/video-library-autoplay");

const items=[{videoId:"sm1",title:"A"},{videoId:"nm2",title:"B"},{videoId:"so3",title:"C"}];

test("creates a unique queue beginning at the selected library video",()=>{
 assert.deepEqual(autoplay.createVideoLibraryQueue(items,"NM2"),["nm2","so3"]);
 assert.deepEqual(autoplay.createVideoLibraryQueue(items,"sm1"),["sm1","nm2","so3"]);
 assert.deepEqual(autoplay.createVideoLibraryQueue(items,"sm99"),[]);
 assert.deepEqual(autoplay.createVideoLibraryQueue([...items,{videoId:"nm2"}],"sm1"),["sm1","nm2","so3"]);
});

test("finds the next available saved item without wrapping or replaying current",()=>{
 const queue=["sm1","nm2","so3"];
 assert.equal(autoplay.findNextVideoLibraryItem(queue,"sm1",items).videoId,"nm2");
 assert.equal(autoplay.findNextVideoLibraryItem(queue,"nm2",items).videoId,"so3");
 assert.equal(autoplay.findNextVideoLibraryItem(queue,"so3",items),null);
 assert.equal(autoplay.findNextVideoLibraryItem(queue,"missing",items),null);
});

test("skips items removed after the playlist was created",()=>{
 const queue=["sm1","nm2","so3"];
 assert.equal(autoplay.findNextVideoLibraryItem(queue,"sm1",[items[0],items[2]]).videoId,"so3");
});

test("only advances for a confirmed ended event from the active library video",()=>{
 const ended={state:"ended",endedEvent:true,videoId:"nm2"};
 assert.equal(autoplay.shouldAutoAdvance(ended,"nm2",true),true);
 assert.equal(autoplay.shouldAutoAdvance(ended,"nm2",false),false);
 assert.equal(autoplay.shouldAutoAdvance({...ended,endedEvent:false},"nm2",true),false);
 assert.equal(autoplay.shouldAutoAdvance({...ended,videoId:"sm1"},"nm2",true),false);
 assert.equal(autoplay.shouldAutoAdvance({...ended,state:"playing"},"nm2",true),false);
 assert.equal(autoplay.shouldAutoAdvance({...ended,videoId:"invalid"},"invalid",true),false);
});
