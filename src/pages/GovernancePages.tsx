import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Bot,
  Camera,
  ClipboardCheck,
  Download,
  FileWarning,
  Landmark,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  VideoOff,
} from "lucide-react";
import type { Session, ViewState } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";

function displayError(message: string) {
  try {
    const parsed = JSON.parse(message) as unknown;
    if (Array.isArray(parsed)) {
      const messages = parsed.map(issue =>
        typeof issue === "object" && issue && "message" in issue
          ? String(issue.message)
          : ""
      ).filter(Boolean);
      if (messages.length) return messages.join(" · ");
    }
  } catch {
    // Business-rule errors are already plain localized messages.
  }
  return message;
}

export function OwnersPage({ session }: { session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const owners = trpc.governance.owners.useQuery();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ company: "BETOBAG", displayName: "", relation: "Propriétaire déclaré", sharePercent: null as number | null });
  const isAdmin = ["owner", "admin"].includes(session.role);
  const create = trpc.governance.createOwner.useMutation({ onSuccess: async () => { setShowAdd(false); setForm({ company: "BETOBAG", displayName: "", relation: "Propriétaire déclaré", sharePercent: null }); await utils.governance.owners.invalidate(); } });
  const verify = trpc.governance.verifyOwner.useMutation({ onSuccess: async () => { await Promise.all([utils.governance.owners.invalidate(), utils.governance.dataQuality.invalidate()]); } });
  function submit(event: FormEvent) { event.preventDefault(); create.mutate(form); }
  return <div className="native-page page-enter"><div className="page-heading"><div><span className="system-kicker">TORA / GOUVERNANCE ET CONTRÔLE</span><h1>{t("المالكون والحوكمة", "Propriétaires et gouvernance", "Owners and governance", "Imal d tnezɣit")}</h1><p>{t("مراجع تصريحية قابلة للتحقق، منفصلة تمامًا عن المستخدمين والأدوار والصلاحيات.", "Des références déclaratives à vérifier, totalement distinctes des utilisateurs, rôles et permissions.", "Declarative references to verify, fully separate from users, roles, and permissions.", "Tiferkiyin n wusselmed, srehdeɛen ɣer yimiḍan d yir tisura.")}</p></div>{isAdmin && <button className="primary-button" onClick={() => setShowAdd(true)}><Plus size={16} />{t("إضافة مرجع", "Ajouter une référence")}</button>}</div>
    <div className="security-banner"><ShieldAlert size={22} /><div><strong>{t("لا صلاحية تلقائية", "Aucun accès automatique", "No automatic access", "Ulac anekcam awurman")}</strong><span>{t("اعتماد مرجع المالك لا ينشئ حسابًا ولا يمنح دورًا إداريًا ولا يثبت نسبة ملكية غير موثقة.", "Valider une référence ne crée aucun compte, n’accorde aucun rôle administratif et ne certifie pas une part non documentée.", "Verification creates no account, grants no admin role, and does not certify undocumented ownership.", "Asentem ur yernu amiḍan, ur yefki tisura, ur yisbedd aḥeqqi war isebtar.")}</span></div></div>
    <div className="content-surface"><div className="surface-toolbar"><div><h2>{t("سجل العلاقات التصريحية", "Registre des relations déclarées")}</h2><span className="surface-caption">ADMIN_ACCESS = FALSE</span></div></div><div className="data-table-wrap"><table className="data-table"><thead><tr><th>{t("الاسم", "Nom")}</th><th>{t("الشركة", "Entreprise")}</th><th>{t("العلاقة", "Relation")}</th><th>{t("النسبة", "Part")}</th><th>{t("المصدر", "Source")}</th><th>{t("التحقق", "Vérification")}</th>{isAdmin && <th></th>}</tr></thead><tbody>{owners.data?.map(row => <tr key={row.id}><td><strong>{row.displayName}</strong></td><td>{row.company}</td><td>{row.relation}</td><td>{row.sharePercent == null ? "—" : `${row.sharePercent} %`}</td><td><small>{row.source}</small></td><td><span className={`status-badge ${row.verificationStatus === "verified" ? "success" : "warning"}`}>{row.verificationStatus === "verified" ? <ShieldCheck size={12} /> : <ShieldQuestion size={12} />}{row.verificationStatus === "verified" ? t("معتمد", "Vérifié") : t("مراجعة", "À vérifier")}</span></td>{isAdmin && <td><button className="secondary-button" onClick={() => verify.mutate({ id: row.id, verificationStatus: row.verificationStatus === "verified" ? "needs_review" : "verified" })}>{row.verificationStatus === "verified" ? t("إرجاع للمراجعة", "Remettre en revue") : t("اعتماد", "Valider")}</button></td>}</tr>)}</tbody></table>{!owners.data?.length && !owners.isLoading && <div className="empty-state"><Landmark size={34} /><strong>{t("لا توجد مراجع", "Aucune référence")}</strong></div>}</div></div>
    {showAdd && <Modal title={t("مرجع مالك تصريحي", "Référence de propriétaire déclaré")} onClose={() => setShowAdd(false)}><form className="form-stack" onSubmit={submit}><div className="field-row"><label className="field"><span>{t("الاسم", "Nom")}</span><input required value={form.displayName} onChange={event => setForm({ ...form, displayName: event.target.value })} /></label><label className="field"><span>{t("الشركة", "Entreprise")}</span><input required value={form.company} onChange={event => setForm({ ...form, company: event.target.value })} /></label></div><label className="field"><span>{t("العلاقة", "Relation")}</span><input required value={form.relation} onChange={event => setForm({ ...form, relation: event.target.value })} /></label><label className="field"><span>{t("نسبة موثقة (اختياري)", "Part documentée (optionnel)")}</span><input type="number" min="0" max="100" step="0.01" value={form.sharePercent ?? ""} onChange={event => setForm({ ...form, sharePercent: event.target.value === "" ? null : Number(event.target.value) })} /></label>{create.error && <div className="form-error">{displayError(create.error.message)}</div>}<button className="primary-button" disabled={create.isPending}><Plus size={16} />{t("حفظ كمرجع يحتاج مراجعة", "Enregistrer comme référence à vérifier")}</button></form></Modal>}
  </div>;
}

