import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus } from "lucide-react";
import type { Session, ViewState } from "@contracts/session";
import {
  accessibleCivilizationWorlds,
  type CivilizationWorldId,
} from "@contracts/civilization";
import { AppIcon } from "@/lib/icons";
import { usePreferences } from "@/lib/preferences";

const CENTER = { x: 43, y: 52 };
const POSITIONS: Record<CivilizationWorldId, { x: number; y: number }> = {
  nexus: { x: 43, y: 25 },
  intelligence: { x: 72, y: 34 },
  mesh: { x: 69, y: 70 },
  connect: { x: 43, y: 80 },
  studio: { x: 16, y: 70 },
  trust: { x: 14, y: 34 },
};

function pointStyle(point: { x: number; y: number }): CSSProperties {
  return { left: `${point.x}%`, top: `${point.y}%` };
}

export default function CivilizationHome({
  session,
  navigate,
}: {
  session: Session;
  navigate: (view: ViewState) => void;
}) {
  const { language, t } = usePreferences();
  const worlds = useMemo(() => accessibleCivilizationWorlds(session), [session]);
  const [selectedId, setSelectedId] = useState<CivilizationWorldId | null>("nexus");
  const selectedWorld = worlds.find(world => world.id === selectedId) || null;
  const DirectionIcon = language === "ar" ? ArrowLeft : ArrowRight;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    if (selectedId && !worlds.some(world => world.id === selectedId)) {
      setSelectedId(worlds[0]?.id || null);
    }
  }, [selectedId, worlds]);

  const satellites = useMemo(() => {
    if (!selectedWorld) return [];
    const origin = POSITIONS[selectedWorld.id];
    return selectedWorld.items.slice(0, 4).map((entry, index, visibleItems) => {
      const angle = -Math.PI / 2 + (index * Math.PI * 2) / visibleItems.length;
      return {
        entry,
        point: {
          x: Math.max(8, Math.min(84, origin.x + Math.cos(angle) * 17)),
          y: Math.max(12, Math.min(90, origin.y + Math.sin(angle) * 14)),
        },
      };
    }).filter(({ point }) => point.y > 16);
  }, [selectedWorld]);

  function open(target: string) {
    navigate({ kind: "native", target });
  }

  return (
    <section className="civilization-home" aria-labelledby="civilization-title">
      <div className="civilization-map">
        <div className="civilization-intro">
          <span>TORA / UNIVERSAL LIVING CIVILIZATION</span>
          <h1 id="civilization-title">
            {t("حضارة واحدة. عوالم حيّة مترابطة.", "Une civilisation. Des mondes vivants et reliés.", "One civilization. Living, connected worlds.", "Yiwet tmetti. Imal-en yecmet, yecmeten.")}
          </h1>
          <p>
            {t("التعقيد داخل المحرك. أمامك خريطة واضحة تختار منها عالمك ثم وظيفتك.", "La complexité reste dans le moteur. La carte vous laisse choisir un monde, puis une fonction.", "Complexity stays in the engine. Choose a world, then a real function.", "Tajmilt teqqim deg uḥraz. Fren umaḍal, syin tawuri.")}
          </p>
        </div>

        <svg className="civilization-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <circle cx={CENTER.x} cy={CENTER.y} r="31" />
          <circle cx={CENTER.x} cy={CENTER.y} r="20" />
          {worlds.map(world => {
            const point = POSITIONS[world.id];
            return <line key={world.id} className={selectedId === world.id ? "active" : ""} x1={CENTER.x} y1={CENTER.y} x2={point.x} y2={point.y} />;
          })}
          {selectedWorld && satellites.map(({ entry, point }) => (
            <line key={`satellite-${entry.id}`} className="satellite-link" x1={POSITIONS[selectedWorld.id].x} y1={POSITIONS[selectedWorld.id].y} x2={point.x} y2={point.y} />
          ))}
        </svg>

        <button
          className={`civilization-core ${selectedId === null ? "active" : ""}`}
          style={pointStyle(CENTER)}
          onClick={() => setSelectedId(null)}
          aria-label={t("عرض البوابة الجامعة", "Afficher la passerelle universelle")}
          aria-pressed={selectedId === null}
        >
          <svg viewBox="0 0 90 90" aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => {
              const angle = (index * Math.PI) / 6;
              return <line key={index} x1={45 + Math.cos(angle) * 31} y1={45 + Math.sin(angle) * 31} x2={45 + Math.cos(angle) * 42} y2={45 + Math.sin(angle) * 42} />;
            })}
            <circle cx="45" cy="45" r="28" />
          </svg>
          <strong>TORA</strong>
          <small>UNIVERSAL</small>
        </button>

        {worlds.map(world => {
          const active = selectedId === world.id;
          return (
            <button
              key={world.id}
              className={`civilization-node civilization-world-node ${active ? "active" : ""}`}
              style={pointStyle(POSITIONS[world.id])}
              onClick={() => setSelectedId(active ? null : world.id)}
              aria-pressed={active}
              data-world={world.id}
            >
              <span className={`civilization-node-shape shape-${world.id}`}><AppIcon name={world.icon} size={20} strokeWidth={1.6} /></span>
              <span className="civilization-node-copy">
                <h2>{t(world.ar, world.fr, world.en, world.kab)}</h2>
                <h3>{t(world.categoryAr, world.categoryFr)}</h3>
              </span>
            </button>
          );
        })}

        {satellites.map(({ entry, point }) => (
          <button
            key={entry.id}
            className="civilization-node civilization-satellite-node"
            style={pointStyle(point)}
            onClick={() => open(entry.target)}
            title={t(entry.descriptionAr, entry.descriptionFr)}
          >
            <span className="civilization-node-shape"><AppIcon name={entry.icon} size={17} strokeWidth={1.6} /></span>
            <span className="civilization-node-copy"><h2>{t(entry.ar, entry.fr, entry.en, entry.kab)}</h2></span>
          </button>
        ))}
      </div>

      <aside className="civilization-panel" aria-label={t("دليل العوالم والوظائف", "Index des mondes et fonctions")}>
        <header className="civilization-panel-head">
          <span>INDEX / {String(worlds.length).padStart(2, "0")} WORLDS</span>
          {selectedWorld ? (
            <div>
              <AppIcon name={selectedWorld.icon} size={25} strokeWidth={1.4} />
              <h2>{t(selectedWorld.ar, selectedWorld.fr, selectedWorld.en, selectedWorld.kab)}</h2>
              <p>{t(selectedWorld.descriptionAr, selectedWorld.descriptionFr)}</p>
              <button className="civilization-enter" onClick={() => open(selectedWorld.target)}>
                {t("دخول العالم", "Entrer dans le monde", "Enter world", "Kcem umaḍal")}
                <DirectionIcon size={16} />
              </button>
            </div>
          ) : (
            <div>
              <h2>{t("البوابة الجامعة", "La passerelle universelle")}</h2>
              <p>{t("اختر عقدة من الخريطة أو افتح عالمًا من الفهرس. كل أيقونة فرعية تقود إلى وظيفة موجودة فعلًا.", "Choisissez un nœud ou ouvrez un monde dans l’index. Chaque fonction mène à une destination réellement disponible.")}</p>
            </div>
          )}
        </header>

        <div className="civilization-accordion">
          {worlds.map(world => {
            const expanded = selectedId === world.id;
            return (
              <section key={world.id} className={expanded ? "expanded" : ""}>
                <button className="civilization-accordion-trigger" onClick={() => setSelectedId(expanded ? null : world.id)} aria-expanded={expanded}>
                  <AppIcon name={world.icon} size={17} strokeWidth={1.5} />
                  <span><strong>{t(world.ar, world.fr, world.en, world.kab)}</strong><small>{world.items.length} {t("وظائف", "fonctions")}</small></span>
                  {expanded ? <Minus size={15} /> : <Plus size={15} />}
                </button>
                <div className="civilization-accordion-content" aria-hidden={!expanded} inert={!expanded}>
                  <div>
                    {world.items.map(entry => (
                      <button key={entry.id} data-civilization-item={entry.id} onClick={() => open(entry.target)}>
                        <AppIcon name={entry.icon} size={17} strokeWidth={1.5} />
                        <span><strong>{t(entry.ar, entry.fr, entry.en, entry.kab)}</strong><small>{t(entry.descriptionAr, entry.descriptionFr)}</small></span>
                        <DirectionIcon size={14} />
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
        <footer>
          <span className="civilization-status-dot" />
          {t("وجهات حقيقية · صلاحياتك مطبّقة", "Destinations réelles · permissions appliquées")}
        </footer>
      </aside>
    </section>
  );
}
