import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Session, ViewState } from "@contracts/session";
import {
  accessibleCivilizationWorlds,
  type CivilizationWorldId,
} from "@contracts/civilization";
import { AppIcon } from "@/lib/icons";
import { usePreferences } from "@/lib/preferences";

export default function WorldPage({
  worldId,
  session,
  navigate,
}: {
  worldId: Extract<CivilizationWorldId, "studio" | "trust">;
  session: Session;
  navigate: (view: ViewState) => void;
}) {
  const { language, t } = usePreferences();
  const world = accessibleCivilizationWorlds(session).find(entry => entry.id === worldId);
  const DirectionIcon = language === "ar" ? ArrowLeft : ArrowRight;

  if (!world) return null;

  return (
    <div className="native-page page-enter world-page">
      <div className="page-heading">
        <div>
          <span className="system-kicker">TORA / UNIVERSAL LIVING CIVILIZATION</span>
          <h1>{t(world.ar, world.fr, world.en, world.kab)}</h1>
          <p>{t(world.descriptionAr, world.descriptionFr)}</p>
        </div>
        <button className="secondary-button" onClick={() => navigate({ kind: "native", target: "gateway" })}>
          <DirectionIcon size={16} />
          {t("البوابة الجامعة", "Passerelle universelle")}
        </button>
      </div>

      <div className="world-page-intro">
        <AppIcon name={world.icon} size={34} strokeWidth={1.35} />
        <div>
          <span>{t(world.categoryAr, world.categoryFr)}</span>
          <h2>{t("وظائف مترابطة، لا أيقونات معزولة", "Des fonctions reliées, pas des icônes isolées")}</h2>
          <p>{t("افتح وظيفة لإكمال عملك داخل الصفحة الفعلية. يمكنك العودة إلى البوابة الجامعة في أي وقت.", "Ouvrez une fonction pour travailler dans sa page réelle. La passerelle universelle reste accessible à tout moment.")}</p>
        </div>
      </div>

      <div className="world-function-list">
        {world.items.map((entry, index) => (
          <button key={entry.id} data-world-item={entry.id} onClick={() => navigate({ kind: "native", target: entry.target })}>
            <span className="world-function-index">{String(index + 1).padStart(2, "0")}</span>
            <AppIcon name={entry.icon} size={24} strokeWidth={1.45} />
            <span>
              <strong>{t(entry.ar, entry.fr, entry.en, entry.kab)}</strong>
              <small>{t(entry.descriptionAr, entry.descriptionFr)}</small>
            </span>
            <DirectionIcon size={18} />
          </button>
        ))}
      </div>
    </div>
  );
}
