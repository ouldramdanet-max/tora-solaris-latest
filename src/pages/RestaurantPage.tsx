import React from "react";
import { useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, ChefHat, CircleAlert, ClipboardCheck, PackageOpen, ShieldCheck, ShoppingBasket, Users, Utensils } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { SmartSearchBox } from "@/components/SmartSearchBox";
import { usePreferences } from "@/lib/preferences";
import { StructuredRegister, type RegisterField, type RegisterValues } from "@/components/StructuredRegister";
import type { Session } from "@contracts/session";
import { professionalDomainFor } from "@contracts/professional-domains";
import { canAccessTarget } from "@contracts/access-control";

const SECTIONS = [
  { id: "dashboard", ar: "لوحة المطعم", fr: "Tableau de bord" },
  { id: "team", ar: "الطباخون وفريق المطعم", fr: "Équipe & cuisiniers" },
  { id: "store", ar: "المخزن الغذائي", fr: "Magasin alimentaire" },
  { id: "receipts", ar: "استلام البضائع", fr: "Réception des marchandises" },
  { id: "kitchen", ar: "الإخراج إلى المطبخ", fr: "Sortie vers cuisine" },
  { id: "meals", ar: "إدارة الوجبات", fr: "Gestion des repas" },
  { id: "menus", ar: "القوائم", fr: "Menus" },
  { id: "purchases", ar: "المشتريات", fr: "Achats" },
  { id: "expiry", ar: "تواريخ الانتهاء", fr: "Péremption" },
  { id: "inventory", ar: "الجرد والتقارير", fr: "Inventaire et rapports" },
  { id: "workflow", ar: "الدورة والتتبع", fr: "Circuit et traçabilité" },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];
