import React from "react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { TORA_PRINT_CREDIT } from "@contracts/brand";
import {
  ArrowLeftRight, CheckCircle2, Download, Eye, FilePlus2, FileUp, Files, Pencil,
  Plus, Printer, Save, Trash2, X,
} from "lucide-react";
import type { Session } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { SmartSearchBox } from "@/components/SmartSearchBox";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";
import { professionalDomainFor } from "@contracts/professional-domains";

const DOCUMENT_TYPES = [
  { id: "demande", ar: "طلب شراء", fr: "Demande d’achat", prefix: "DA" },
  { id: "achat", ar: "وصل شراء", fr: "Bon d’achat", prefix: "BA" },
  { id: "commande", ar: "أمر شراء", fr: "Bon de commande", prefix: "BC" },
  { id: "reception", ar: "وصل استلام", fr: "Bon de réception", prefix: "BR" },
  { id: "sortie", ar: "وصل إخراج من المخزن", fr: "Bon de sortie magasin", prefix: "BS" },
  { id: "transfert", ar: "تحويل بين المواقع", fr: "Transfert inter-sites", prefix: "BT" },
  { id: "livraison", ar: "وصل تسليم", fr: "Bon de livraison", prefix: "BL" },
  { id: "custom", ar: "وثيقة مخصصة", fr: "Bon personnalisé", prefix: "BP" },
] as const;

type DocumentType = (typeof DOCUMENT_TYPES)[number]["id"];
type DocumentLine = {
  id: string;
  stockItemId: number | null;
  resourceId: number | null;
  internalCode: string;
  reference: string;
  designation: string;
  affectation: string;
  supplier: string;
  currentStock: string;
  nature: string;
  poste: string;
  desiredDate: string;
  quantity: number;
  unit: string;
  unitPrice: number;
};
type DocumentData = {
  documentType: DocumentType;
  customLabel: string;
  date: string;
  requester: string;
  requesterId: number | null;
  requesterJob: string;
  requesterDomain: string;
  requestDepartment: string;
  purchaseCategory: string;
  commentCategory: string;
  storekeeperValidator: string;
  storekeeperValidationDate: string;
  maintenanceValidator: string;
  maintenanceValidationDate: string;
  thirdParty: string;
  thirdPartyBase: string;
  thirdPartyAddress: string;
  rc: string;
  ai: string;
  taxId: string;
  invoiceReference: string;
  invoiceDate: string;
  receptionDate: string;
  regularisation: boolean;
  site: string;
  sourceSite: string;
  destinationSite: string;
  currency: string;
  tva: number;
  discount: number;
  stamp: number;
  notes: string;
  lines: DocumentLine[];
  total: number;
  resourceCode?: string;
  maintenance?: Record<string, unknown>;
  sourceFile?: string;
  sourceSheet?: string;
  sourceRow?: number;
  sourceKey?: string;
  needsReview?: boolean;
};
type DocumentRecord = {
  id: number;
  title: string;
  reference: string | null;
  status: string;
  data: unknown;
  createdAt: Date | string;
};

const MONETARY_TYPES: DocumentType[] = ["achat", "commande", "reception", "livraison", "custom"];
const SUPPLIER_TYPES: DocumentType[] = ["achat", "commande", "reception"];
const REQUESTER_TYPES: DocumentType[] = ["demande", "achat", "commande", "reception", "sortie"];

function isMonetary(type: DocumentType) {
  return MONETARY_TYPES.includes(type);
}
function typeDefinition(type: DocumentType) {
  return DOCUMENT_TYPES.find(item => item.id === type) || DOCUMENT_TYPES[6];
}
function emptyLine(): DocumentLine {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    stockItemId: null,
    resourceId: null,
    internalCode: "",
    reference: "",
    designation: "",
    affectation: "",
    supplier: "",
    currentStock: "",
    nature: "",
    poste: "",
    desiredDate: "",
    quantity: 1,
    unit: "U",
    unitPrice: 0,
  };
}
function createDraft(type: DocumentType): DocumentData {
  return {
    documentType: type,
    customLabel: "",
    date: new Date().toISOString().slice(0, 10),
    requester: "",
    requesterId: null,
    requesterJob: "",
    requesterDomain: "",
    requestDepartment: "",
    purchaseCategory: type === "demande" ? "Divers" : "",
    commentCategory: type === "demande" ? "Réapprovisionnement" : "",
    storekeeperValidator: "",
    storekeeperValidationDate: "",
    maintenanceValidator: "",
    maintenanceValidationDate: "",
    thirdParty: "",
    thirdPartyBase: "",
    thirdPartyAddress: "",
    rc: "",
    ai: "",
    taxId: "",
    invoiceReference: "",
    invoiceDate: "",
    receptionDate: type === "reception" ? new Date().toISOString().slice(0, 10) : "",
    regularisation: false,
    site: "Magasin central",
    sourceSite: "Magasin central",
    destinationSite: "",
    currency: "DZD",
    tva: 19,
    discount: 0,
    stamp: 0,
    notes: "",
    lines: [emptyLine()],
    total: 0,
  };
}
function referenceFor(data: DocumentData, sequence: number) {
  const definition = typeDefinition(data.documentType);
  const stamp = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  return `${definition.prefix}-${stamp}-${String(sequence + 1).padStart(4, "0")}`;
}
function readDocument(record: DocumentRecord): DocumentData {
  const raw = (record.data || {}) as Partial<DocumentData>;
  const type = DOCUMENT_TYPES.some(item => item.id === raw.documentType) ? (raw.documentType as DocumentType) : "custom";
  return {
    ...createDraft(type),
    ...raw,
    documentType: type,
    lines: Array.isArray(raw.lines) && raw.lines.length ? raw.lines.map(line => ({ ...emptyLine(), ...line })) : [emptyLine()],
  };
}
function totals(data: DocumentData) {
  const gross = data.lines.reduce((sum, line) => sum + Number(line.quantity || 0) * Number(line.unitPrice || 0), 0);
  const subtotal = gross - Number(data.discount || 0);
  const tax = subtotal * (Number(data.tva || 0) / 100);
  return { gross, subtotal, tax, total: subtotal + tax + Number(data.stamp || 0) };
}
function money(value: number, currency = "DZD") {
  return `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number.isFinite(value) ? value : 0)} ${currency}`;
}

