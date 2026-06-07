/**
 * Descubrimiento de servidores StreamDesck por mDNS (`_streamdesck._tcp`).
 *
 * `react-native-zeroconf` necesita un dev build (no funciona en Expo Go): se
 * carga de forma perezosa y degrada con elegancia a `available: false` para que
 * el emparejamiento por QR/manual siga funcionando en cualquier entorno.
 */
import { useEffect, useRef, useState } from "react";
import { MDNS_SERVICE_TYPE } from "@streamdesck/protocol";

export interface DiscoveredServer {
  name: string;
  host: string;
  port: number;
}

interface ZeroconfLike {
  on(event: string, cb: (arg: unknown) => void): void;
  scan(type: string, protocol: string, domain: string): void;
  stop(): void;
  removeDeviceListeners?(): void;
}

export function useDiscovery(): { available: boolean; servers: DiscoveredServer[] } {
  const [available, setAvailable] = useState(false);
  const [servers, setServers] = useState<DiscoveredServer[]>([]);
  const ref = useRef<ZeroconfLike | null>(null);

  useEffect(() => {
    let z: ZeroconfLike | null = null;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Zeroconf = require("react-native-zeroconf").default;
      z = new Zeroconf() as ZeroconfLike;
      ref.current = z;
      setAvailable(true);
      z.on("resolved", (raw: unknown) => {
        const s = raw as { name?: string; host?: string; port?: number; addresses?: string[] };
        const host = s.addresses?.[0] ?? s.host;
        const port = s.port;
        if (!host || !port) return;
        setServers((prev) =>
          prev.some((p) => p.host === host && p.port === port)
            ? prev
            : [...prev, { name: s.name ?? host, host, port }],
        );
      });
      z.on("error", () => {});
      z.scan(MDNS_SERVICE_TYPE, "tcp", "local.");
    } catch {
      setAvailable(false);
    }
    return () => {
      try {
        z?.stop();
        z?.removeDeviceListeners?.();
      } catch {
        /* noop */
      }
    };
  }, []);

  return { available, servers };
}
