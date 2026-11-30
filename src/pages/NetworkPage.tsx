import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight, Focus, Minus, Plus, Search, Zap } from "lucide-react";
import type { ViewState } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { AppIcon } from "@/lib/icons";

type GraphNode = {
  id: string;
  kind: "domain" | "person" | "resource" | "document" | "article";
  label: string;
  subtitle: string;
  icon: string;
  target: string;
  group: "domains" | "people" | "equipment" | "documents" | "stock";
  status: string;
};
type PositionedNode = GraphNode & { x: number; y: number };

const CENTER = { x: 500, y: 310 };
const ENTITY_LIMIT = 44;
const FILTERS = [
  { id: "all", ar: "كل العلاقات", fr: "Toutes les relations" },
  { id: "people", ar: "العمال", fr: "Collaborateurs" },
  { id: "equipment", ar: "المعدات والمواقع", fr: "Ressources & sites" },
  { id: "documents", ar: "الوثائق", fr: "Documents" },
  { id: "stock", ar: "المواد المرتبطة", fr: "Articles liés" },
] as const;

function balancedEntities(nodes: GraphNode[]) {
  const groups = ["people", "equipment", "documents", "stock"].map(group => nodes.filter(node => node.group === group));
  const result: GraphNode[] = [];
  let index = 0;
  while (result.length < Math.min(nodes.length, ENTITY_LIMIT)) {
    let added = false;
    for (const group of groups) {
      if (index < group.length && result.length < ENTITY_LIMIT) {
        result.push(group[index]);
        added = true;
      }
    }
    if (!added) break;
    index += 1;
  }
  return result;
}

