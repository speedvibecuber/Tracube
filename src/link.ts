// Shared with the Android WebView. Signalling only locates a temporary peer.
// Both users must confirm the same DTLS fingerprint code before any transfer.
import type { DataConnection, Peer } from "peerjs";
export type Stage =
  "opening" | "waiting" | "verify" | "transfer" | "done" | "error";
type Link = {
  code?: string;
  progress: (stage: Stage, text?: string) => void;
  snapshot: () => Promise<unknown>;
  merge: (data: unknown) => Promise<number>;
};
const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
const max = 64 * 1024 * 1024;
async function comparison(pc: RTCPeerConnection) {
  const fingerprints = [pc.localDescription, pc.remoteDescription].map((s) =>
    s?.sdp.match(/a=fingerprint:sha-256 ([0-9A-F:]+)/i)?.[1]?.toLowerCase(),
  );
  if (!fingerprints.every((f) => f?.length === 95))
    throw Error("Missing fingerprint");
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(fingerprints.sort().join("|")),
  );
  return (new DataView(digest).getUint32(0) % 1000000)
    .toString()
    .padStart(6, "0");
}
export function link({ code, progress, snapshot, merge }: Link) {
  let peer: Peer | undefined,
    channel: DataConnection | undefined,
    closed = false,
    local = false,
    remote = false,
    verified = false,
    started = false,
    committed = false,
    received = false,
    sent = false,
    ack = false,
    count = 0;
  let parts: string[] = [],
    size = 0;
  const host = !code,
    room = "tc-sync-" + (code || randomCode());
  const timer = setTimeout(() => end("error"), 180000);
  function end(status?: Stage) {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    if (status) progress(status, String(count));
    const shutdown = () => peer?.destroy();
    if (status === "done") setTimeout(shutdown, 1200);
    else shutdown();
    parts = [];
  }
  const fail = () => end("error");
  function finish() {
    if (committed && sent && ack) end("done");
  }
  async function transmit() {
    if (closed || !channel || !local || !remote || started) return;
    started = true;
    progress("transfer");
    try {
      const raw = JSON.stringify(await snapshot());
      if (!raw?.length || raw.length > max) throw Error();
      for (let i = 0; i < raw.length; i += 8000) {
        while (!closed && channel.dataChannel.bufferedAmount > 256000)
          await new Promise((resolve) => setTimeout(resolve, 16));
        if (closed) return;
        channel.send({ part: raw.slice(i, i + 8000) });
      }
      channel.send("end");
      sent = true;
      finish();
    } catch {
      fail();
    }
  }
  async function receive(msg: unknown) {
    if (closed || !channel) return;
    if (msg === "confirm" && !remote) {
      remote = true;
      return transmit();
    }
    if (!started || !local || !remote) return fail();
    if (msg === "ack" && sent && !ack) {
      ack = true;
      return finish();
    }
    if (received) return fail();
    if (msg === "end") {
      received = true;
      try {
        const data = JSON.parse(parts.join(""));
        parts = [];
        count = await merge(data);
        if (closed) return;
        committed = true;
        channel.send("ack");
        finish();
      } catch {
        fail();
      }
      return;
    }
    if (
      !msg ||
      typeof msg !== "object" ||
      !("part" in msg) ||
      typeof msg.part !== "string" ||
      !msg.part.length ||
      msg.part.length > 8000 ||
      (size += msg.part.length) > max ||
      parts.length >= 9000
    )
      return fail();
    parts.push(msg.part);
  }
  function attach(c: DataConnection) {
    if (closed || channel || c.serialization !== "json") {
      c.close();
      return;
    }
    channel = c;
    c.on("close", () => {
      if (!closed) fail();
    });
    c.on("error", fail);
    c.on("data", receive);
    c.on("open", async () => {
      try {
        const check = await comparison(c.peerConnection);
        if (!closed) {
          verified = true;
          progress("verify", check);
        }
      } catch {
        fail();
      }
    });
  }
  progress("opening");
  void import("peerjs")
    .then(({ Peer }) => {
      if (closed) return;
      peer = new Peer(host ? room : "tc-client-" + randomCode(), {
        secure: true,
        debug: 0,
        config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] },
      });
      peer.on("error", fail);
      peer.on("disconnected", () => {
        if (!channel?.open) fail();
      });
      peer.on("open", () => {
        if (closed) return;
        if (host) progress("waiting", room.slice(8));
        else
          attach(
            peer!.connect(room, { serialization: "json", reliable: true }),
          );
      });
      peer.on("connection", (c) => (host ? attach(c) : c.close()));
    })
    .catch(fail);
  return {
    cancel: () => end(),
    confirm: () => {
      if (!verified || local || closed || !channel?.open) return;
      local = true;
      channel.send("confirm");
      progress("waiting");
      void transmit();
    },
  };
}
