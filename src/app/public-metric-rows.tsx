import type { ComponentProps } from "react";
import { PublicIcon } from "./public-icon";

export type PublicMetric = {
  label: string;
  value: number | string;
  icon: ComponentProps<typeof PublicIcon>["name"];
  tone?: "wins" | "draws" | "losses";
  description?: string;
};

export function PublicMetricRows({ metrics }: { metrics: readonly PublicMetric[] }) {
  return (
    <dl className="club-metric-rows">
      {metrics.map(({ label, value, icon, tone, description }) => (
        <div className={tone} key={label}>
          <dt><PublicIcon name={icon} /><span>{label}</span></dt>
          <dd>{value}</dd>
          {description && <dd className="club-metric-description">{description}</dd>}
        </div>
      ))}
    </dl>
  );
}
