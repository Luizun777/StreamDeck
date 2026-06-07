/**
 * Genera el QR de emparejamiento como data URL (PNG) para mostrarlo en la UI.
 * El QR codifica `PairingQrPayload` (host, puerto, token de emparejamiento).
 */
import QRCode from "qrcode";
import type { PairingQrPayload } from "@streamdesck/protocol";

export function makePairingQrDataUrl(payload: PairingQrPayload): Promise<string> {
  return QRCode.toDataURL(JSON.stringify(payload), {
    margin: 1,
    scale: 6,
    color: { dark: "#0B0E14", light: "#F5F7FAFF" },
  });
}
