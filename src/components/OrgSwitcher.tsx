import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Check, ChevronDown, Globe2, Plus, Search, Sparkles } from "lucide-react";
import type { Session } from "@contracts/session";
import { INDUSTRIES, industryForOrganization, industryProfile } from "@contracts/industries";
import {
  GLOBAL_COMPANIES,
  popularCompanies,
  searchGlobalCompanies,
  type GlobalCompany,
} from "@contracts/global-companies";
import { Modal } from "@/components/Modal";
import { usePreferences } from "@/lib/preferences";
import { trpc } from "@/providers/trpc";

/**
 * TORA UNIVERSAL — Intelligent Enterprise Selector.
 * One shared TORA core: pick a company and the whole environment (terminology,
 * modules, colours) adapts to its industry. Workspaces stay isolated; creating
 * an environment from the public directory never opens another company's data.
 */
export function OrgSwitcher({ session }: { session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [customOpen, setCustomOpen] = useState(false);
  const [customCountry, setCustomCountry] = useState("DZ");
  const [customIndustry, setCustomIndustry] = useState("services");

  const industry = industryForOrganization(
    session.organization.name,
    session.organization.activity
  );
  const canCreate = session.role === "owner";

  const workspacesQuery = trpc.auth.workspaces.useQuery(undefined, { enabled: open });
  const workspaces = useMemo(() => workspacesQuery.data || [], [workspacesQuery.data]);

  async function applySession(next: Session | null) {
    if (!next) return;
    // Workspace queries do not contain orgId in their keys: reset them atomically
    // before exposing the newly selected organization to the interface.
    await queryClient.cancelQueries();
    queryClient.removeQueries({
      predicate: query => {
        const path = query.queryKey[0];
        return !Array.isArray(path) || path[0] !== "auth" || path[1] !== "me";
      },
    });
    queryClient.getMutationCache().clear();
    utils.auth.me.setData(undefined, next);
    setOpen(false);
    setQuery("");
    setError("");
    setCustomOpen(false);
  }

  const switchWorkspace = trpc.auth.switchWorkspace.useMutation({
    onSuccess: applySession,
    onError: mutationError => setError(mutationError.message),
  });
  const createWorkspace = trpc.auth.createWorkspace.useMutation({
    onSuccess: applySession,
    onError: mutationError => setError(mutationError.message),
  });
  const busy = switchWorkspace.isPending || createWorkspace.isPending;

  const results = useMemo(
    () => (query.trim() ? searchGlobalCompanies(query, 30) : popularCompanies()),
    [query]
  );

  function workspaceForCompany(company: GlobalCompany) {
    const needle = company.name.trim().toLowerCase();
    return workspaces.find(entry => entry.organization.name.trim().toLowerCase() === needle);
  }

  function openWorkspace(orgId: number) {
    if (busy) return;
    if (orgId === session.orgId) {
      setOpen(false);
      return;
    }
    setError("");
    switchWorkspace.mutate({ orgId });
  }

  function createEnvironment(input: { name: string; country: string; industry: string }) {
    if (busy) return;
    setError("");
    createWorkspace.mutate(input);
  }

  const exactMatch = results.some(
    company => company.name.trim().toLowerCase() === query.trim().toLowerCase()
  );

  return (
    <>
      <button
        className="org-switcher"
        onClick={() => setOpen(true)}
        title={t("محرك اختيار الشركات العالمي", "Sélecteur d'entreprises TORA UNIVERSAL")}
      >
        <span className="org-monogram">
          {session.organization.name.slice(0, 2).toUpperCase()}
        </span>
        <span className="org-copy">
          <strong>{session.organization.name}</strong>
          <small>{t(industry.ar, industry.fr)}</small>
        </span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <Modal
          title={t("محرك اختيار الشركات — TORA UNIVERSAL", "Sélecteur d'entreprises — TORA UNIVERSAL")}
          onClose={() => setOpen(false)}
          className="org-select-modal"
        >
          <div className="org-select-search">
            <Search size={17} />
            <input
              autoFocus
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder={t(
                "ابحث عن شركة عالمية… Mercedes-Benz, Coca-Cola, Sonatrach",
                "Rechercher une entreprise… Mercedes-Benz, Coca-Cola, Sonatrach"
              )}
            />
            <span className="org-intelligent-tag">
              <Sparkles size={12} /> {t("بحث ذكي", "INTELLIGENT")}
            </span>
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="org-select-body">
            <section>
              <h3>
                <Building2 size={15} /> {t("مساحات عملك", "Vos espaces de travail")}
              </h3>
              {workspaces.map(entry => {
                const profile = industryForOrganization(
                  entry.organization.name,
                  entry.organization.activity
                );
                return (
                  <button
                    key={entry.orgId}
                    className={`org-row ${entry.active ? "active" : ""}`}
                    disabled={busy}
                    onClick={() => openWorkspace(entry.orgId)}
                  >
                    <span className="org-row-icon"><Building2 size={17} /></span>
                    <span className="org-row-copy">
                      <strong>{entry.organization.name}</strong>
                      <small>{t(profile.ar, profile.fr)} · {entry.organization.country}</small>
                    </span>
                    {entry.active ? (
                      <span className="org-current"><Check size={14} /> {t("الحالية", "Actif")}</span>
                    ) : (
                      <span className="org-enter">{t("دخول", "Ouvrir")}</span>
                    )}
                  </button>
                );
              })}
            </section>
            <section>
              <h3>
                <Globe2 size={15} /> {t("دليل الشركات العالمية", "Annuaire mondial des entreprises")}
                <b>{GLOBAL_COMPANIES.length}</b>
              </h3>
              <p className="org-directory-note">
                {t(
                  "بيانات تعريفية عامة فقط. إنشاء بيئة لشركة لا يفتح بيانات أي جهة أخرى.",
                  "Données publiques d'identification uniquement. Créer un environnement n'ouvre les données d'aucune autre entreprise."
                )}
              </p>
              {results.map(company => {
                const profile = industryProfile(company.industry);
                const existing = workspaceForCompany(company);
                return (
                  <div key={company.id} className="org-row org-directory-row">
                    <span className="org-row-icon"><Globe2 size={17} /></span>
                    <span className="org-row-copy">
                      <strong>{company.name}</strong>
                      <small>{t(profile.ar, profile.fr)} · {company.country}</small>
                    </span>
                    {existing ? (
                      <button
                        className="org-enter as-button"
                        disabled={busy}
                        onClick={() => openWorkspace(existing.orgId)}
                      >
                        {t("دخول", "Ouvrir")}
                      </button>
                    ) : canCreate ? (
                      <button
                        className="org-create"
                        disabled={busy}
                        onClick={() =>
                          createEnvironment({
                            name: company.name,
                            country: company.country,
                            industry: company.industry,
                          })
                        }
                      >
                        <Plus size={13} /> {t("إنشاء بيئة", "Créer")}
                      </button>
                    ) : null}
                  </div>
                );
              })}
              {query.trim().length >= 2 && !exactMatch && canCreate && (
                <div className="org-custom-create">
                  {!customOpen ? (
                    <button className="secondary-button" onClick={() => setCustomOpen(true)}>
                      <Plus size={14} /> {t(`إنشاء «${query.trim()}» كمؤسسة جديدة`, `Créer « ${query.trim()} » comme nouvelle entreprise`)}
                    </button>
                  ) : (
                    <div className="org-create-form">
                      <strong>{query.trim()}</strong>
                      <label>
                        <span>{t("البلد", "Pays")}</span>
                        <input
                          value={customCountry}
                          onChange={event => setCustomCountry(event.target.value)}
                          maxLength={2}
                        />
                      </label>
                      <label>
                        <span>{t("القطاع الاقتصادي", "Secteur économique")}</span>
                        <select
                          value={customIndustry}
                          onChange={event => setCustomIndustry(event.target.value)}
                        >
                          {INDUSTRIES.map(item => (
                            <option key={item.id} value={item.id}>{t(item.ar, item.fr)}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        className="primary-button"
                        disabled={busy || customCountry.trim().length < 2}
                        onClick={() =>
                          createEnvironment({
                            name: query.trim(),
                            country: customCountry.trim(),
                            industry: customIndustry,
                          })
                        }
                      >
                        {t("إنشاء البيئة ودخولها", "Créer et ouvrir")}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
          <footer className="org-select-footer">
            {t(
              "Enterprise Isolation Architecture — كل مؤسسة: بيانات ومستخدمون وصلاحيات مستقلة تماماً.",
              "Enterprise Isolation Architecture — chaque entreprise : données, utilisateurs et permissions totalement isolés."
            )}
          </footer>
        </Modal>
      )}
    </>
  );
}
