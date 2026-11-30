import { useEffect, useMemo, useState } from "react";
import { TORA_PRINT_CREDIT } from "@contracts/brand";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  Printer,
  Scale,
  Search,
  Trash2,
} from "lucide-react";
import type { Session } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";
import { SmartSearchBox } from "@/components/SmartSearchBox";

type MaterialLine = {
  name: string;
  reference: string;
  family: string;
  subfamily: string;
  destination: string;
  quantity: number;
  unit: string;
};

type PeseeData = {
  kind: "pesee";
  ticketNo: string;
  rdd: string;
  vehicle: string;
  driver: string;
  supplier: string;
  country: string;
  region: string;
  company: string;
  site: string;
  sector: string;
  materials: MaterialLine[];
  grossWeight: number;
  tareWeight: number;
  netWeight: number;
  weightUnit: string;
  date: string;
};

type GeoRecord = { id: number; type: "country" | "region" | "company" | "site" | "sector"; value: string };

type PoliceRecord = {
  id: number;
  title: string;
  reference: string | null;
  status: string;
  data: unknown;
  createdAt: string | Date;
};

function readPesee(record: PoliceRecord): PeseeData {
  const data = (record.data || {}) as Partial<PeseeData>;
  return {
    kind: "pesee",
    ticketNo: data.ticketNo || record.reference || "",
    rdd: data.rdd || "",
    vehicle: data.vehicle || "",
    driver: data.driver || "",
    supplier: data.supplier || "",
    country: data.country || "",
    region: data.region || "",
    company: data.company || "",
    site: data.site || "",
    sector: data.sector || "",
    materials: Array.isArray(data.materials) ? data.materials : [],
    grossWeight: Number(data.grossWeight || 0),
    tareWeight: Number(data.tareWeight || 0),
    netWeight: Number(data.netWeight || 0),
    weightUnit: data.weightUnit || "T",
    date: data.date || "",
  };
}

const emptyDraft = (): PeseeData => ({
  kind: "pesee",
  ticketNo: "",
  rdd: "",
  vehicle: "",
  driver: "",
  supplier: "",
  country: "Algérie",
  region: "Tizi Ouzou",
  company: "BETOBAG",
  site: "Tabainet",
  sector: "Béton BHP et BTPH",
  materials: [],
  grossWeight: 0,
  tareWeight: 0,
  netWeight: 0,
  weightUnit: "T",
  date: new Date().toISOString().slice(0, 10),
});

