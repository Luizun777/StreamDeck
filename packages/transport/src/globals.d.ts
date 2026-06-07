/**
 * Timers ambientales presentes tanto en Node como en React Native.
 * Se declaran aquí para mantener el paquete isomórfico sin depender de
 * @types/node ni de la lib DOM.
 */
declare function setTimeout(handler: () => void, timeout?: number): number;
declare function clearTimeout(id?: number): void;
