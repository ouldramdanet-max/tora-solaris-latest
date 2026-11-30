import { useState, type FormEvent } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Plus,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import type { Session } from "@contracts/session";
import { professionalDomainFor } from "@contracts/professional-domains";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";

const emptyUser = {
  name: "",
  email: "",
  role: "member" as "admin" | "manager" | "member",
  jobTitle: "",
};

export default function UsersPage({ session }: { session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const accounts = trpc.auth.users.useQuery();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyUser);
  const [temporary, setTemporary] = useState<{
    password: string;
    email: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const create = trpc.auth.createUser.useMutation({
    onSuccess: async result => {
      setShowAdd(false);
      setTemporary({ password: result.temporaryPassword, email: form.email });
      setForm(emptyUser);
      await utils.auth.users.invalidate();
    },
  });
  const updateRole = trpc.auth.updateRole.useMutation({
    onSuccess: () => utils.auth.users.invalidate(),
  });
  const setActive = trpc.auth.setActive.useMutation({
    onSuccess: () => utils.auth.users.invalidate(),
  });
  const isAdmin = ["owner", "admin"].includes(session.role);
  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate(form);
  }
  async function copyPassword() {
    if (!temporary) return;
    await navigator.clipboard.writeText(temporary.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="native-page page-enter">
      <div className="page-heading">
        <div>
          <span className="system-kicker">TORA / RBAC + SESSION SECURITY</span>
          <h1>{t("المستخدمون والصلاحيات", "Utilisateurs et permissions")}</h1>
          <p>
            {t(
              "وصول موحّد يحمي الواجهات والبيانات، مع أدوار واضحة وسجل لكل تغيير.",
              "Un accès unifié protège les interfaces et les données, avec rôles et traçabilité."
            )}
          </p>
        </div>
        {isAdmin && (
          <button className="primary-button" onClick={() => setShowAdd(true)}>
            <Plus size={16} />
            {t("إنشاء حساب", "Créer un compte")}
          </button>
        )}
      </div>
      <div className="security-banner">
        <ShieldCheck size={22} />
        <div>
          <strong>
            {t("الحماية الشاملة مفعّلة", "Protection globale active")}
          </strong>
          <span>
            {t(
              "الجلسات HttpOnly · كلمات المرور scrypt · عزل بيانات المؤسسات",
              "Sessions HttpOnly · mots de passe scrypt · isolation des organisations"
            )}
          </span>
        </div>
        <span className="status-badge success">RBAC LIVE</span>
      </div>
      <div className="content-surface">
        <div className="surface-toolbar">
          <div>
            <h2>{t("حسابات المؤسسة", "Comptes de l’organisation")}</h2>
            <span className="surface-caption">
              {accounts.data?.length || 0} IDENTITÉS
            </span>
          </div>
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("المستخدم", "Utilisateur")}</th>
                <th>{t("المنصب", "Fonction")}</th>
                <th>{t("الاختصاص", "Spécialité")}</th>
                <th>{t("الدور", "Rôle")}</th>
                <th>{t("آخر دخول", "Dernière connexion")}</th>
                <th>{t("الحالة", "Statut")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {accounts.data?.map(account => (
                <tr key={account.id}>
                  <td>
                    <div className="user-cell">
                      <span className="avatar">
                        {account.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <strong>{account.name}</strong>
                        <small>{account.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>{account.jobTitle || "—"}</td>
                  <td>
                    <span className="domain-chip">
                      {account.role === "owner"
                        ? t("كل الاختصاصات", "Toutes spécialités")
                        : professionalDomainFor(account.jobTitle || "").fr}
                    </span>
                  </td>
                  <td>
                    {account.role === "owner" ? (
                      <span className="role-badge owner">
                        <KeyRound size={13} />
                        OWNER
                      </span>
                    ) : (
                      <select
                        className="role-select"
                        value={account.role}
                        disabled={!isAdmin}
                        onChange={e =>
                          updateRole.mutate({
                            userId: account.id,
                            role: e.target.value as
                              "admin" | "manager" | "member",
                          })
                        }
                      >
                        <option value="admin">admin</option>
                        <option value="manager">manager</option>
                        <option value="member">member</option>
                      </select>
                    )}
                  </td>
                  <td>
                    {account.lastLoginAt
                      ? new Intl.DateTimeFormat("fr-FR", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(account.lastLoginAt))
                      : "—"}
                  </td>
                  <td>
                    <span className={`status-badge ${account.active ? "success" : "danger"}`}>
                      {account.active
                        ? t("نشط", "Actif")
                        : t("مقفل", "Verrouillé")}
                    </span>
                  </td>
                  <td>
                    {account.role !== "owner" && account.id !== session.id && (isAdmin || session.role === "manager") && (
                      <button
                        className={`secondary-button lock-button ${account.active ? "" : "locked"}`}
                        disabled={setActive.isPending}
                        onClick={() =>
                          setActive.mutate({ userId: account.id, active: !account.active })
                        }
                      >
                        {account.active
                          ? t("قفل", "Verrouiller")
                          : t("فتح", "Déverrouiller")}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <section className="role-matrix">
        <div className="section-heading">
          <div>
            <span className="section-index">RBAC</span>
            <h2>{t("مصفوفة الوصول", "Matrice d’accès")}</h2>
          </div>
        </div>
        <div className="role-grid">
          {[
            {
              role: "OWNER / ADMIN",
              ar: "المالك وحده يدخل كل الاختصاصات؛ الأدوار الإدارية تمنح القدرات دون تجاوز الاختصاص المهني",
              fr: "Seul le propriétaire entre dans toutes les spécialités ; les rôles administratifs donnent des capacités sans franchir la spécialité métier",
            },
            {
              role: "MANAGER",
              ar: "الموافقات والعمليات ضمن اختصاصه المهني فقط",
              fr: "Validations et opérations uniquement dans sa spécialité métier",
            },
            {
              role: "MEMBER",
              ar: "يفتح فقط أيقونات اختصاصه المشتق من منصبه",
              fr: "N'ouvre que les icônes de sa spécialité dérivée de sa fonction",
            },
          ].map(item => (
            <div key={item.role}>
              <UserCog size={20} />
              <strong>{item.role}</strong>
              <p>{t(item.ar, item.fr)}</p>
            </div>
          ))}
        </div>
        <div className="domain-note">
          <ShieldCheck size={16} />
          <p>
            {t(
              "الطباخ يرى المطعم وفريقه فقط، الميكانيكي يرى الصيانة والأسطول، المحاسب يرى الحسابات والمخزون المرتبط — والمالك يرى كل شيء. هذا التقييد مطبق في الخادم وفي الاستعلامات، لا فقط في إخفاء الأيقونات.",
              "Le cuisinier ne voit que le restaurant et son équipe, le mécanicien voit la maintenance et le parc, le comptable voit la comptabilité et le stock lié — et le propriétaire voit tout. Cette restriction est appliquée côté serveur et dans les requêtes, pas seulement par masquage des icônes."
            )}
          </p>
        </div>
      </section>
      {showAdd && (
        <Modal
          title={t("إنشاء حساب موظف", "Créer un compte collaborateur")}
          onClose={() => setShowAdd(false)}
        >
          <form className="form-stack" onSubmit={submit}>
            <label className="field">
              <span>{t("الاسم الكامل", "Nom complet")}</span>
              <input
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t("البريد الإلكتروني", "E-mail")}</span>
              <input
                required
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span>{t("الدور", "Rôle")}</span>
                <select
                  value={form.role}
                  onChange={e =>
                    setForm({
                      ...form,
                      role: e.target.value as typeof form.role,
                    })
                  }
                >
                  <option value="member">member</option>
                  <option value="manager">manager</option>
                  <option value="admin">admin</option>
                </select>
              </label>
              <label className="field">
                <span>{t("المنصب", "Fonction")}</span>
                <input
                  value={form.jobTitle}
                  onChange={e => setForm({ ...form, jobTitle: e.target.value })}
                />
              </label>
            </div>
            <p className="form-hint domain-hint">
              <ShieldCheck size={13} />
              {form.jobTitle.trim()
                ? t(
                    `الاختصاص المشتق: ${professionalDomainFor(form.jobTitle).fr}`,
                    `Spécialité dérivée : ${professionalDomainFor(form.jobTitle).fr}`
                  )
                : t(
                    "يُشتق الاختصاص تلقائيا من المنصب — اتركه فارغا لحساب غير مخصص.",
                    "La spécialité est dérivée de la fonction — laissez vide pour un compte non attribué."
                  )}
            </p>
            <p className="form-hint">
              {t(
                "سيُنشأ النظام كلمة مرور مؤقتة تظهر مرة واحدة.",
                "Un mot de passe temporaire sera généré et affiché une seule fois."
              )}
            </p>
            {create.error && (
              <div className="form-error">{create.error.message}</div>
            )}
            <button className="primary-button" disabled={create.isPending}>
              <Plus size={16} />
              {t("إنشاء الحساب", "Créer le compte")}
            </button>
          </form>
        </Modal>
      )}
      {temporary && (
        <Modal
          title={t("كلمة المرور المؤقتة", "Mot de passe temporaire")}
          onClose={() => setTemporary(null)}
        >
          <div className="credential-result">
            <KeyRound size={28} />
            <p>
              {t(
                `سلّم كلمة المرور هذه إلى ${temporary.email} عبر قناة آمنة.`,
                `Transmettez ce mot de passe à ${temporary.email} via un canal sûr.`,
                `Send this password to ${temporary.email} through a secure channel.`,
                `Azen awal uffir-agi ɣer ${temporary.email} s aburiy aɣelsan.`
              )}
            </p>
            <div className="copy-field">
              <code>{temporary.password}</code>
              <button className="secondary-button" onClick={copyPassword}>
                {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
                {copied ? t("تم النسخ", "Copié") : t("نسخ", "Copier")}
              </button>
            </div>
            <button
              className="primary-button"
              onClick={() => setTemporary(null)}
            >
              {t("تم، إغلاق", "Terminer")}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
