import { Trophy } from "lucide-react";
export function RecordBurst({
  label,
  animate,
}: {
  label: string;
  animate: boolean;
}) {
  return (
    <div className="record" role="status">
      <span>
        <Trophy />
        {label}
      </span>
      {animate && (
        <div className="pulse" aria-hidden>
          {Array.from({ length: 34 }, (_, i) => (
            <i
              key={i}
              style={{
                transform: "rotate(" + i * 137.5 + "deg)",
                animationDelay: (i % 8) * 32 + "ms",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
