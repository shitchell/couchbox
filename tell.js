// Sends text to one socket. Somebody who has stopped reading is let go before what's waiting for them fills up our memory; a real
// phone or TV reconnects by itself. The most we ever send at once is a phone's list of finished games, well under this.
const MOST_WAITING = 1e6; // bytes
module.exports = (ws, text) => {
  if (ws.readyState !== 1) return;
  if (ws.bufferedAmount > MOST_WAITING) {
    ws.why = 'slow'; // for diary.js
    ws.terminate();
  } else ws.send(text);
};
