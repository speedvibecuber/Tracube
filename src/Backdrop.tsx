import { memo, useEffect, useRef, useState } from "react";
import Dexie, { type Table } from "dexie";
import { useLiveQuery } from "dexie-react-hooks";
import { ImagePlus, Trash2 } from "lucide-react";
import type { Translate } from "./Replay";

// The file belongs to this browser, and never enters a solve backup.
const db = new Dexie("tracube-appearance");
db.version(1).stores({ media: "" });
const media: Table<File, string> = db.table("media");
const allowed = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/webm",
];
export function LocalPicker({
  t,
  onImport,
  fill,
  onFill,
}: {
  t: Translate;
  onImport: () => void;
  fill: boolean;
  onFill: (value: boolean) => void;
}) {
  const file = useLiveQuery(() => media.get("background"));
  const [error, warn] = useState("");
  const [busy, working] = useState(false);
  async function save(next?: File) {
    const failed = t(
      "Impossible de conserver ce fichier. Vérifiez le format et l’espace disponible.",
      "Could not store this file. Check its format and available space.",
    );
    warn("");
    working(true);
    try {
      if (!next) {
        await media.delete("background");
        return;
      }
      if (!allowed.includes(next.type)) throw Error();
      const url = URL.createObjectURL(next);
      try {
        if (next.type.startsWith("video/")) {
          const video = document.createElement("video");
          video.muted = true;
          await new Promise<void>((resolve, reject) => {
            video.onloadeddata = () => resolve();
            video.onerror = reject;
            video.src = url;
          });
        } else {
          const image = new Image();
          image.src = url;
          await image.decode();
        }
      } finally {
        URL.revokeObjectURL(url);
      }
      await media.put(next, "background");
      onImport();
    } catch {
      warn(failed);
    } finally {
      working(false);
    }
  }
  return (
    <div className="mediaPicker">
      <div>
        <label className="upload">
          <ImagePlus />
          {file
            ? t("Remplacer", "Replace")
            : t("Image ou vidéo", "Image or video")}
          <input
            type="file"
            className="sr"
            disabled={busy}
            accept={allowed.join(",")}
            onChange={(e) => {
              const next = e.currentTarget.files?.[0];
              if (next) void save(next);
              e.currentTarget.value = "";
            }}
          />
        </label>
        {file && (
          <button
            disabled={busy}
            title={t("Retirer le fond", "Remove wallpaper")}
            onClick={() => void save()}
          >
            <Trash2 />
          </button>
        )}
      </div>
      <small>
        {error ||
          file?.name ||
          t(
            "Stockage local · JPG, PNG, WebP, AVIF, MP4 ou WebM",
            "Stored locally · JPG, PNG, WebP, AVIF, MP4 or WebM",
          )}
      </small>
      {file?.type.startsWith("image/") && (
        <label>
          {t("Cadrage", "Framing")}
          <select
            value={fill ? "cover" : "contain"}
            onChange={(e) => onFill(e.target.value === "cover")}
          >
            <option value="contain">{t("Image entière", "Whole image")}</option>
            <option value="cover">{t("Remplir l’écran", "Fill screen")}</option>
          </select>
        </label>
      )}
    </div>
  );
}

export function LocalBackdrop({ paused }: { paused: boolean }) {
  const file = useLiveQuery(() => media.get("background"));
  const [url, setUrl] = useState("");
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const sync = () => {
      if (paused || document.hidden) video.pause();
      else void video.play().catch(() => {});
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [url, paused]);
  if (!file || !url) return null;
  return (
    <div className="localBackdrop" aria-hidden>
      {file.type.startsWith("video/") ? (
        <video src={url} ref={ref} muted playsInline loop preload="auto" />
      ) : (
        <img src={url} alt="" />
      )}
    </div>
  );
}

// Two phases of the same topographic drawing drift independently. Only
// the parent layers move. SVG paths do not change between animation frames.
const lines = Array.from({ length: 42 }, (_, i) => {
  const s = i / 41;
  return (
    <path
      key={i}
      opacity={Math.sin(Math.PI * s) ** 0.7}
      d={`M-120 ${100 + s * 300}
 C 120 ${120 + s * 410} ${165 + s * 260} ${785 - s * 85} ${555 + s * 285} ${718 + s * 180}
 S 1340 ${744 - s * 320} 1700 ${940 - s * 220}`}
    />
  );
});
export const Relief = memo(function Relief({ paused }: { paused: boolean }) {
  return (
    <div className="relief" aria-hidden data-paused={paused}>
      {[0, 1].map((n) => (
        <svg
          key={n}
          viewBox="0 0 1600 960"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.15"
          preserveAspectRatio="none"
        >
          {lines}
        </svg>
      ))}
    </div>
  );
});
