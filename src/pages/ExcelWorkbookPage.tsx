import { useMemo, useRef, useState } from "react";
import { Download, PackageSearch, Search, Sheet, Users } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";

type Row = Record<string, unknown>;

/** tsp148 (V366) — moteur de recherche intelligente du catalogue :
 *  - normalisation NFD (suppression des diacritiques) + minuscules
 *  - seuil minimal de 2 caractères avec message d'aide
 *  - liste de suggestions (12 max) sur Désignation / Référence / Famille / Code-barres
 *  - recherche par « includes » déterministe, aucune fusion silencieuse */
const norm = (value: unknown) => String(value || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const SUGGESTION_FIELDS: Record<string, string[]> = {
  stock: ["Designation", "Reference", "Categorie", "Code_barres"],
  people: ["Nom", "Matricule", "Fonction"],
  documents: ["Intitule", "Reference", "Type"],
};
const MAX_SUGGESTIONS = 12;

function exportRows(filename: string, rows: Row[], columns: string[]) { const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`; const content = [columns.join(";"), ...rows.map(row => columns.map(column => escape(row[column])).join(";"))].join("\n"); const url = URL.createObjectURL(new Blob(["﻿" + content], { type: "text/csv;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }

export default function ExcelWorkbookPage() {
  const { t } = usePreferences(); const [tab, setTab] = useState<"stock" | "people" | "documents">("stock"); const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const stock = trpc.stock.items.useQuery(); const people = trpc.people.list.useQuery();
  const bons = trpc.workspace.records.useQuery({ module: "bons" }); const resto = trpc.workspace.records.useQuery({ module: "resto" }); const epi = trpc.workspace.records.useQuery({ module: "epi" });
  const source = useMemo<{ rows: Row[]; columns: string[] }>(() => {
    if (tab === "stock") return { rows: (stock.data || []).map(item => ({ Reference: item.reference, Designation: item.designation, Categorie: item.category, Sous_categorie: item.subcategory, Code_barres: item.barcode, Unite: item.unit, Quantite: item.quantity, Seuil: item.minStock, Site: item.site, Origine: item.catalogStatus, Suivi: item.stockTracked ? "Confirmé" : "À inventorier" })), columns: ["Reference", "Designation", "Categorie", "Sous_categorie", "Code_barres", "Unite", "Quantite", "Seuil", "Site", "Origine", "Suivi"] };
    if (tab === "people") return { rows: (people.data || []).map(person => ({ Matricule: person.employeeNo, Nom: person.name, Fonction: person.jobTitle, Departement: person.department, Entreprise: person.company, Site: person.site, Statut: person.status, Verification: person.verificationStatus })), columns: ["Matricule", "Nom", "Fonction", "Departement", "Entreprise", "Site", "Statut", "Verification"] };
    const records = [...(bons.data || []), ...(resto.data || []), ...(epi.data || [])];
    return { rows: records.map(record => { const data = (record.data || {}) as { documentType?: string; section?: string }; return { Reference: record.reference, Registre: record.module, Type: data.documentType || data.section || record.module, Intitule: record.title, Statut: record.status, Date_creation: record.createdAt }; }), columns: ["Reference", "Registre", "Type", "Intitule", "Statut", "Date_creation"] };
  }, [tab, stock.data, people.data, bons.data, resto.data, epi.data]);

  const trimmed = query.trim();
  const active = trimmed.length >= 2;
  const needle = norm(trimmed);

  const suggestions = useMemo(() => {
    if (!active) return [];
    const fields = SUGGESTION_FIELDS[tab];
    const seen = new Set<string>(); const result: string[] = [];
    for (const row of source.rows) {
      if (result.length >= MAX_SUGGESTIONS) break;
      for (const field of fields) {
        const value = row[field];
        if (value && norm(value).includes(needle)) {
          const text = String(value);
          if (!seen.has(text)) { seen.add(text); result.push(text); }
          break;
        }
      }
    }
    return result;
  }, [active, needle, source.rows, tab]);

  const rows = source.rows.filter(row => !active || Object.values(row).some(value => value && norm(value).includes(needle)));

  const applySuggestion = (text: string) => { setQuery(text); setHighlight(-1); inputRef.current?.focus(); };

  return <div className="native-page workbook-page page-enter"><div className="page-heading"><div><span className="system-kicker"><Sheet size={15} /> TORA / CLASSEUR DE DONNÉES</span><h1>{t("مصنف البيانات والتصدير", "Classeur de données et exports")}</h1><p>{t("اعرض بيانات المؤسسة في جداول موحدة وصدّرها CSV دون نسخ أي مصنف قديم.", "Consultez les données de l’organisation dans des tables unifiées et exportez-les en CSV, sans ancien classeur.")}</p></div><button className="primary-button" onClick={() => exportRows(`TORA_${tab.toUpperCase()}.csv`, rows, source.columns)}><Download size={16} />{t("تصدير الورقة", "Exporter la feuille")}</button></div>
    <div className="preserved-original">
      <div><span className="system-kicker"><Sheet size={13} /> ORIGINAL PRÉSERVÉ SANS MODIFICATION</span>
        <h2>{t("مصنف BETOBAG الاحترافي — الأصل الكامل", "Classeur professionnel BETOBAG — original complet")}</h2>
        <p>{t("الملف الذي أرسلته محفوظ داخل TORA NEXUS كما هو حرفياً (19 ورقة، بايت-بايت) — حمله من أي جهاز دون إعادة تنزيل.", "Le fichier que vous avez envoyé est conservé dans TORA NEXUS tel quel (19 feuilles, octet par octet) — téléchargez-le depuis n’importe quel poste.", "The file you sent is preserved inside TORA NEXUS as-is (19 sheets, byte-for-byte) — download it from any workstation.", "Afaylu i ţţefneḍ yettwahrez deg TORA NEXUS am yella — sider-t seg yal aselkim.")}</p></div>
      <div className="preserved-original-actions">
        <span className="mono">GESTION_STOCK_VERSION_PRUDENTE_TARIK.xlsx · 1,09 Mo · 19 feuilles</span>
        <a className="primary-button" href="/references/BETOBAG_GESTION_STOCK_VERSION_PRUDENTE_TARIK.xlsx" download><Download size={16} />{t("تحميل الأصل", "Télécharger l’original", "Download original", "Sider aɣbalu")}</a>
      </div>
    </div>
    <div className="segmented-tabs module-main-tabs"><button className={tab === "stock" ? "active" : ""} onClick={() => { setTab("stock"); setQuery(""); setHighlight(-1); }}><PackageSearch size={15} />{t("المخزون", "Stock")}</button><button className={tab === "people" ? "active" : ""} onClick={() => { setTab("people"); setQuery(""); setHighlight(-1); }}><Users size={15} />RH</button><button className={tab === "documents" ? "active" : ""} onClick={() => { setTab("documents"); setQuery(""); setHighlight(-1); }}><Sheet size={15} />{t("الوثائق والسجلات", "Documents et registres")}</button></div>
    <div className="inline-metrics"><div><span>{t("الورقة الحالية", "Feuille active")}</span><strong>{tab}</strong></div><div><span>{t("الأسطر", "Lignes")}</span><strong>{source.rows.length}</strong></div><div><span>{t("الأعمدة", "Colonnes")}</span><strong>{source.columns.length}</strong></div><div><span>{t("نتائج البحث", "Résultats")}</span><strong>{active ? rows.length : 0}</strong></div></div>
    <div className="content-surface"><div className="surface-toolbar"><div><h2>{tab === "stock" ? t("كتالوج المخزون", "Catalogue stock") : tab === "people" ? t("دليل الموارد البشرية", "Annuaire RH") : t("فهرس الوثائق", "Index des documents")}</h2><span className="surface-caption">DONNÉES SERVEUR · EXPORT CSV UTF-8</span></div>
      <div className="tsp148-search-wrap">
        <label className="table-search"><Search size={16} /><input ref={inputRef} value={query} onChange={event => { setQuery(event.target.value); setHighlight(-1); }} onKeyDown={event => { if (!suggestions.length) return; if (event.key === "ArrowDown") { event.preventDefault(); setHighlight(h => (h + 1) % suggestions.length); } else if (event.key === "ArrowUp") { event.preventDefault(); setHighlight(h => (h <= 0 ? suggestions.length - 1 : h - 1)); } else if (event.key === "Enter" && highlight >= 0) { event.preventDefault(); applySuggestion(suggestions[highlight]); } else if (event.key === "Escape") { setHighlight(-1); } }} placeholder={t("بحث ذكي: تسمية، مرجع، عائلة، باركود…", "Recherche intelligente : désignation, référence, famille, code-barres…")} /></label>
        {!!suggestions.length && <div className="tsp148-suggestions" role="listbox">{suggestions.map((text, index) => <button key={text} type="button" role="option" aria-selected={index === highlight} className={index === highlight ? "tsp148-option highlighted" : "tsp148-option"} onMouseEnter={() => setHighlight(index)} onClick={() => applySuggestion(text)}>{text}</button>)}</div>}
      </div></div>
    {!active && <p className="tsp148-hint">🔎 {t("أدخل حرفين على الأقل للبحث عن قطعة.", "Saisissez au moins 2 caractères pour rechercher une pièce.")}</p>}
    {active && <div className="data-table-wrap"><table className="data-table workbook-table"><thead><tr>{source.columns.map(column => <th key={column}>{column}</th>)}</tr></thead><tbody>{rows.slice(0, 250).map((row, index) => <tr key={index}>{source.columns.map(column => <td key={column}>{String(row[column] ?? "—")}</td>)}</tr>)}</tbody></table>{!rows.length && <div className="empty-state"><Sheet size={34} /><strong>{t("لا توجد بيانات مطابقة", "Aucune donnée correspondante")}</strong></div>}</div>}
    {active && rows.length > 250 && <div className="pagination-bar"><span>{t("أول 250 سطرًا ظاهرة؛ التصدير يشمل كل النتائج.", "250 premières lignes affichées ; l’export inclut tous les résultats.")}</span></div>}</div>
  </div>;
}