const SMALL_NUMBERS = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
function underHundred(value: number): string {
  if (value < 17) return SMALL_NUMBERS[value];
  if (value < 20) return `dix-${SMALL_NUMBERS[value - 10]}`;
  if (value < 70) {
    const tens = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"][Math.floor(value / 10)];
    const unit = value % 10;
    if (!unit) return tens;
    return `${tens}${unit === 1 ? "-et-" : "-"}${SMALL_NUMBERS[unit]}`;
  }
  if (value < 80) {
    if (value === 71) return "soixante-et-onze";
    return `soixante-${underHundred(value - 60)}`;
  }
  if (value < 90) return value === 80 ? "quatre-vingts" : `quatre-vingt-${underHundred(value - 80)}`;
  return `quatre-vingt-${underHundred(value - 80)}`;
}
function underThousand(value: number): string {
  if (value < 100) return underHundred(value);
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  const prefix = hundreds === 1 ? "cent" : `${SMALL_NUMBERS[hundreds]} cent${rest ? "" : "s"}`;
  return rest ? `${prefix} ${underHundred(rest)}` : prefix;
}
function frenchInteger(value: number): string {
  if (value < 1000) return underThousand(value);
  if (value < 1000000) {
    const thousands = Math.floor(value / 1000);
    const rest = value % 1000;
    return `${thousands === 1 ? "mille" : `${underThousand(thousands)} mille`}${rest ? ` ${underThousand(rest)}` : ""}`;
  }
  if (value < 1000000000) {
    const millions = Math.floor(value / 1000000);
    const rest = value % 1000000;
    return `${millions === 1 ? "un million" : `${frenchInteger(millions)} millions`}${rest ? ` ${frenchInteger(rest)}` : ""}`;
  }
  const billions = Math.floor(value / 1000000000);
  const rest = value % 1000000000;
  return `${billions === 1 ? "un milliard" : `${frenchInteger(billions)} milliards`}${rest ? ` ${frenchInteger(rest)}` : ""}`;
}
function amountInWords(amount: number, currency: string) {
  const absolute = Math.max(0, Math.round((Number.isFinite(amount) ? amount : 0) * 100));
  const whole = Math.floor(absolute / 100);
  const cents = absolute % 100;
  const mainUnit = currency === "DZD" ? (whole === 1 ? "dinar" : "dinars") : currency;
  const result = `${frenchInteger(whole)} ${mainUnit}${currency === "DZD" ? ` et ${frenchInteger(cents)} centime${cents === 1 ? "" : "s"}` : ""}`;
  return result.toLocaleUpperCase("fr-FR");
}
function downloadCsv(filename: string, rows: string[]) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.join("\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function DocumentSheet({ data, reference, status, organization }: { data: DocumentData; reference: string; status: string; organization: string }) {
  const definition = typeDefinition(data.documentType);
  const amount = totals(data);
  const monetary = isMonetary(data.documentType);
  const supplier = SUPPLIER_TYPES.includes(data.documentType);
  const request = data.documentType === "demande";
  const showInternalCode = data.lines.some(line => line.internalCode.trim());
  const showReference = data.lines.some(line => line.reference.trim());
  const showAffectation = data.lines.some(line => line.affectation.trim());
  const title = data.documentType === "custom" && data.customLabel ? data.customLabel : definition.fr;
  const thirdPartyLabel = data.documentType === "livraison" ? "Client / Destinataire" : supplier ? "Fournisseur" : "Tiers concerné";
  const requesterDomain = data.requesterJob ? professionalDomainFor(data.requesterJob).fr : data.requesterDomain;
  return <article className="document-sheet" dir="ltr" lang="fr" data-testid="document-sheet">
    <header className="document-sheet-header">
      <div className="document-company"><span className="document-logo">TN</span><div><strong>{organization}</strong><span>TORA NEXUS · DOCUMENT DE GESTION</span></div></div>
      <div className="document-title"><h1>{title} N° {reference}</h1>{data.regularisation && data.documentType === "commande" && <b>(RÉGULARISATION)</b>}<span>{status.toUpperCase()}</span></div>
    </header>
    <section className="document-meta-grid">
      <div><span>Date d’émission</span><strong>{new Intl.DateTimeFormat("fr-FR").format(new Date(`${data.date}T12:00:00`))}</strong></div>
      {data.documentType !== "sortie" && !request && <div><span>{thirdPartyLabel}</span><strong>{data.thirdParty || "—"}</strong></div>}
      {data.requester && <div><span>{data.documentType === "sortie" ? "Demandeur" : "Démarcheur / Demandeur"}</span><strong>{data.requester}</strong>{data.requesterJob && <small>{data.requesterJob}{requesterDomain ? ` · ${requesterDomain}` : ""}</small>}</div>}
      {data.requestDepartment && <div><span>Service demandeur</span><strong>{data.requestDepartment}</strong></div>}
      {request && data.purchaseCategory && <div><span>Catégorie d’achat</span><strong>{data.purchaseCategory}</strong></div>}
      {request && data.commentCategory && <div><span>Commentaire</span><strong>{data.commentCategory}</strong></div>}
      <div><span>Site</span><strong>{data.site || "—"}</strong></div>
      {data.documentType === "transfert" && <><div><span>Site source</span><strong>{data.sourceSite || "—"}</strong></div><div><span>Site destination</span><strong>{data.destinationSite || "—"}</strong></div></>}
      {data.thirdPartyBase && <div><span>Base</span><strong>{data.thirdPartyBase}</strong></div>}
      {data.thirdPartyAddress && <div className="document-meta-wide"><span>Adresse</span><strong>{data.thirdPartyAddress}</strong></div>}
      {data.rc && <div><span>N° RC</span><strong>{data.rc}</strong></div>}
      {data.ai && <div><span>N° AI</span><strong>{data.ai}</strong></div>}
      {data.taxId && <div><span>N° IF</span><strong>{data.taxId}</strong></div>}
      {data.documentType === "reception" && <><div><span>Facture N°</span><strong>{data.invoiceReference || "—"}</strong></div><div><span>Date facture</span><strong>{data.invoiceDate || "—"}</strong></div><div><span>Date réception</span><strong>{data.receptionDate || data.date}</strong></div></>}
    </section>
    <table className="document-lines">
      <colgroup><col className="col-index" />{showInternalCode && <col className="col-code" />}{showReference && <col className="col-reference" />}<col className="col-designation" />{showAffectation && <col className="col-affectation" />}<col className="col-quantity" /><col className="col-unit" />{monetary && <><col className="col-price" /><col className="col-amount" /></>}</colgroup>
      <thead><tr><th className="cell-number">N°</th>{showInternalCode && <th>Code int.</th>}{showReference && <th>Référence</th>}<th className="cell-designation">Désignation</th>{showAffectation && <th>Affectation</th>}<th className="cell-number">Qté</th><th>Unité</th>{monetary && <><th className="cell-money">Prix U HT</th><th className="cell-money">Montant HT</th></>}</tr></thead>
      <tbody>{data.lines.map((line, index) => <tr key={line.id}><td className="cell-number">{String(index + 1).padStart(2, "0")}</td>{showInternalCode && <td>{line.internalCode || "—"}</td>}{showReference && <td>{line.reference || "—"}</td>}<td className="cell-designation">{line.designation || "—"}</td>{showAffectation && <td>{line.affectation || "—"}</td>}<td className="cell-number">{line.quantity}</td><td>{line.unit}</td>{monetary && <><td className="cell-money">{money(line.unitPrice, data.currency)}</td><td className="cell-money">{money(line.quantity * line.unitPrice, data.currency)}</td></>}</tr>)}</tbody>
    </table>
    {request && <table className="document-request-details"><thead><tr><th>N°</th><th>Fournisseur proposé</th><th>Stock actuel</th><th>Poste</th><th>Nature</th><th>Date souhaitée</th></tr></thead><tbody>{data.lines.map((line, index) => <tr key={line.id}><td>{String(index + 1).padStart(2, "0")}</td><td>{line.supplier || "—"}</td><td>{line.currentStock || "—"}</td><td>{line.poste || "—"}</td><td>{line.nature || "—"}</td><td>{line.desiredDate || "—"}</td></tr>)}</tbody></table>}
    <section className={`document-bottom ${monetary ? "" : "single"}`}>
      <div className="document-notes"><strong>Observations</strong><p>{data.notes || "Aucune observation."}</p>{data.sourceFile && <small className="document-source">Source : {data.sourceFile} · {data.sourceSheet || "document"}{data.sourceRow ? ` · ligne ${data.sourceRow}` : ""} · référence historique à vérifier</small>}</div>
      {monetary && <div className="document-totals">{data.discount > 0 && <><div><span>Total brut HT</span><strong>{money(amount.gross, data.currency)}</strong></div><div><span>Remise</span><strong>− {money(data.discount, data.currency)}</strong></div></>}<div><span>Montant HT</span><strong>{money(amount.subtotal, data.currency)}</strong></div><div><span>TVA ({data.tva}%)</span><strong>{money(amount.tax, data.currency)}</strong></div>{data.stamp > 0 && <div><span>Timbre</span><strong>{money(data.stamp, data.currency)}</strong></div>}<div className="document-grand-total"><span>Total TTC</span><strong>{money(amount.total, data.currency)}</strong></div></div>}
    </section>
    {monetary && <div className="document-amount-words"><strong>Arrêté le présent bon à la somme de :</strong><span>{amountInWords(amount.total, data.currency)}</span></div>}
    {request && <section className="document-request-validation"><div><span>Validation magasinier</span><strong>{data.storekeeperValidator || "—"}</strong><small>{data.storekeeperValidationDate || "Date : —"}</small></div><div><span>Responsable maintenance et matériel</span><strong>{data.maintenanceValidator || "—"}</strong><small>{data.maintenanceValidationDate || "Date : —"}</small></div></section>}
    <footer className="document-signatures">{request ? <><div>Signature magasinier</div><div>Signature responsable maintenance et matériel</div></> : data.documentType === "sortie" ? <><div>Visa Magasinier<br />Tarik Ouldramdane (Signature)</div><div>Visa Demandeur / Mécanicien<br />(Nom &amp; Signature de réception)</div><div>Visa Chef d’Atelier / Direction<br />(Approbation)</div></> : data.documentType === "commande" || data.documentType === "reception" ? <><div>Préparé par</div><div>Signature du responsable</div></> : <><div>Préparé par</div><div>Vérifié par</div><div>{data.documentType === "livraison" ? "Reçu par" : "Visa / Signature"}</div></>}</footer>
    <div className="document-footer"><span>{organization} · {reference}</span><span>{TORA_PRINT_CREDIT}</span></div>
  </article>;
}



