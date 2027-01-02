export function RecordBurst({
  label,
  animate,
}: {
  label: string;
  animate: boolean;
}) {
  return (
    <div className="record" role="status" aria-label={label}>
      <i className="pbStroke" data-animate={animate} aria-hidden />
    </div>
  );
}