export function CamerasPage() {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const cameras = trpc.governance.cameras.useQuery();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ company: "BETOBAG", site: "", name: "", kind: "Caméra fixe", zone: "", note: "", status: "planned" as "planned" | "active" | "inactive" });
  const create = trpc.governance.createCamera.useMutation({ onSuccess: async () => { setShowAdd(false); setForm({ company: "BETOBAG", site: "", name: "", kind: "Caméra fixe", zone: "", note: "", status: "planned" }); await utils.governance.cameras.invalidate(); } });
  const update = trpc.governance.updateCameraStatus.useMutation({ onSuccess: () => utils.governance.cameras.invalidate() });
  function submit(event: FormEvent) { event.preventDefault(); create.mutate({ ...form, note: form.note || undefined }); }
  return <div className="native-page page-enter"><div className="page-heading"><div><span className="system-kicker">TORA / REGISTRE VIDÉOSURVEILLANCE</span><h1>{t("سجل الكاميرات", "Registre de vidéosurveillance", "Camera registry", "Aɣmis n tkamirat")}</h1><p>{t("سجل تنظيمي للمواقع والمناطق والحالة فقط، بلا بث أو اتصال بأجهزة التسجيل.", "Un registre des sites, zones et statuts uniquement, sans flux ni connexion NVR/DVR.", "A registry of sites, zones, and status only, with no streaming or NVR/DVR connection.", "Aɣmis n yismal, tilna d waddad kan, war asuddus neɣ NVR/DVR.")}</p></div><button className="primary-button" onClick={() => setShowAdd(true)}><Plus size={16} />{t("إضافة كاميرا", "Ajouter une caméra")}</button></div>
    <div className="security-banner"><VideoOff size={22} /><div><strong>{t("لا بث حقيقي ولا أسرار شبكة", "Aucun flux réel ni secret réseau", "No live stream or network secrets", "Ulac asuddus neɣ tisura n uẓeḍwa")}</strong><span>{t("لا تدخل عناوين IP أو روابط أو كلمات مرور. حالة «active» تنظيمية ولا تعني أن الكاميرا متصلة.", "Ne saisissez ni IP, ni lien, ni mot de passe. Le statut « active » est organisationnel et ne signifie pas qu’un flux est connecté.", "Do not enter IP addresses, links, or passwords. “Active” is organizational and does not mean a stream is connected.", "Ur ssekmid IP, aseɣwen neɣ awal uffir. « Active » d aḥraz adelsan kan, mačči asuddus.")}</span></div></div>
    <div className="inline-metrics"><div><span>{t("المسجلة", "Enregistrées")}</span><strong>{cameras.data?.length || 0}</strong></div><div><span>{t("مخططة", "Planifiées")}</span><strong>{cameras.data?.filter(row => row.status === "planned").length || 0}</strong></div><div><span>{t("نشطة تنظيميًا", "Actives au registre")}</span><strong>{cameras.data?.filter(row => row.status === "active").length || 0}</strong></div><div><span>{t("المواقع", "Sites")}</span><strong>{new Set((cameras.data || []).map(row => row.site)).size}</strong></div></div>
    <div className="camera-grid">{cameras.data?.map(row => <article key={row.id}><header><Camera size={24} /><span className={`status-badge ${row.status === "active" ? "success" : row.status === "planned" ? "warning" : ""}`}>{row.status}</span></header><h3>{row.name}</h3><strong>{row.company} · {row.site}</strong><p>{row.kind} · {row.zone}</p>{row.note && <small>{row.note}</small>}<select value={row.status} onChange={event => update.mutate({ id: row.id, status: event.target.value as typeof row.status })}><option value="planned">{t("مخططة", "Planifiée")}</option><option value="active">{t("نشطة في السجل", "Active au registre")}</option><option value="inactive">{t("غير نشطة", "Inactive")}</option></select></article>)}{!cameras.data?.length && !cameras.isLoading && <div className="empty-state"><Camera size={34} /><strong>{t("لا توجد كاميرات مسجلة", "Aucune caméra enregistrée")}</strong></div>}</div>
    {showAdd && <Modal title={t("إضافة كاميرا إلى السجل", "Ajouter une caméra au registre")} onClose={() => setShowAdd(false)}><form className="form-stack" onSubmit={submit}><div className="field-row"><label className="field"><span>{t("الشركة", "Entreprise")}</span><input required value={form.company} onChange={event => setForm({ ...form, company: event.target.value })} /></label><label className="field"><span>{t("الموقع", "Site")}</span><input required value={form.site} onChange={event => setForm({ ...form, site: event.target.value })} /></label></div><div className="field-row"><label className="field"><span>{t("اسم الكاميرا", "Nom de la caméra")}</span><input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label><label className="field"><span>{t("النوع", "Type")}</span><input required value={form.kind} onChange={event => setForm({ ...form, kind: event.target.value })} /></label></div><label className="field"><span>{t("المنطقة", "Zone")}</span><input required value={form.zone} onChange={event => setForm({ ...form, zone: event.target.value })} placeholder="Entrée principale" /></label><label className="field"><span>{t("ملاحظة غير حساسة", "Note non sensible")}</span><textarea value={form.note} onChange={event => setForm({ ...form, note: event.target.value })} /></label>{create.error && <div className="form-error">{displayError(create.error.message)}</div>}<button className="primary-button" disabled={create.isPending}><Plus size={16} />{t("حفظ في السجل", "Enregistrer au registre")}</button></form></Modal>}
  </div>;
}

