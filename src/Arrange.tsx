import { useState, type CSSProperties } from "react";
import {
  Plus,
  Minus,
  Pin,
  ArrowRight,
  LayoutGrid,
  RotateCcw,
} from "lucide-react";
import {
  setStyle,
  move,
  canPlace,
  type Align,
  type Lane,
  type Widget,
  type Layouts,
  type Panel,
} from "./layout";
import type { Translate } from "./Replay";
import { palettes } from "./appearance";

type Props = {
  t: Translate;
  labels: Record<Panel, string>;
  lanes: Record<Lane, string>;
  layouts: Layouts;
  save: (l: Layouts) => void;
};
export function Arrange({ layouts, save, labels, lanes, t }: Props) {
  const items = layouts[layouts.current];
  const style = layouts.style?.[layouts.current] ?? {};
  const update = (next: Widget[]) =>
    save({ ...layouts, [layouts.current]: next });
  const [picked, select] = useState<Panel>();
  const [adding, add] = useState<Lane>();
  const active = items.find((w) => w.id === picked && w.visible && !w.pinned);
  function place(id: Panel, lane: Lane, before?: Panel) {
    if (!canPlace(id, lane, items)) return;
    const displayed = items.map((w) =>
      w.id === id ? { ...w, visible: true, minimized: false } : w,
    );
    update(move(displayed, id, lane, before));
    select(undefined);
    add(undefined);
  }
  function zone(lane: Lane) {
    const members = items.filter((w) => w.lane === lane && w.visible);
    const full = (lane === "top" || lane === "bottom") && members.length > 0;
    const side = lane === "left" || lane === "right";
    const options = items.filter(
      (w) => !w.visible && !w.pinned && canPlace(w.id, lane, items),
    );
    const canMove = active && canPlace(active.id, lane, items);
    return (
      <div className="mapZone" data-place={lane} key={lane}>
        <div className="zoneHead">
          {lanes[lane]}
          {side && <span>{members.length}</span>}
        </div>
        <div
          className="zoneStack"
          style={{ justifyContent: side ? style[lane] : undefined }}
        >
          {lane === "center" && (
            <div className="mapTime">
              <span style={{ fontSize: (style.clock ?? 100) + "%" }}>
                12<i>.</i>84
              </span>
            </div>
          )}
          {members.map((w) => (
            <button
              key={w.id}
              data-member={w.id}
              disabled={w.pinned}
              aria-pressed={active === w}
              title={labels[w.id]}
              onClick={() => {
                add(undefined);
                if (active === w) select(undefined);
                else if (active && canMove) place(active.id, lane, w.id);
                else select(w.id);
              }}
            >
              {w.pinned && <Pin />}
              {labels[w.id]}
            </button>
          ))}
          {!full &&
            (active ? (
              <button
                className="addHere"
                disabled={!canMove}
                aria-label={t("Placer", "Place") + " · " + lanes[lane]}
                onClick={() => place(active.id, lane)}
              >
                <ArrowRight />
              </button>
            ) : (
              <button
                className="addHere"
                disabled={!options.length}
                aria-pressed={adding === lane}
                aria-label={t("Ajouter", "Add") + " · " + lanes[lane]}
                onClick={() => add(adding === lane ? undefined : lane)}
              >
                <Plus />
              </button>
            ))}
        </div>
        {side && (
          <div className="mapAlign">
            {(["start", "center", "end"] as Align[]).map((v, i) => (
              <button
                key={v}
                title={
                  lanes[lane] +
                  " · " +
                  [t("Haut", "Top"), t("Milieu", "Middle"), t("Bas", "Bottom")][
                    i
                  ]
                }
                aria-pressed={(style[lane] ?? "start") === v}
                onClick={() => save(setStyle(layouts, { [lane]: v }))}
              >
                <i style={{ alignSelf: v }} />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="arrange">
      <div className="arrangeHeading">
        <LayoutGrid />
        {t("Disposition", "Layout")}
        <button
          aria-pressed={!style.flat}
          onClick={() => save(setStyle(layouts, { flat: !style.flat }))}
        >
          {style.flat ? t("Sans cadre", "Frameless") : t("Cartes", "Cards")}
        </button>
      </div>
      <div className="clockSizing" data-widget="timer">
        <label>
          {t("Chrono", "Timer")}
          <input
            aria-label={t("Taille du chrono", "Timer size")}
            type="range"
            min="55"
            max="155"
            step="5"
            value={style.clock ?? 100}
            onChange={(e) =>
              save(setStyle(layouts, { clock: e.target.valueAsNumber }))
            }
          />
          <output>{style.clock ?? 100}%</output>
        </label>
        <label>
          {t("Colonnes", "Columns")}
          <input
            aria-label={t("Largeur des colonnes", "Column width")}
            type="range"
            min="16"
            max="26"
            value={style.rail ?? 20}
            onChange={(e) =>
              save(setStyle(layouts, { rail: e.target.valueAsNumber }))
            }
          />
          <output>{style.rail ?? 20}%</output>
        </label>
      </div>
      <div
        className="mapDesk"
        style={{ "--rail-share": (style.rail ?? 20) + "%" } as CSSProperties}
      >
        {zone("left")}
        <div className="mapCenter">
          {zone("top")}
          {zone("center")}
          {zone("bottom")}
        </div>
        {zone("right")}
      </div>
      {adding ? (
        <div className="addList">
          <strong>{lanes[adding]}</strong>
          {items
            .filter(
              (w) => !w.visible && !w.pinned && canPlace(w.id, adding, items),
            )
            .map((w) => (
              <button key={w.id} onClick={() => place(w.id, adding)}>
                <Plus />
                {labels[w.id]}
              </button>
            ))}
        </div>
      ) : active ? (
        <div className="moveActions">
          <strong>{labels[active.id]}</strong>
          <button
            onClick={() => {
              update(
                items.map((w) =>
                  w.id === active.id ? { ...w, visible: false } : w,
                ),
              );
              select(undefined);
            }}
          >
            <Minus />
            {t("Retirer", "Remove")}
          </button>
          <small>
            {t(
              "Choisissez une destination ou touchez à nouveau pour annuler.",
              "Choose a destination or tap again to cancel.",
            )}
          </small>
        </div>
      ) : (
        <small>
          {t(
            "Sélectionnez un widget, puis sa destination. Utilisez + pour en ajouter un.",
            "Select a widget, then a destination. Use + to add one.",
          )}
        </small>
      )}
    </div>
  );
}

export function Preferences({
  item,
  patch,
  t,
  label,
  quick = false,
}: {
  quick?: boolean;
  item: Widget;
  patch: (p: Partial<Widget>) => void;
  t: Translate;
  label: string;
}) {
  const {
    id,
    accent,
    seconds = 15,
    quota = 20,
    pinned,
    limit,
    hidden = [],
  } = item;
  const scope =
    id === "last"
      ? [5, 12, 20, 50]
      : id === "recent"
        ? [5, 10, 20, 50, 100, 500]
        : [12, 50, 100, 500, 0];
  return (
    <details className="tune" open={quick || undefined}>
      <summary>
        {t("Personnaliser", "Customize")} · {label}
      </summary>
      <fieldset disabled={pinned}>
        <label>
          {t("Largeur", "Width")}{" "}
          <select
            aria-label={t("Largeur", "Width") + " · " + label}
            value={item.width ?? 100}
            onChange={(e) => patch({ width: Number(e.target.value) })}
          >
            {[55, 65, 75, 85, 90, 95, 100].map((n) => (
              <option key={n} value={n}>
                {n}%
              </option>
            ))}
          </select>
        </label>
        {quick && id === "scramble" && (
          <label>
            {t("Taille du texte", "Text size")}
            <select
              value={item.size}
              onChange={(e) => patch({ size: Number(e.target.value) })}
            >
              {Array.from({ length: 11 }, (_, i) => 75 + i * 5).map((n) => (
                <option key={n} value={n}>
                  {n}%
                </option>
              ))}
            </select>
          </label>
        )}
        {id !== "means" && (
          <label>
            {t("Hauteur", "Height")}
            <select
              aria-label={t("Hauteur", "Height") + " · " + label}
              value={item.height ?? 0}
              onChange={(e) =>
                patch({ height: Number(e.target.value) || undefined })
              }
            >
              {[0, 100, 130, 160, 190, 220, 260, 300, 360, 420, 500, 600].map(
                (n) => (
                  <option key={n} value={n}>
                    {n ? n + " px" : "Auto"}
                  </option>
                ),
              )}
            </select>
          </label>
        )}
        <div className="swatches">
          {[undefined, ...palettes.slice(0, 6)].map((value, i) => (
            <button
              key={i}
              style={{ backgroundColor: value }}
              aria-label={value ?? t("Accent du site", "Site accent")}
              aria-pressed={accent === value}
              onClick={() => patch({ accent: value })}
            >
              {!value && <RotateCcw aria-hidden size={14} />}
            </button>
          ))}
        </div>
        {["goals", "ladder"].includes(id) && (
          <label>
            {t("Seuil (s)", "Target (s)")}
            <input
              type="number"
              step=".1"
              min=".1"
              defaultValue={seconds}
              onBlur={(e) => {
                const n = e.target.valueAsNumber;
                if (n > 0) patch({ seconds: n });
                else e.target.value = String(seconds);
              }}
            />
          </label>
        )}
        {id === "ladder" && (
          <label>
            {t("Seuils en secondes", "Thresholds in seconds")}
            <input
              type="text"
              placeholder="9 12 15 18 21"
              defaultValue={item.thresholds?.join(" ")}
              onBlur={(e) => {
                const values = e.target.value
                  .trim()
                  .split(/[ ,;]+/)
                  .map(Number);
                const ok =
                  values.length <= 10 &&
                  values.every((n) => Number.isFinite(n) && n > 0);
                const next = ok
                  ? [...new Set(values)].sort((a, b) => a - b)
                  : undefined;
                e.target.value = next?.join(" ") ?? "";
                patch({ thresholds: next });
              }}
            />
          </label>
        )}
        {id === "goals" && (
          <>
            <label>
              {t("Objectif Ao5 (s)", "Ao5 target (s)")}
              <input
                type="number"
                step=".1"
                min=".1"
                defaultValue={item.ao5 ?? seconds}
                onBlur={(e) => {
                  const n = e.target.valueAsNumber;
                  if (n > 0) patch({ ao5: n });
                  else e.target.value = String(item.ao5 ?? seconds);
                }}
              />
            </label>
            <label>
              {t("Temps sous le seuil", "Solves below target")}
              <input
                type="number"
                min="1"
                defaultValue={item.subCount ?? Math.ceil(quota / 2)}
                onBlur={(e) => {
                  const n = e.target.valueAsNumber;
                  if (n > 0 && Number.isInteger(n)) patch({ subCount: n });
                  else
                    e.target.value = String(
                      item.subCount ?? Math.ceil(quota / 2),
                    );
                }}
              />
            </label>
          </>
        )}
        {id === "goals" && (
          <label>
            {t("Résolutions par jour", "Solves per day")}
            <input
              type="number"
              min="1"
              defaultValue={quota}
              onBlur={(e) => {
                const n = e.target.valueAsNumber;
                if (Number.isInteger(n) && n > 0) patch({ quota: n });
                else e.target.value = String(quota);
              }}
            />
          </label>
        )}
        {[
          "recent",
          "last",
          "distribution",
          "summary",
          "trend",
          "ladder",
        ].includes(id) && (
          <label>
            {t("Nombre de temps", "Solve count")}
            <select
              value={
                limit ??
                (id === "last"
                  ? 12
                  : id === "trend"
                    ? 50
                    : id === "recent"
                      ? 50
                      : 0)
              }
              onChange={(e) => patch({ limit: Number(e.target.value) })}
            >
              {scope.map((v) => (
                <option key={v} value={v}>
                  {v || t("Tous", "All")}
                </option>
              ))}
            </select>
          </label>
        )}
        {id === "means" && (
          <div className="metricsChoice">
            {["Ao5", "Ao12", "Best", "Mean"].map((key, i) => (
              <button
                key={key}
                aria-pressed={!hidden.includes(key)}
                disabled={!hidden.includes(key) && hidden.length === 3}
                onClick={() =>
                  patch({
                    hidden: hidden.includes(key)
                      ? hidden.filter((x) => x !== key)
                      : [...hidden, key],
                  })
                }
              >
                {[key, key, "PB", t("Moyenne", "Mean")][i]}
              </button>
            ))}
          </div>
        )}
      </fieldset>
    </details>
  );
}
