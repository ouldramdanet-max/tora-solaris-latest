import { Network } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`brand ${compact ? "brand-compact" : ""}`}
      aria-label="TORA Universal Living Civilization"
    >
      <span className="brand-mark">
        <Network size={compact ? 19 : 24} strokeWidth={1.7} />
      </span>
      <span className="brand-word">
        <strong>TORA</strong>
        <span>UNIVERSAL</span>
      </span>
      {!compact && <span className="brand-version">V29</span>}
    </div>
  );
}