export function DataQualityPage({ navigate }: { navigate: (view: ViewState) => void }) {
  const { t } = usePreferences();
  const audit = trpc.governance.dataQuality.useQuery();
  const counts = audit.data?.counts;
  function exportAudit() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(audit.data, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "TORA_AUDIT_QUALITE.json"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className="native-page page-enter"><div className="page-heading"><div><span className="system-kicker">TORA / CONTRÔLE D’INTÉGRATION DES DONNÉES</span><h1>{t("جودة البيانات والتدقيق", "Qualité et audit des données", "Data quality and audit", "Tɣara d usenqad n yisefka")}</h1><p>{t("لوحة حقيقية لما تم نقله وما يحتاج مراجعة، دون إخفاء النواقص أو اختراع قيم.", "Une vue réelle des données transférées et des revues nécessaires, sans masquer les lacunes ni inventer de valeurs.", "A factual view of transferred data and required reviews, without hiding gaps or inventing values.", "Timeẓri n yisefka d wacu iḥwaǧ asenqad, war asefrek.")}</p></div><button className="secondary-button" onClick={exportAudit} disabled={!audit.data}><Download size={16} />JSON</button></div>
    <div className="inline-metrics"><div><span>{t("قطع أصلية", "Articles originaux")}</span><strong>{counts?.stockHistorical || 0}</strong></div><div><span>{t("فهارس للمراجعة", "Articles à classer")}</span><strong>{counts?.stockReview || 0}</strong></div><div><span>{t("سجلات RH", "Références RH")}</span><strong>{counts?.people || 0}</strong></div><div><span>{t("وظائف ناقصة", "Fonctions à confirmer")}</span><strong>{counts?.missingJobs || 0}</strong></div><div><span>{t("باركود ناقص", "Codes manquants")}</span><strong>{counts?.missingBarcodes || 0}</strong></div></div>
    <div className="quality-grid">{audit.data?.checks.map(check => <button key={check.id} onClick={() => navigate({ kind: "native", target: check.target })}><FileWarning size={21} /><div><strong>{check.label}</strong><span>{check.id}</span></div><b className={check.count ? "warning" : "success"}>{check.count}</b><ArrowRight size={17} /></button>)}</div>
    {audit.isLoading && <div className="loading-table">{t("جارٍ حساب مؤشرات الجودة…", "Calcul des indicateurs de qualité…")}</div>}<div className="security-banner"><ClipboardCheck size={22} /><div><strong>{t("قواعد الاستيراد", "Règles d’intégration")}</strong><span>{t("الأصناف غير المجرّدة لا تولّد تنبيهات نقص؛ المرجع يمكن أن يتكرر مع تسمية مختلفة؛ الباركود فريد داخل المؤسسة؛ البيانات المركزية محفوظة في قاعدة المؤسسة.", "Les articles non inventoriés ne créent pas d’alerte de rupture ; une référence peut varier par désignation ; le code-barres est unique par organisation ; les données centrales sont conservées dans la base de l’organisation.", "Non-inventoried items create no shortage alerts; references may repeat with different names; barcodes are unique per organization; central data is stored in the organization database.", "Iɣerfan ur nettwehsab ur d-ğellin ilɣa; tasmektit tezmer ad tdukkel; tangalt n tfirt d asliɣ; isefka srage qqimen deg taffa n tekbennit.")}</span></div></div>
  </div>;
}

export function IntelligencePage({ navigate }: { navigate: (view: ViewState) => void }) {
  const { t } = usePreferences();
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const search = trpc.intelligence.search.useQuery({ query }, { enabled: query.trim().length >= 2, retry: false });
  const suggestions = ["BB-0001", "Rouiba", "BETOBAG", "B25"];
  return <div className="native-page page-enter"><div className="page-heading"><div><span className="system-kicker">TORA / RECHERCHE DÉTERMINISTE</span><h1>{t("المساعد والبحث الموحّد", "Assistant et recherche unifiée", "Assistant and unified search", "Amasihel d anadi unifiyé")}</h1><p>{t("ابحث في العمال والقطع والمعدات والإنتاج والحوكمة وسير العمل من مكان واحد.", "Recherchez dans RH, pièces, équipements, production, gouvernance et workflows depuis un seul point.", "Search people, parts, equipment, production, governance, and workflows in one place.", "Nadi deg medden, iɣerfan, allal, asufeɣ, tnezɣit d tineglisin.")}</p></div></div>
    <div className="assistant-hero"><Bot size={34} /><form onSubmit={event => { event.preventDefault(); if (draft.trim().length >= 2) setQuery(draft.trim()); }}><Search size={21} /><input autoFocus value={draft} onChange={event => setDraft(event.target.value)} placeholder={t("مثال: BB-0001 أو Rouiba أو اسم عامل…", "Ex. BB-0001, Rouiba ou nom d’un collaborateur…", "E.g. BB-0001, Rouiba, or an employee name…", "Md. BB-0001, Rouiba neɣ isem n ameqdac…")} /><button className="primary-button" disabled={draft.trim().length < 2 || search.isFetching}>{t("بحث", "Rechercher", "Search", "Nadi")}</button></form><div className="assistant-suggestions">{suggestions.map(value => <button key={value} onClick={() => { setDraft(value); setQuery(value); }}>{value}</button>)}</div></div>
    <div className="security-banner"><ShieldCheck size={22} /><div><strong>{t("قراءة فقط داخل بيانات مؤسستك", "Lecture seule dans les données de votre organisation", "Read-only within your organization’s data", "Taɣuri kan deg yisefka n tekbennit inek")}</strong><span>{t("هذا بحث حتمي مباشر، وليس ادعاء بوجود ذكاء اصطناعي توليدي أو اتصال خارجي.", "Cette recherche déterministe interroge directement TORA ; elle ne prétend ni à une IA générative ni à une connexion externe.", "This deterministic search queries TORA directly; it does not claim generative AI or an external connection.", "Anadi-a yettawsa srid ɣer TORA; mačči AI tusaɣt neɣ asuddus azɣarani.")}</span></div></div>
    {search.isFetching && <div className="loading-table">{t("جارٍ البحث…", "Recherche…")}</div>}{search.error && <div className="form-error">{search.error.message}</div>}
    {search.data && <div className="content-surface"><div className="surface-toolbar"><div><h2>{search.data.results.length} {t("نتيجة", "résultats")}</h2><span className="surface-caption">{search.data.query}</span></div></div><div className="assistant-results">{search.data.results.map(result => <button key={result.id} onClick={() => navigate({ kind: "native", target: result.target })}><span className="command-result-icon"><Search size={18} /></span><span><small>{result.type}</small><strong>{result.title}</strong><p>{result.detail}</p></span><ArrowRight size={17} /></button>)}{!search.data.results.length && <div className="empty-state"><Search size={34} /><strong>{t("لا توجد نتيجة مطابقة", "Aucun résultat correspondant")}</strong></div>}</div></div>}
  </div>;
}
