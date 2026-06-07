/**
 * Anuncio por mDNS/Bonjour para que el móvil descubra la PC en la LAN.
 * Servicio: `_streamdesck._tcp` (ver MDNS_SERVICE_TYPE). Ver ADR-003.
 */
import { Bonjour } from "bonjour-service";
import { MDNS_SERVICE_TYPE, PROTOCOL_VERSION } from "@streamdesck/protocol";

export interface Advertisement {
  stop(): void;
}

export function advertise(opts: { port: number; name: string }): Advertisement {
  const bonjour = new Bonjour();
  try {
    bonjour.publish({
      name: opts.name,
      type: MDNS_SERVICE_TYPE,
      port: opts.port,
      txt: { v: String(PROTOCOL_VERSION) },
    });
  } catch {
    // mDNS puede fallar en redes que bloquean multicast: no es fatal (queda QR/manual).
  }

  return {
    stop() {
      try {
        bonjour.unpublishAll(() => bonjour.destroy());
      } catch {
        /* noop */
      }
    },
  };
}