export default function DocumentsPage({ target, session }: { target: string; session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const recordsQuery = trpc.workspace.records.useQuery({ module: "bons" });
  const records = (recordsQuery.data || []) as unknown as DocumentRecord[];
  const section = target.split(":")[1] || "all";
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<DocumentData>(() => createDraft("livraison"));
  const [reference, setReference] = useState("");
  const [status, setStatus] = useState("draft");
  const [preview, setPreview] = useState<{ data: DocumentData; reference: string; status: string } | null>(null);
  const [printAfterPreview, setPrintAfterPreview] = useState(false);
  const [notice, setNotice] = useState("");
  const peopleQuery = trpc.people.list.useQuery(undefined, { enabled: editorOpen });
  const resourcesQuery = trpc.resources.overview.useQuery(undefined, { enabled: editorOpen });
  const stockQuery = trpc.stock.items.useQuery(undefined, { enabled: editorOpen });
  const create = trpc.workspace.createRecord.useMutation();
  const update = trpc.workspace.updateRecord.useMutation();
  const updateStatus = trpc.workspace.updateRecordStatus.useMutation({ onSuccess: () => utils.workspace.records.invalidate() });
  const remove = trpc.workspace.deleteRecord.useMutation({ onSuccess: () => utils.workspace.records.invalidate() });
  const importReference = trpc.referenceImports.import.useMutation();

  const documents = useMemo(() => records.map(record => ({ record, data: readDocument(record) })), [records]);
  const activeDocuments = useMemo(() => documents.filter(({ record, data }) => {
    const inSection = section === "all" || section === "recap" || data.documentType === section;
    const needle = query.trim().toLocaleLowerCase();
    const haystack = `${data.thirdParty} ${data.requester} ${data.invoiceReference} ${data.site} ${data.resourceCode || ""} ${data.notes} ${JSON.stringify(data.maintenance || {})} ${data.lines.map(line => `${line.internalCode} ${line.reference} ${line.designation} ${line.affectation}`).join(" ")}`.toLocaleLowerCase();
    return inSection && (!needle || haystack.includes(needle)) && (statusFilter === "all" || record.status === statusFilter);
  }), [documents, section, query, statusFilter]);

  useEffect(() => {
    if (preview && printAfterPreview) {
      const timer = window.setTimeout(() => { window.print(); setPrintAfterPreview(false); }, 350);
      return () => window.clearTimeout(timer);
    }
  }, [preview, printAfterPreview]);

  function openNew(type: DocumentType = section === "all" || section === "recap" ? "livraison" : section as DocumentType) {
    const data = createDraft(type);
    setDraft(data);
    setReference(referenceFor(data, records.length));
    setStatus("draft");
    setEditingId(null);
    setNotice("");
    setEditorOpen(true);
  }
  function openEdit(record: DocumentRecord) {
    setDraft(readDocument(record));
    setReference(record.reference || `DOC-${record.id}`);
    setStatus(record.status);
    setEditingId(record.id);
    setNotice("");
    setEditorOpen(true);
  }
  function openPreview(data: DocumentData, ref: string, docStatus: string, print = false) {
    setPreview({ data: { ...data, lines: data.lines.map(line => ({ ...line })) }, reference: ref, status: docStatus });
    setPrintAfterPreview(print);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const amount = totals(draft);
    if (isMonetary(draft.documentType) && (draft.discount < 0 || draft.stamp < 0 || amount.subtotal < 0)) {
      setNotice(t("تحقق من قيم الخصم والطابع؛ لا يمكن أن يصبح المجموع قبل الضريبة سالبًا.", "Vérifiez la remise et le timbre : le total HT ne peut pas être négatif."));
      return;
    }
    const cleanLines = draft.lines.filter(line => line.designation.trim());
    if (!cleanLines.length) {
      setNotice(t("أضف سطرًا واحدًا على الأقل مع تسمية الصنف.", "Ajoutez au moins une ligne avec une désignation."));
      return;
    }
    const normalized = { ...draft, lines: cleanLines, total: totals(draft).total };
    const definition = typeDefinition(normalized.documentType);
    const label = normalized.documentType === "custom" && normalized.customLabel ? normalized.customLabel : definition.fr;
    const title = `${label} · ${normalized.thirdParty || normalized.requester || normalized.site}`;
    try {
      if (editingId) await update.mutateAsync({ id: editingId, title, reference, status, data: normalized });
      else await create.mutateAsync({ module: "bons", title, reference, status, data: normalized });
      await Promise.all([utils.workspace.records.invalidate(), utils.workspace.summary.invalidate(), utils.workspace.events.invalidate()]);
      setDraft(normalized);
      setEditorOpen(false);
      setNotice(t("تم حفظ الوثيقة في قاعدة بيانات المؤسسة.", "Document enregistré dans la base de l’organisation."));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error));
    }
  }
  async function importDocuments(kind: "purchases" | "sorties") {
    const expected = kind === "purchases" ? 1309 : 1581;
    if (!window.confirm(t(`استيراد ${expected} وثيقة تاريخية داخل هذه المؤسسة؟ لن تُنشأ حركات مخزون أو قيود محاسبية.`, `Importer ${expected} documents historiques dans cette organisation ? Aucun mouvement de stock ni écriture comptable ne sera créé.`))) return;
    try {
      const result = await importReference.mutateAsync({ kind });
      await Promise.all([utils.workspace.records.invalidate(), utils.workspace.events.invalidate(), utils.workspace.summary.invalidate()]);
      setNotice(t(`تم حفظ ${result.imported} وثيقة، وتم تجاهل ${result.skipped} مكررة.`, `${result.imported} documents enregistrés ; ${result.skipped} doublons ignorés. Aucun mouvement de stock ou d’écriture comptable.`));
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
  }
  function exportDocuments() {
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    downloadCsv("TORA_BONS.csv", ["Reference;Type;Date;Demandeur;Fonction;Service;Tiers;Site;Facture;Statut;Total_brut_HT;Remise;Total_HT;TVA;Timbre;Total_TTC", ...activeDocuments.map(({ record, data }) => {
      const amount = totals(data);
      return [record.reference, typeDefinition(data.documentType).fr, data.date, data.requester, data.requesterJob, data.requestDepartment, data.thirdParty, data.site, data.invoiceReference, record.status, isMonetary(data.documentType) ? amount.gross.toFixed(2) : "", isMonetary(data.documentType) ? data.discount.toFixed(2) : "", isMonetary(data.documentType) ? amount.subtotal.toFixed(2) : "", isMonetary(data.documentType) ? amount.tax.toFixed(2) : "", isMonetary(data.documentType) ? data.stamp.toFixed(2) : "", isMonetary(data.documentType) ? amount.total.toFixed(2) : ""].map(escape).join(";");
    })]);
  }
  function changeType(type: DocumentType) {
    const next = createDraft(type);
    setDraft({
      ...next,
      requester: draft.requester,
      requesterId: draft.requesterId,
      requesterJob: draft.requesterJob,
      requesterDomain: draft.requesterDomain,
      requestDepartment: draft.requestDepartment,
      purchaseCategory: draft.purchaseCategory || next.purchaseCategory,
      commentCategory: draft.commentCategory || next.commentCategory,
      storekeeperValidator: draft.storekeeperValidator,
      storekeeperValidationDate: draft.storekeeperValidationDate,
      maintenanceValidator: draft.maintenanceValidator,
      maintenanceValidationDate: draft.maintenanceValidationDate,
      thirdParty: draft.thirdParty,
      thirdPartyBase: draft.thirdPartyBase,
      thirdPartyAddress: draft.thirdPartyAddress,
      rc: draft.rc,
      ai: draft.ai,
      taxId: draft.taxId,
      site: draft.site,
      sourceSite: draft.sourceSite,
      destinationSite: draft.destinationSite,
      currency: draft.currency,
      tva: draft.tva,
      discount: draft.discount,
      stamp: draft.stamp,
      notes: draft.notes,
      lines: draft.lines,
    });
    setReference(referenceFor(next, records.length));
  }
  function updateLine(id: string, values: Partial<DocumentLine>) {
    setDraft(current => ({ ...current, lines: current.lines.map(line => line.id === id ? { ...line, ...values } : line) }));
  }
  function updateRequester(value: string) {
    const matches = (peopleQuery.data || []).filter(person => person.name.toLocaleLowerCase() === value.trim().toLocaleLowerCase());
    const person = matches.length === 1 ? matches[0] : null;
    const domain = person ? professionalDomainFor(person.jobTitle, person.department) : null;
    setDraft(current => ({
      ...current,
      requester: value,
      requesterId: person?.id || null,
      requesterJob: person?.jobTitle || "",
      requesterDomain: domain?.fr || "",
      requestDepartment: person && !current.requestDepartment ? person.department : current.requestDepartment,
    }));
  }
  function updateArticleReference(line: DocumentLine, value: string) {
    const matches = (stockQuery.data || []).filter(item => item.reference === value.trim() || item.barcode === value.trim());
    const item = matches.length === 1 ? matches[0] : null;
    updateLine(line.id, item ? {
      stockItemId: item.id,
      reference: item.reference,
      designation: item.designation,
      unit: item.unit,
      currentStock: item.stockTracked ? `${item.quantity} ${item.unit}` : "À confirmer par inventaire",
    } : { stockItemId: null, reference: value });
  }
  function updateAffectation(line: DocumentLine, value: string) {
    const resources = resourcesQuery.data?.resources || [];
    const matches = resources.filter(resource => value === `${resource.resourceNo} · ${resource.name}` || value === resource.resourceNo);
    const resource = matches.length === 1 ? matches[0] : null;
    updateLine(line.id, {
      resourceId: resource?.id || null,
      affectation: resource ? `${resource.resourceNo} · ${resource.name}` : value,
    });
  }

  const calculated = totals(draft);
  const sectionLabel = section === "all" ? t("كل الوثائق", "Tous les bons") : section === "recap" ? t("ملخصات الوثائق", "Récapitulatifs des bons") : (() => {
    const item = DOCUMENT_TYPES.find(type => type.id === section);
    return item ? t(item.ar, item.fr) : t("الوثائق", "Les bons");
  })();
  const grandTotal = documents.reduce((sum, item) => sum + (isMonetary(item.data.documentType) ? totals(item.data).total : 0), 0);
  const supplierForm = SUPPLIER_TYPES.includes(draft.documentType);
  const requesterForm = REQUESTER_TYPES.includes(draft.documentType);
  const thirdPartyForm = !["sortie", "demande"].includes(draft.documentType);
  const monetaryForm = isMonetary(draft.documentType);

  return <div className="native-page documents-page page-enter">
    <div className="page-heading"><div><span className="system-kicker"><Files size={15} /> TORA / DOCUMENTS & FLUX</span><h1>{sectionLabel}</h1><p>{t("نماذج أصلية كاملة: الأطراف والفاتورة والتعيين والحساب والمبلغ كتابةً والحفظ والطباعة.", "Documents natifs complets : tiers, facture, affectation, calculs, montant en lettres, enregistrement et impression.")}</p></div><div className="heading-actions">{["owner", "admin"].includes(session.role) && (section === "achat" || section === "all") && <button className="secondary-button" disabled={importReference.isPending} onClick={() => importDocuments("purchases")}><FileUp size={16} />{t("استيراد المشتريات", "Importer les achats")}</button>}{["owner", "admin"].includes(session.role) && (section === "sortie" || section === "all") && <button className="secondary-button" disabled={importReference.isPending} onClick={() => importDocuments("sorties")}><FileUp size={16} />{t("استيراد الإخراجات وأوامر العمل", "Importer sorties & OT")}</button>}<button className="secondary-button" onClick={exportDocuments}><Download size={16} />{t("تصدير CSV", "Exporter CSV")}</button><button className="primary-button" onClick={() => openNew()}><FilePlus2 size={17} />{t("وثيقة جديدة", "Nouveau document")}</button></div></div>
    <div className="document-type-tabs" role="tablist">{[{ id: "all", ar: "الكل", fr: "Tous" }, ...DOCUMENT_TYPES, { id: "recap", ar: "الملخص", fr: "Synthèse" }].map(item => <button key={item.id} className={section === item.id ? "active" : ""} onClick={() => { window.location.hash = `#/native/${encodeURIComponent(`bons:${item.id}`)}`; }}>{t(item.ar, item.fr)}</button>)}</div>
    <div className="inline-metrics"><div><span>{t("الوثائق", "Documents")}</span><strong>{documents.length}</strong></div><div><span>{t("مسودات", "Brouillons")}</span><strong>{documents.filter(item => item.record.status === "draft").length}</strong></div><div><span>{t("معتمدة", "Validés")}</span><strong>{documents.filter(item => ["validated", "done"].includes(item.record.status)).length}</strong></div><div><span>{t("القيمة الإجمالية", "Valeur totale TTC")}</span><strong className="metric-money">{money(grandTotal)}</strong></div></div>
    {notice && !editorOpen && <div className="success-banner"><CheckCircle2 size={18} />{notice}</div>}
    <div className="content-surface">
      <div className="surface-toolbar"><div><h2>{t("سجل الوثائق", "Registre des documents")}</h2><span className="surface-caption">BASE ORGANISATION · LECTURE / ÉCRITURE / AUDIT</span></div><SmartSearchBox value={query} onChange={setQuery} placeholder={t("اكتب حرفين — مرجع، مورد، أمر عمل…", "Deux lettres — référence, tiers, ordre de travail…")} /><select className="compact-select" value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label={t("تصفية الحالة", "Filtrer le statut")}><option value="all">{t("كل الحالات", "Tous les statuts")}</option><option value="draft">draft</option><option value="validated">validated</option><option value="done">done</option><option value="cancelled">cancelled</option></select></div>
      <div className="data-table-wrap"><table className="data-table documents-table"><thead><tr><th>{t("المرجع", "Référence")}</th><th>{t("النوع", "Type")}</th><th>{t("التاريخ", "Date")}</th><th>{t("الطرف / الطالب", "Tiers / Demandeur")}</th><th>{t("الموقع", "Site")}</th><th>{t("الإجمالي", "Total TTC")}</th><th>{t("الحالة", "Statut")}</th><th></th></tr></thead>
        <tbody>{activeDocuments.map(({ record, data }) => <tr key={record.id}><td><button className="document-reference" onClick={() => openEdit(record)}>{record.reference || `#${record.id}`}</button></td><td>{data.documentType === "custom" && data.customLabel ? data.customLabel : typeDefinition(data.documentType).fr}</td><td>{data.date}</td><td><strong>{data.thirdParty || data.requester || "—"}</strong></td><td>{data.documentType === "transfert" ? <span className="transfer-cell">{data.sourceSite}<ArrowLeftRight size={12} />{data.destinationSite}</span> : data.site}</td><td className="mono">{isMonetary(data.documentType) ? money(totals(data).total, data.currency) : "—"}</td><td><select className="role-select" aria-label={t("حالة الوثيقة", "Statut du document")} value={record.status} onChange={event => updateStatus.mutate({ id: record.id, status: event.target.value })}><option value="draft">draft</option><option value="validated">validated</option><option value="done">done</option><option value="cancelled">cancelled</option></select></td><td><div className="row-actions"><button className="icon-button" aria-label={t("معاينة", "Aperçu")} title={t("معاينة", "Aperçu")} onClick={() => openPreview(data, record.reference || `#${record.id}`, record.status)}><Eye size={16} /></button><button className="icon-button" aria-label={t("تعديل", "Modifier")} title={t("تعديل", "Modifier")} onClick={() => openEdit(record)}><Pencil size={15} /></button><button className="icon-button" aria-label={t("طباعة", "Imprimer")} title={t("طباعة", "Imprimer")} onClick={() => openPreview(data, record.reference || `#${record.id}`, record.status, true)}><Printer size={16} /></button><button className="row-delete" aria-label={t("حذف", "Supprimer")} title={t("حذف", "Supprimer")} onClick={() => { if (window.confirm(t("حذف هذه الوثيقة؟", "Supprimer ce document ?"))) remove.mutate({ id: record.id }); }}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table>
        {!activeDocuments.length && !recordsQuery.isLoading && <div className="empty-state"><FilePlus2 size={35} /><strong>{t("لا توجد وثائق في هذا القسم", "Aucun document dans cette section")}</strong><button className="primary-button" onClick={() => openNew()}><Plus size={16} />{t("إنشاء وثيقة", "Créer un document")}</button></div>}
      </div>
    </div>
    {editorOpen && <Modal title={`${editingId ? t("تعديل", "Modifier") : t("إنشاء", "Créer")} · ${reference}`} onClose={() => setEditorOpen(false)} className="document-editor-modal"><form className="form-stack" onSubmit={submit}>
      <div className="document-editor-toolbar"><span className="system-kicker">DOCUMENT / {reference}</span><div><button type="button" className="secondary-button" onClick={() => openPreview(draft, reference, status)}><Eye size={15} />{t("معاينة", "Aperçu")}</button><button type="button" className="secondary-button" onClick={() => openPreview(draft, reference, status, true)}><Printer size={15} />{t("طباعة", "Imprimer")}</button></div></div>
      <datalist id="tora-document-requesters">{(peopleQuery.data || []).map(person => <option key={person.id} value={person.name}>{person.jobTitle} · {person.department}</option>)}</datalist>
      <datalist id="tora-document-articles">{(stockQuery.data || []).map(item => <option key={item.id} value={item.reference}>{item.designation} · {item.barcode || "Sans code-barres"}</option>)}</datalist>
      <datalist id="tora-document-resources">{(resourcesQuery.data?.resources || []).map(resource => <option key={resource.id} value={`${resource.resourceNo} · ${resource.name}`}>{resource.kind} · {resource.site}</option>)}</datalist>
      <p className="document-link-hint">{t("يمكنك الاختيار من العمال والمواد والمعدات أو الكتابة الحرة. هذه الروابط تنظيمية ولا تنشئ حركة مخزون أو قيدًا ماليًا تلقائيًا.", "Sélectionnez un collaborateur, un article ou une ressource, ou saisissez librement. Ces liens documentaires ne créent ni mouvement de stock ni écriture financière automatique.")}</p>
      <div className="field-row three"><label className="field"><span>{t("نوع الوثيقة", "Type de document")}</span><select value={draft.documentType} onChange={event => changeType(event.target.value as DocumentType)}>{DOCUMENT_TYPES.map(type => <option key={type.id} value={type.id}>{t(type.ar, type.fr)}</option>)}</select></label><label className="field"><span>{t("المرجع", "Référence")}</span><input required value={reference} onChange={event => setReference(event.target.value)} /></label><label className="field"><span>{t("التاريخ", "Date")}</span><input required type="date" value={draft.date} onChange={event => setDraft({ ...draft, date: event.target.value })} /></label></div>
      {draft.documentType === "commande" && <label className="document-check-field"><input type="checkbox" checked={draft.regularisation} onChange={event => setDraft({ ...draft, regularisation: event.target.checked })} /><span>Régularisation — afficher la mention « (RÉGULARISATION) » sur le bon</span></label>}
      {draft.documentType === "custom" && <label className="field"><span>{t("اسم الوثيقة المخصصة", "Intitulé du bon personnalisé")}</span><input required value={draft.customLabel} onChange={event => setDraft({ ...draft, customLabel: event.target.value })} /></label>}
      <div className="field-row three">
        {requesterForm && <label className="field"><span>{draft.documentType === "sortie" ? t("الطالب", "Demandeur") : t("الوسيط / الطالب", "Démarcheur / Demandeur")} {draft.documentType === "sortie" ? "*" : ""}</span><input list="tora-document-requesters" required={draft.documentType === "sortie"} value={draft.requester} onChange={event => updateRequester(event.target.value)} /></label>}
        {thirdPartyForm && <label className="field"><span>{draft.documentType === "livraison" ? t("العميل / المستلم", "Client / Destinataire") : supplierForm ? t("المورد", "Fournisseur") : t("الطرف المعني", "Tiers concerné")} *</span><input required value={draft.thirdParty} onChange={event => setDraft({ ...draft, thirdParty: event.target.value })} /></label>}
        <label className="field"><span>{t("الحالة", "Statut")}</span><select value={status} onChange={event => setStatus(event.target.value)}><option value="draft">draft</option><option value="validated">validated</option><option value="done">done</option><option value="cancelled">cancelled</option></select></label>
      </div>
      {supplierForm && <section className="document-third-party"><div className="form-section-heading"><strong>Identification du fournisseur</strong><span>Base · Adresse · RC · AI · IF</span></div><div className="field-row"><label className="field"><span>Base</span><input value={draft.thirdPartyBase} onChange={event => setDraft({ ...draft, thirdPartyBase: event.target.value })} placeholder="Rouiba Alger…" /></label><label className="field"><span>Adresse</span><input value={draft.thirdPartyAddress} onChange={event => setDraft({ ...draft, thirdPartyAddress: event.target.value })} /></label></div><div className="field-row three"><label className="field"><span>N° RC</span><input value={draft.rc} onChange={event => setDraft({ ...draft, rc: event.target.value })} /></label><label className="field"><span>N° AI</span><input value={draft.ai} onChange={event => setDraft({ ...draft, ai: event.target.value })} /></label><label className="field"><span>N° IF</span><input value={draft.taxId} onChange={event => setDraft({ ...draft, taxId: event.target.value })} /></label></div></section>}
      {draft.documentType === "demande" && <section className="document-third-party document-request-fields"><div className="form-section-heading"><strong>{t("تفاصيل طلب الشراء والتحقق الداخلي", "Demande d’achat et validation interne")}</strong><span>Service · Catégorie · Magasin · Maintenance</span></div><div className="field-row three"><label className="field"><span>Service demandeur</span><input value={draft.requestDepartment} onChange={event => setDraft({ ...draft, requestDepartment: event.target.value })} placeholder="MAGASIN" /></label><label className="field"><span>Catégorie d’achat</span><input value={draft.purchaseCategory} onChange={event => setDraft({ ...draft, purchaseCategory: event.target.value })} placeholder="Divers" /></label><label className="field"><span>Commentaire</span><select value={draft.commentCategory} onChange={event => setDraft({ ...draft, commentCategory: event.target.value })}><option value="Réapprovisionnement">Réapprovisionnement</option><option value="Projet">Projet</option><option value="Autre">Autre</option></select></label></div><div className="field-row"><label className="field"><span>Magasinier — validation</span><input list="tora-document-requesters" value={draft.storekeeperValidator} onChange={event => setDraft({ ...draft, storekeeperValidator: event.target.value })} /></label><label className="field"><span>Date validation magasin</span><input type="date" value={draft.storekeeperValidationDate} onChange={event => setDraft({ ...draft, storekeeperValidationDate: event.target.value })} /></label></div><div className="field-row"><label className="field"><span>Responsable maintenance et matériel</span><input list="tora-document-requesters" value={draft.maintenanceValidator} onChange={event => setDraft({ ...draft, maintenanceValidator: event.target.value })} /></label><label className="field"><span>Date validation maintenance</span><input type="date" value={draft.maintenanceValidationDate} onChange={event => setDraft({ ...draft, maintenanceValidationDate: event.target.value })} /></label></div></section>}
      {draft.documentType === "reception" && <div className="field-row three"><label className="field"><span>Facture N°</span><input value={draft.invoiceReference} onChange={event => setDraft({ ...draft, invoiceReference: event.target.value })} /></label><label className="field"><span>Date facture</span><input type="date" value={draft.invoiceDate} onChange={event => setDraft({ ...draft, invoiceDate: event.target.value })} /></label><label className="field"><span>Date réception</span><input type="date" value={draft.receptionDate} onChange={event => setDraft({ ...draft, receptionDate: event.target.value })} /></label></div>}
      {draft.documentType === "transfert" ? <div className="field-row"><label className="field"><span>{t("الموقع المصدر", "Site source")}</span><input required value={draft.sourceSite} onChange={event => setDraft({ ...draft, sourceSite: event.target.value })} /></label><label className="field"><span>{t("موقع الوجهة", "Site destination")}</span><input required value={draft.destinationSite} onChange={event => setDraft({ ...draft, destinationSite: event.target.value })} /></label></div> : <label className="field"><span>{t("الموقع / المخزن", "Site / Magasin")}</span><input required value={draft.site} onChange={event => setDraft({ ...draft, site: event.target.value })} /></label>}
      <section className="document-line-editor"><header><div><strong>{t("أصناف الوثيقة", "Lignes du document")}</strong><small>{monetaryForm ? t("الكود الداخلي والمرجع والتعيين والوحدة والكمية × السعر", "Code interne, référence, affectation, unité et quantité × prix") : t("الكود الداخلي والمرجع والتعيين والكمية دون إظهار قيمة مالية", "Code interne, référence, affectation et quantité, sans valorisation")}</small></div><button type="button" className="secondary-button" onClick={() => setDraft({ ...draft, lines: [...draft.lines, emptyLine()] })}><Plus size={15} />{t("إضافة سطر", "Ajouter une ligne")}</button></header>
        <div className={`document-line-grid document-line-head ${monetaryForm ? "with-prices" : "without-prices"}`}><span>{t("الكود الداخلي", "Code int.")}</span><span>{t("المرجع", "Référence")}</span><span>{t("التسمية", "Désignation")}</span><span>{t("التعيين", "Affectation")}</span><span>{t("الكمية", "Qté")}</span><span>{t("الوحدة", "Unité")}</span>{monetaryForm && <><span>{t("سعر الوحدة", "Prix U HT")}</span><span>{t("الإجمالي", "Montant HT")}</span></>}<span /></div>
        {draft.lines.map(line => <div className="document-line-entry" key={line.id}><div className={`document-line-grid ${monetaryForm ? "with-prices" : "without-prices"}`}><input aria-label="Code interne article" value={line.internalCode} onChange={event => updateLine(line.id, { internalCode: event.target.value })} /><input aria-label="Référence article" list="tora-document-articles" value={line.reference} onChange={event => updateArticleReference(line, event.target.value)} title={t("اختر مرجع مادة من المخزن أو اكتب مرجعًا حرًا", "Choisir une référence du stock ou saisir librement")} /><input aria-label="Désignation article" required value={line.designation} onChange={event => updateLine(line.id, { designation: event.target.value })} /><input aria-label="Affectation article" list="tora-document-resources" value={line.affectation} onChange={event => updateAffectation(line, event.target.value)} title={t("اختر مادة أو معدة أو موقعًا من سجل الموارد", "Choisir une ressource native ou saisir librement")} /><input aria-label="Quantité" type="number" min="0.001" step="0.001" required value={line.quantity} onChange={event => updateLine(line.id, { quantity: Number(event.target.value) })} /><input aria-label="Unité" value={line.unit} onChange={event => updateLine(line.id, { unit: event.target.value })} />{monetaryForm && <><input aria-label="Prix unitaire" type="number" min="0" step="0.01" value={line.unitPrice} onChange={event => updateLine(line.id, { unitPrice: Number(event.target.value) })} /><strong>{money(line.quantity * line.unitPrice, draft.currency)}</strong></>}<button type="button" className="row-delete" aria-label={t("حذف السطر", "Supprimer la ligne")} onClick={() => setDraft({ ...draft, lines: draft.lines.length > 1 ? draft.lines.filter(item => item.id !== line.id) : [emptyLine()] })}><X size={15} /></button></div>{draft.documentType === "demande" && <div className="document-request-line-fields"><label><span>Fournisseur proposé</span><input aria-label="Fournisseur proposé ligne" value={line.supplier} onChange={event => updateLine(line.id, { supplier: event.target.value })} /></label><label><span>Stock actuel</span><input aria-label="Stock actuel ligne" value={line.currentStock} onChange={event => updateLine(line.id, { currentStock: event.target.value })} placeholder={line.stockItemId ? "Stock lié au catalogue" : "À confirmer"} /></label><label><span>Poste</span><input aria-label="Poste ligne" value={line.poste} onChange={event => updateLine(line.id, { poste: event.target.value })} /></label><label><span>Nature</span><input aria-label="Nature ligne" value={line.nature} onChange={event => updateLine(line.id, { nature: event.target.value })} /></label><label><span>Date souhaitée</span><input aria-label="Date souhaitée ligne" type="date" value={line.desiredDate} onChange={event => updateLine(line.id, { desiredDate: event.target.value })} /></label></div>}</div>)}
      </section>
      {monetaryForm ? <div className="document-calculation"><label className="field"><span>{t("نسبة TVA", "Taux de TVA")}</span><select value={draft.tva} onChange={event => setDraft({ ...draft, tva: Number(event.target.value) })}><option value={0}>0 %</option><option value={9}>9 %</option><option value={19}>19 %</option></select></label><label className="field"><span>Remise HT</span><input aria-label="Remise HT" type="number" min="0" step="0.01" value={draft.discount} onChange={event => setDraft({ ...draft, discount: Number(event.target.value) })} /></label><label className="field"><span>Timbre</span><input aria-label="Timbre" type="number" min="0" step="0.01" value={draft.stamp} onChange={event => setDraft({ ...draft, stamp: Number(event.target.value) })} /></label><div><span>Total HT</span><strong>{money(calculated.subtotal, draft.currency)}</strong></div><div><span>TVA</span><strong>{money(calculated.tax, draft.currency)}</strong></div><div className="total"><span>Total TTC</span><strong>{money(calculated.total, draft.currency)}</strong></div></div> : <div className="document-unvalued"><Files size={18} />{t("هذا النوع من الوثائق كمي فقط؛ لا تُطبع أسعار أو TVA أو إجمالي.", "Ce bon est uniquement quantitatif : aucun prix, TVA ou total n’est imprimé.")}</div>}
      {monetaryForm && <div className="document-words-preview"><strong>{t("المبلغ كتابةً", "Montant en lettres")}</strong><span>{amountInWords(calculated.total, draft.currency)}</span></div>}
      <label className="field"><span>{t("ملاحظات وشروط", "Observations et conditions")}</span><textarea rows={3} value={draft.notes} onChange={event => setDraft({ ...draft, notes: event.target.value })} /></label>
      {notice && <div className={notice.includes("base") || notice.includes("قاعدة") ? "success-message" : "form-error"}>{notice}</div>}
      <button className="primary-button" disabled={create.isPending || update.isPending}><Save size={17} />{create.isPending || update.isPending ? t("جارٍ الحفظ…", "Enregistrement…") : t("حفظ الوثيقة", "Enregistrer le document")}</button>
    </form></Modal>}
    {preview && <Modal title={t("معاينة الوثيقة", "Aperçu du document")} onClose={() => { setPreview(null); setPrintAfterPreview(false); }} className="document-preview-modal"><div className="preview-actions no-print"><button className="primary-button" onClick={() => window.print()}><Printer size={16} />{t("طباعة الوثيقة", "Imprimer le document")}</button></div><DocumentSheet data={preview.data} reference={preview.reference} status={preview.status} organization={session.organization.name} /></Modal>}
  </div>;
}
