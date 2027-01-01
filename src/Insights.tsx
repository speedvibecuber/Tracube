import { useMemo } from "react";
import { profile } from "./profile";
import type { Attempt } from "./training";
import type { Translate } from "./Replay";
import { format } from "./timer";
export function Insights({
  list,
  t,
  global = false,
}: {
  list: Attempt[];
  t: Translate;
  global?: boolean;
}) {
  const s = useMemo(() => profile(list), [list]);
  if (!list.length) return null;
  const first = s.transitions[0];
  const percent = (n: number, d: number) => Math.round((n * 100) / d) + " %";
  return (
    <section className="insights">
      <h3>
        {global
          ? t("Profil 3×3 · Toutes les sessions", "3×3 profile · All sessions")
          : t("Régularité", "Consistency")}
      </h3>
      <dl>
        {global && (
          <>
            <div>
              <dt>{t("Meilleur", "Best")}</dt>
              <dd>{s.valid ? format(s.best) : "—"}</dd>
            </div>
            <div>
              <dt>{t("Moyenne", "Mean")}</dt>
              <dd>{s.valid ? format(s.mean) : "—"}</dd>
            </div>
            <div>
              <dt>{t("Médiane", "Median")}</dt>
              <dd>{s.valid ? format(s.middle) : "—"}</dd>
            </div>
            <div>
              <dt>{t("Résolutions", "Solves")}</dt>
              <dd>{list.length}</dd>
            </div>
          </>
        )}
        <div>
          <dt>DNF</dt>
          <dd>{list.filter((a) => a.penalty === "DNF").length}</dd>
        </div>
        {s.valid > 0 && (
          <div>
            <dt>{t("À ±10 % de la médiane", "Within 10% of median")}</dt>
            <dd>{percent(s.stable, s.valid)}</dd>
          </div>
        )}
        {s.difference !== undefined && (
          <div>
            <dt>
              {t(
                "Médiane · 12 derniers vs 12 précédents",
                "Median · last 12 vs previous 12",
              )}
            </dt>
            <dd>
              {s.difference > 0 ? "−" : s.difference < 0 ? "+" : ""}
              {format(Math.abs(s.difference))}
            </dd>
          </div>
        )}
        {s.n > 0 && (
          <>
            <div>
              <dt>{t("Coups moyens", "Mean moves")}</dt>
              <dd>{s.turns.toFixed(1)}</dd>
            </div>
            {global && (
              <div>
                <dt>{t("TPS moyen", "Mean TPS")}</dt>
                <dd>{s.tps.toFixed(2)}</dd>
              </div>
            )}
            <div
              title={t(
                "Part du temps hors pauses au-delà de 300 ms",
                "Share of time outside pauses beyond 300 ms",
              )}
            >
              <dt>{t("Fluidité", "Fluency")}</dt>
              <dd>{percent(s.fluid, 1)}</dd>
            </div>
          </>
        )}
      </dl>
      {s.transitions.length > 0 && (
        <>
          <h3>{t("Transitions · médianes", "Transitions · medians")}</h3>
          {s.transitions.map((row) => (
            <div key={row.name} className="phaseMeter">
              <span>{row.name}</span>
              <div>
                <i
                  style={{
                    width: (row.wait / Math.max(1, first.wait)) * 100 + "%",
                  }}
                />
              </div>
              <b>{format(row.wait)}</b>
            </div>
          ))}
        </>
      )}
      {list.length >= 5 && (
        <div className="tip">
          <h3>{t("Piste de progression", "Next focus")}</h3>
          {list.filter((a) => a.penalty === "DNF").length / list.length >= 0.15
            ? t(
                "Vise cinq résolutions sans DNF avant d’accélérer.",
                "Aim for five solves without a DNF before increasing speed.",
              )
            : first && first.wait >= 300
              ? first.name === "F2L"
                ? t(
                    "Anticipe la paire suivante pendant l’insertion. Le F2L infini cible cette pause.",
                    "Track the next pair during insertion. Infinite F2L targets this pause.",
                  )
                : t(
                    "Travaille la reconnaissance avant le premier coup de ",
                    "Practise recognition before the first move of ",
                  ) +
                  first.name +
                  "."
              : s.stable < s.valid * 0.6
                ? t(
                    "Travaille à cadence constante. Vise au moins 3 temps sur 5 à ±10 % de ta médiane.",
                    "Use a steady pace. Aim for 3 of 5 solves within 10% of your median.",
                  )
                : t(
                    "Vise une moyenne de 5 sous la médiane de ",
                    "Aim for an average of 5 below your median of ",
                  ) +
                  format(s.middle) +
                  "."}
        </div>
      )}
    </section>
  );
}