type RestoRecord = { id: number; title: string; reference: string | null; status: string; data: unknown; createdAt: Date | string };
const today = () => new Date().toISOString().slice(0, 10);
const configs: Record<Exclude<SectionId, "dashboard" | "team" | "workflow">, { fields: RegisterField[]; initial: RegisterValues; titleField: string; prefix: string; beforeSave?: (values: RegisterValues) => RegisterValues }> = {
  store: { titleField: "article", prefix: "MAG", initial: { article: "", category: "Denrées sèches", quantity: 0, unit: "kg", site: "Magasin alimentaire", lot: "", expiry: "", supplier: "" }, fields: [
    { name: "article", ar: "المادة الغذائية", fr: "Article alimentaire", required: true }, { name: "category", ar: "العائلة", fr: "Famille", type: "select", options: ["Denrées sèches", "Fruits et légumes", "Viandes", "Poissons", "Produits laitiers", "Boissons", "Surgelés"], required: true },
    { name: "quantity", ar: "الكمية", fr: "Quantité", type: "number", min: 0, step: 0.01, required: true }, { name: "unit", ar: "الوحدة", fr: "Unité", type: "select", options: ["kg", "g", "L", "U", "Carton"], required: true }, { name: "site", ar: "الموقع", fr: "Emplacement", required: true }, { name: "lot", ar: "رقم الدفعة", fr: "N° de lot" }, { name: "expiry", ar: "تاريخ الانتهاء", fr: "Date de péremption", type: "date" }, { name: "supplier", ar: "المورد", fr: "Fournisseur" },
  ] },
  receipts: { titleField: "article", prefix: "REC", initial: { date: today(), supplier: "", article: "", quantity: 0, unit: "kg", lot: "", expiry: "", receiver: "" }, fields: [
    { name: "date", ar: "تاريخ الاستلام", fr: "Date de réception", type: "date", required: true }, { name: "supplier", ar: "المورد", fr: "Fournisseur", required: true }, { name: "article", ar: "المادة", fr: "Article", required: true }, { name: "quantity", ar: "الكمية المستلمة", fr: "Quantité reçue", type: "number", min: 0.01, step: 0.01, required: true }, { name: "unit", ar: "الوحدة", fr: "Unité", required: true }, { name: "lot", ar: "الدفعة", fr: "Lot" }, { name: "expiry", ar: "الانتهاء", fr: "Péremption", type: "date" }, { name: "receiver", ar: "المستلم", fr: "Réceptionnaire", required: true },
  ] },
  kitchen: { titleField: "article", prefix: "CUI", initial: { date: today(), article: "", quantity: 0, unit: "kg", service: "Déjeuner", receiver: "", lot: "" }, fields: [
    { name: "date", ar: "التاريخ", fr: "Date", type: "date", required: true }, { name: "article", ar: "المادة", fr: "Article", required: true }, { name: "quantity", ar: "الكمية", fr: "Quantité", type: "number", min: 0.01, step: 0.01, required: true }, { name: "unit", ar: "الوحدة", fr: "Unité", required: true }, { name: "service", ar: "الخدمة", fr: "Service", type: "select", options: ["Petit-déjeuner", "Déjeuner", "Dîner"], required: true }, { name: "receiver", ar: "المستلم في المطبخ", fr: "Receveur en cuisine", required: true }, { name: "lot", ar: "الدفعة", fr: "Lot utilisé" },
  ] },
  meals: { titleField: "service", prefix: "REP", initial: { date: today(), service: "Déjeuner", meal: "", planned: 0, served: 0, unitCost: 0, manager: "" }, beforeSave: values => ({ ...values, totalCost: Number(values.served) * Number(values.unitCost), variance: Number(values.served) - Number(values.planned) }), fields: [
    { name: "date", ar: "التاريخ", fr: "Date", type: "date", required: true }, { name: "service", ar: "الخدمة", fr: "Service", type: "select", options: ["Petit-déjeuner", "Déjeuner", "Dîner"], required: true }, { name: "meal", ar: "الوجبة", fr: "Repas", required: true }, { name: "planned", ar: "المخطط", fr: "Repas prévus", type: "number", min: 0, required: true }, { name: "served", ar: "الموزع", fr: "Repas servis", type: "number", min: 0, required: true }, { name: "unitCost", ar: "تكلفة الوجبة", fr: "Coût unitaire", type: "number", min: 0, step: 0.01 }, { name: "manager", ar: "المسؤول", fr: "Responsable", required: true },
  ] },
  menus: { titleField: "name", prefix: "MEN", initial: { name: "", validFrom: today(), validTo: "", dishes: "", service: "Déjeuner", price: 0 }, fields: [
    { name: "name", ar: "اسم القائمة", fr: "Nom du menu", required: true }, { name: "service", ar: "الخدمة", fr: "Service", type: "select", options: ["Petit-déjeuner", "Déjeuner", "Dîner"], required: true }, { name: "validFrom", ar: "ساري من", fr: "Valable du", type: "date", required: true }, { name: "validTo", ar: "إلى", fr: "Au", type: "date" }, { name: "price", ar: "السعر", fr: "Prix", type: "number", min: 0, step: 0.01 }, { name: "dishes", ar: "الأطباق والمكونات", fr: "Plats et composition", type: "textarea", required: true },
  ] },
  purchases: { titleField: "supplier", prefix: "ACH", initial: { date: today(), supplier: "", article: "", quantity: 0, unit: "kg", amount: 0, buyer: "" }, fields: [
    { name: "date", ar: "تاريخ الشراء", fr: "Date d’achat", type: "date", required: true }, { name: "supplier", ar: "المورد", fr: "Fournisseur", required: true }, { name: "article", ar: "المادة", fr: "Article", required: true }, { name: "quantity", ar: "الكمية", fr: "Quantité", type: "number", min: 0.01, step: 0.01, required: true }, { name: "unit", ar: "الوحدة", fr: "Unité", required: true }, { name: "amount", ar: "المبلغ", fr: "Montant", type: "number", min: 0, step: 0.01, required: true }, { name: "buyer", ar: "المشتري", fr: "Acheteur", required: true },
  ] },
  expiry: { titleField: "article", prefix: "PER", initial: { article: "", lot: "", expiry: "", quantity: 0, unit: "kg", location: "Magasin alimentaire", action: "" }, fields: [
    { name: "article", ar: "المادة", fr: "Article", required: true }, { name: "lot", ar: "الدفعة", fr: "Lot", required: true }, { name: "expiry", ar: "تاريخ الانتهاء", fr: "Date de péremption", type: "date", required: true }, { name: "quantity", ar: "الكمية", fr: "Quantité", type: "number", min: 0, step: 0.01 }, { name: "unit", ar: "الوحدة", fr: "Unité" }, { name: "location", ar: "الموقع", fr: "Emplacement", required: true }, { name: "action", ar: "الإجراء", fr: "Action corrective", type: "textarea" },
  ] },
  inventory: { titleField: "article", prefix: "INV", initial: { date: today(), article: "", theoretical: 0, counted: 0, unit: "kg", location: "Magasin alimentaire", controller: "", note: "" }, beforeSave: values => ({ ...values, variance: Number(values.counted) - Number(values.theoretical) }), fields: [
    { name: "date", ar: "تاريخ الجرد", fr: "Date d’inventaire", type: "date", required: true }, { name: "article", ar: "المادة", fr: "Article", required: true }, { name: "theoretical", ar: "الرصيد النظري", fr: "Stock théorique", type: "number", min: 0, step: 0.01, required: true }, { name: "counted", ar: "العد الفعلي", fr: "Stock compté", type: "number", min: 0, step: 0.01, required: true }, { name: "unit", ar: "الوحدة", fr: "Unité" }, { name: "location", ar: "الموقع", fr: "Emplacement", required: true }, { name: "controller", ar: "المشرف", fr: "Contrôleur", required: true }, { name: "note", ar: "ملاحظة", fr: "Observation", type: "textarea" },
  ] },
};

