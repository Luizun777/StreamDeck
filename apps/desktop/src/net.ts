import { hostname, networkInterfaces } from "node:os";

/** Primera IPv4 no interna (la dirección LAN para el QR/manual). */
export function getLocalIp(): string {
  const ifaces = networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const net of ifaces[name] ?? []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return "127.0.0.1";
}

export function getDeviceName(): string {
  return hostname() || "Mi PC";
}
