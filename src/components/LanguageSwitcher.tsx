import { Languages } from "lucide-react";
import {
  LANGUAGE_OPTIONS,
  usePreferences,
  type Language,
} from "@/lib/preferences";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = usePreferences();
  const current = LANGUAGE_OPTIONS.find(option => option.code === language);

  return (
    <label
      className={`language-switcher ${compact ? "compact" : ""}`}
      title={t("تغيير اللغة", "Changer la langue")}
    >
      <Languages size={compact ? 17 : 16} aria-hidden="true" />
      <span className="language-current" aria-hidden="true">
        {current?.short}
      </span>
      <select
        value={language}
        onChange={event => setLanguage(event.target.value as Language)}
        aria-label={t("تغيير اللغة", "Changer la langue")}
      >
        {LANGUAGE_OPTIONS.map(option => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
