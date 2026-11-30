import React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";

type SearchResult = {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  target: string;
  referenceText?: string;
  destinations?: Array<{ label: string; target: string }>;
  kind: "native";
};

/**
 * Recherche intelligente — type two letters and the system completes the rest.
 * Shared by every native register: server-side ranked suggestions (prefix first),
 * keyboard navigation, and one-click jump to the relevant native destination.
 */
export function SmartSearchBox({
  value,
  onChange,
  onPick,
  placeholder,
  className = "table-search smart-search",
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  onPick?: (result: SearchResult) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { t } = usePreferences();
  const [debounced, setDebounced] = useState(value);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLLabelElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), 200);
    return () => window.clearTimeout(timer);
  }, [value]);

  const search = trpc.workspace.search.useQuery(
    { query: debounced.trim() },
    { enabled: debounced.trim().length >= 2, placeholderData: previous => previous },
  );

  const results = useMemo(() => search.data || [], [search.data]);
  const needle = debounced.trim().toLocaleLowerCase();

  useEffect(() => setHighlight(0), [needle]);
  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function pick(result: SearchResult) {
    setOpen(false);
    if (onPick) onPick(result);
    else onChange(result.title);
  }

  const enriched = results as SearchResult[];

  return (
    <label className={className} ref={rootRef}>
      <Search size={16} />
      <input
        value={value}
        disabled={disabled}
        onChange={event => {
          onChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={event => {
          if (!open || !enriched.length) {
            if (event.key === "ArrowDown" && enriched.length) setOpen(true);
            return;
          }
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setHighlight(h => Math.min(enriched.length - 1, h + 1));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setHighlight(h => Math.max(0, h - 1));
          } else if (event.key === "Enter") {
            event.preventDefault();
            const result = enriched[Math.min(highlight, enriched.length - 1)];
            if (result) pick(result);
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
        placeholder={placeholder || t("اكتب حرفين للإكمال التلقائي…", "Tapez deux lettres pour l’auto-complétion…")}
        autoComplete="off"
      />
      <span className="smart-tag" title={t("بحث ذكي — اكتب حرفين ويكمل النظام الباقي", "Recherche intelligente — deux lettres suffisent")}>
        <Sparkles size={11} />
        {t("ذكي", "INTELLIGENT")}
      </span>
      {open && value.trim().length >= 2 && (
        <div className="smart-suggestions" role="listbox">
          {search.isFetching && <p className="smart-status">{t("جارٍ البحث…", "Recherche…")}</p>}
          {!search.isFetching && !enriched.length && (
            <p className="smart-status">{t("لا مقترحات — جرّب رمزًا أو اسمًا.", "Aucune suggestion — essayez un code ou un nom.")}</p>
          )}
          {enriched.slice(0, 8).map((result, index) => (
            <button
              key={result.id}
              type="button"
              role="option"
              aria-selected={index === highlight}
              className={`smart-suggestion ${index === highlight ? "highlighted" : ""}`}
              onMouseEnter={() => setHighlight(index)}
              onClick={() => pick(result)}
            >
              <span className="smart-suggestion-type">{result.type}</span>
              <span className="smart-suggestion-body">
                <strong>{highlightPrefix(result.title, needle)}</strong>
                <small>{result.subtitle}</small>
              </span>
              {!!result.destinations?.length && (
                <span className="smart-destinations">
                  {result.destinations.slice(0, 2).map(destination => (
                    <i
                      key={destination.target}
                      onClick={event => {
                        event.stopPropagation();
                        setOpen(false);
                        window.location.hash = `#/native/${encodeURIComponent(destination.target)}`;
                      }}
                    >
                      {destination.label}
                    </i>
                  ))}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </label>
  );
}

function highlightPrefix(title: string, needle: string) {
  if (!needle) return title;
  const index = title.toLocaleLowerCase().indexOf(needle);
  if (index < 0) return title;
  return (
    <>
      {title.slice(0, index)}
      <mark>{title.slice(index, index + needle.length)}</mark>
      {title.slice(index + needle.length)}
    </>
  );
}


