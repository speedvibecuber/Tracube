import { useEffect, useMemo, useState } from "react";
import { Download, SlidersHorizontal, UserRound } from "lucide-react";
import { account } from "./account";
import { time } from "./analysis";
import { format } from "./timer";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";
import {
  loadCard,
  saveCard,
  cardStats,
  metrics,
  metricName,
  toggleStat,
  type Metric,
} from "./scorecard";
export function ProfileCard({
  list,
  t,
  name,
  rename,
}: {
  list: Attempt[];
  t: Translate;
  name: string;
  rename: (name: string) => void;
}) {
  const [card, set] = useState(loadCard),
    [open, edit] = useState(false);
  const title =
    (card.name ?? name).trim() ||
    account?.name ||
    t("Mon profil", "My profile");
  useEffect(() => {
    window.addEventListener("tracube-card", refresh);
    function refresh() {
      set(loadCard());
    }
    return () => window.removeEventListener("tracube-card", refresh);
  }, []);
  function change(v: Partial<typeof card>) {
    set(saveCard({ ...card, name: card.name ?? name, ...v }));
  }
  useEffect(() => {
    if (!account) return;
    const timeout = setTimeout(
      () => window.dispatchEvent(new Event("tracube-push")),
      1500,
    );
    return () => clearTimeout(timeout);
  }, [card]);
  const stats = useMemo(
    () =>
      cardStats(
        list.map((a) => ({
          time: time(a),
          tps:
            a.ms > 0 &&
            a.moves.length &&
            !a.manualStop &&
            (!a.mobile || a.mobile.verified)
              ? (1000 * a.moves.length) / a.ms
              : undefined,
        })),
        format,
      ),
    [list],
  );
  const label = (k: Metric) => metricName(k, card.n, t("fr", "en") === "fr");
  const value = (k: Metric) => stats(k, card.n);
  function download() {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 456;
    const g = c.getContext("2d")!;
    const tint = g.createLinearGradient(0, 0, c.width, 0);
    tint.addColorStop(0, "#b397ff");
    tint.addColorStop(1, "#69aeff");
    g.fillStyle = "#15151c";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = tint;
    g.fillRect(0, 0, c.width, 10);
    g.font = "600 56px sans-serif";
    g.fillText(title, 52, 108, 700);
    g.textAlign = "right";
    g.font = "bold 36px sans-serif";
    g.fillText("tracube", 1028, 100);
    g.textAlign = "left";
    g.font = "26px sans-serif";
    g.fillStyle = "#babaca";
    g.fillText(t("3×3 · Toutes les sessions", "3×3 · All sessions"), 52, 168);
    card.fields.forEach((k, i) => {
      const x = 52 + (i * 976) / card.fields.length;
      g.fillStyle = "#babaca";
      g.font = "30px sans-serif";
      g.fillText(label(k), x, 293);
      g.fillStyle = "#fafaff";
      g.font = "600 53px monospace";
      g.fillText(value(k), x, 367, 976 / card.fields.length - 12);
    });
    const a = document.createElement("a");
    a.href = c.toDataURL();
    a.download = "Tracube.png";
    a.click();
  }
  return (
    <div className="cardEditor">
      <article className="statCard">
        <div className="cardName">
          <UserRound />
          <strong>{title}</strong>
          <b>tracube</b>
        </div>
        <small>{t("3×3 · Toutes les sessions", "3×3 · All sessions")}</small>
        <dl>
          {card.fields.map((k) => (
            <div key={k}>
              <dt>{label(k)}</dt>
              <dd>{value(k)}</dd>
            </div>
          ))}
        </dl>
      </article>
      <div className="cardControls">
        <button aria-expanded={open} onClick={() => edit(!open)}>
          <SlidersHorizontal />
          {t("Personnaliser", "Customize")}
        </button>
        <button onClick={download}>
          <Download />
          {t("Exporter en PNG", "Save PNG")}
        </button>
      </div>
      <label>
        {t("Pseudo", "Name")}
        <input
          type="text"
          maxLength={24}
          value={card.name ?? name}
          placeholder={account?.name}
          onChange={(e) => {
            rename(e.target.value);
            change({ name: e.target.value });
          }}
        />
      </label>
      {open && (
        <fieldset>
          <legend>
            {t("Indicateurs", "Metrics")} · {card.fields.length}/4
          </legend>
          {metrics.map((k) => (
            <button
              key={k}
              aria-pressed={card.fields.includes(k)}
              onClick={() => {
                change({ fields: toggleStat(card.fields, k) });
              }}
            >
              {k === "aox" ? t("Ao libre", "Custom Ao") : label(k)}
            </button>
          ))}
          <label>
            {t("Ao libre · nombre de temps", "Custom Ao · number of solves")}
            <input
              key={card.n}
              type="number"
              min={5}
              max={1000}
              defaultValue={card.n}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const n = Math.min(
                  1000,
                  Math.max(5, Math.round(Number(e.target.value) || 25)),
                );
                change({
                  n,
                  fields: card.fields.includes("aox")
                    ? card.fields
                    : toggleStat(card.fields, "aox"),
                });
                e.target.value = String(n);
              }}
            />
          </label>
        </fieldset>
      )}
    </div>
  );
}
