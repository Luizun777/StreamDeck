/**
 * Icono de bandeja 16×16 generado por código (rejilla 2×2 blanca, estilo "deck"),
 * sin depender de archivos de imagen. Blanco puro → el orden de canales es
 * irrelevante en cualquier plataforma.
 */
import { nativeImage, type NativeImage } from "electron";

export function makeTrayIcon(): NativeImage {
  const size = 16;
  const buf = Buffer.alloc(size * size * 4); // RGBA, fondo transparente
  const origins = [
    [3, 3],
    [9, 3],
    [3, 9],
    [9, 9],
  ];
  const cell = 4;
  for (const [ox, oy] of origins) {
    for (let y = 0; y < cell; y++) {
      for (let x = 0; x < cell; x++) {
        const i = ((oy + y) * size + (ox + x)) * 4;
        buf[i] = 255;
        buf[i + 1] = 255;
        buf[i + 2] = 255;
        buf[i + 3] = 255;
      }
    }
  }
  return nativeImage.createFromBitmap(buf, { width: size, height: size });
}