function go(section: SectionId) { window.location.hash = `#/native/${encodeURIComponent(`resto:${section}`)}`; }


export default function RestaurantPage({ target, session }: { target: string; session: Session }) {
  const { t } = usePreferences();
  const [teamSearch, setTeamSearch] = useState("");
  const section = (target.split(":")[1] || "dashboard") as SectionId;
  const recordsQuery = trpc.workspace.records.useQuery({ module: "resto" });
  const peopleQuery = trpc.people.list.useQuery();
  const epiAllowed = canAccessTarget(session, "epi:history");
  const epiQuery = trpc.workspace.records.useQuery({ module: "epi" }, { enabled: epiAllowed });
  const records = (recordsQuery.data || []) as unknown as RestoRecord[];
  const team = useMemo(() => {
    const query = teamSearch.trim().toLocaleLowerCase("fr-FR");
    return (peopleQuery.data || []).filter(person =>
      professionalDomainFor(person.jobTitle, person.department).id === "restaurant" &&
      (!query || `${person.name} ${person.jobTitle} ${person.site} ${person.company}`.toLocaleLowerCase("fr-FR").includes(query))
    );
  }, [peopleQuery.data, teamSearch]);
  const epiRecords = (epiQuery.data || []) as unknown as RestoRecord[];
  const sectionCount = (id: string) => records.filter(record => ((record.data || {}) as { section?: string }).section === id).length;
  const expiryAlerts = useMemo(() => records.filter(record => { const data = record.data as { expiry?: string }; if (!data.expiry) return false; const days = Math.ceil((new Date(`${data.expiry}T23:59:59`).getTime() - Date.now()) / 86400000); return days <= 30; }), [records]);
  const served = records.reduce((sum, record) => { const data = record.data as { section?: string; served?: number }; return sum + (data.section === "meals" ? Number(data.served || 0) : 0); }, 0);
  const definition = SECTIONS.find(item => item.id === section) || SECTIONS[0];
  return <div className="native-page restaurant-page page-enter">
    <div className="restaurant-nav" role="tablist">{SECTIONS.map(item => <button key={item.id} className={section === item.id ? "active" : ""} onClick={() => go(item.id)}>{t(item.ar, item.fr)}</button>)}</div>
    {section !== "dashboard" && section !== "team" && section !== "workflow" && (() => { const config = configs[section]; return <StructuredRegister module="resto" section={section} title={t(definition.ar, definition.fr)} description={t("سجل غذائي أصلي محفوظ في قاعدة المؤسسة ومترابط مع بقية مراحل الدورة.", "Registre alimentaire natif, enregistré dans la base et relié aux autres étapes du circuit.")} icon={<Utensils size={15} />} fields={config.fields} initialValues={config.initial} titleField={config.titleField} referencePrefix={config.prefix} beforeSave={config.beforeSave} columns={section === "inventory" ? [{ key: "date", ar: "التاريخ", fr: "Date" }, { key: "article", ar: "المادة", fr: "Article" }, { key: "theoretical", ar: "النظري", fr: "Théorique" }, { key: "counted", ar: "المعدود", fr: "Compté" }, { key: "variance", ar: "الفرق", fr: "Écart", render: values => <strong className={Number(values.variance) === 0 ? "text-success" : "text-warning"}>{String(values.variance ?? 0)}</strong> }, { key: "controller", ar: "المشرف", fr: "Contrôleur" }] : section === "meals" ? [{ key: "date", ar: "التاريخ", fr: "Date" }, { key: "service", ar: "الخدمة", fr: "Service" }, { key: "meal", ar: "الوجبة", fr: "Repas" }, { key: "planned", ar: "المخطط", fr: "Prévus" }, { key: "served", ar: "الموزع", fr: "Servis" }, { key: "totalCost", ar: "التكلفة", fr: "Coût total" }] : undefined} />; })()}
    {section === "team" && <>
      <div className="page-heading"><div><span className="system-kicker"><ChefHat size={15} /> TORA / ÉQUIPE RESTAURANT</span><h1>{t("الطباخون وفريق المطعم", "Cuisiniers et personnel du restaurant")}</h1><p>{t("دليل أصلي مستمد من سجلات الموارد البشرية حسب المهنة، مع البحث بالاسم والوظيفة والموقع وصلة التوزيع عند توفر الصلاحية.", "Annuaire natif issu des fiches RH selon la profession, avec recherche par nom, fonction et site, et lien avec les dotations lorsque l’accès est autorisé.")}</p></div><div className="heading-badge"><Users size={17} /><strong>{team.length}</strong><span>{t("أعضاء", "membres")}</span></div></div>
      <div className="content-surface restaurant-team-surface">
        <SmartSearchBox className="register-search team-search smart-search" value={teamSearch} onChange={setTeamSearch} placeholder={t("اكتب حرفين — اسم طباخ…", "Deux lettres — nom d’un cuisinier…")} />
        <div className="restaurant-team-grid">{team.map(person => {
          const epiCount = epiRecords.filter(record => Number((record.data as { employeeId?: number }).employeeId) === person.id).length;
          return <article key={person.id} className="restaurant-person-card">
            <div className="person-avatar"><ChefHat size={23} /></div>
            <div className="restaurant-person-main"><span className="mono">{person.employeeNo}</span><h2>{person.name}</h2><strong>{person.jobTitle}</strong><p>{person.site} · {person.company}</p></div>
            <div className="restaurant-person-meta"><span className={person.verificationStatus === "verified" ? "status-valid" : "status-review"}><ShieldCheck size={14} />{person.verificationStatus === "verified" ? t("موثّق", "Vérifié") : t("للمراجعة", "À vérifier")}</span>{epiAllowed && <button className="secondary-button" onClick={() => { window.location.hash = "#/native/epi%3Ahistory"; }}><ClipboardCheck size={14} />{epiCount} EPI</button>}</div>
          </article>;
        })}</div>
        {!team.length && <div className="empty-state"><ChefHat size={38} /><strong>{t("لا يوجد طباخ مطابق في السجلات الأصلية.", "Aucun cuisinier correspondant dans les fiches natives.")}</strong><p>{t("يمكن استيراد مرجع EPI من شاشة الدِّشارجات لإضافة المهن والأشخاص دون تخمين.", "Le référentiel EPI peut être importé depuis les décharges pour ajouter les personnes et leurs fonctions sans approximation.")}</p></div>}
      </div>
    </>}
    {section === "dashboard" && <>
      <div className="page-heading"><div><span className="system-kicker"><Utensils size={15} /> TORA / RESTAURATION</span><h1>{t("المطعم والمخزن الغذائي", "Restauration et magasin alimentaire")}</h1><p>{t("من الشراء والاستلام إلى المخزن والمطبخ والوجبات والجرد، كل مرحلة لها سجل ومرجع وتتبع.", "De l’achat à la réception, au magasin, à la cuisine, aux repas et à l’inventaire : chaque étape est enregistrée et traçable.")}</p></div><button className="primary-button" onClick={() => go("receipts")}><PackageOpen size={16} />{t("استلام بضاعة", "Réceptionner des marchandises")}</button></div>
      <div className="inline-metrics"><div><span>{t("فريق المطعم", "Équipe restaurant")}</span><strong>{team.length}</strong></div><div><span>{t("العمليات", "Opérations")}</span><strong>{records.length}</strong></div><div><span>{t("الوجبات الموزعة", "Repas servis")}</span><strong>{served}</strong></div><div><span>{t("تنبيهات الانتهاء", "Alertes péremption")}</span><strong className={expiryAlerts.length ? "text-warning" : ""}>{expiryAlerts.length}</strong></div><div><span>{t("عمليات الجرد", "Inventaires")}</span><strong>{sectionCount("inventory")}</strong></div></div>
      <div className="restaurant-section-grid">{SECTIONS.filter(item => !["dashboard", "workflow"].includes(item.id)).map((item, index) => <button key={item.id} onClick={() => go(item.id)}><span>{String(index + 1).padStart(2, "0")}</span>{item.id === "store" ? <ShoppingBasket /> : item.id === "kitchen" || item.id === "meals" ? <ChefHat /> : item.id === "inventory" ? <ClipboardCheck /> : <Utensils />}<strong>{t(item.ar, item.fr)}</strong><small>{item.id === "team" ? team.length : sectionCount(item.id)} {t("سجلات", "enregistrements")}</small><ArrowUpRight size={16} /></button>)}</div>
      <div className="restaurant-dashboard-grid"><section className="content-surface"><div className="surface-toolbar"><div><h2>{t("مراقبة تواريخ الانتهاء", "Surveillance des péremptions")}</h2><span className="surface-caption">J ≤ 30</span></div><button className="secondary-button" onClick={() => go("expiry")}>{t("فتح", "Ouvrir")}</button></div><div className="restaurant-alert-list">{expiryAlerts.slice(0, 8).map(record => { const data = record.data as { article?: string; expiry?: string; lot?: string }; const days = Math.ceil((new Date(`${data.expiry}T23:59:59`).getTime() - Date.now()) / 86400000); return <div key={record.id}><CircleAlert size={17} /><span><strong>{data.article || record.title}</strong><small>{data.lot || record.reference} · {data.expiry}</small></span><b className={days < 0 ? "text-danger" : "text-warning"}>{days} j</b></div>; })}{!expiryAlerts.length && <div className="empty-compact success"><CheckCircle2 size={16} />{t("لا توجد مواد تنتهي خلال 30 يومًا.", "Aucune denrée ne périme sous 30 jours.")}</div>}</div></section><section className="content-surface restaurant-circuit"><div className="surface-toolbar"><div><h2>{t("الدورة المتكاملة", "Circuit intégré")}</h2><span className="surface-caption">ACHAT → REPAS</span></div></div><div>{["Achats", "Réception", "Magasin", "Sortie cuisine", "Repas", "Inventaire"].map((step, index) => <button key={step} onClick={() => go((["purchases", "receipts", "store", "kitchen", "meals", "inventory"] as SectionId[])[index])}><span>{index + 1}</span><strong>{step}</strong><ArrowUpRight size={14} /></button>)}</div></section></div>
    </>}
    {section === "workflow" && <><div className="page-heading"><div><span className="system-kicker"><Utensils size={15} /> TORA / TRAÇABILITÉ ALIMENTAIRE</span><h1>{t("الدورة المتكاملة والتتبع", "Circuit intégré et traçabilité")}</h1><p>{t("قراءة زمنية موحدة لكل العمليات المسجلة في أقسام المطعم.", "Lecture chronologique unifiée des opérations enregistrées dans les sections du restaurant.")}</p></div></div><div className="content-surface"><div className="audit-timeline">{[...records].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).map(record => { const data = record.data as { section?: string }; const item = SECTIONS.find(sectionItem => sectionItem.id === data.section); return <article key={record.id}><div className="audit-time"><strong>{new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short" }).format(new Date(record.createdAt))}</strong><span>{new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(record.createdAt))}</span></div><span className="audit-marker" /><div className="audit-content"><div><span className="event-category">{item ? t(item.ar, item.fr) : data.section}</span><span className="mono">{record.reference}</span></div><h3>{record.title}</h3><p>{record.status}</p></div></article>; })}{!records.length && <div className="empty-state"><Utensils size={34} /><strong>{t("ابدأ بتسجيل شراء أو استلام لظهور الدورة.", "Commencez par un achat ou une réception pour alimenter le circuit.")}</strong></div>}</div></div></>}
  </div>;
}
