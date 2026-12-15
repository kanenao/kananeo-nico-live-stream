"use strict";

function isStageWatchPage(url, programId) {
  if (!/^lv\d{1,20}$/.test(String(programId))) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.password && !u.port &&
      ["live.nicovideo.jp", "live2.nicovideo.jp"].includes(u.hostname) &&
      (u.pathname === "/watch/" + programId || u.pathname === "/watch/" + programId + "/");
  } catch { return false; }
}

// Only report real video playback, not a loaded HTML page or an audio element.
// Never change the official player's playback or access controls.
function hasPlayingStageVideo() {
  return Array.from(document.querySelectorAll("video")).some(v =>
    v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0 &&
    !v.paused && !v.ended && !v.seeking
  );
}
const stagePlaybackProbe = "(" + hasPlayingStageVideo.toString() + ")()";

module.exports = { isStageWatchPage, stagePlaybackProbe };