function PeseeSheet({ record, organization }: { record: PoliceRecord; organization: string }) {
  const data = readPesee(record);
  return (
    <article className="document-sheet" dir="ltr" lang="fr" data-testid="pesee-print-sheet">
      <header className="document-sheet-header">
        <div className="document-company">
          <span className="document-logo">TN</span>
          <div>
            <strong>{organization}</strong>
            <span>TORA NEXUS · POSTE DE POLICE</span>
          </div>
        </div>
        <div className="document-title">
          <h1>BON DE RÉCEPTION N° {data.ticketNo}</h1>
          <span>{record.status === "validee" ? "PESÉE COMPLÈTE" : "EN ATTENTE 2ÈME PESÉE"}</span>
        </div>
      </header>
      <section className="document-meta-grid">
        <div><span>Date de pesée</span><strong>{data.date || "—"}</strong></div>
        <div><span>RDD</span><strong>{data.rdd || "—"}</strong></div>
        <div><span>Matricule camion</span><strong>{data.vehicle || "—"}</strong></div>
        <div><span>Chauffeur</span><strong>{data.driver || "—"}</strong></div>
        <div><span>Fournisseur / Transporteur</span><strong>{data.supplier || "—"}</strong></div>
        <div><span>Entreprise</span><strong>{data.company || "—"}</strong></div>
        <div><span>Pays</span><strong>{data.country || "—"}</strong></div>
        <div><span>Région / Wilaya</span><strong>{data.region || "—"}</strong></div>
        <div><span>Site / Établissement</span><strong>{data.site || "—"}</strong></div>
        <div><span>Secteur industriel</span><strong>{data.sector || "—"}</strong></div>
      </section>
      <table className="document-lines">
        <thead>
          <tr>
            <th className="cell-number">N°</th>
            <th>Référence / Code-barres</th>
            <th className="cell-designation">Matière</th>
            <th>Famille</th>
            <th>Sous-famille</th>
            <th>Destination / Citerne</th>
            <th className="cell-number">Qté</th>
            <th>Unité</th>
          </tr>
        </thead>
        <tbody>
          {data.materials.map((material, index) => (
            <tr key={index}>
              <td className="cell-number">{String(index + 1).padStart(2, "0")}</td>
              <td>{material.reference || "—"}</td>
              <td className="cell-designation">{material.name}</td>
              <td>{material.family || "—"}</td>
              <td>{material.subfamily || "—"}</td>
              <td>{material.destination || "—"}</td>
              <td className="cell-number">{material.quantity}</td>
              <td>{material.unit}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <section className="document-bottom single">
        <div className="document-notes">
          <strong>Pesée</strong>
          <p>
            1ère pesée (chargé) : {data.grossWeight} {data.weightUnit} · 2ème pesée (tare) :{" "}
            {data.tareWeight} {data.weightUnit} · Net : {data.netWeight} {data.weightUnit}
          </p>
        </div>
        <div className="document-totals">
          <div><span>Poids brut</span><strong>{data.grossWeight} {data.weightUnit}</strong></div>
          <div><span>Tare</span><strong>{data.tareWeight} {data.weightUnit}</strong></div>
          <div className="document-grand-total"><span>Poids net</span><strong>{data.netWeight} {data.weightUnit}</strong></div>
        </div>
      </section>
      <footer className="document-signatures">
        <div>Agent de pesée (poste police)</div>
        <div>Chauffeur</div>
        <div>Visa responsable</div>
      </footer>
      <div className="document-footer">
        <span>{organization} · {data.ticketNo}</span>
        <span>{TORA_PRINT_CREDIT}</span>
      </div>
    </article>
  );
}

export default function PolicePage({ target, session }: { target: string; session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const section = target.split(":")[1] || "weighbridge";
  const [tab, setTab] = useState<"pesee1" | "pesee2" | "attente" | "reception">(
    section === "reception" ? "reception" : "pesee1",
  );
  const [draft, setDraft] = useState<PeseeData>(emptyDraft);
  const [materialQuery, setMaterialQuery] = useState("");
  const [geoModal, setGeoModal] = useState<{ type: GeoRecord["type"]; label: string } | null>(null);
  const [geoValue, setGeoValue] = useState("");
  const [secondId, setSecondId] = useState<number | null>(null);
  const [tareInput, setTareInput] = useState("");
  const [preview, setPreview] = useState<PoliceRecord | null>(null);
  const [printAfterPreview, setPrintAfterPreview] = useState(false);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");

  const recordsQuery = trpc.workspace.records.useQuery({ module: "police_pesee" });
  const records = (recordsQuery.data || []) as unknown as PoliceRecord[];
  const geoQuery = trpc.workspace.records.useQuery({ module: "police_geo" });
  const geoRecords = (geoQuery.data || []) as unknown as PoliceRecord[];
  const vehiclesQuery = trpc.workspace.records.useQuery({ module: "controle" });
  const vehicles = (vehiclesQuery.data || []) as unknown as PoliceRecord[];
  const catalogueQuery = trpc.workspace.records.useQuery({ module: "catalogue_achats" });
  const catalogue = (catalogueQuery.data || []) as unknown as PoliceRecord[];
  const stockQuery = trpc.stock.items.useQuery();
  const peopleQuery = trpc.people.list.useQuery();

  const create = trpc.workspace.createRecord.useMutation({
    onSuccess: async () => {
      await utils.workspace.records.invalidate();
      setNotice(t("تم حفظ التسكرة بنجاح.", "Ticket de pesée enregistré."));
    },
  });
  const update = trpc.workspace.updateRecord.useMutation({
    onSuccess: async () => {
      await utils.workspace.records.invalidate();
      setSecondId(null);
      setTareInput("");
      setNotice(t("اكتملت الوزنة الثانية وحُسب الصافي.", "2ème pesée enregistrée, poids net calculé."));
    },
  });
  const remove = trpc.workspace.deleteRecord.useMutation({
    onSuccess: async () => {
      await utils.workspace.records.invalidate();
      setNotice(t("حُذفت التسكرة.", "Ticket supprimé."));
    },
  });

  const pesees = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return records
      .map(record => ({ record, data: readPesee(record) }))
      .filter(({ data }) => {
        if (!needle) return true;
        const haystack = `${data.ticketNo} ${data.rdd} ${data.vehicle} ${data.driver} ${data.supplier} ${data.site} ${data.materials.map(m => `${m.name} ${m.reference}`).join(" ")}`.toLocaleLowerCase();
        return haystack.includes(needle);
      })
      .sort((a, b) => b.record.id - a.record.id);
  }, [records, query]);
  const pending = pesees.filter(entry => entry.record.status === "en_attente");
  const completed = pesees.filter(entry => entry.record.status === "validee");

  const geoValues = (type: GeoRecord["type"]) =>
    geoRecords
      .filter(record => (record.data as { type?: string }).type === type)
      .map(record => (record.data as { value?: string }).value || "")
      .filter(Boolean);

  const nextTicket = useMemo(() => {
    const numbers = pesees.map(entry => Number(entry.data.ticketNo.replace(/\D/g, "")) || 0);
    return `DD${String(Math.max(1000, ...numbers) + 1)}`;
  }, [pesees]);

  const vehicleOptions = useMemo(() => {
    const plates = vehicles.map(record => {
      const data = record.data as { registration?: string; newCode?: string; vehicle?: string };
      return data.registration || data.newCode || record.title || "";
    });
    return [...new Set(plates.filter(Boolean))].slice(0, 40);
  }, [vehicles]);

  const driverOptions = useMemo(() => {
    const names = (peopleQuery.data || [])
      .map(person => person.name)
      .filter(Boolean);
    return [...new Set(names)].slice(0, 40);
  }, [peopleQuery.data]);

  const materialOptions = useMemo(() => {
    const needle = materialQuery.trim().toLocaleLowerCase();
    const fromCatalogue = catalogue.map(record => {
      const data = record.data as {
        designation?: string;
        reference?: string;
        family?: string;
        subfamily?: string;
      };
      return {
        name: data.designation || record.title,
        reference: data.reference || record.reference || "",
        family: data.family || "",
        subfamily: data.subfamily || "",
      };
    });
    const fromStock = (stockQuery.data || []).map(item => ({
      name: item.designation,
      reference: item.reference,
      family: item.category || "",
      subfamily: item.subcategory || "",
    }));
    const all = [...fromCatalogue, ...fromStock];
    if (!needle) return all.slice(0, 12);
    return all
      .filter(material =>
        `${material.name} ${material.reference}`.toLocaleLowerCase().includes(needle),
      )
      .slice(0, 12);
  }, [catalogue, stockQuery.data, materialQuery]);

  useEffect(() => {
    if (preview && printAfterPreview) {
      const timer = window.setTimeout(() => {
        window.print();
        setPrintAfterPreview(false);
      }, 350);
      return () => window.clearTimeout(timer);
    }
  }, [preview, printAfterPreview]);

  useEffect(() => {
    setDraft(current => ({ ...current, ticketNo: nextTicket }));
  }, [nextTicket]);

  function addMaterial(option: { name: string; reference: string; family: string; subfamily: string }) {
    setDraft(current => ({
      ...current,
      materials: [
        ...current.materials,
        {
          name: option.name,
          reference: option.reference,
          family: option.family,
          subfamily: option.subfamily,
          destination: "",
          quantity: 1,
          unit: "T",
        },
      ],
    }));
    setMaterialQuery("");
  }

  async function saveFirstWeighing() {
    if (!draft.vehicle.trim() || draft.materials.length === 0 || !draft.grossWeight) return;
    await create.mutateAsync({
      module: "police_pesee",
      title: `${draft.ticketNo} · ${draft.vehicle} · ${draft.driver || "Chauffeur à confirmer"}`,
      reference: draft.ticketNo,
      status: "en_attente",
      data: { ...draft },
    });
    setDraft(emptyDraft());
  }

  async function saveSecondWeighing() {
    if (!secondId) return;
    const entry = pesees.find(item => item.record.id === secondId);
    if (!entry) return;
    const tare = Number(tareInput) || 0;
    const data = { ...entry.data, tareWeight: tare, netWeight: entry.data.grossWeight - tare };
    await update.mutateAsync({
      id: secondId,
      title: entry.record.title,
      reference: entry.record.reference || undefined,
      status: "validee",
      data,
    });
  }

  function GeoAddButton({ type, label }: { type: GeoRecord["type"]; label: string }) {
    return (
      <button
        type="button"
        className="icon-button geo-add"
        title={t("إضافة عنصر", "Ajouter")}
        onClick={() => {
          setGeoValue("");
          setGeoModal({ type, label });
        }}
      >
        <FilePlus2 size={15} />
      </button>
    );
  }

  const tabs = [
    { id: "pesee1", label: t("الوزنة الأولى", "1ère pesée"), icon: <Scale size={15} />, count: 0 },
    { id: "pesee2", label: t("الوزنة الثانية", "2ème pesée"), icon: <CheckCircle2 size={15} />, count: 0 },
    { id: "attente", label: t("بانتظار الوزنة", "Pesées en attente"), icon: <ClipboardList size={15} />, count: pending.length },
    { id: "reception", label: t("بون الاستلام", "Bons de réception"), icon: <FilePlus2 size={15} />, count: completed.length },
  ] as const;

  return (
    <div className="native-page police-page page-enter">
      <div className="page-heading">
        <div>
          <span className="system-kicker">
            <Scale size={15} /> TORA / POSTE DE POLICE
          </span>
          <h1>{t("محطة الميزان واستلام الشاحنات", "Poste de police — Pesée & réception")}</h1>
          <p>
            {t(
              "وزنة دخول ووزنة ثانية وحساب صافي الوزن، مع كتالوج المواد والموردين والمواقع — كل سجل مقيَّد بالمؤسسة.",
              "Pesée d'entrée, seconde pesée et calcul du poids net, avec catalogue des matières, fournisseurs et sites — chaque enregistrement est isolé par organisation.",
            )}
          </p>
        </div>
        <div className="heading-actions">
          <SmartSearchBox
            value={query}
            onChange={setQuery}
            className="table-search smart-search police-ticket-search"
            placeholder={t("اكتب حرفين — تسكرة، شاحنة، مادة…", "Deux lettres — ticket, camion, matière…")}
          />
          <button className="secondary-button" onClick={() => window.print()}>
            <Printer size={16} />
            {t("طباعة", "Imprimer")}
          </button>
        </div>
      </div>

      {notice && (
        <div className="security-banner" onClick={() => setNotice("")}>
          <CheckCircle2 size={18} />
          <div>
            <span>{notice}</span>
          </div>
        </div>
      )}

      <nav className="restaurant-nav police-nav">
        {tabs.map(item => (
          <button
            key={item.id}
            className={tab === item.id ? "active" : ""}
            onClick={() => setTab(item.id)}
          >
            {item.icon}
            {item.label}
            {!!item.count && <b className="count-badge">{item.count}</b>}
          </button>
        ))}
      </nav>

      {tab === "pesee1" && (
        <div className="content-surface police-form-surface">
          <div className="surface-toolbar">
            <div>
              <h2>{t("الوزنة الأولى — شاحنة محمّلة", "Première pesée — Entrée chargée")}</h2>
              <span className="surface-caption">
                {t("تُنشأ التسكرة تلقائيًا وتبقى بانتظار الوزنة الثانية.", "Le ticket est créé automatiquement et reste en attente de la 2ème pesée.")}
              </span>
            </div>
          </div>

          <div className="police-form-grid">
            <label className="field">
              <span>{t("رقم التسكرة", "N° de pesée")}</span>
              <input value={draft.ticketNo} readOnly className="mono" />
            </label>
            <label className="field">
              <span>{t("RDD (المرجع المطبوع)", "RDD (réf. qu'imprimé)")}</span>
              <input
                value={draft.rdd}
                onChange={e => setDraft({ ...draft, rdd: e.target.value })}
                placeholder="Ex. 2450"
              />
            </label>
            <label className="field">
              <span>{t("مصفوفة الشاحنة", "Matricule camion")}</span>
              <input
                list="police-vehicles"
                value={draft.vehicle}
                onChange={e => setDraft({ ...draft, vehicle: e.target.value })}
                placeholder={t("رقم التسجيل", "Immatriculation")}
              />
              <datalist id="police-vehicles">
                {vehicleOptions.map(option => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </label>
            <label className="field">
              <span>{t("السائق", "Chauffeur")}</span>
              <input
                list="police-drivers"
                value={draft.driver}
                onChange={e => setDraft({ ...draft, driver: e.target.value })}
                placeholder={t("اسم السائق", "Nom du chauffeur")}
              />
              <datalist id="police-drivers">
                {driverOptions.map(option => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </label>
            <label className="field">
              <span>{t("المورد / الناقل (اختياري)", "Fournisseur / Transporteur")}</span>
              <input
                value={draft.supplier}
                onChange={e => setDraft({ ...draft, supplier: e.target.value })}
                placeholder={t("اختياري", "Facultatif")}
              />
            </label>
            <label className="field">
              <span>{t("وزن الدخول المحمّل", "Poids d'entrée (chargé)")}</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={draft.grossWeight || ""}
                onChange={e => setDraft({ ...draft, grossWeight: Number(e.target.value) })}
                placeholder="Ex. 25.18"
              />
            </label>
          </div>

          <section className="police-org-block">
            <h3>{t("البحث الذكي — البلد / الولاية / المؤسسة", "Recherche intelligente — Pays / Wilaya / Entreprise")}</h3>
            <div className="police-form-grid">
              <label className="field">
                <span>{t("المؤسسة", "Entreprise")}</span>
                <div className="geo-row">
                  <select value={draft.company} onChange={e => setDraft({ ...draft, company: e.target.value })}>
                    {[...new Set([draft.company, ...geoValues("company")])].filter(Boolean).map(value => (
                      <option key={value} value={value}>{value}</option>
                    ))}
                  </select>
                  <GeoAddButton type="company" label={t("مؤسسة", "Entreprise")} />
                </div>
              </label>
              <label className="field">
                <span>{t("البلد", "Pays")}</span>
                <div className="geo-row">
                  <select value={draft.country} onChange={e => setDraft({ ...draft, country: e.target.value })}>
                    {[...new Set([draft.country, ...geoValues("country")])].filter(Boolean).map(value => (
                      <option key={value} value={value}>{value}</option>
                    ))}
                  </select>
                  <GeoAddButton type="country" label={t("بلد", "Pays")} />
                </div>
              </label>
              <label className="field">
                <span>{t("الولاية", "Région / Wilaya / Province")}</span>
                <div className="geo-row">
                  <select value={draft.region} onChange={e => setDraft({ ...draft, region: e.target.value })}>
                    {[...new Set([draft.region, ...geoValues("region")])].filter(Boolean).map(value => (
                      <option key={value} value={value}>{value}</option>
                    ))}
                  </select>
                  <GeoAddButton type="region" label={t("ولاية", "Région / Wilaya")} />
                </div>
              </label>
              <label className="field">
                <span>{t("الموقع / المنشأة", "Site / Établissement")}</span>
                <div className="geo-row">
                  <select value={draft.site} onChange={e => setDraft({ ...draft, site: e.target.value })}>
                    {[...new Set([draft.site, ...geoValues("site")])].filter(Boolean).map(value => (
                      <option key={value} value={value}>{value}</option>
                    ))}
                  </select>
                  <GeoAddButton type="site" label={t("موقع", "Site")} />
                </div>
              </label>
            </div>
          </section>

          <section className="police-org-block">
            <h3>{t("القطاع الصناعي والمواد", "Secteur industriel & matières")}</h3>
            <div className="police-form-grid">
              <label className="field">
                <span>{t("القطاع الصناعي", "Secteur industriel")}</span>
                <div className="geo-row">
                  <select value={draft.sector} onChange={e => setDraft({ ...draft, sector: e.target.value })}>
                    {[...new Set([draft.sector, ...geoValues("sector")])].filter(Boolean).map(value => (
                      <option key={value} value={value}>{value}</option>
                    ))}
                  </select>
                  <GeoAddButton type="sector" label={t("قطاع", "Secteur")} />
                </div>
              </label>
              <label className="field">
                <span>{t("المادة (كتالوج 120 مرجعًا)", "Matière (catalogue de 120 références)")}</span>
                <div className="table-search police-material-search">
                  <Search size={16} />
                  <input
                    value={materialQuery}
                    onChange={e => setMaterialQuery(e.target.value)}
                    placeholder={t("ابحث عن مادة…", "Rechercher une matière…")}
                  />
                </div>
              </label>
            </div>

            {materialQuery.trim() && (
              <div className="police-material-options">
                {materialOptions.map((option, index) => (
                  <button key={`${option.reference}-${index}`} type="button" onClick={() => addMaterial(option)}>
                    <strong>{option.name}</strong>
                    <span>{option.reference || "—"}</span>
                  </button>
                ))}
                {!materialOptions.length && (
                  <p className="empty-compact">{t("لا نتائج في الكتالوج.", "Aucune matière dans le catalogue.")}</p>
                )}
              </div>
            )}

            {!!draft.materials.length && (
              <div className="police-material-lines">
                {draft.materials.map((material, index) => (
                  <article key={index} className="police-material-card">
                    <div className="police-material-head">
                      <strong>{material.name}</strong>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            materials: draft.materials.filter((_, i) => i !== index),
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <small>
                      {t("العائلة", "Famille")} : {material.family || "—"} ·{" "}
                      {t("العائلة الفرعية", "Sous-famille")} : {material.subfamily || "—"} ·{" "}
                      {t("المرجع / الباركود", "Référence / Code-barres")} : {material.reference || "—"}
                    </small>
                    <div className="field-row">
                      <label className="field">
                        <span>{t("الكمية", "Quantité")}</span>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={material.quantity}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              materials: draft.materials.map((m, i) =>
                                i === index ? { ...m, quantity: Number(e.target.value) } : m,
                              ),
                            })
                          }
                        />
                      </label>
                      <label className="field">
                        <span>{t("الوحدة", "Unité")}</span>
                        <select
                          value={material.unit}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              materials: draft.materials.map((m, i) =>
                                i === index ? { ...m, unit: e.target.value } : m,
                              ),
                            })
                          }
                        >
                          <option value="T">T</option>
                          <option value="m³">m³</option>
                          <option value="Kg">Kg</option>
                          <option value="U">U</option>
                        </select>
                      </label>
                      <label className="field">
                        <span>{t("الوجهة / الخزان", "Destination / Citerne")}</span>
                        <input
                          value={material.destination}
                          placeholder={t("مثال: الخزان الرئيسي", "Ex. Citerne principale")}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              materials: draft.materials.map((m, i) =>
                                i === index ? { ...m, destination: e.target.value } : m,
                              ),
                            })
                          }
                        />
                      </label>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <button
              className="primary-button"
              disabled={create.isPending || !draft.vehicle.trim() || !draft.grossWeight || !draft.materials.length}
              onClick={saveFirstWeighing}
            >
              <Scale size={16} />
              {t("حفظ الوزنة الأولى", "Enregistrer la 1ère pesée")}
            </button>
          </section>
        </div>
      )}

      {tab === "pesee2" && (
        <div className="content-surface">
          <div className="surface-toolbar">
            <div>
              <h2>{t("الوزنة الثانية — بعد التفريغ", "2ème pesée — Après déchargement")}</h2>
              <span className="surface-caption">
                {t("اختر تسكرة معلقة، أدخل الوزن الفارغ، وسيُحسب الصافي تلقائيًا.", "Sélectionnez un ticket en attente, saisissez la tare, le net est calculé automatiquement.")}
              </span>
            </div>
          </div>
          {!secondId ? (
            <div className="police-pending-grid">
              {pending.map(entry => (
                <button
                  key={entry.record.id}
                  className="police-pending-card"
                  onClick={() => {
                    setSecondId(entry.record.id);
                    setTareInput("");
                  }}
                >
                  <strong className="mono">{entry.data.ticketNo}</strong>
                  <span>{entry.data.vehicle}</span>
                  <small>
                    {entry.data.driver || "—"} · {t("دخول", "entrée")} {entry.data.grossWeight} {entry.data.weightUnit}
                  </small>
                </button>
              ))}
              {!pending.length && (
                <p className="empty-compact">
                  {t("لا توجد تساكر معلقة.", "Aucune pesée en attente.")}
                </p>
              )}
            </div>
          ) : (
            <div className="police-second-form">
              {(() => {
                const entry = pesees.find(item => item.record.id === secondId);
                if (!entry) return null;
                return (
                  <>
                    <div className="police-summary-strip">
                      <span className="mono"><b>{entry.data.ticketNo}</b></span>
                      <span>{entry.data.vehicle}</span>
                      <span>{entry.data.driver || "—"}</span>
                      <span>
                        {t("وزن الدخول", "Entrée")} : <b>{entry.data.grossWeight} {entry.data.weightUnit}</b>
                      </span>
                    </div>
                    <label className="field police-tare-field">
                      <span>{t("الوزنة الثانية (فارغ)", "2ème pesée (tare)")}</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        autoFocus
                        value={tareInput}
                        onChange={e => setTareInput(e.target.value)}
                        placeholder="Ex. 12.40"
                      />
                    </label>
                    <div className="police-net-preview">
                      {t("الصافي", "Poids net")} :{" "}
                      <b>
                        {(entry.data.grossWeight - (Number(tareInput) || 0)).toFixed(2)} {entry.data.weightUnit}
                      </b>
                    </div>
                    <div className="heading-actions">
                      <button className="secondary-button" onClick={() => setSecondId(null)}>
                        <ArrowLeft size={15} />
                        {t("رجوع", "Retour")}
                      </button>
                      <button
                        className="primary-button"
                        disabled={update.isPending || !tareInput}
                        onClick={saveSecondWeighing}
                      >
                        <CheckCircle2 size={16} />
                        {t("اعتماد الوزنة وحساب الصافي", "Valider la pesée & calculer le net")}
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {tab === "attente" && (
        <div className="content-surface">
          <div className="surface-toolbar">
            <div>
              <h2>{t("تساكر بانتظار الوزنة الثانية", "Pesées en attente de 2ème pesée")}</h2>
              <span className="surface-caption">{pending.length} TICKETS</span>
            </div>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("التسكرة", "Ticket")}</th>
                  <th>{t("الشاحنة", "Camion")}</th>
                  <th>{t("السائق", "Chauffeur")}</th>
                  <th>{t("المادة", "Matière")}</th>
                  <th>{t("وزن الدخول", "Poids entrée")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pending.map(entry => (
                  <tr key={entry.record.id}>
                    <td className="mono">{entry.data.ticketNo}</td>
                    <td>{entry.data.vehicle}</td>
                    <td>{entry.data.driver || "—"}</td>
                    <td>{entry.data.materials.map(m => m.name).join(" · ") || "—"}</td>
                    <td>{entry.data.grossWeight} {entry.data.weightUnit}</td>
                    <td>
                      <button
                        className="secondary-button"
                        onClick={() => {
                          setTab("pesee2");
                          setSecondId(entry.record.id);
                        }}
                      >
                        {t("إكمال", "Compléter")}
                      </button>
                    </td>
                  </tr>
                ))}
                {!pending.length && (
                  <tr><td colSpan={6} className="empty-compact">{t("لا شيء معلق.", "Rien en attente.")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "reception" && (
        <div className="content-surface">
          <div className="surface-toolbar">
            <div>
              <h2>{t("بونات الاستلام — وزنات مكتملة", "Bons de réception — Pesées complètes")}</h2>
              <span className="surface-caption">{completed.length} BONS</span>
            </div>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("التسكرة", "Ticket")}</th>
                  <th>{t("الشاحنة", "Camion")}</th>
                  <th>{t("السائق", "Chauffeur")}</th>
                  <th>{t("الصافي", "Net")}</th>
                  <th>{t("الموقع", "Site")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {completed.map(entry => (
                  <tr key={entry.record.id}>
                    <td className="mono">{entry.data.ticketNo}</td>
                    <td>{entry.data.vehicle}</td>
                    <td>{entry.data.driver || "—"}</td>
                    <td><b>{entry.data.netWeight} {entry.data.weightUnit}</b></td>
                    <td>{entry.data.site}</td>
                    <td className="heading-actions">
                      <button
                        className="secondary-button"
                        onClick={() => {
                          setPreview(entry.record);
                          setPrintAfterPreview(true);
                        }}
                      >
                        <Printer size={15} />
                        {t("بون الاستلام", "Bon de réception")}
                      </button>
                      <button
                        className="icon-button"
                        onClick={() => remove.mutate({ id: entry.record.id })}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
                {!completed.length && (
                  <tr><td colSpan={6} className="empty-compact">{t("لا بونات بعد.", "Aucun bon pour le moment.")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {geoModal && (
        <Modal
          title={t(`إضافة: ${geoModal.label}`, `Ajouter : ${geoModal.label}`)}
          onClose={() => setGeoModal(null)}
        >
          <form
            className="form-stack"
            onSubmit={async e => {
              e.preventDefault();
              if (!geoValue.trim()) return;
              await create.mutateAsync({
                module: "police_geo",
                title: `${geoModal.type} · ${geoValue.trim()}`,
                status: "validated",
                data: { type: geoModal.type, value: geoValue.trim() },
              });
              setGeoModal(null);
            }}
          >
            <label className="field">
              <span>{geoModal.label}</span>
              <input autoFocus value={geoValue} onChange={e => setGeoValue(e.target.value)} />
            </label>
            <button className="primary-button" disabled={create.isPending}>
              {t("إضافة", "Ajouter")}
            </button>
          </form>
        </Modal>
      )}

      {preview && (
        <Modal
          title={t("معاينة بون الاستلام", "Aperçu du bon de réception")}
          onClose={() => {
            setPreview(null);
            setPrintAfterPreview(false);
          }}
          className="document-preview-modal"
        >
          <div className="preview-actions no-print">
            <button className="primary-button" onClick={() => window.print()}>
              <Printer size={16} />
              {t("طباعة البون", "Imprimer le bon")}
            </button>
          </div>
          <PeseeSheet record={preview} organization={session.organization.name} />
        </Modal>
      )}
    </div>
  );
}
