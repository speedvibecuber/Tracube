import { useEffect, useRef, useState } from "react";
import type { Peer, DataConnection } from "peerjs";
import { scramble } from "./cube";
import type { Attempt } from "./training";
import { format } from "./timer";
import type { Translate } from "./Replay";
import { Copy, Swords } from "lucide-react";

type Score = { ms: number; penalty: Attempt["penalty"] };
type Round = {
  n: number;
  mix: string[];
  mine?: Score;
  other?: Score;
  id?: string;
  wins: number;
  losses: number;
};
const score = (s: Score) =>
  s.penalty === "DNF" ? Infinity : s.ms + (s.penalty === "+2" ? 2000 : 0);
const winner = (r: Round) =>
  r.mine && r.other ? Math.sign(score(r.other) - score(r.mine)) || 0 : 0;
const roomId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 12);
const prefix = "tracube-v1-";

// Keep all writes to the round in order, even when both players finish in one frame.
export function useBattle() {
  const [round, render] = useState<Round>();
  const [state, status] = useState<
    "idle" | "connecting" | "waiting" | "live" | "error"
  >("idle");
  const [code, setCode] = useState(""),
    [host, setHost] = useState(false);
  const current = useRef<Round | undefined>(undefined),
    peer = useRef<Peer | undefined>(undefined),
    channel = useRef<DataConnection | undefined>(undefined);
  const generation = useRef(0),
    timeout = useRef(0);
  function update(r?: Round) {
    current.current = r;
    render(r);
  }
  function cleanup() {
    generation.current++;
    clearTimeout(timeout.current);
    channel.current?.close();
    peer.current?.destroy();
    channel.current = undefined;
    peer.current = undefined;
  }
  useEffect(() => cleanup, []);
  function leave(error = false) {
    cleanup();
    update();
    status(error ? "error" : "idle");
    setCode("");
  }
  function begin(mix: string[]) {
    const prev = current.current;
    if (prev && (!prev.mine || !prev.other)) return;
    const result = prev ? winner(prev) : 0;
    update({
      n: (prev?.n ?? 0) + 1,
      mix,
      wins: (prev?.wins ?? 0) + Number(result > 0),
      losses: (prev?.losses ?? 0) + Number(result < 0),
    });
  }
  function send(data: unknown) {
    try {
      if (!channel.current?.open) throw Error();
      channel.current.send(data);
    } catch {
      leave(true);
    }
  }
  function next() {
    const prev = current.current;
    if (prev && (!prev.mine || !prev.other)) return;
    const mix = scramble();
    begin(mix);
    send({ type: "round", n: current.current!.n, mix });
  }
  function submit(a: Attempt) {
    const r = current.current;
    if (
      !r ||
      (r.id && a.id !== r.id) ||
      a.scramble.join(" ") !== r.mix.join(" ") ||
      a.status !== "ok"
    )
      return;
    const mine = { ms: Math.round(a.ms), penalty: a.penalty };
    update({ ...r, id: a.id, mine });
    send({ type: "time", n: r.n, ...mine });
  }
  async function start(invite?: string) {
    leave();
    const token = generation.current,
      owner = !invite,
      id = invite || roomId();
    setHost(owner);
    status("connecting");
    const alive = () => token === generation.current;
    const fail = () => {
      if (alive()) leave(true);
    };
    timeout.current = window.setTimeout(fail, 20000);
    try {
      const { Peer } = await import("peerjs");
      if (!alive()) return;
      const p = (peer.current = new Peer(prefix + (owner ? id : roomId()), {
        secure: true,
        debug: 0,
      }));
      p.on("error", fail);
      p.on("close", fail);
      p.on("disconnected", () => {
        if (!channel.current?.open) fail();
      });
      function attach(c: DataConnection) {
        if (!alive() || channel.current || c.serialization !== "json") {
          c.close();
          return;
        }
        channel.current = c;
        c.on("error", fail);
        c.on("close", fail);
        c.on("open", () => {
          if (!alive()) return;
          clearTimeout(timeout.current);
          status("live");
          if (owner) next();
        });
        c.on("data", (raw) => {
          if (!alive() || !raw || typeof raw !== "object") return;
          const msg = raw as Record<string, unknown>,
            r = current.current;
          if (
            !owner &&
            msg.type === "round" &&
            msg.n === (r?.n ?? 0) + 1 &&
            Array.isArray(msg.mix) &&
            msg.mix.length === 20 &&
            msg.mix.every(
              (m) => typeof m === "string" && /^[UFRLDB]['2]?$/.test(m),
            )
          )
            begin(msg.mix);
          if (
            r &&
            msg.type === "time" &&
            msg.n === r.n &&
            typeof msg.ms === "number" &&
            Number.isInteger(msg.ms) &&
            msg.ms >= 0 &&
            msg.ms <= 86400000 &&
            (msg.penalty === "ok" ||
              msg.penalty === "+2" ||
              msg.penalty === "DNF")
          )
            update({ ...r, other: { ms: msg.ms, penalty: msg.penalty } });
        });
      }
      p.on("connection", (c) => {
        if (owner) attach(c);
        else c.close();
      });
      p.on("open", () => {
        if (!alive()) return;
        if (owner) {
          clearTimeout(timeout.current);
          setCode(id);
          status("waiting");
        } else
          attach(
            p.connect(prefix + id, { serialization: "json", reliable: true }),
          );
      });
    } catch {
      fail();
    }
  }
  return { state, host, round, code, start, leave, submit, next };
}
type Battle = ReturnType<typeof useBattle>;
export function BattleLobby({
  battle: b,
  t,
  close,
}: {
  battle: Battle;
  t: Translate;
  close: () => void;
}) {
  const [id, edit] = useState(""),
    [copied, confirm] = useState(false);
  const r = b.round;
  const value = (s?: Score) =>
    s ? format(score(s)) + (s.penalty === "+2" ? " +2" : "") : "—";
  return (
    <section className="battleLobby">
      {b.state === "idle" || b.state === "error" ? (
        <>
          <h3>3×3 · 1 vs 1</h3>
          {b.state === "error" && (
            <p role="alert">
              {t(
                "Liaison interrompue. Vérifiez le code et votre connexion.",
                "Disconnected. Check the code and your network.",
              )}
            </p>
          )}
          <button className="primary" onClick={() => b.start()}>
            <Swords />
            {t("Créer un duel", "Create battle")}
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (/^[a-f0-9]{12}$/.test(id)) b.start(id);
            }}
          >
            <input
              aria-label="Code"
              placeholder={t("Code du duel", "Battle code")}
              maxLength={12}
              value={id}
              onChange={(e) => edit(e.target.value.trim().toLowerCase())}
            />
            <button disabled={!/^[a-f0-9]{12}$/.test(id)}>
              {t("Rejoindre", "Join")}
            </button>
          </form>
          <small>
            {t(
              "Partagez le code avec un proche. Connexion WebRTC via PeerJS. Votre adresse IP peut être visible par l’autre joueur. Seuls le mélange, les temps et les pénalités sont échangés.",
              "Share the code with a friend. WebRTC via PeerJS can expose your IP to the other player. Only the scramble, times and penalties are exchanged.",
            )}
          </small>
        </>
      ) : (
        <>
          {r ? (
            <>
              <h3>
                {t("Manche", "Round")} {r.n} · {r.wins + Number(winner(r) > 0)}{" "}
                – {r.losses + Number(winner(r) < 0)}
              </h3>
              <div>
                <span>
                  {t("Vous", "You")}
                  <b>{value(r.mine)}</b>
                </span>
                <span>
                  {t("Adversaire", "Opponent")}
                  <b>{value(r.other)}</b>
                </span>
              </div>
              {r.mine && r.other ? (
                <>
                  <b>
                    {winner(r) > 0
                      ? t("Gagné", "Won")
                      : winner(r) < 0
                        ? t("Perdu", "Lost")
                        : t("Égalité", "Draw")}
                  </b>
                  {b.host ? (
                    <button className="primary" onClick={() => b.next()}>
                      {t("Manche suivante", "Next round")}
                    </button>
                  ) : (
                    <small>
                      {t(
                        "L’hôte lance la prochaine manche.",
                        "Waiting for the host to start the next round.",
                      )}
                    </small>
                  )}
                </>
              ) : r.mine ? (
                <small>
                  {t(
                    "En attente de l’autre temps…",
                    "Waiting for the other time…",
                  )}
                </small>
              ) : (
                <button className="primary" onClick={close}>
                  {t("Aller au chrono", "Go to timer")}
                </button>
              )}
            </>
          ) : b.code ? (
            <>
              <small>
                {t("En attente du deuxième joueur…", "Waiting for player two…")}
              </small>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(b.code);
                    confirm(true);
                  } catch {}
                }}
              >
                <code>{b.code}</code>
                <Copy />
                {copied && "✓"}
              </button>
            </>
          ) : (
            <small>{t("Connexion…", "Connecting…")}</small>
          )}
          <button onClick={() => b.leave()}>
            {t("Quitter le duel", "Leave battle")}
          </button>
        </>
      )}
    </section>
  );
}
