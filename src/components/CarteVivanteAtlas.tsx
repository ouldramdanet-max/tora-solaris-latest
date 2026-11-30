import React, { useMemo, useState } from "react";

export type CosmicNodeStatus = "ACTIVE" | "PAUSED" | "IN_DEVELOPMENT";

export interface CosmicBridge {
  targetId: string;
  label: string;
  status: CosmicNodeStatus;
}

export interface CosmicPlanet {
  id: string;
  name: string;
  role: string;
  route?: string;
  status: CosmicNodeStatus;
}

export interface CosmicGalaxy {
  id: string;
  code: string;
  title: string;
  summary: string;
  status: CosmicNodeStatus;
  needsMaintenanceOrEvolution?: boolean;
  planets: CosmicPlanet[];
  bridges: CosmicBridge[];
}

const STATUS_META: Record<CosmicNodeStatus, { labelFr: string; badgeClass: string }> = {
  ACTIVE: {
    labelFr: "Active",
    badgeClass: "border-cyan-400/40 bg-cyan-500/15 text-cyan-200",
  },
  PAUSED: {
    labelFr: "En pause",
    badgeClass: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  },
  IN_DEVELOPMENT: {
    labelFr: "En développement",
    badgeClass: "border-indigo-400/40 bg-indigo-500/15 text-indigo-200",
  },
};

const INITIAL_GALAXIES: CosmicGalaxy[] = [
  {
    id: "human-capital",
    code: "GAL-01",
    title: "Ressources Humaines & Organisation",
    summary: "Annuaire du personnel, suivi des collaborateurs, habilitations et affectations (RH).",
    status: "ACTIVE",
    planets: [
      {
        id: "people-directory",
        name: "Annuaire du personnel",
        role: "Gestion RH complète & dossiers collaborateurs",
        route: "/#/native/people",
        status: "ACTIVE",
      },
    ],
    bridges: [
      {
        targetId: "operations-stock",
        label: "Affectation sites & équipes terrain",
        status: "ACTIVE",
      },
    ],
  },
  {
    id: "operations-stock",
    code: "GAL-02",
    title: "Opérations, Logistique & Stock",
    summary: "Pilotage des stocks, inventaires, mouvements d'entrée/sortie et suivi opérationnel.",
    status: "ACTIVE",
    needsMaintenanceOrEvolution: true,
    planets: [
      {
        id: "stock-control",
        name: "Catalogue & Stock",
        role: "Suivi des articles, mouvements et référentiels",
        route: "/#/stock",
        status: "ACTIVE",
      },
      {
        id: "tora-erp",
        name: "TORA ERP",
        role: "Coordination entreprise & modules opérationnels",
        route: "/#/erp",
        status: "IN_DEVELOPMENT",
      },
    ],
    bridges: [
      {
        targetId: "human-capital",
        label: "Référentiel collaborateurs & responsabilités",
        status: "ACTIVE",
      },
      {
        targetId: "connect-hub",
        label: "Synchronisation & échanges inter-espaces",
        status: "IN_DEVELOPMENT",
      },
    ],
  },
  {
    id: "connect-hub",
    code: "GAL-03",
    title: "Coordination, Échanges & Gouvernance",
    summary: "Passerelles de communication, accès sécurisé et évolution structurée de la civilisation.",
    status: "IN_DEVELOPMENT",
    planets: [
      {
        id: "tora-connect",
        name: "TORA Connect",
        role: "Espace de liaison et coordination",
        route: "/#/connect",
        status: "IN_DEVELOPMENT",
      },
    ],
    bridges: [
      {
        targetId: "human-capital",
        label: "Identité & périmètre d'accès",
        status: "ACTIVE",
      },
    ],
  },
];

