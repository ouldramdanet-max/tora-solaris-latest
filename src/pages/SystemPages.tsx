import React from "react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  DatabaseBackup,
  Download,
  FileClock,
  Filter,
  History,
  Languages,
  Moon,
  Save,
  Search,
  ShieldCheck,
  Sun,
} from "lucide-react";
import type { Session } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { LANGUAGE_OPTIONS, usePreferences } from "@/lib/preferences";

export function EventsPage() {
  const { t } = usePreferences();
  const events = trpc.workspace.events.useQuery(
    { limit: 100 },
    { refetchInterval: 15000 }
  );
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const categories = useMemo(
    () => Array.from(new Set((events.data || []).map(event => event.category))),
    [events.data]
  );
  const filtered = (events.data || []).filter(
    event =>
      (category === "all" || event.category === category) &&
      `${event.message} ${event.action} ${event.actor}`
        .toLowerCase()
        .includes(query.toLowerCase())
  );
  function exportLog() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { schema: "TORA_AUDIT_LOG", events: filtered },
            null,
            2
          ),
        ],
        { type: "application/json" }
      )
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "TORA_AUDIT.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="native-page page-enter">
      <div className="page-heading">
        <div>
          <span className="system-kicker">
            TORA / IMMUTABLE ACTIVITY STREAM
          </span>
          <h1>{t("السجل والتتبع", "Historique et traçabilité")}</h1>
          <p>
            {t(
              "من قام بماذا، ومتى، وفي أي وحدة — في دفتر واحد قابل للبحث والتصدير.",
              "Qui a fait quoi, quand et dans quel module — dans un journal unique, consultable et exportable."
            )}
          </p>
        </div>
        <button className="secondary-button" onClick={exportLog}>
          <Download size={16} />
          {t("تصدير السجل", "Exporter le journal")}
        </button>
      </div>
      <div className="content-surface">
        <div className="surface-toolbar">
          <label className="table-search">
            <Search size={16} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t("ابحث في العمليات…", "Rechercher une opération…")}
            />
          </label>
          <label className="filter-select">
            <Filter size={15} />
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              <option value="all">{t("كل الوحدات", "Tous les modules")}</option>
              {categories.map(item => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="audit-timeline">
          {filtered.map(event => (
            <article key={event.id}>
              <div className="audit-time">
                <strong>
                  {new Intl.DateTimeFormat("fr-FR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(event.createdAt))}
                </strong>
                <span>
                  {new Intl.DateTimeFormat("fr-FR", {
                    day: "2-digit",
                    month: "short",
                  }).format(new Date(event.createdAt))}
                </span>
              </div>
              <span className={`audit-marker category-${event.category}`} />
              <div className="audit-content">
                <div>
                  <span className="event-category">{event.category}</span>
                  <span className="mono">{event.action}</span>
                </div>
                <h3>{event.message}</h3>
                <p>
                  {event.actor || "TORA SYSTEM"} · {event.entity}
                  {event.entityId ? ` #${event.entityId}` : ""}
                </p>
              </div>
            </article>
          ))}
          {!filtered.length && (
            <div className="empty-state">
              <History size={34} />
              <strong>
                {t("لا توجد أحداث مطابقة", "Aucun événement correspondant")}
              </strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function BackupPage() {
  const { t } = usePreferences();
  const backup = trpc.workspace.backup.useQuery(undefined, { enabled: false });
  const [downloaded, setDownloaded] = useState(false);
  async function downloadBackup() {
    const result = await backup.refetch();
    if (!result.data) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(result.data, null, 2)], {
        type: "application/json",
      })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `TORA_BACKUP_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloaded(true);
  }
  return (
    <div className="native-page page-enter">
      <div className="page-heading">
        <div>
          <span className="system-kicker">TORA / DATA PORTABILITY</span>
          <h1>
            {t("النسخ الاحتياطي والاستعادة", "Sauvegarde et restauration")}
          </h1>
          <p>
            {t(
              "صدّر نسخة كاملة من بيانات مؤسستك في TORA، محفوظة على الخادم وقابلة للنقل والمراجعة.",
              "Exportez un instantané complet des données de votre organisation TORA, conservées sur le serveur et prêtes à être déplacées ou vérifiées."
            )}
          </p>
        </div>
      </div>
      <div className="backup-grid">
        <section className="backup-hero">
          <DatabaseBackup size={38} />
          <span className="system-kicker">TORA NEXUS BACKUP / V2</span>
          <h2>
            {t(
              "نسخة JSON كاملة وقابلة للنقل",
              "Instantané JSON complet et portable"
            )}
          </h2>
          <p>
            {t(
              "المخزون والحركات والموظفون والمهام والسجلات والإنتاج والمعدات والتخصيصات والمالكون والكاميرات وسجل العمليات في ملف واحد. لا يتضمن كلمات المرور أو الجلسات.",
              "Stock, mouvements, collaborateurs, tâches, registres, production, équipements, affectations, propriétaires, caméras et audit dans un seul fichier. Aucun mot de passe ni session inclus."
            )}
          </p>
          <button
            className="primary-button"
            onClick={downloadBackup}
            disabled={backup.isFetching}
          >
            <Download size={17} />
            {backup.isFetching
              ? t("جارٍ تجهيز النسخة…", "Préparation…")
              : t("تنزيل نسخة الآن", "Télécharger l’instantané")}
          </button>
          {downloaded && (
            <span className="success-message">
              <ShieldCheck size={15} />
              {t("تم إنشاء النسخة بنجاح", "Instantané généré avec succès")}
            </span>
          )}
        </section>
        <section className="backup-legacy">
          <FileClock size={28} />
          <h2>{t("أرشيف قابل للتدقيق", "Archive vérifiable")}</h2>
          <p>
            {t(
              "يحمل الملف نوع المخطط ورقم الإصدار وتاريخ التصدير ومعرف المؤسسة. احتفظ بالنسخ في مكان آمن وتحقق من تاريخها دوريًا.",
              "Le fichier contient le schéma, la version, la date d’export et l’identifiant de l’organisation. Conservez les archives en lieu sûr et vérifiez régulièrement leur date."
            )}
          </p>
          <span className="status-badge success"><ShieldCheck size={13} />{t("بيانات المؤسسة فقط", "Données de l’organisation uniquement")}</span>
        </section>
      </div>
      <div className="security-banner">
        <ShieldCheck size={22} />
        <div>
          <strong>{t("حدود الاستعادة", "Périmètre de restauration")}</strong>
          <span>
            {t(
              "النسخة الحالية تصدّر بيانات TORA؛ الاستيراد الذري إلى قاعدة الإنتاج يحتاج معالجة تعارضات وصلاحيات إضافية قبل تفعيله.",
              "Cette version exporte TORA ; la restauration transactionnelle en production nécessite encore gestion des conflits et contrôles supplémentaires."
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

export function SettingsPage({ session }: { session: Session }) {
  const { language, setLanguage, theme, toggleTheme, t } = usePreferences();
  const utils = trpc.useUtils();
  const [form, setForm] = useState({
    name: session.organization.name,
    activity: session.organization.activity || "",
    country: session.organization.country,
  });
  const [saved, setSaved] = useState(false);
  useEffect(
    () =>
      setForm({
        name: session.organization.name,
        activity: session.organization.activity || "",
        country: session.organization.country,
      }),
    [session.organization]
  );
  const update = trpc.workspace.updateOrganization.useMutation({
    onSuccess: async () => {
      setSaved(true);
      await utils.auth.me.invalidate();
      setTimeout(() => setSaved(false), 1800);
    },
  });
  const [pwdForm, setPwdForm] = useState({ current: "", next: "", confirm: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [pwdError, setPwdError] = useState("");
  const [pwdSaved, setPwdSaved] = useState(false);
  const changePwd = trpc.auth.changePassword.useMutation({
    onSuccess: () => {
      setPwdForm({ current: "", next: "", confirm: "" });
      setPwdError("");
      setPwdSaved(true);
      setTimeout(() => setPwdSaved(false), 3000);
    },
    onError: (err) => setPwdError(err.message),
  });
  const pwdScore =
    (pwdForm.next.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(pwdForm.next) && /[0-9]/.test(pwdForm.next) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(pwdForm.next) && pwdForm.next.length >= 10 ? 1 : 0);
  function submitPassword(event: FormEvent) {
    event.preventDefault();
    setPwdError("");
    if (pwdForm.next.length < 8) {
      setPwdError(t("كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.", "Le nouveau mot de passe doit contenir au moins 8 caractères."));
      return;
    }
    if (pwdForm.next !== pwdForm.confirm) {
      setPwdError(t("كلمتا المرور غير متطابقتين.", "Les deux nouveaux mots de passe ne correspondent pas."));
      return;
    }
    changePwd.mutate({ currentPassword: pwdForm.current, newPassword: pwdForm.next });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    update.mutate(form);
  }
  return (
    <div className="native-page page-enter">
      <div className="page-heading">
        <div>
          <span className="system-kicker">TORA / ORGANIZATION CONTROL</span>
          <h1>{t("الإعدادات", "Paramètres")}</h1>
          <p>
            {t(
              "هوية المؤسسة وتجربة اللغة والمظهر في مكان واحد.",
              "Identité de l’entreprise, langue et apparence réunies."
            )}
          </p>
        </div>
      </div>
      <div className="settings-grid">
        <form className="settings-panel form-stack" onSubmit={submit}>
          <h2>{t("هوية المؤسسة", "Identité de l’entreprise")}</h2>
          <label className="field">
            <span>{t("اسم المؤسسة", "Nom de l’entreprise")}</span>
            <input
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              disabled={!["owner", "admin"].includes(session.role)}
            />
          </label>
          <label className="field">
            <span>{t("النشاط", "Activité")}</span>
            <input
              value={form.activity}
              onChange={e => setForm({ ...form, activity: e.target.value })}
              disabled={!["owner", "admin"].includes(session.role)}
            />
          </label>
          <label className="field">
            <span>{t("الدولة / المنطقة", "Pays / région")}</span>
            <input
              value={form.country}
              onChange={e => setForm({ ...form, country: e.target.value })}
              disabled={!["owner", "admin"].includes(session.role)}
            />
          </label>
          {["owner", "admin"].includes(session.role) && (
            <button className="primary-button" disabled={update.isPending}>
              <Save size={16} />
              {saved
                ? t("تم الحفظ", "Enregistré")
                : t("حفظ التغييرات", "Enregistrer")}
            </button>
          )}
          {update.error && (
            <div className="form-error">{update.error.message}</div>
          )}
        </form>
        <section className="settings-panel">
          <h2>{t("تجربة الاستخدام", "Expérience utilisateur")}</h2>
          <div className="preference-row">
            <span>
              <Languages size={19} />
              <span>
                <strong>{t("لغة الواجهة", "Langue de l’interface")}</strong>
                <small>
                  {t(
                    "أربع لغات مع ضبط اتجاه الواجهة تلقائيًا",
                    "Quatre langues avec direction adaptée automatiquement",
                    "Four languages with automatic interface direction",
                    "Kraḍ tutlayin s tinil n ugrudem s wudem awurman"
                  )}
                </small>
              </span>
            </span>
            <div className="segmented-tabs language-options">
              {LANGUAGE_OPTIONS.map(option => (
                <button
                  key={option.code}
                  className={language === option.code ? "active" : ""}
                  onClick={() => setLanguage(option.code)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="preference-row">
            <span>
              {theme === "dark" ? <Moon size={19} /> : <Sun size={19} />}
              <span>
                <strong>
                  {t("مظهر مركز العمليات", "Thème du centre de commande")}
                </strong>
                <small>
                  {t(
                    "داكن للمتابعة المكثفة أو فاتح للمكتب",
                    "Sombre pour le contrôle intensif ou clair pour le bureau"
                  )}
                </small>
              </span>
            </span>
            <button className="secondary-button" onClick={toggleTheme}>
              {theme === "dark"
                ? t("التبديل إلى الفاتح", "Passer en clair")
                : t("التبديل إلى الداكن", "Passer en sombre")}
            </button>
          </div>
          <div className="account-summary">
            <span className="avatar avatar-large">
              {session.name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <strong>{session.name}</strong>
              <span>{session.email}</span>
              <small>{session.jobTitle || session.role}</small>
            </div>
            <span className="role-badge owner">{session.role}</span>
          </div>
        </section>
        <form className="settings-panel form-stack" onSubmit={submitPassword}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
            <h2>{t("الأمان وكلمة المرور", "Sécurité & Mot de passe")}</h2>
            <button type="button" className="secondary-button" onClick={() => setShowPwd((v) => !v)}>
              {showPwd ? t("إخفاء", "Masquer") : t("إظهار", "Afficher")}
            </button>
          </div>
          <label className="field">
            <span>{t("كلمة المرور الحالية", "Mot de passe actuel")}</span>
            <input
              type={showPwd ? "text" : "password"}
              required
              autoComplete="current-password"
              value={pwdForm.current}
              onChange={(e) => setPwdForm({ ...pwdForm, current: e.target.value })}
            />
          </label>
          <label className="field">
            <span>{t("كلمة المرور الجديدة (8 أحرف على الأقل)", "Nouveau mot de passe (8 caractères min.)")}</span>
            <input
              type={showPwd ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={pwdForm.next}
              onChange={(e) => setPwdForm({ ...pwdForm, next: e.target.value })}
            />
          </label>
          {pwdForm.next.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <div style={{ flex: 1, height: "6px", borderRadius: "999px", background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
                <div
                  style={{
                    width: pwdScore === 3 ? "100%" : pwdScore === 2 ? "66%" : "33%",
                    height: "100%",
                    background: pwdScore === 3 ? "#22c55e" : pwdScore === 2 ? "#f59e0b" : "#ef4444",
                    transition: "width 0.2s ease",
                  }}
                />
              </div>
              <small>
                {pwdScore === 3 ? t("قوية", "Fort") : pwdScore === 2 ? t("متوسطة", "Moyen") : t("ضعيفة", "Faible")}
              </small>
            </div>
          )}
          <label className="field">
            <span>{t("تأكيد كلمة المرور الجديدة", "Confirmer le nouveau mot de passe")}</span>
            <input
              type={showPwd ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={pwdForm.confirm}
              onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })}
            />
          </label>
          <button className="primary-button" type="submit" disabled={changePwd.isPending}>
            {pwdSaved
              ? t("تم تحديث كلمة المرور", "Mot de passe mis à jour")
              : changePwd.isPending
              ? t("جاري التحديث...", "Mise à jour...")
              : t("تغيير كلمة المرور", "Mettre à jour le mot de passe")}
          </button>
          {pwdError && <div className="form-error">{pwdError}</div>}
        </form>

      </div>
    </div>
  );
}


export function AmazighCivilizationsWorld() {
  const portals = [
    {
      id: "tamusni",
      symbol: "ⵣ · TAMUSNI",
      titleFr: "Tamusni — Savoir & Vulgarisation",
      titleAr: "تاموسني — المعرفة وتبسيط العلوم",
      domain: "Spécialité : Diffusion du savoir, pédagogie claire et compréhension humaine."
    },
    {
      id: "tiwizi",
      symbol: "ⵣ · TIWIZI",
      titleFr: "Tiwizi — Entraide & Coopération",
      titleAr: "تيويزي — التضامن وتبادل المهارات",
      domain: "Spécialité : Action collective, partage de compétences et entraide locale."
    },
    {
      id: "tgemmi",
      symbol: "ⵣ · TGEMMI",
      titleFr: "Tgemmi — Patrimoine & Mémoire",
      titleAr: "تگمّي — التراث والهوية والذاكرة الحية",
      domain: "Spécialité : Préservation de la langue, des récits, proverbes et repères culturels."
    },
    {
      id: "arachne",
      symbol: "ⵣ · ARACHNÉ",
      titleFr: "Arachné — Maillage & Connexion",
      titleAr: "أراكنى — الشبكة والروابط المعرفية",
      domain: "Spécialité : Mise en relation intelligente des idées et échanges interculturels (indépendant de l'ERP)."
    }
  ];

  const [selected, setSelected] = React.useState<(typeof portals)[number] | null>(null);

  return (
    <div style={{ minHeight: "78vh", padding: "1.5rem", color: "#f8fafc", display: "grid", gap: "1.25rem", alignContent: "start" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.85rem", padding: "1.1rem 1.3rem", borderRadius: "16px", border: "1px solid rgba(125,211,252,0.35)", background: "rgba(15,23,42,0.9)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.9rem" }}>
          <span style={{ fontSize: "2rem", fontWeight: 700, color: "#7dd3fc", lineHeight: 1 }}>ⵣ</span>
          <div>
            <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>Civilisations &amp; Échanges Culturels</div>
            <div style={{ fontSize: "0.85rem", color: "#cbd5e1" }}>Monde indépendant de TORA Nexus ERP · Quatre portails spécialisés</div>
          </div>
        </div>
        <a
          href="#/native/gateway"
          style={{ padding: "0.55rem 1rem", borderRadius: "10px", border: "1px solid rgba(125,211,252,0.5)", background: "rgba(30,41,59,0.95)", color: "#e2e8f0", textDecoration: "none", fontSize: "0.88rem", fontWeight: 600 }}
        >
          ← Retour à la passerelle
        </a>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1rem" }}>
        {portals.map((p) => {
          const isActive = selected && selected.id === p.id;
          return (
            <div
              key={p.id}
              onClick={() => setSelected(p)}
              style={{
                cursor: "pointer",
                padding: "1.15rem",
                borderRadius: "14px",
                border: isActive ? "1px solid #38bdf8" : "1px solid rgba(148,163,184,0.3)",
                background: isActive ? "rgba(14,116,144,0.28)" : "rgba(15,23,42,0.8)",
                display: "grid",
                gap: "0.45rem",
                transition: "all 0.2s ease"
              }}
            >
              <div style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", color: "#7dd3fc" }}>{p.symbol}</div>
              <div style={{ fontSize: "1rem", fontWeight: 700 }}>{p.titleFr}</div>
              <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#bae6fd" }}>{p.titleAr}</div>
              <div style={{ fontSize: "0.84rem", color: "#cbd5e1", lineHeight: 1.5 }}>{p.domain}</div>
            </div>
          );
        })}
      </div>

      {selected && (
        <div style={{ padding: "1.15rem 1.3rem", borderRadius: "14px", border: "1px solid rgba(56,189,248,0.45)", background: "rgba(15,23,42,0.92)", display: "grid", gap: "0.45rem" }}>
          <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#38bdf8" }}>{selected.symbol} — ESPACE DÉDIÉ</div>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{selected.titleFr} · {selected.titleAr}</div>
          <div style={{ fontSize: "0.9rem", color: "#e2e8f0" }}>{selected.domain}</div>
          <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>Périmètre isolé : aucune donnée ni fonction liée aux entrepôts ou au personnel de TORA Nexus ERP.</div>
        </div>
      )}
    </div>
  );
}










function readActivePortalLang(): "fr" | "ar" | "en" | "kab" {
  try {
    const raw = (
      localStorage.getItem("tora_lang") ||
      localStorage.getItem("lang") ||
      localStorage.getItem("i18nextLng") ||
      document.documentElement.lang ||
      "fr"
    ).toLowerCase();
    if (raw.startsWith("ar")) return "ar";
    if (raw.startsWith("en")) return "en";
    if (raw.startsWith("kab") || raw.startsWith("tzm") || raw.includes("amazigh")) return "kab";
    return "fr";
  } catch {
    return "fr";
  }
}

export function ToraAmazighWorldPage() {
  const [lang, setLang] = React.useState<"fr" | "ar" | "en" | "kab">(readActivePortalLang);
  const [activePillar, setActivePillar] = React.useState<string>("tamusni");

  React.useEffect(() => {
    const syncLang = () => setLang(readActivePortalLang());
    window.addEventListener("storage", syncLang);
    window.addEventListener("hashchange", syncLang);
    return () => {
      window.removeEventListener("storage", syncLang);
      window.removeEventListener("hashchange", syncLang);
    };
  }, []);

  const content = {
    fr: {
      back: "Passerelle",
      title: "Civilisations & Échanges Culturels",
      sub: "Espace indépendant de TORA Nexus ERP",
      note: "Périmètre isolé : distinct de TORA Nexus ERP (entrepôts, personnel et opérations).",
      pillars: [
        { id: "tamusni", tag: "TAMUSNI", name: "Tamusni — Savoir", desc: "Transmission des connaissances et vulgarisation claire." },
        { id: "tiwizi", tag: "TIWIZI", name: "Tiwizi — Entraide", desc: "Coopération collective et partage des compétences." },
        { id: "tgemmi", tag: "TGEMMI", name: "Tgemmi — Patrimoine", desc: "Préservation de la mémoire, de la langue et de l'identité." },
        { id: "arachne", tag: "ARACHNÉ", name: "Arachné — Maillage", desc: "Connexion des idées et échanges interculturels." }
      ]
    },
    ar: {
      back: "البوابة",
      title: "الحضارات والتبادل الثقافي",
      sub: "فضاء مستقل عن TORA Nexus ERP",
      note: "نطاق مستقل: منفصل عن TORA Nexus ERP الخاص بالمخزن والعمال والوظائف.",
      pillars: [
        { id: "tamusni", tag: "TAMUSNI", name: "تاموسني — المعرفة", desc: "نقل المعرفة وتبسيط العلوم بوضوح." },
        { id: "tiwizi", tag: "TIWIZI", name: "تيويزي — التضامن", desc: "التعاون الجماعي وتبادل المهارات." },
        { id: "tgemmi", tag: "TGEMMI", name: "تگمّي — التراث والهوية", desc: "حفظ الذاكرة واللغة والهوية الثقافية." },
        { id: "arachne", tag: "ARACHNÉ", name: "أراكنى — الشبكة والروابط", desc: "ربط الأفكار والتبادل بين الثقافات." }
      ]
    },
    en: {
      back: "Gateway",
      title: "Civilizations & Cultural Exchanges",
      sub: "Space distinct from TORA Nexus ERP",
      note: "Isolated from TORA Nexus ERP (warehouse, staff, operations).",
      pillars: [
        { id: "tamusni", tag: "TAMUSNI", name: "Tamusni — Knowledge", desc: "Sharing knowledge and clear scientific explanation." },
        { id: "tiwizi", tag: "TIWIZI", name: "Tiwizi — Solidarity", desc: "Collective cooperation and skill sharing." },
        { id: "tgemmi", tag: "TGEMMI", name: "Tgemmi — Heritage", desc: "Preserving memory, language, and cultural identity." },
        { id: "arachne", tag: "ARACHNÉ", name: "Arachné — Network", desc: "Connecting ideas and intercultural exchange." }
      ]
    },
    kab: {
      back: "Taggurt",
      title: "Tɣermiwin & Ibaddilen Idelsanen",
      sub: "Tallunt tadelsant yemgaraden ɣef TORA Nexus ERP",
      note: "Aḥric ilelli yemgaraden ɣef TORA Nexus ERP.",
      pillars: [
        { id: "tamusni", tag: "TAMUSNI", name: "Tamusni — Tamussni", desc: "Asiwel n tmussni d usisfes n tussna." },
        { id: "tiwizi", tag: "TIWIZI", name: "Tiwizi — Afus deg ufus", desc: "Amɛawan ucrik d ubṭay n tmuzayin." },
        { id: "tgemmi", tag: "TGEMMI", name: "Tgemmi — Agemmi d tmagit", desc: "Aḥraz n tkatut, tutlayt d tmagit." },
        { id: "arachne", tag: "ARACHNÉ", name: "Arachné — Azeṭṭa", desc: "Asqades n tikta d umbaddel gar yidelsan." }
      ]
    }
  }[lang];

  const current = content.pillars.find((p) => p.id === activePillar) || content.pillars[0];
  const isRtl = lang === "ar";

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      style={{
        minHeight: "80vh",
        padding: "1rem 1.25rem",
        background: "#070e1c",
        color: "#f1f5f9",
        fontFamily: "system-ui, -apple-system, sans-serif"
      }}
    >
      <div style={{ maxWidth: "1000px", margin: "0 auto", display: "grid", gap: "0.8rem" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.6rem",
            padding: "0.7rem 0.95rem",
            borderRadius: "10px",
            border: "1px solid rgba(125,211,252,0.25)",
            background: "#0f172a"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span style={{ fontSize: "1.15rem", fontWeight: 700, color: "#7dd3fc" }}>ⵣ</span>
            <div>
              <div style={{ fontSize: "0.94rem", fontWeight: 700 }}>{content.title}</div>
              <div style={{ fontSize: "0.74rem", color: "#94a3b8" }}>{content.sub}</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", flexWrap: "wrap" }}>
            {(["fr", "ar", "en", "kab"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  try { localStorage.setItem("tora_lang", code); } catch {}
                  setLang(code);
                }}
                style={{
                  padding: "0.2rem 0.48rem",
                  borderRadius: "6px",
                  border: lang === code ? "1px solid #38bdf8" : "1px solid rgba(148,163,184,0.25)",
                  background: lang === code ? "rgba(56,189,248,0.2)" : "transparent",
                  color: lang === code ? "#7dd3fc" : "#cbd5e1",
                  fontSize: "0.72rem",
                  cursor: "pointer"
                }}
              >
                {code.toUpperCase()}
              </button>
            ))}
            <a
              href="#/native/gateway"
              style={{
                marginInlineStart: "0.2rem",
                padding: "0.25rem 0.6rem",
                borderRadius: "6px",
                border: "1px solid rgba(125,211,252,0.4)",
                background: "#1e293b",
                color: "#f8fafc",
                textDecoration: "none",
                fontSize: "0.75rem",
                fontWeight: 600
              }}
            >
              ← {content.back}
            </a>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.65rem" }}>
          {content.pillars.map((p) => {
            const sel = p.id === current.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePillar(p.id)}
                style={{
                  textAlign: isRtl ? "right" : "left",
                  cursor: "pointer",
                  padding: "0.7rem 0.8rem",
                  borderRadius: "10px",
                  border: sel ? "1px solid #38bdf8" : "1px solid rgba(148,163,184,0.2)",
                  background: sel ? "rgba(14,116,144,0.22)" : "#0f172a",
                  color: "#f1f5f9",
                  display: "grid",
                  gap: "0.22rem"
                }}
              >
                <span style={{ fontSize: "0.66rem", fontWeight: 700, color: "#7dd3fc" }}>ⵣ · {p.tag}</span>
                <span style={{ fontSize: "0.86rem", fontWeight: 700 }}>{p.name}</span>
                <span style={{ fontSize: "0.75rem", color: "#cbd5e1", lineHeight: 1.35 }}>{p.desc}</span>
              </button>
            );
          })}
        </div>

        <div style={{ padding: "0.7rem 0.9rem", borderRadius: "10px", border: "1px solid rgba(125,211,252,0.2)", background: "#0f172a", display: "grid", gap: "0.2rem" }}>
          <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#7dd3fc" }}>{current.name}</div>
          <div style={{ fontSize: "0.78rem", color: "#e2e8f0" }}>{current.desc}</div>
          <div style={{ fontSize: "0.71rem", color: "#94a3b8" }}>{content.note}</div>
        </div>
      </div>
    </div>
  );
}
