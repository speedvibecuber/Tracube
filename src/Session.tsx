import { useEffect, useRef, useState, useLayoutEffect } from "react";
import type { TwistyPlayer } from "cubing/twisty";
import { scramble } from "./cube";
import {
  events,
  eventNames,
  localCube,
  makeScramble,
  puzzle,
  type EventID,
} from "./events";
import type { Translate } from "./Replay";

export function useSession(event: EventID, count: number) {
  const [gan, shuffle] = useState(() => scramble());
  const [batch, set] = useState<string[][]>([]);
  const [error, fail] = useState(false);
  const [index, focus] = useState(0);
  const generation = useRef(0);
  function generate() {
    const stamp = ++generation.current;
    fail(false);
    focus(0);
    set([]);
    if (localCube(event)) {
      shuffle(scramble());
      return;
    }
    // Discard stale generations if a user switches events while a solver is loading.
    void (async () => {
      const result: string[][] = [];
      for (let i = 0; i < (event === "333mbf" ? count : 1); i++) {
        result.push(await makeScramble(event));
        if (stamp !== generation.current) return;
      }
      set(result);
    })().catch(() => {
      if (stamp === generation.current) fail(true);
    });
  }
  useLayoutEffect(() => {
    generate();
    return () => {
      generation.current++;
    };
  }, [event, count]);
  const mix = localCube(event) ? gan : (batch[index] ?? []);
  return { mix, gan, shuffle, batch, index, focus, generate, error };
}

export function EventIcon({ id }: { id: EventID }) {
  return (
    <img
      className="eventIcon"
      width={26}
      height={26}
      src={import.meta.env.BASE_URL + "events/" + id + ".svg"}
      alt=""
    />
  );
}
export function EventMenu({
  id,
  choose,
  t,
  count,
  resize,
}: {
  id: EventID;
  choose: (id: EventID) => void;
  t: Translate;
  count: number;
  resize: (n: number) => void;
}) {
  return (
    <>
      <div className="eventGrid">
        {events.map((key) => (
          <button
            key={key}
            aria-pressed={key === id}
            onClick={() => choose(key)}
          >
            <EventIcon id={key} />
            {eventNames[key]}
          </button>
        ))}
      </div>
      {id === "333mbf" && (
        <label>
          {t("Nombre de cubes", "Cube count")}
          <select
            value={count}
            onChange={(e) => resize(Number(e.target.value))}
          >
            {Array.from({ length: 99 }, (_, i) => (
              <option key={i}>{i + 2}</option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
let gpu: boolean | undefined;
export function PuzzleView({
  event,
  net,
  alg,
  t,
}: {
  event: EventID;
  net: boolean;
  alg: string;
  t: Translate;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const player = useRef<TwistyPlayer | undefined>(undefined);
  const [failed, fail] = useState(false);
  const current = useRef(alg);
  current.current = alg;
  useEffect(() => {
    let stopped = false;
    const host = ref.current!;
    fail(false);
    void import("cubing/twisty")
      .then(({ TwistyPlayer }) => {
        if (stopped) return;
        if (gpu === undefined)
          gpu = !!document.createElement("canvas").getContext("webgl2");
        const flat = net || !gpu || event === "clock";
        const view = new TwistyPlayer({
          puzzle: puzzle[event],
          experimentalSetupAlg: current.current,
          visualization: flat ? "2D" : "3D",
          controlPanel: "none",
          background: "none",
          hintFacelets: "none",
          viewerLink: "none",
          experimentalMovePressInput: "none",
        });
        host.replaceChildren(view);
        player.current = view;
      })
      .catch(() => {
        if (!stopped) fail(true);
      });
    return () => {
      stopped = true;
      player.current = undefined;
      host.replaceChildren();
    };
  }, [event, net]);
  useEffect(() => {
    if (player.current) player.current.experimentalSetupAlg = alg;
  }, [alg]);
  return (
    <div ref={ref} className="puzzleView" aria-label={eventNames[event]}>
      {failed ? t("Aperçu indisponible", "Preview unavailable") : null}
    </div>
  );
}
