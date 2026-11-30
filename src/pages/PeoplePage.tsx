import React from "react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  Mail,
  MapPin,
  Plus,
  ShieldCheck,
  ShieldQuestion,
  UserRoundCheck,
  Users,
} from "lucide-react";
import type { Session } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { SmartSearchBox } from "@/components/SmartSearchBox";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";
import { AppIcon } from "@/lib/icons";
import { PROFESSIONAL_DOMAINS, professionalDomainFor } from "@contracts/professional-domains";

const PAGE_SIZE = 24;
const emptyEmployee = {
  employeeNo: "",
  name: "",
  jobTitle: "",
  department: "",
  company: "BETOBAG",
  site: "Siège",
  email: "",
  status: "active" as "active" | "on_leave" | "inactive",
};




function ToraRhAllPhases({ session, peopleList }: { session: Session; peopleList: any[] }) {
  const [phaseTab, setPhaseTab] = useState<"p1" | "p2" | "p3" | "p4">("p1");
  const [selectedMat, setSelectedMat] = useState<string>("");
  const [noteInput, setNoteInput] = useState<string>("Validation RH");
  const [showAudit, setShowAudit] = useState<boolean>(false);

  // 1. Dossier & Audit
  const [empStatus, setEmpStatus] = useState<string>("Actif");
  const [deptName, setDeptName] = useState<string>("Magasin & achats");
  const [jobTitle, setJobTitle] = useState<string>("Magasinier");
  const [contractType, setContractType] = useState<string>("CDI");
  const [siteName, setSiteName] = useState<string>("Tabainet - BETOBAG");
  const [hireDate, setHireDate] = useState<string>("2022-09-01");
  const [idOrCnas, setIdOrCnas] = useState<string>("CNAS-860808");
  const [skillInput, setSkillInput] = useState<string>("");
  const [skillExp, setSkillExp] = useState<string>("2028-12-31");
  const [skills, setSkills] = useState<Array<{ id: string; mat: string; name: string; exp: string }>>([
    { id: "SK-1", mat: "RH-001", name: "Gestion de Stock & Magasinage", exp: "2028-12-31" }
  ]);
  const [auditItems, setAuditItems] = useState<Array<{ id: string; actor: string; mat: string; action: string; note: string }>>([
    { id: "AUD-1", actor: (session as any)?.user?.name || "Tarik Ouldramdane", mat: "RH-001", action: "INIT", note: "Initialisation Annuaire RH" }
  ]);

  // 2. Planning & Pointage
  const [shiftSite, setShiftSite] = useState<string>("Centrale à béton");
  const [shiftType, setShiftType] = useState<string>("Jour");
  const [shiftHours, setShiftHours] = useState<string>("08:00 - 16:30");
  const [overtimeHrs, setOvertimeHrs] = useState<number>(0);
  const [plans, setPlans] = useState<Array<{ id: string; mat: string; site: string; type: string; hours: string }>>([
    { id: "PL-1", mat: "RH-001", site: "Magasin Tabainet", type: "Jour", hours: "08:00 - 16:30" }
  ]);
  const [attApproved, setAttApproved] = useState<boolean>(false);
  const [leaveType, setLeaveType] = useState<string>("Annuel");
  const [leaveDays, setLeaveDays] = useState<number>(2);
  const [leaves, setLeaves] = useState<Array<{ id: string; mat: string; type: string; days: number; status: string }>>([
    { id: "LV-1", mat: "RH-001", type: "Annuel", days: 2, status: "Approuvé" }
  ]);

  // 3. Salaire & Paie
  const [payPeriod, setPayPeriod] = useState<string>("2026-11");
  const [baseSalary, setBaseSalary] = useState<number>(45000);
  const [bonusAmt, setBonusAmt] = useState<number>(5000);
  const [absenceDed, setAbsenceDed] = useState<number>(0);
  const [advanceAmt, setAdvanceAmt] = useState<number>(5000);
  const [advanceApproved, setAdvanceApproved] = useState<boolean>(true);

  // 4. Analytics, ESS & IA
  const [essType, setEssType] = useState<string>("Attestation de travail");
  const [essMsg, setEssMsg] = useState<string>("");
  const [essList, setEssList] = useState<Array<{ id: string; mat: string; type: string; text: string; status: string }>>([
    { id: "ESS-1", mat: "RH-001", type: "Attestation de travail", text: "Besoin administratif", status: "En cours" }
  ]);

  const activeMat = selectedMat || (peopleList && peopleList[0] && peopleList[0].employeeNo) || "RH-001";
  const currentEmp = (peopleList && peopleList.find((p) => (p.employeeNo || "") === activeMat)) || { name: "Tarik Ouldramdane", jobTitle: "Magasinier", department: "Magasin & achats" };

  const addAudit = (action: string, detail: string) => {
    setAuditItems((prev) => [
      { id: "AUD-" + (prev.length + 1), actor: (session as any)?.user?.name || "Tarik Ouldramdane", mat: activeMat, action, note: detail + " [" + noteInput + "]" },
      ...prev
    ]);
  };

  const grossSalary = Number(baseSalary) + Number(bonusAmt);
  const totalDeductions = Number(absenceDed) + (advanceApproved ? Number(advanceAmt) : 0);
  const netSalary = attApproved ? Math.max(0, grossSalary - totalDeductions) : 0;

  const boxStyle = { width: "100%", padding: "7px 10px", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.25)", background: "#0f172a", color: "#fff", boxSizing: "border-box" as const };
  const labelStyle = { display: "flex", flexDirection: "column" as const, gap: "4px", fontSize: "12px", color: "#cbd5e1" };
  const gridStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "10px", alignItems: "end" };

  return (
    <section className="content-surface" style={{ marginBottom: "14px" }}>
      <div className="surface-toolbar" style={{ display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" }}>
        <strong>ANNUAIRE DU PERSONNEL - GESTION RH COMPLETE (Phases 1 to 4)</strong>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          <button type="button" className={phaseTab === "p1" ? "primary-button" : "secondary-button"} onClick={() => setPhaseTab("p1")}>1. Dossier & Contrat</button>
          <button type="button" className={phaseTab === "p2" ? "primary-button" : "secondary-button"} onClick={() => setPhaseTab("p2")}>2. Planning & Pointage</button>
          <button type="button" className={phaseTab === "p3" ? "primary-button" : "secondary-button"} onClick={() => setPhaseTab("p3")}>3. Salaire & Paie</button>
          <button type="button" className={phaseTab === "p4" ? "primary-button" : "secondary-button"} onClick={() => setPhaseTab("p4")}>4. Analytics, ESS & IA</button>
        </div>
      </div>

      <div style={{ ...gridStyle, padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.1)", marginBottom: "10px" }}>
        <label style={labelStyle}>
          <span>Collaborateur (Matricule)</span>
          <select style={boxStyle} value={activeMat} onChange={(e) => setSelectedMat(e.target.value)}>
            {(peopleList && peopleList.length ? peopleList : [{ employeeNo: "RH-001", name: "Tarik Ouldramdane" }]).map((p: any, idx: number) => {
              const m = p.employeeNo || ("MAT-" + (idx + 1));
              return <option key={p.id || m + idx} value={m}>{m + " - " + (p.name || "Collaborateur")}</option>;
            })}
          </select>
        </label>
        <label style={labelStyle}>
          <span>Motif de traçabilité (Audit)</span>
          <input style={boxStyle} type="text" value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="Motif RH" />
        </label>
        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
          <button type="button" className="secondary-button" onClick={() => setShowAudit(!showAudit)}>
            {showAudit ? "Masquer Audit (" + auditItems.length + ")" : "Historique Audit (" + auditItems.length + ")"}
          </button>
        </div>
      </div>

      {phaseTab === "p1" && (
        <div style={{ display: "grid", gap: "12px" }}>
          <div style={gridStyle}>
            <label style={labelStyle}>
              <span>Statut Collaborateur</span>
              <select style={boxStyle} value={empStatus} onChange={(e) => setEmpStatus(e.target.value)}>
                <option value="Actif">Actif</option>
                <option value="En essai">En période d'essai</option>
                <option value="Suspendu">Suspendu</option>
                <option value="Sorti">Sorti / Fin de contrat</option>
              </select>
            </label>
            <label style={labelStyle}>
              <span>Département / Service</span>
              <input style={boxStyle} type="text" value={deptName} onChange={(e) => setDeptName(e.target.value)} />
            </label>
            <label style={labelStyle}>
              <span>Fonction / Poste</span>
              <input style={boxStyle} type="text" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            </label>
            <label style={labelStyle}>
              <span>Type de Contrat</span>
              <select style={boxStyle} value={contractType} onChange={(e) => setContractType(e.target.value)}>
                <option value="CDI">CDI</option>
                <option value="CDD">CDD</option>
                <option value="Essai">Contrat Essai</option>
                <option value="Intérim">Intérim</option>
              </select>
            </label>
            <label style={labelStyle}>
              <span>Date d'entrée</span>
              <input style={boxStyle} type="date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} />
            </label>
            <label style={labelStyle}>
              <span>Site d'affectation</span>
              <input style={boxStyle} type="text" value={siteName} onChange={(e) => setSiteName(e.target.value)} />
            </label>
            <label style={labelStyle}>
              <span>N° CNAS / Pièce Identité</span>
              <input style={boxStyle} type="text" value={idOrCnas} onChange={(e) => setIdOrCnas(e.target.value)} />
            </label>
            <div>
              <button type="button" className="primary-button" style={{ width: "100%" }} onClick={() => addAudit("DOSSIER", empStatus + " | " + deptName + " | " + jobTitle + " | " + contractType + " | " + siteName + " | " + idOrCnas)}>
                Enregistrer Dossier
              </button>
            </div>
          </div>

          <div style={gridStyle}>
            <label style={labelStyle}>
              <span>Compétence / Habilitation</span>
              <input style={boxStyle} type="text" value={skillInput} onChange={(e) => setSkillInput(e.target.value)} placeholder="Ex: CACES, Sécurité, Excel..." />
            </label>
            <label style={labelStyle}>
              <span>Date d'expiration</span>
              <input style={boxStyle} type="date" value={skillExp} onChange={(e) => setSkillExp(e.target.value)} />
            </label>
            <div>
              <button type="button" className="secondary-button" style={{ width: "100%" }} onClick={() => { if (!skillInput.trim()) return; setSkills((prev) => [{ id: "SK-" + (prev.length + 1), mat: activeMat, name: skillInput.trim(), exp: skillExp }, ...prev]); addAudit("COMPETENCE", skillInput.trim() + " (exp " + skillExp + ")"); setSkillInput(""); }}>
                + Ajouter Compétence
              </button>
            </div>
          </div>

          <div style={{ fontSize: "13px", color: "#e2e8f0" }}>
            <strong>Compétences actives ({currentEmp.name || activeMat}) :</strong> {skills.map((s) => s.mat + " - " + s.name + " [Exp: " + s.exp + "]").join(" | ")}
          </div>
        </div>
      )}

      {phaseTab === "p2" && (
        <div style={{ display: "grid", gap: "12px" }}>
          <div style={gridStyle}>
            <label style={labelStyle}>
              <span>Site / Unité</span>
              <input style={boxStyle} type="text" value={shiftSite} onChange={(e) => setShiftSite(e.target.value)} />
            </label>
            <label style={labelStyle}>
              <span>Type de Shift</span>
              <select style={boxStyle} value={shiftType} onChange={(e) => setShiftType(e.target.value)}>
                <option value="Jour">Jour</option>
                <option value="Nuit">Nuit</option>
                <option value="Rotation">Rotation 2x8 / 3x8</option>
              </select>
            </label>
            <label style={labelStyle}>
              <span>Horaires Prévus</span>
              <input style={boxStyle} type="text" value={shiftHours} onChange={(e) => setShiftHours(e.target.value)} />
            </label>
            <label style={labelStyle}>
              <span>Heures Supp. (h)</span>
              <input style={boxStyle} type="number" min={0} max={60} value={overtimeHrs} onChange={(e) => setOvertimeHrs(Number(e.target.value))} />
            </label>
            <div>
              <button type="button" className="primary-button" style={{ width: "100%" }} onClick={() => { setPlans((prev) => [{ id: "PL-" + (prev.length + 1), mat: activeMat, site: shiftSite, type: shiftType, hours: shiftHours }, ...prev]); addAudit("PLANNING", shiftSite + " [" + shiftType + "] " + shiftHours + " | HS:" + overtimeHrs + "h"); }}>
                + Affecter Planning
              </button>
            </div>
            <div>
              <button type="button" style={{ width: "100%" }} className={attApproved ? "primary-button" : "secondary-button"} onClick={() => { const n = !attApproved; setAttApproved(n); addAudit("POINTAGE", n ? "APPROVED" : "PENDING"); }}>
                {attApproved ? "Pointage: APPROVED" : "Valider Pointage (PENDING)"}
              </button>
            </div>
          </div>

          <div style={gridStyle}>
            <label style={labelStyle}>
              <span>Type de Congé</span>
              <select style={boxStyle} value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
                <option value="Annuel">Congé Annuel</option>
                <option value="Maladie">Arrêt Maladie</option>
                <option value="Sans solde">Sans Solde</option>
                <option value="Exceptionnel">Exceptionnel</option>
              </select>
            </label>
            <label style={labelStyle}>
              <span>Nombre de Jours</span>
              <input style={boxStyle} type="number" min={1} max={30} value={leaveDays} onChange={(e) => setLeaveDays(Number(e.target.value))} />
            </label>
            <div>
              <button type="button" className="secondary-button" style={{ width: "100%" }} onClick={() => { setLeaves((prev) => [{ id: "LV-" + (prev.length + 1), mat: activeMat, type: leaveType, days: leaveDays, status: "En attente" }, ...prev]); addAudit("CONGE", leaveType + " (" + leaveDays + "j)"); }}>
                + Enregistrer Congé
              </button>
            </div>
            <div style={{ fontSize: "13px", color: "#e2e8f0" }}>
              Plannings: <strong>{plans.length}</strong> | Congés: <strong>{leaves.length}</strong>
            </div>
          </div>
        </div>
      )}

      {phaseTab === "p3" && (
        <div style={gridStyle}>
          <label style={labelStyle}>
            <span>Période Paie</span>
            <input style={boxStyle} type="month" value={payPeriod} onChange={(e) => setPayPeriod(e.target.value)} />
          </label>
          <label style={labelStyle}>
            <span>Salaire de Base (DZD)</span>
            <input style={boxStyle} type="number" value={baseSalary} onChange={(e) => setBaseSalary(Number(e.target.value))} />
          </label>
          <label style={labelStyle}>
            <span>Primes & Indemnités</span>
            <input style={boxStyle} type="number" value={bonusAmt} onChange={(e) => setBonusAmt(Number(e.target.value))} />
          </label>
          <label style={labelStyle}>
            <span>Retenue Absences / Retards</span>
            <input style={boxStyle} type="number" value={absenceDed} onChange={(e) => setAbsenceDed(Number(e.target.value))} />
          </label>
          <label style={labelStyle}>
            <span>Avance sur Salaire</span>
            <input style={boxStyle} type="number" value={advanceAmt} onChange={(e) => setAdvanceAmt(Number(e.target.value))} />
          </label>
          <div>
            <button type="button" style={{ width: "100%" }} className="secondary-button" onClick={() => { setAdvanceApproved(!advanceApproved); addAudit("AVANCE", !advanceApproved ? "Déduite" : "Reportée"); }}>
              {advanceApproved ? "Avance Déduite" : "Avance Reportée"}
            </button>
          </div>
          <div style={{ fontSize: "13px", color: "#fff", padding: "8px", borderRadius: "6px", background: "rgba(255,255,255,0.06)" }}>
            {attApproved ? ("Période " + payPeriod + " | Brut: " + grossSalary + " | Net: " + netSalary + " DZD") : "Net: Bloqué (Valider Pointage en Phase 2)"}
          </div>
        </div>
      )}

      {phaseTab === "p4" && (
        <div style={{ display: "grid", gap: "10px" }}>
          <div style={{ fontSize: "13px", color: "#e2e8f0" }}>
            <strong>Analytics RH :</strong> Effectif {(peopleList && peopleList.length) || 144} | Statut actif: {empStatus} | <strong>IA Consultative :</strong> Assistance décisionnelle uniquement (Validation humaine obligatoire).
          </div>
          <div style={gridStyle}>
            <label style={labelStyle}>
              <span>Type Demande Employé (ESS)</span>
              <select style={boxStyle} value={essType} onChange={(e) => setEssType(e.target.value)}>
                <option value="Attestation de travail">Attestation de travail</option>
                <option value="Bulletin de paie">Bulletin de paie</option>
                <option value="Demande de congé">Demande de congé</option>
                <option value="Demande d'avance">Demande d'avance</option>
                <option value="Mise à jour dossier">Mise à jour dossier</option>
              </select>
            </label>
            <label style={labelStyle}>
              <span>Détail / Observation</span>
              <input style={boxStyle} type="text" value={essMsg} onChange={(e) => setEssMsg(e.target.value)} placeholder="Précision de la demande..." />
            </label>
            <div>
              <button type="button" className="primary-button" style={{ width: "100%" }} onClick={() => { setEssList((prev) => [{ id: "ESS-" + (prev.length + 1), mat: activeMat, type: essType, text: essMsg.trim() || essType, status: "Transmis" }, ...prev]); addAudit("ESS", essType + (essMsg.trim() ? " - " + essMsg.trim() : "")); setEssMsg(""); }}>
                Envoyer Demande ESS
              </button>
            </div>
          </div>
          <div style={{ fontSize: "13px", color: "#cbd5e1" }}>
            {essList.map((e) => e.mat + " [" + e.type + "]: " + e.text + " (" + e.status + ")").join(" | ")}
          </div>
        </div>
      )}

      {showAudit && (
        <div style={{ marginTop: "12px", paddingTop: "10px", borderTop: "1px solid rgba(255,255,255,0.15)", fontSize: "12px", maxHeight: "140px", overflowY: "auto" }}>
          {auditItems.map((a) => <div key={a.id}>[{a.id}] {a.mat} - <strong>{a.action}</strong>: {a.note} ({a.actor})</div>)}
        </div>
      )}
    </section>
  );
}


export default function PeoplePage({ session }: { session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const people = trpc.people.list.useQuery();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const peopleRows = Array.isArray(people.data) ? people.data : [];
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyEmployee);
  const canVerify = ["owner", "admin"].includes(session.role);
  const draftDomain = professionalDomainFor(form.jobTitle, form.department);
  const create = trpc.people.create.useMutation({
    onSuccess: async () => {
      setShowAdd(false);
      setForm(emptyEmployee);
      await Promise.all([utils.people.list.invalidate(), utils.workspace.summary.invalidate(), utils.governance.dataQuality.invalidate()]);
    },
  });
  const updateStatus = trpc.people.updateStatus.useMutation({ onSuccess: () => utils.people.list.invalidate() });
  const updateVerification = trpc.people.updateVerification.useMutation({
    onSuccess: async () => {
      await Promise.all([utils.people.list.invalidate(), utils.governance.dataQuality.invalidate()]);
    },
  });
  const [importNotice, setImportNotice] = useState("");
  const importPersonnel = trpc.referenceImports.import.useMutation({
    onSuccess: async result => {
      setImportNotice(`تم: ${result.imported} عامل جديد · ${(result as { updatedPeople?: number }).updatedPeople || 0} مهنة مصححة · ${result.skipped} موجود · ${(result as { conflicts?: number }).conflicts || 0} تعارض يحتاج مراجعة`);
      await utils.people.list.invalidate();
    },
    onError: error => setImportNotice(error.message),
  });
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return (people.data || []).filter(person => {
      const matchesQuery = !needle || `${person.name} ${person.jobTitle} ${person.department} ${person.site} ${person.employeeNo} ${person.company} ${person.source || ""}`.toLocaleLowerCase().includes(needle);
      const domain = professionalDomainFor(person.jobTitle, person.department);
      const matchesFilter = filter === "all" || person.verificationStatus === filter || person.company === filter || domain.id === filter;
      return matchesQuery && matchesFilter;
    });
  }, [people.data, query, filter]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => setPage(1), [query, filter]);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);
  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate(form);
  }
  function exportCsv() {
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const rows = [
      "Matricule;ID_source;Nom;Fonction;Domaine_professionnel;Departement;Entreprise;Site;Statut;Verification;Source",
      ...filtered.map(person => [person.employeeNo, person.sourceId, person.name, person.jobTitle, professionalDomainFor(person.jobTitle, person.department).fr, person.department, person.company, person.site, person.status, person.verificationStatus, person.source].map(escape).join(";")),
    ];
    const url = URL.createObjectURL(new Blob(["\ufeff" + rows.join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "TORA_RH_REFERENCES.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="native-page page-enter">
      <div className="page-heading">
        <div><span className="system-kicker">TORA / IDENTITÉ + RESSOURCES HUMAINES</span><h1>{t("الموارد البشرية", "Ressources humaines", "Human resources", "Tiɣri n medden")}</h1><p>{t("المراجع المحفوظة مع المهنة والشركة والموقع والمصدر. السجلات المرجعية ليست حسابات دخول.", "Les références conservées gardent fonction, entreprise, site et source. Ces références ne sont pas des comptes de connexion.", "Preserved references retain job, company, site, and source. Reference records are not login accounts.", "Tiferkiyin yettwahrazen s tguri, takebbanit, asmel d aɣbalu. Mačči d yimiḍan n unekcum.")}</p></div>
        <div className="heading-actions">{canVerify && <button className="secondary-button" disabled={importPersonnel.isPending} onClick={() => importPersonnel.mutate({ kind: "personnel" })}><FileUp size={16} />{t("استيراد دليل BETOBAG", "Importer l’annuaire BETOBAG", "Import BETOBAG directory", "Kcem amedrof BETOBAG")}</button>}{canVerify && <button className="secondary-button" disabled={importPersonnel.isPending} onClick={() => importPersonnel.mutate({ kind: "personnelRouiba" })}><FileUp size={16} />{t("استيراد عمال Rouiba", "Importer Rouiba (30)", "Import Rouiba staff", "Kcem yimdanen n Rouiba")}</button>}<button className="secondary-button" onClick={exportCsv}><Download size={16} />{t("تصدير CSV", "Exporter CSV", "Export CSV", "Sufeɣ CSV")}</button><button className="primary-button" onClick={() => setShowAdd(true)}><Plus size={16} />{t("إضافة موظف", "Ajouter un collaborateur", "Add employee", "Rnu ameqdac")}</button></div>
      </div>
      {importNotice && <div className="success-banner"><UserRoundCheck size={16} /><span>{importNotice}</span></div>}
      <div className="security-banner rh-reference-banner"><ShieldQuestion size={22} /><div><strong>{t("دليل مرجعي قابل للاعتماد", "Références à valider avant usage administratif", "References requiring administrative validation", "Tiferkiyin ad ttwasnetmen send aseqsi")}</strong><span>{t("الوظائف الناقصة تظهر «À confirmer»، والسجلات المستوردة غير نشطة إلى أن تتم مراجعتها. لا يتم إنشاء مستخدم أو كلمة مرور من هذا الدليل.", "Les fonctions absentes restent « À confirmer » et les références importées sont inactives jusqu’à leur revue. Aucun utilisateur ni mot de passe n’est créé depuis cet annuaire.", "Missing jobs remain “À confirmer” and imported records stay inactive pending review. No user or password is created from this directory.", "Tiguri ur ufṭan « À confirmer », tiferkiyin ur urmiden arma ttwasnenqaden. Ulac amiḍan neɣ awal uffir i yettwarnan.")}</span></div></div>
      <ToraRhAllPhases session={session} peopleList={peopleRows} />
      <div className="inline-metrics">
        <div><span>{t("كل السجلات", "Toutes les références", "All records", "Akk tiferkiyin")}</span><strong>{people.data?.length || 0}</strong></div>
        <div><span>{t("المراجع المحفوظة", "Références conservées", "Preserved references", "Tiferkiyin yettwahrazen")}</span><strong>{people.data?.filter(person => person.sourceId).length || 0}</strong></div>
        <div><span>{t("تحتاج مراجعة", "À vérifier", "Needs review", "Ad ttwasnenqaden")}</span><strong>{people.data?.filter(person => person.verificationStatus === "needs_review").length || 0}</strong></div>
        <div><span>{t("مهنة مؤكدة", "Fonction renseignée", "Job provided", "Tguri tella")}</span><strong>{people.data?.filter(person => person.jobTitle !== "À confirmer").length || 0}</strong></div>
        <div><span>{t("الشركات", "Entreprises", "Companies", "Takebbaniyin")}</span><strong>{new Set((people.data || []).map(person => person.company)).size}</strong></div>
      </div>
      <div className="content-surface">
        <div className="surface-toolbar catalog-toolbar">
          <div><h2>{t("دليل الموظفين الذكي", "Annuaire RH intelligent", "Smart employee directory", "Amaɣrud n medden")}</h2><span className="surface-caption">RH → ÉQUIPEMENT → CONNECT → WORKFLOW</span></div>
          <SmartSearchBox className="table-search smart-search" value={query} onChange={setQuery} placeholder={t("اكتب حرفين — اسم، مهنة، موقع…", "Deux lettres — nom, fonction, site…", "Two letters — name, job, site…", "Sin ibkiḍen — isem, tguri, asmel…")} />
          <select className="catalog-filter" value={filter} onChange={event => setFilter(event.target.value)} aria-label={t("تصفية العمال والمجالات", "Filtrer les références et domaines")}><option value="all">{t("كل السجلات", "Toutes les références", "All records", "Akk tiferkiyin")}</option><option value="needs_review">{t("تحتاج مراجعة", "À vérifier", "Needs review", "Ad ttwasnenqaden")}</option><option value="verified">{t("معتمدة", "Vérifiées", "Verified", "Yettwasnetmen")}</option><option value="BETOBAG">BETOBAG</option><option value="BOUYADIF">BOUYADIF</option><optgroup label={t("المجالات المهنية", "Domaines professionnels")}>{Object.values(PROFESSIONAL_DOMAINS).map(domain => <option key={domain.id} value={domain.id}>{t(domain.ar, domain.fr)}</option>)}</optgroup></select>
        </div>
        {people.isLoading && <div className="loading-table">{t("جارٍ تحميل دليل الموارد البشرية…", "Chargement de l’annuaire RH…", "Loading employee directory…", "Asider n wamaɣrud…")}</div>}
        {people.error && <div className="form-error">{people.error.message}</div>}
        <div className="people-grid">
          {visible.map(person => {
            const domain = professionalDomainFor(person.jobTitle, person.department);
            return <article className="person-card rh-person-card" key={person.id}>
              <div className="person-card-head"><span className="avatar avatar-large">{person.name.split(" ").map(part => part[0]).slice(0, 2).join("")}</span><span className={`status-badge ${person.verificationStatus === "verified" ? "success" : "warning"}`}>{person.verificationStatus === "verified" ? <ShieldCheck size={12} /> : <ShieldQuestion size={12} />}{person.verificationStatus === "verified" ? t("معتمد", "Vérifié", "Verified", "Yettwasnetmen") : t("مراجعة", "À vérifier", "Review", "Asenqad")}</span></div>
              <h3>{person.name}</h3><strong>{person.jobTitle}</strong>
              <button type="button" className={`rh-domain-link ${domain.id === "unassigned" ? "needs-review" : ""}`} onClick={() => { window.location.hash = `#/native/${encodeURIComponent(domain.target)}`; }} title={t("فتح المجال المهني", "Ouvrir le domaine professionnel")}><AppIcon name={domain.icon} size={16} /><span>{t(domain.ar, domain.fr)}</span><ChevronRight size={14} /></button>
              <div className="person-meta"><span><Building2 size={14} />{person.company}</span><span><Users size={14} />{person.department}</span><span><MapPin size={14} />{person.site}</span>{person.email && <span><Mail size={14} />{person.email}</span>}</div>
              <div className="rh-source"><span className="mono">{person.employeeNo}</span><small>{person.source || "TORA NEXUS"}</small></div>
              <div className="person-card-foot"><select aria-label={t("تغيير الحالة", "Changer le statut", "Change status", "Beddel addad")} value={person.status} onChange={event => updateStatus.mutate({ id: person.id, status: event.target.value as typeof person.status })}><option value="active">{t("نشط", "Actif", "Active", "Urmid")}</option><option value="on_leave">{t("إجازة", "Congé", "On leave", "Debba")}</option><option value="inactive">{t("غير نشط", "Inactif", "Inactive", "Ur urmid")}</option></select>{canVerify && <button className={person.verificationStatus === "verified" ? "secondary-button" : "primary-button"} disabled={updateVerification.isPending} onClick={() => updateVerification.mutate({ id: person.id, verificationStatus: person.verificationStatus === "verified" ? "needs_review" : "verified" })}>{person.verificationStatus === "verified" ? t("إرجاع للمراجعة", "Remettre en revue", "Return to review", "Uɣal ɣer usenqad") : t("اعتماد السجل", "Valider la référence", "Verify record", "Sentem tferkit")}</button>}</div>
            </article>;
          })}
        </div>
        {!filtered.length && !people.isLoading && <div className="empty-state"><UserRoundCheck size={34} /><strong>{t("لا توجد نتائج", "Aucun résultat", "No results", "Ulac igmaḍ")}</strong></div>}
        {updateVerification.error && <div className="form-error">{updateVerification.error.message}</div>}
        <div className="pagination-bar"><span>{filtered.length} {t("سجلًا", "références", "records", "tiferkiyin")}</span><div><button className="icon-button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft size={17} /></button><strong>{page} / {pageCount}</strong><button className="icon-button" disabled={page >= pageCount} onClick={() => setPage(value => value + 1)}><ChevronRight size={17} /></button></div></div>
      </div>
      {showAdd && <Modal title={t("إنشاء هوية موظف", "Créer une identité collaborateur", "Create employee identity", "Rnu timagit n ameqdac")} onClose={() => setShowAdd(false)}><form className="form-stack" onSubmit={submit}>
        <div className="field-row"><label className="field"><span>{t("رقم الموظف", "Matricule", "Employee number", "Uṭṭun n ameqdac")}</span><input required value={form.employeeNo} onChange={event => setForm({ ...form, employeeNo: event.target.value })} placeholder="RH-0125" /></label><label className="field"><span>{t("الاسم الكامل", "Nom complet", "Full name", "Isem ummid")}</span><input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label></div>
        <div className="field-row"><label className="field"><span>{t("الوظيفة", "Fonction", "Job title", "Tguri")}</span><input required value={form.jobTitle} onChange={event => setForm({ ...form, jobTitle: event.target.value })} /></label><label className="field"><span>{t("القسم", "Département", "Department", "Taggayt")}</span><input required value={form.department} onChange={event => setForm({ ...form, department: event.target.value })} /></label></div>
        <div className={`rh-domain-preview ${draftDomain.id === "unassigned" ? "needs-review" : ""}`}><AppIcon name={draftDomain.icon} size={19} /><div><span>{t("المجال المهني المشتق من الوظيفة", "Domaine professionnel déterminé par la fonction")}</span><strong>{t(draftDomain.ar, draftDomain.fr)}</strong></div></div>
        <div className="field-row"><label className="field"><span>{t("الشركة", "Entreprise", "Company", "Takebbanit")}</span><input required value={form.company} onChange={event => setForm({ ...form, company: event.target.value })} /></label><label className="field"><span>{t("الموقع", "Site", "Site", "Asmel")}</span><input required value={form.site} onChange={event => setForm({ ...form, site: event.target.value })} /></label></div>
        <label className="field"><span>{t("البريد الإلكتروني", "E-mail", "Email", "Imayl")}</span><input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label>
        <p className="form-hint">{t("هذا سجل موارد بشرية فقط، وليس حساب دخول.", "Ceci est un dossier RH, pas un compte de connexion.", "This is an HR record, not a login account.", "Tferkit RH kan, mačči amiḍan n unekcum.")}</p>
        {create.error && <div className="form-error">{create.error.message}</div>}<button className="primary-button" disabled={create.isPending}><Plus size={16} />{t("حفظ وربط بالشبكة", "Enregistrer et relier au réseau", "Save and link", "Sekles syen cuddu")}</button>
      </form></Modal>}
    </div>
  );
}