export const CarteVivanteAtlas: React.FC<{ onNavigate?: (route: string) => void }> = ({ onNavigate }) => {
  const [statusFilter, setStatusFilter] = useState<"ALL" | CosmicNodeStatus>("ALL");
  const [onlyEvolution, setOnlyEvolution] = useState(false);
  const [selectedGalaxyId, setSelectedGalaxyId] = useState<string>(INITIAL_GALAXIES[0].id);

  const filteredGalaxies = useMemo(() => {
    return INITIAL_GALAXIES.filter((g) => {
      const matchesStatus = statusFilter === "ALL" || g.status === statusFilter;
      const matchesEvolution = !onlyEvolution || Boolean(g.needsMaintenanceOrEvolution);
      return matchesStatus && matchesEvolution;
    });
  }, [statusFilter, onlyEvolution]);

  const selectedGalaxy = useMemo(() => {
    return filteredGalaxies.find((g) => g.id === selectedGalaxyId) || filteredGalaxies[0] || INITIAL_GALAXIES[0];
  }, [filteredGalaxies, selectedGalaxyId]);

  const handleOpenRoute = (route?: string) => {
    if (!route) return;
    if (onNavigate) onNavigate(route);
    else if (typeof window !== "undefined") window.location.href = route;
  };

  return (
    <div className="space-y-4 rounded-xl border border-sky-400/25 bg-[#071327]/90 p-4 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/15 pb-3">
        <div>
          <h3 className="text-base font-semibold text-cyan-200">01 · Carte Vivante du Cosmos</h3>
          <p className="text-xs text-slate-300">Lire le pouls vivant des galaxies, mondes et ponts actifs.</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(["ALL", "ACTIVE", "IN_DEVELOPMENT", "PAUSED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md border px-2.5 py-1 transition ${
                statusFilter === st
                  ? "border-cyan-300 bg-cyan-500/25 text-white"
                  : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-sky-500/40"
              }`}
            >
              {st === "ALL" ? "Toutes" : STATUS_META[st].labelFr}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setOnlyEvolution((prev) => !prev)}
            className={`rounded-md border px-2.5 py-1 transition ${
              onlyEvolution
                ? "border-amber-300 bg-amber-500/20 text-amber-100"
                : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-sky-500/40"
            }`}
          >
            Évolution / Maintenance
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        <div className="space-y-2 md:col-span-5">
          <div className="text-xs font-medium text-sky-300">Galaxies enregistrées ({filteredGalaxies.length})</div>
          {filteredGalaxies.map((galaxy) => {
            const isSelected = selectedGalaxy?.id === galaxy.id;
            const meta = STATUS_META[galaxy.status];
            return (
              <button
                key={galaxy.id}
                type="button"
                onClick={() => setSelectedGalaxyId(galaxy.id)}
                className={`w-full rounded-lg border p-3 text-left transition ${
                  isSelected ? "border-cyan-400 bg-sky-950/70" : "border-slate-800 bg-slate-900/50 hover:border-sky-500/35"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-sky-400">{galaxy.code}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] ${meta.badgeClass}`}>{meta.labelFr}</span>
                </div>
                <div className="mt-1 text-sm font-medium text-white">{galaxy.title}</div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-400">{galaxy.summary}</p>
              </button>
            );
          })}
        </div>

        {selectedGalaxy && (
          <div className="space-y-4 rounded-lg border border-sky-500/20 bg-slate-950/60 p-3.5 md:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-cyan-300">{selectedGalaxy.code}</div>
                <h4 className="text-base font-semibold text-white">{selectedGalaxy.title}</h4>
              </div>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs ${STATUS_META[selectedGalaxy.status].badgeClass}`}>
                {STATUS_META[selectedGalaxy.status].labelFr}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-slate-300">{selectedGalaxy.summary}</p>

            <div className="space-y-2">
              <div className="text-xs font-medium text-sky-300">Planètes et services</div>
              <div className="space-y-2">
                {selectedGalaxy.planets.map((planet) => (
                  <div key={planet.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-900/70 px-3 py-2">
                    <div>
                      <div className="text-xs font-semibold text-white">{planet.name}</div>
                      <div className="text-[11px] text-slate-400">{planet.role}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded border px-2 py-0.5 text-[10px] ${STATUS_META[planet.status].badgeClass}`}>
                        {STATUS_META[planet.status].labelFr}
                      </span>
                      {planet.route && (
                        <button
                          type="button"
                          onClick={() => handleOpenRoute(planet.route)}
                          className="rounded border border-cyan-400/40 bg-cyan-500/10 px-2 py-1 text-[11px] text-cyan-200 hover:bg-cyan-500/20"
                        >
                          Ouvrir
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-sky-300">Relations et passerelles</div>
              <div className="space-y-1.5">
                {selectedGalaxy.bridges.map((bridge, idx) => (
                  <div key={`${bridge.targetId}-${idx}`} className="flex items-center justify-between rounded-md border border-slate-800/90 bg-slate-900/40 px-3 py-1.5 text-xs">
                    <span className="text-slate-200">{bridge.label}</span>
                    <span className={`rounded border px-2 py-0.5 text-[10px] ${STATUS_META[bridge.status].badgeClass}`}>
                      {STATUS_META[bridge.status].labelFr}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
