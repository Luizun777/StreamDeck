const test = require("node:test");
const assert = require("node:assert/strict");
const { runLaunch } = require("../dist/actions/launch.js");

// Solo validamos las ramas que NO lanzan procesos (rutas concretas inexistentes
// y destino vacío); no probamos la apertura real (efecto secundario en el SO).

test("launch: ruta de archivo inexistente → error útil", async () => {
  await assert.rejects(() => runLaunch("C:\\no\\existe\\app.exe"), /No se encontró/);
});

test("launch: destino vacío → error", async () => {
  await assert.rejects(() => runLaunch("   "), /vacío/);
});