export default function NetworkPage({ navigate }: { navigate: (view: ViewState) => void }) {
  const { t } = usePreferences();
  const graph = trpc.workspace.graph.useQuery();
  const events = trpc.workspace.events.useQuery({ limit: 20 });
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("domain:stock");
  const [zoom, setZoom] = useState(1);
  const allNodes = useMemo(() => (graph.data?.nodes || []) as GraphNode[], [graph.data]);
  const allEdges = useMemo(() => graph.data?.edges || [], [graph.data]);

  const positionedNodes = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const domains = allNodes.filter(node => node.kind === "domain");
    const candidates = allNodes.filter(node => {
      const inGroup = filter === "all" || node.group === filter;
      const matches = !needle || `${node.label} ${node.subtitle}`.toLocaleLowerCase().includes(needle);
      return node.kind !== "domain" && inGroup && matches;
    });
    const entities = balancedEntities(candidates);
    const selectedNode = allNodes.find(node => node.id === selected);
    if (selectedNode && selectedNode.kind !== "domain" && candidates.some(node => node.id === selected) && !entities.some(node => node.id === selected)) {
      if (entities.length >= ENTITY_LIMIT) entities.pop();
      entities.push(selectedNode);
    }
    const domainPositions: PositionedNode[] = domains.map((node, index) => {
      const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(1, domains.length);
      return { ...node, x: CENTER.x + Math.cos(angle) * 220, y: CENTER.y + Math.sin(angle) * 145 };
    });
    const entityPositions: PositionedNode[] = entities.map((node, index) => {
      const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(1, entities.length);
      return { ...node, x: CENTER.x + Math.cos(angle) * 400, y: CENTER.y + Math.sin(angle) * 250 };
    });
    return [...domainPositions, ...entityPositions];
  }, [allNodes, filter, query, selected]);

  const selectedNode = allNodes.find(node => node.id === selected) || positionedNodes[0];
  const selectedEdges = allEdges.filter(edge => edge.from === selectedNode?.id || edge.to === selectedNode?.id);
  const linkedNodes = selectedEdges.map(edge => {
    const linkedId = edge.from === selectedNode?.id ? edge.to : edge.from;
    return allNodes.find(node => node.id === linkedId);
  }).filter((node): node is GraphNode => Boolean(node));
  const visibleIds = new Set(positionedNodes.map(node => node.id));
  const visibleEdges = allEdges.filter(edge => visibleIds.has(edge.from) && visibleIds.has(edge.to));
  const hiddenMatches = allNodes.filter(node => {
    const needle = query.trim().toLocaleLowerCase();
    return node.kind !== "domain" && (filter === "all" || node.group === filter) && (!needle || `${node.label} ${node.subtitle}`.toLocaleLowerCase().includes(needle));
  }).length - positionedNodes.filter(node => node.kind !== "domain").length;

  useEffect(() => {
    if (selectedNode && !positionedNodes.some(node => node.id === selectedNode.id) && selectedNode.kind !== "domain") setSelected("domain:stock");
  }, [positionedNodes, selectedNode]);

  function openNode(node: GraphNode) {
    navigate({ kind: "native", target: node.target, parent: "network" });
  }
  function selectLinked(node: GraphNode) {
    setFilter("all");
    setQuery("");
    setSelected(node.id);
  }

  return <div className="native-page network-page page-enter">
    <div className="page-heading"><div><span className="system-kicker"><span className="live-dot" /> TORA / RELATIONSHIP GRAPH</span><h1>{t("خريطة الترابط الحيّة", "Carte du réseau vivant")}</h1><p>{t("العمال والمهن والمعدات والتعيينات والوثائق والمواد مرتبطة هنا من بيانات المؤسسة الفعلية، لا من مخطط ثابت.", "Collaborateurs, fonctions, ressources, affectations, documents et articles proviennent ici des données réelles de l’organisation, pas d’un schéma figé.")}</p></div><div className="network-health"><Zap size={18} /><span><strong>{allEdges.length}</strong>{t("رابطًا فعليًا محفوظًا", "relations réelles détectées")}</span></div></div>
    <div className="inline-metrics network-metrics"><div><span>{t("العمال", "Collaborateurs")}</span><strong>{graph.data?.totals.people || 0}</strong></div><div><span>{t("الموارد", "Ressources")}</span><strong>{graph.data?.totals.resources || 0}</strong></div><div><span>{t("التعيينات النشطة", "Affectations actives")}</span><strong>{graph.data?.totals.assignments || 0}</strong></div><div><span>{t("الوثائق", "Documents")}</span><strong>{graph.data?.totals.documents || 0}</strong></div><div><span>{t("المواد المرتبطة", "Articles liés")}</span><strong>{graph.data?.totals.linkedArticles || 0}</strong></div></div>
    <div className="network-toolbar"><div className="segmented-tabs">{FILTERS.map(item => <button key={item.id} className={filter === item.id ? "active" : ""} onClick={() => setFilter(item.id)}>{t(item.ar, item.fr)}</button>)}</div><label className="table-search network-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("ابحث عن عامل أو معدة أو وثيقة أو مادة…", "Rechercher une personne, ressource, document ou article…")} /></label><div className="zoom-controls"><button onClick={() => setZoom(value => Math.max(0.7, value - 0.1))} aria-label="Zoom -"><Minus size={16} /></button><span>{Math.round(zoom * 100)}%</span><button onClick={() => setZoom(value => Math.min(1.4, value + 0.1))} aria-label="Zoom +"><Plus size={16} /></button><button onClick={() => setZoom(1)} aria-label={t("إعادة ضبط التكبير", "Réinitialiser le zoom")}><Focus size={16} /></button></div></div>
    {graph.error && <div className="form-error">{graph.error.message}</div>}
    <div className="network-layout">
      <section className="network-canvas">
        {graph.isLoading ? <div className="empty-state"><Activity size={34} /><strong>{t("جارٍ قراءة علاقات المؤسسة…", "Lecture des relations de l’organisation…")}</strong></div> : <svg viewBox="0 0 1000 660" aria-label={t("شبكة العلاقات الفعلية للمؤسسة", "Réseau de relations réelles de l’organisation")}>
          <g transform={`translate(${CENTER.x * (1 - zoom)} ${CENTER.y * (1 - zoom)}) scale(${zoom})`}>
            <ellipse className="graph-orbit" cx={CENTER.x} cy={CENTER.y} rx="400" ry="250" />
            <ellipse className="graph-orbit inner" cx={CENTER.x} cy={CENTER.y} rx="220" ry="145" />
            {visibleEdges.map((edge, index) => {
              const a = positionedNodes.find(node => node.id === edge.from);
              const b = positionedNodes.find(node => node.id === edge.to);
              if (!a || !b) return null;
              const bend = index % 2 ? 18 : -18;
              return <path key={edge.id} className={`graph-edge ${edge.kind} ${selected === edge.from || selected === edge.to ? "highlighted" : ""}`} d={`M ${a.x} ${a.y} Q ${(a.x + b.x) / 2 + bend} ${(a.y + b.y) / 2 - bend} ${b.x} ${b.y}`}><title>{edge.kind}</title></path>;
            })}
            {positionedNodes.map(node => {
              const domain = node.kind === "domain";
              const showLabel = domain || positionedNodes.length <= 38 || selected === node.id;
              return <g key={node.id} className={`graph-node ${node.kind} ${node.status} ${selected === node.id ? "selected" : ""}`} transform={`translate(${node.x} ${node.y})`} role="button" tabIndex={0} aria-label={`${node.label} · ${node.subtitle}`} onClick={() => setSelected(node.id)} onDoubleClick={() => openNode(node)} onKeyDown={event => { if (event.key === "Enter") setSelected(node.id); if (event.key === " ") { event.preventDefault(); openNode(node); } }}>
                <circle className="graph-node-halo" r={domain ? 34 : 23} />
                <circle className="graph-node-circle" r={domain ? 26 : 17} />
                <AppIcon name={node.icon} size={domain ? 19 : 14} x={domain ? -9.5 : -7} y={domain ? -9.5 : -7} className="graph-svg-icon" />
                {showLabel && <text y={domain ? 43 : 32} textAnchor="middle" className="graph-node-label">{node.label.length > 28 ? `${node.label.slice(0, 27)}…` : node.label}</text>}
              </g>;
            })}
            <g className="graph-core" transform={`translate(${CENTER.x} ${CENTER.y})`}><circle r="54" /><circle r="44" /><text y="-3" textAnchor="middle">TORA</text><text y="16" textAnchor="middle" className="graph-core-sub">NEXUS CORE</text></g>
          </g>
        </svg>}
        <div className="network-legend"><span><i className="legend-line" />{t("روابط مستخرجة من السجلات الفعلية", "Relations issues des enregistrements réels")}</span><span><i className="legend-node" />{t("نقرة للفحص، ونقرتان للفتح", "Clic pour inspecter, double-clic pour ouvrir")}</span>{hiddenMatches > 0 && <span className="network-hidden-count">+{hiddenMatches} {t("نتيجة أخرى؛ استعمل البحث أو التصفية", "autres résultats ; utilisez recherche ou filtres")}</span>}</div>
      </section>
      <aside className="node-inspector">{selectedNode && <><div className="inspector-kicker">NODE INSPECTOR / {selectedNode.kind.toUpperCase()}</div><span className="inspector-icon"><AppIcon name={selectedNode.icon} size={28} /></span><h2>{selectedNode.label}</h2><p>{selectedNode.subtitle}</p><span className={`status-badge ${["active", "validated", "done", "tracked"].includes(selectedNode.status) ? "success" : "warning"}`}>{selectedNode.status}</span><div className="inspector-stats"><div><span>{t("اتصالات مباشرة", "Liens directs")}</span><strong>{selectedEdges.length}</strong></div><div><span>{t("نوع العقدة", "Type de nœud")}</span><strong className="inspector-kind">{selectedNode.kind}</strong></div></div><button className="primary-button" onClick={() => openNode(selectedNode)}>{t("فتح الوجهة الأصلية", "Ouvrir la destination native")}<ArrowUpRight size={16} /></button><div className="inspector-events graph-linked-nodes"><h3><Activity size={14} />{t("العناصر المرتبطة مباشرة", "Éléments directement liés")}</h3>{linkedNodes.slice(0, 8).map(node => <button key={node.id} onClick={() => selectLinked(node)}><AppIcon name={node.icon} size={14} /><div><strong>{node.label}</strong><small>{node.subtitle}</small></div></button>)}{!linkedNodes.length && <p>{t("لا توجد روابط مباشرة محفوظة لهذه العقدة.", "Aucun lien direct enregistré pour ce nœud.")}</p>}</div></>}</aside>
    </div>
    <section className="network-events"><h3><Activity size={15} />{t("آخر أحداث الشبكة الموثقة", "Derniers événements documentés du réseau")}</h3>{events.data?.slice(0, 6).map(event => <button key={event.id} onClick={() => navigate({ kind: "native", target: "events" })}><span className="activity-node" /><div><strong>{event.message}</strong><small>{event.category} · {event.action}</small></div></button>)}</section>
  </div>;
}
