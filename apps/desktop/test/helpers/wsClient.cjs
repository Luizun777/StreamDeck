/* Cliente WebSocket con cola de mensajes para las pruebas de integración. */
const WS = require("ws");

function makeClient(url) {
  const ws = new WS(url);
  const queue = [];
  const waiters = [];
  const flush = () => {
    for (let i = 0; i < waiters.length; ) {
      const w = waiters[i];
      const idx = queue.findIndex((m) => !w.type || m.t === w.type);
      if (idx >= 0) {
        const [m] = queue.splice(idx, 1);
        waiters.splice(i, 1);
        clearTimeout(w.timer);
        w.resolve(m);
      } else i++;
    }
  };
  ws.on("message", (raw) => {
    try {
      queue.push(JSON.parse(raw.toString()));
      flush();
    } catch {
      /* payload no-JSON: ignorar */
    }
  });
  ws.opened = new Promise((res, rej) => {
    ws.on("open", res);
    ws.on("error", rej);
  });
  ws.sendMsg = (m) => ws.send(JSON.stringify(m));
  ws.waitFor = (type, timeoutMs = 2000) =>
    new Promise((resolve, reject) => {
      const w = {
        type,
        resolve,
        timer: setTimeout(() => {
          const k = waiters.indexOf(w);
          if (k >= 0) waiters.splice(k, 1);
          reject(new Error(`timeout esperando "${type}"`));
        }, timeoutMs),
      };
      waiters.push(w);
      flush();
    });
  return ws;
}

module.exports = { makeClient };
