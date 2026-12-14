import Echo from "laravel-echo";
import Pusher from "pusher-js";

import type { RealtimeConfig } from "./types";

type Listener = (payload: unknown) => void;

export interface ChannelLike {
  listen(event: string, callback: Listener): ChannelLike;
  stopListening(event?: string): ChannelLike;
}

export interface EchoLike {
  private(name: string): ChannelLike;
  channel(name: string): ChannelLike;
  leave(name: string): void;
  leaveChannel?(name: string): void;
  disconnect(): void;
}

let instance: EchoLike | null = null;
let instanceKey = "";
let warned = false;

function keyOf(config: RealtimeConfig): string {
  return [config.key, config.host, config.port, config.scheme].join(":");
}

export function getEcho(config: RealtimeConfig | null): EchoLike | null {
  if (!config || typeof window === "undefined") return null;
  if (!config.key || !config.host) {
    if (!warned) {
      warned = true;
      console.warn("[nexora] Realtime is not configured; live updates are disabled.");
    }
    return null;
  }

  const key = keyOf(config);
  if (instance && instanceKey === key) return instance;

  instance?.disconnect();

  const client = new Pusher(config.key, {
    wsHost: config.host,
    wsPort: config.port,
    wssPort: config.port,
    forceTLS: config.scheme === "https",
    enabledTransports: config.scheme === "https" ? ["wss"] : ["ws"],
    disableStats: true,
    cluster: "mt1",
    authEndpoint: config.auth_endpoint || "/broadcasting/auth",
    auth: { headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" } },
  });

  instance = new Echo({
    broadcaster: "pusher",
    client,
    // nameless options kept for parity with Echo's pusher connector
    key: config.key,
    wsHost: config.host,
    wsPort: config.port,
    forceTLS: config.scheme === "https",
    enabledTransports: config.scheme === "https" ? ["wss"] : ["ws"],
    authEndpoint: config.auth_endpoint || "/broadcasting/auth",
  } as never) as unknown as EchoLike;

  instanceKey = key;
  warned = false;
  return instance;
}

/** Drop the socket after logout so the next account never inherits a lease. */
export function resetEcho(): void {
  instance?.disconnect();
  instance = null;
  instanceKey = "";
}
