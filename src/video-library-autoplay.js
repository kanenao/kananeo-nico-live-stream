"use strict";

function normalizeVideoId(value){
  const id=String(value??"").trim().toLowerCase();
  return /^(?:sm|nm|so)\\d{1,12}$/.test(id)?id:"";
}

function createVideoLibraryQueue(itemsInput,currentVideoId){
  const items=Array.isArray(itemsInput)?itemsInput:[];
  const current=normalizeVideoId(currentVideoId);
  if(!current)return [];
  const ids=[],seen=new Set();
  for(const item of items){
    const id=normalizeVideoId(typeof item==="string"?item:item?.videoId);
    if(!id||seen.has(id))continue;
    seen.add(id);ids.push(id);
  }
  const index=ids.indexOf(current);
  return index<0?[]:ids.slice(index);
}

function findNextVideoLibraryItem(queueInput,currentVideoId,itemsInput){
  const queue=Array.isArray(queueInput)?queueInput.map(normalizeVideoId).filter(Boolean):[];
  const current=normalizeVideoId(currentVideoId);
  const index=queue.indexOf(current);
  if(index<0)return null;
  const available=new Map();
  for(const item of Array.isArray(itemsInput)?itemsInput:[]){
    const id=normalizeVideoId(item?.videoId);
    if(id&&!available.has(id))available.set(id,item);
  }
  for(let i=index+1;i<queue.length;i++){
    const item=available.get(queue[i]);
    if(item)return item;
  }
  return null;
}

function shouldAutoAdvance(event,currentVideoId,enabled){
  return enabled===true&&event?.state==="ended"&&event?.endedEvent===true&&
    normalizeVideoId(event?.videoId)!==""&&
    normalizeVideoId(event?.videoId)===normalizeVideoId(currentVideoId);
}

const api={normalizeVideoId,createVideoLibraryQueue,findNextVideoLibraryItem,shouldAutoAdvance};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
if(typeof window!=="undefined")window.KananeoVideoLibraryAutoPlay=api;
