import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Blocks,
  BrainCircuit,
  Building2,
  Check,
  ChevronRight,
  CircleUserRound,
  Cctv,
  Eye,
  EyeOff,
  Factory,
  FileChartColumn,
  Fingerprint,
  Globe2,
  Home,
  Languages,
  LockKeyhole,
  LogOut,
  Mail,
  Network,
  Orbit,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
  UserRound,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { trpc } from "@/providers/trpc";
import type { Session } from "@contracts/session";
import { canAccessTarget } from "@contracts/access-control";
import { navigationHash } from "@contracts/navigation";
import {
  LANGUAGE_OPTIONS,
  usePreferences,
  type Language,
} from "@/lib/preferences";
import "./Gateway.css";

type LocalizedText = [string, string, string, string];
type GatewayEntry = {
  sublabel?: string;
  title: LocalizedText;
  description: LocalizedText;
  icon: LucideIcon;
  tone?: "erp" | "connect" | "ai" | "net";
};

const RAW_PRIMARY_ENTRIES: GatewayEntry[] = [
  {
    title: ["TORA Nexus ERP · Adaptive ERP", "TORA Nexus ERP · Adaptive ERP", "TORA Nexus ERP · Adaptive ERP", "TORA Nexus ERP · Adaptive ERP"],
    description: [
      "عالم المؤسسات: المالية والمخزون والمشتريات والمبيعات والموارد البشرية والمشاريع.",
      "Le monde des entreprises : finance, stocks, achats, ventes, ressources humaines et projets.",
      "The enterprise world: finance, inventory, purchasing, sales, human resources, and projects.",
      "Akal n tkebbaniyin : tadamsa, imɣaren, timɣiwin, tinɣiwin, imahilen d isenfaren.",
    ],
    icon: Factory,
    tone: "erp",
  },
  {
    title: [
      "بوابة الشركة الذكية",
      "Portail d’entreprise intelligent",
      "Intelligent company gateway",
      "Taqbaylit n tkebbanit",
    ],
    description: [
      "دليل المؤسسات والدخول الموحد إلى مساحات العمل المسموح بها.",
      "Annuaire des organisations et accès unifié aux espaces de travail autorisés.",
      "Organization directory and unified access to authorized workspaces.",
      "Amnaw n takebbaniyin d unekcum yemsaḍen ɣer imkan n uxdam.",
    ],
    icon: Building2,
    tone: "erp",
  },
  {
    title: [
      "مساعد TORA للمؤسسة",
      "Assistant TORA pour l’entreprise",
      "TORA enterprise assistant",
      "Amallal TORA n tkebbanit",
    ],
    description: [
      "بحث حتمي وأدوات تحليل داخل بيانات المؤسسة وصلاحيات المستخدم.",
      "Recherche déterministe et outils d’analyse dans les données et les droits de l’entreprise.",
      "Deterministic search and analysis tools within enterprise data and user permissions.",
      "Anadi yettwasenqed d ifecka n tasleḍt deg yisefka d izerfan n tkebbanit.",
    ],
    icon: BrainCircuit,
    tone: "ai",
  },
  {
    title: ["TORA Nexus ERP · Adaptive ERP", "TORA Nexus ERP · Adaptive ERP", "TORA Nexus ERP · Adaptive ERP", "TORA Nexus ERP · Adaptive ERP"],
    description: [
      "الأشخاص والمحادثات والتواصل داخل مساحة TORA.",
      "Personnes, conversations et communication dans l’espace TORA.",
      "People, conversations, and communication within the TORA workspace.",
      "Imdanen, idiwenniyen d tezziḍt deg tallunt TORA.",
    ],
    icon: ArrowLeft,
    tone: "connect",
    sublabel: "Planete Entreprise & Operations : finance, stocks, RH et projets."
  },
  {
    title: ["Academie & Competences", "Academie & Competences", "Academie & Competences", "Academie & Competences"],
    description: [
      "الأشخاص والمحادثات والتواصل داخل مساحة TORA.",
      "Personnes, conversations et communication dans l’espace TORA.",
      "People, conversations, and communication within the TORA workspace.",
      "Imdanen, idiwenniyen d tezziḍt deg tallunt TORA.",
    ],
    icon: ArrowLeft,
    tone: "connect",
    sublabel: "Planete Savoir & Pratique : apprentissage, formations et competences."
  },
  {
    title: ["Marche & Entraide Locale", "Marche & Entraide Locale", "Marche & Entraide Locale", "Marche & Entraide Locale"],
    description: [
      "الأشخاص والمحادثات والتواصل داخل مساحة TORA.",
      "Personnes, conversations et communication dans l’espace TORA.",
      "People, conversations, and communication within the TORA workspace.",
      "Imdanen, idiwenniyen d tezziḍt deg tallunt TORA.",
    ],
    icon: ArrowLeft,
    tone: "connect",
    sublabel: "Planete Civique : services locaux, artisans et entraide."
  },
  {
    title: ["Sante, Sport & Vitalite", "Sante, Sport & Vitalite", "Sante, Sport & Vitalite", "Sante, Sport & Vitalite"],
    description: [
      "الأشخاص والمحادثات والتواصل داخل مساحة TORA.",
      "Personnes, conversations et communication dans l’espace TORA.",
      "People, conversations, and communication within the TORA workspace.",
      "Imdanen, idiwenniyen d tezziḍt deg tallunt TORA.",
    ],
    icon: ArrowLeft,
    tone: "connect",
    sublabel: "Planete Vitalite : activite physique, nutrition et equilibre."
  },
  {
    title: ["Bibliotheque & Savoirs", "Bibliotheque & Savoirs", "Bibliotheque & Savoirs", "Bibliotheque & Savoirs"],
    description: [
      "الأشخاص والمحادثات والتواصل داخل مساحة TORA.",
      "Personnes, conversations et communication dans l’espace TORA.",
      "People, conversations, and communication within the TORA workspace.",
      "Imdanen, idiwenniyen d tezziḍt deg tallunt TORA.",
    ],
    icon: ArrowLeft,
    tone: "connect",
    sublabel: "Planete Culture & Archives : guides pratiques, savoirs et patrimoine."
  },
  {
    title: ["TORA Connect", "TORA Connect", "TORA Connect", "TORA Connect"],
    description: [
      "الأشخاص والمحادثات والتواصل داخل مساحة TORA.",
      "Personnes, conversations et communication dans l’espace TORA.",
      "People, conversations, and communication within the TORA workspace.",
      "Imdanen, idiwenniyen d tezziḍt deg tallunt TORA.",
    ],
    icon: UsersRound,
    tone: "connect",
  },
  {
    title: ["TORA Intelligence", "TORA Intelligence", "TORA Intelligence", "TORA Intelligence"],
    description: [
      "التقارير والمؤشرات والبحث وجودة البيانات دون ادعاء نموذج توليدي.",
      "Rapports, indicateurs, recherche et qualité des données, sans prétendre à un modèle génératif.",
      "Reports, indicators, search, and data quality without claiming a generative model.",
      "Inelmaden, isnan, anadi d tɣara n yisefka, war imir n tneɣrit tungignit.",
    ],
    icon: Sparkles,
    tone: "ai",
  },
  {
    title: ["Civilisations & Échanges Culturels", "Civilisations & Échanges Culturels", "Civilisations & Échanges Culturels", "Civilisations & Échanges Culturels"],
    description: ["Portail des civilisations, échange culturel et patrimoine vivant", "Portail des civilisations, échange culturel et patrimoine vivant", "Portail des civilisations, échange culturel et patrimoine vivant", "Portail des civilisations, échange culturel et patrimoine vivant"],
    icon: Sparkles,
    tone: "ai",
  },
  {
    title: ["TORA Living Mesh", "TORA Living Mesh", "TORA Living Mesh", "TORA Living Mesh"],
    description: [
      "شبكة العلاقات والمعرفة والكيانات المترابطة داخل الحضارة.",
      "Le réseau des relations, des connaissances et des entités reliées de la civilisation.",
      "The network of relationships, knowledge, and connected entities across the civilization.",
      "Aẓeṭṭa n yisaɣen, tamussni d yiferdisen yeqqnen deg tmetti.",
    ],
    icon: Network,
    tone: "net",
  },
  {
    title: ["TORA Studio", "TORA Studio", "TORA Studio", "TORA Studio"],
    description: [
      "المصنفات والتخصيص والإنشاء داخل مساحة العمل.",
      "Classeurs, personnalisation et création dans l’espace de travail.",
      "Workbooks, customization, and creation within the workspace.",
      "Imedlis, uṣeṭṭi d tneɣrit deg tallunt n uxdam.",
    ],
    icon: Blocks,
    tone: "connect",
  },
];

const ERP_ONLY_TITLES = new Set(["TORA Nexus ERP", "Portail d'entreprise intelligent", "Assistant TORA pour l'entreprise", "Core & Control Studio", "Identity Governance", "Registre de vidéosurveillance"]);
const PRIMARY_ENTRIES: GatewayEntry[] = RAW_PRIMARY_ENTRIES.filter(e => !ERP_ONLY_TITLES.has(e.title[1]) && e.tone !== "erp");

const RAW_SECONDARY_ENTRIES: GatewayEntry[] = [
  {
    title: ["Global Directory", "Global Directory", "Global Directory", "Global Directory"],
    description: [
      "دليل المؤسسات ومساحات العمل المتاحة لهويتك.",
      "Annuaire des organisations et espaces accessibles à votre identité.",
      "Directory of organizations and workspaces available to your identity.",
      "Amnaw n takebbaniyin d tallunin yellan i tanutnim-ik.",
    ],
    icon: Globe2,
  },
  {
    title: ["TORA Services", "TORA Services", "TORA Services", "TORA Services"],
    description: [
      "التقارير والمؤشرات وخدمات القراءة والتحليل.",
      "Rapports, indicateurs et services de consultation et d’analyse.",
      "Reports, indicators, and consultation and analysis services.",
      "Inelmaden, isnan d imeẓla n tɣuri d tasleḍt.",
    ],
    icon: FileChartColumn,
  },
  {
    title: ["TORA Identity", "TORA Identity", "TORA Identity", "TORA Identity"],
    description: [
      "المستخدمون والأدوار والاختصاصات المهنية والصلاحيات.",
      "Utilisateurs, rôles, fonctions professionnelles et autorisations.",
      "Users, roles, professional functions, and permissions.",
      "Iseqdacen, tiwuriwin, lxedma d izerfan.",
    ],
    icon: Fingerprint,
  },
  {
    title: ["TORA Trust", "TORA Trust", "TORA Trust", "TORA Trust"],
    description: [
      "التدقيق والحوكمة والنسخ الاحتياطي وسجل العمليات.",
      "Audit, gouvernance, sauvegardes et journal des opérations.",
      "Audit, governance, backups, and the operations journal.",
      "Asenqed, tneɣrit, iklesen d aɣmis n yixeddimen.",
    ],
    icon: ShieldCheck,
  },
  {
    title: ["TORA Enterprise Gateway", "TORA Enterprise Gateway", "TORA Enterprise Gateway", "TORA Enterprise Gateway"],
    description: [
      "دخول موحد إلى مؤسساتك ولوحات قيادتها الحقيقية.",
      "Accès unifié à vos organisations et à leurs tableaux de bord réels.",
      "Unified access to your organizations and their real dashboards.",
      "Unekcum yemsaḍen ɣer tkebbaniyin-ik d tferkiwin-nsen.",
    ],
    icon: Building2,
    tone: "erp",
  },
  {
    title: ["Master Architecture", "Master Architecture", "Master Architecture", "Master Architecture"],
    description: [
      "خريطة الشبكة والكيانات والروابط داخل محرك Living Mesh.",
      "Cartographie du réseau, des entités et des liens dans Living Mesh.",
      "Map of the network, entities, and links inside Living Mesh.",
      "Takarḍa n uẓeṭṭa, yiferdisen d yiseɣen deg Living Mesh.",
    ],
    icon: Workflow,
    tone: "net",
  },
];

const CAPABILITY_ENTRIES: GatewayEntry[] = [
  {
    title: ["Core & Control Studio", "Core & Control Studio", "Core & Control Studio", "Core & Control Studio"],
    description: [
      "تخصيص مساحة العمل والمصنفات من نقطة واحدة.",
      "Personnalisez l’espace et les classeurs depuis un point unique.",
      "Customize the workspace and workbooks from one place.",
      "Ṣeṭṭi tallunt d imedlis seg yiwen udeg.",
    ],
    icon: Blocks,
    tone: "ai",
  },
  {
    title: ["Arachné Relation Engine", "Arachné Relation Engine", "Arachné Relation Engine", "Arachné Relation Engine"],
    description: [
      "استكشاف الروابط الفعلية بين الكيانات والمعرفة.",
      "Explorez les liens réels entre les entités et les connaissances.",
      "Explore real links between entities and knowledge.",
      "Nadi isaɣen n deṣṣa gar yiferdisen d tamussni.",
    ],
    icon: Orbit,
    tone: "net",
  },
  {
    title: ["Identity Governance", "Identity Governance", "Identity Governance", "Identity Governance"],
    description: [
      "إدارة الهوية والأدوار والوصول حسب المؤسسة.",
      "Gérez les identités, les rôles et les accès par organisation.",
      "Manage identities, roles, and access by organization.",
      "Sefrek timussniwin, tiwuriwin d unekcum s tkebbanit.",
    ],
    icon: CircleUserRound,
  },
  {
    title: ["Registre de vidéosurveillance", "Registre de vidéosurveillance", "Videosurveillance registry", "Aɣmis n tsefrwit"],
    description: [
      "سجل الكاميرات والمواقع والحالات المخزنة في V29.",
      "Registre des caméras, sites et états enregistrés dans V29.",
      "Registry of cameras, sites, and states stored in V29.",
      "Aɣmis n tkamirat, idgan d waddaden yettwaklesen deg V29.",
    ],
    icon: Cctv,
    tone: "erp",
  },
];

const SECONDARY_ENTRIES: GatewayEntry[] = RAW_SECONDARY_ENTRIES.filter(e => !ERP_ONLY_TITLES.has(e.title[1]) && e.tone !== "erp");

const ENTRY_TARGETS: Record<string, string> = {
  "TORA Nexus ERP": "dashboard",
  "Portail d’entreprise intelligent": "world:directory",
  "Assistant TORA pour l’entreprise": "assistant",
  "TORA Connect": "connect",
  "TORA Intelligence": "reports",
  "Civilisations & Échanges Culturels": "amazigh",
  "TORA Living Mesh": "network",
  "TORA Studio": "studio",
  "Global Directory": "world:directory",
  "TORA Services": "reports",
  "TORA Identity": "users",
  "TORA Trust": "trust",
  "TORA Enterprise Gateway": "dashboard",
  "Master Architecture": "network",
  "Core & Control Studio": "excel:workbook",
  "Arachné Relation Engine": "network",
  "Identity Governance": "governance",
  "Registre de vidéosurveillance": "cameras",
};

function entryTarget(entry: GatewayEntry) {
  return ENTRY_TARGETS[entry.title[1]] || "dashboard";
}

type GatewayProps = {
  session?: Session;
  navigate?: (target: string) => void;
};

// The same blue interface serves visitors and authenticated Universal accounts.

export function ToraSloganBanner() {
  return (
    <div
      style={{
        margin: "10px auto 14px",
        padding: "8px 16px",
        maxWidth: "960px",
        borderRadius: "999px",
        border: "1px solid rgba(56, 189, 248, 0.35)",
        background: "rgba(15, 23, 42, 0.65)",
        color: "#e2e8f0",
        fontSize: "0.88rem",
        letterSpacing: "0.02em",
        textAlign: "center",
        backdropFilter: "blur(6px)"
      }}
    >
      Une architecture complexe, une intelligence structur?e, une utilisation simple.
    </div>
  );
}




export default function Gateway({ session, navigate }: GatewayProps = {}) {
  const { language, setLanguage, t } = usePreferences();
  const [authOpen, setAuthOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [workspaceType, setWorkspaceType] = useState<"individual" | "enterprise">("individual");
  const [showPassword, setShowPassword] = useState(false);
  const [sessionBlocked, setSessionBlocked] = useState(false);
  const [query, setQuery] = useState("");
  const [clock, setClock] = useState("--:--:--");
  const [form, setForm] = useState({
    organization: "",
    activity: "",
    name: "",
    email: "",
    password: "",
    jobTitle: "",
  });
  const utils = trpc.useUtils();
  const [identityOpen, setIdentityOpen] = useState(false);
  const [companiesQuery, setCompaniesQuery] = useState("");
  const [selectedOrgId, setSelectedOrgId] = useState<number | null>(session?.orgId ?? null);
  const [idForm, setIdForm] = useState({
    nom: "",
    prenom: "",
    fonction: session?.jobTitle || "",
    phone: "",
    email: session?.email || "",
  });
  const [idResult, setIdResult] = useState<{
    matricule: string;
    employeeUuid: string;
    jobTitle: string;
    department: string;
    organization: string;
  } | null>(null);
  const [deptForm, setDeptForm] = useState({
    targetDepartment: "Maintenance",
    reason: "",
    accessType: "permanent" as "temporary" | "permanent",
  });
  const [deptMessage, setDeptMessage] = useState("");

  const companiesQueryHook = trpc.identity.discoverCompanies.useQuery(
    { query: companiesQuery },
    { enabled: identityOpen }
  );
  const identifyMutation = trpc.identity.identifyProfessional.useMutation({
    onSuccess: async data => {
      setIdResult({
        matricule: data.matricule,
        employeeUuid: data.employeeUuid,
        jobTitle: data.jobTitle,
        department: data.department,
        organization: data.organization,
      });
      await utils.auth.me.invalidate();
    },
  });
  const deptReqMutation = trpc.identity.requestDepartmentAccess.useMutation({
    onSuccess: () => {
      setDeptMessage("تم إرسال طلب الانضمام إلى القسم بنجاح وهو قيد المراجعة.");
      setDeptForm(prev => ({ ...prev, reason: "" }));
    },
  });
  const queryClient = useQueryClient();

  async function confirmSession(confirmed: Session | null) {
    setSessionBlocked(false);
    // A new identity must never inherit queries cached for the previous account.
    await queryClient.cancelQueries();
    queryClient.removeQueries({
      predicate: query => {
        const path = query.queryKey[0];
        return !Array.isArray(path) || path[0] !== "auth" || path[1] !== "me";
      },
    });
    queryClient.getMutationCache().clear();
    if (confirmed) {
      window.location.hash = navigationHash("gateway");
      utils.auth.me.setData(undefined, confirmed);
    } else setSessionBlocked(true);
  }

  const login = trpc.auth.login.useMutation({ onSuccess: confirmSession });
  const register = trpc.auth.register.useMutation({ onSuccess: confirmSession });
  const logout = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.removeQueries({
        predicate: query => {
          const path = query.queryKey[0];
          return !Array.isArray(path) || path[0] !== "auth" || path[1] !== "me";
        },
      });
      queryClient.getMutationCache().clear();
      window.location.hash = "";
      utils.auth.me.setData(undefined, null);
    },
  });
  const mutation = mode === "login" ? login : register;
  const DirectionIcon = language === "ar" ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const locale = language === "ar" ? "ar-DZ" : language === "en" ? "en-GB" : "fr-FR";
    const updateClock = () => {
      setClock(new Intl.DateTimeFormat(locale, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(new Date()));
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [language]);

  useEffect(() => {
    if (!authOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAuthOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [authOpen]);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matches = (entry: GatewayEntry) => {
    if (!normalizedQuery) return true;
    return [...entry.title, ...entry.description]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedQuery);
  };
  const visibleToSession = (entry: GatewayEntry) =>
    !session || canAccessTarget(session, entryTarget(entry));
  const visiblePrimary = useMemo(
    () => PRIMARY_ENTRIES.filter(matches).filter(visibleToSession),
    [normalizedQuery, session],
  );
  const visibleSecondary = useMemo(
    () => SECONDARY_ENTRIES.filter(matches).filter(visibleToSession),
    [normalizedQuery, session],
  );
  const visibleCapabilities = useMemo(
    () => CAPABILITY_ENTRIES.filter(matches).filter(visibleToSession),
    [normalizedQuery, session],
  );
  const resultCount = visiblePrimary.length + visibleSecondary.length + visibleCapabilities.length;

  function update(field: keyof typeof form, value: string) {
    setForm(current => ({ ...current, [field]: value }));
    mutation.reset();
    setSessionBlocked(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setSessionBlocked(false);
    if (mode === "login") {
      login.mutate({ email: form.email, password: form.password });
    } else {
      register.mutate({
        workspaceType,
        organization: workspaceType === "enterprise" ? form.organization : undefined,
        activity: workspaceType === "enterprise" ? form.activity || undefined : undefined,
        name: form.name,
        email: form.email,
        password: form.password,
        jobTitle: form.jobTitle || undefined,
      });
    }
  }

  function switchMode(next: "login" | "register") {
    login.reset();
    register.reset();
    setSessionBlocked(false);
    setMode(next);
  }

  function openAuth(next: "login" | "register" = "login") {
    switchMode(next);
    setAuthOpen(true);
  }

  function openTarget(target: string) {
    if (!session) {
      openAuth("login");
      return;
    }
    if (navigate && canAccessTarget(session, target)) navigate(target);
  }

  function goHome() {
    if (session && navigate) navigate("gateway");
    else scrollTo("uvg-home");
  }

  function scrollTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function visibleError() {
    const message = mutation.error?.message;
    if (!message) return "";
    if (message === "E-mail ou mot de passe incorrect.") {
      return t(
        "البريد الإلكتروني أو كلمة المرور غير صحيحة. تحقق منهما، أو أنشئ حسابًا جديدًا إذا كانت هذه أول زيارة لك.",
        "E-mail ou mot de passe incorrect. Vérifiez vos informations ou créez un compte s’il s’agit de votre première visite.",
        "Incorrect email or password. Check your details, or create an account if this is your first visit.",
        "Imayl neɣ awal uffir mačči ameɣtu. Senqed-iten, neɣ rnu amiḍan ma d tikelt-ik tamezwarut.",
      );
    }
    if (message === "Un compte utilise déjà cet e-mail.") {
      return t(
        "يوجد حساب بهذا البريد بالفعل. انتقل إلى تسجيل الدخول واستعمل كلمة المرور الخاصة به.",
        "Un compte utilise déjà cet e-mail. Passez à la connexion avec son mot de passe.",
        "An account already uses this email. Switch to log in and enter its password.",
        "Yella yakan amiḍan s imayl-agi. Kcem s awal uffir-ines.",
      );
    }
    if (/failed to fetch|network|load failed/i.test(message)) {
      return t(
        "تعذر الوصول إلى الخادم. تحقق من الاتصال ثم أعد المحاولة.",
        "Serveur inaccessible. Vérifiez votre connexion puis réessayez.",
        "The server could not be reached. Check your connection and try again.",
        "Aqeddac ur yettwakcam ara. Senqed tuqqna-ik u ɛreḍ tikelt-nniḍen.",
      );
    }
    if (mutation.error?.data?.code === "BAD_REQUEST") {
      return t("تحقّق من الحقول والبريد وطول كلمة المرور (8 إلى 128 حرفًا).",
        "Vérifiez les champs, l’adresse e-mail et le mot de passe (8 à 128 caractères).",
        "Check the fields, email and password (8–128 characters).",
        "Senqed urtiyen, imayl d wawal uffir (8–128).");
    }
    if (message === "DB_CONNECTION") {
      return t("تعذّر الاتصال بقاعدة البيانات. أعد المحاولة بعد قليل.",
        "Connexion à la base indisponible. Réessayez dans un instant.",
        "Database unavailable. Try again shortly.", "Aqqen ɣer taffa n yisefka ur yeddi ara. Ɛreḍ tikelt-nniḍen.");
    }
    const code = ["DB_SCHEMA", "DB_CONFIG"].includes(message) ? message : "SERVER_ERROR";
    return t("تعذّر إكمال العملية. أرسل هذا الرمز لمسؤول الموقع",
      "Opération impossible. Transmettez ce code à l’administrateur",
      "Operation failed. Please send this code to the administrator",
      "Axeddim ur yeddi ara. Azen tangalt i unedbal") + " (" + code + ")";
  }

  function renderEntries(entries: GatewayEntry[], className = "") {
    return (
      <div className={`uvg-card-grid ${className}`}>
        {entries.map(entry => {
          const Icon = entry.icon;
          return (
            <button
              type="button"
              className={`uvg-card ${entry.tone ? `uvg-${entry.tone}` : ""}`}
              key={entry.title[1]}
              onClick={() => openTarget(entryTarget(entry))}
            >
              <Icon className="uvg-card-icon" size={31} strokeWidth={1.55} aria-hidden="true" />
              <strong>{t(...entry.title)}</strong>
              <small>{t(...entry.description)}</small>
              <span className="uvg-enter">
                {session
                  ? t("فتح داخل حسابي", "Ouvrir dans mon compte", "Open in my account", "Ldi deg umiḍan-iw")
                  : t("فتح عبر الدخول الموحد", "Ouvrir avec l’accès unifié", "Open with unified access", "Ldi s unekcum yemsaḍen")}
                <ArrowUpRight size={13} aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <main className="uvg-gateway" id="uvg-home">
      <div className="uvg-shell">
        <header className="uvg-top">
          <button type="button" className="uvg-brand" onClick={goHome} aria-label="TORA — Accueil">
            <span className="uvg-brandmark" aria-hidden="true">TO</span>
            <span className="uvg-brand-copy">
              <strong>TORA UNIVERSAL LIVING CIVILIZATION</strong>
              <small>THE UNIVERSAL DIGITAL GATEWAY</small>
      <p data-tora-permanent-slogan="true" style={{ marginTop: "4px", fontSize: "12px", opacity: 0.9, letterSpacing: "0.02em" }}>Une architecture complexe, une intelligence structurée, une utilisation simple.</p>
            </span>
          </button>
          <nav className="uvg-topright" aria-label={t("التنقل الرئيسي", "Navigation principale", "Main navigation", "Asnimeɣ agejdan")}>
            <span className="uvg-status"><i />{session ? `TORA UNIVERSAL · ${session.name}` : "UNIVERSAL GATEWAY · V29"}</span>
            <button type="button" className="uvg-button" onClick={goHome}><Home size={14} />{t("الرئيسية", "Accueil", "Home", "Aṣerm")}</button>
            {(!session || canAccessTarget(session, "dashboard")) && <button type="button" className="uvg-button" onClick={() => openTarget("dashboard")}>TORA ERP</button>}
            {(!session || canAccessTarget(session, "connect")) && <button type="button" className="uvg-button" onClick={() => openTarget("connect")}>CONNECT</button>}
            {(!session || canAccessTarget(session, "dashboard")) && <button type="button" className="uvg-button uvg-primary" onClick={() => openTarget("dashboard")}><Building2 size={14} />{t("بوابة المؤسسة", "TORA ENTERPRISE GATEWAY", "TORA ENTERPRISE GATEWAY", "TORA ENTERPRISE GATEWAY")}</button>}
            {(!session || canAccessTarget(session, "network")) && <button type="button" className="uvg-button uvg-primary" onClick={() => openTarget("network")}>MASTER ARCHITECTURE</button>}
            {session ? (
              <>
                <button type="button" className="uvg-button" onClick={() => openTarget("settings")}><CircleUserRound size={14} />{t("حسابي", "Compte", "Account", "Amiḍan-iw")}</button>
                <button type="button" className="uvg-button" onClick={() => logout.mutate()} disabled={logout.isPending}><LogOut size={14} />{t("الخروج", "Déconnexion", "Sign out", "Ffeɣ")}</button>
              </>
            ) : (
              <button type="button" className="uvg-button" onClick={() => openAuth("register")}><CircleUserRound size={14} />{t("إنشاء حساب", "Créer un compte", "Create account", "Rnu amiḍan")}</button>
            )}
            <span className="uvg-status uvg-clock" aria-label={t("الساعة", "Horloge", "Clock", "Asarag")}>{clock}</span>
            <button type="button" className="uvg-button" onClick={() => setIdentityOpen(true)}><Fingerprint size={14} />{t("الهوية والمؤسسات", "Identité & Entreprises", "Identity & Orgs", "Tanutnim d Tkebbaniyin")}</button>
<label className="uvg-language">
              <Languages size={14} aria-hidden="true" />
              <span className="uvg-sr-only">{t("لغة الواجهة", "Langue de l’interface", "Interface language", "Tutlayt n ugrudem")}</span>
              <select value={language} onChange={event => setLanguage(event.target.value as Language)}>
                {LANGUAGE_OPTIONS.map(option => <option key={option.code} value={option.code}>{option.label}</option>)}
              </select>
            </label>
          </nav>
        </header>

        <section className="uvg-cosmos" aria-labelledby="uvg-title">
          <div className="uvg-cosmos-copy">
            <span className="uvg-eyebrow">TORA UNIVERSAL · GLOBAL DIGITAL ECOSYSTEM</span>
            <h1 id="uvg-title">One World.<br /><span>One Digital Civilization.</span></h1>
            <p>
              {t(
                "TORA تجمع ERP والذكاء والشبكات والتواصل والاستوديو والثقة داخل منظومة رقمية واحدة، بهوية موحدة وصلاحيات واضحة.",
                "TORA réunit l’ERP, l’intelligence, les réseaux, la communication, le studio et la confiance dans un écosystème numérique unifié, avec une identité unique et des droits lisibles.",
                "TORA unifies ERP, intelligence, networks, communication, studio, and trust in one digital ecosystem, with one identity and clear permissions.",
                "TORA tettsedduy ERP, taɛeqilt, iẓeṭṭan, tezziḍt, studio d lamɛna deg yiwen unagraw umḍin, s yiwet tanutnim d izerfan ibanen.",
              )}
            </p>
            <div className="uvg-actions">
              {session ? (
                <button type="button" className="uvg-button uvg-primary" onClick={() => scrollTo("uvg-universal-gateway")}>
                  {t("فتح عوالم TORA", "Ouvrir les mondes TORA", "Open TORA worlds", "Ldi imalen TORA")}<ChevronRight size={16} />
                </button>
              ) : (
                <button type="button" className="uvg-button uvg-primary" onClick={() => openAuth("login")}>
                  {t("الدخول إلى TORA Universal", "Entrer dans TORA Universal", "Enter TORA Universal", "Kcem ɣer TORA Universal")}<ChevronRight size={16} />
                </button>
              )}
              <button type="button" className="uvg-button" onClick={() => session ? openTarget("dashboard") : openAuth("register")}>
                {session
                  ? t("فتح TORA Nexus", "Ouvrir TORA Nexus", "Open TORA Nexus", "Ldi TORA Nexus")
                  : t("إنشاء حساب TORA Universal", "Créer un compte TORA Universal", "Create a TORA Universal account", "Rnu amiḍan TORA Universal")}<ChevronRight size={16} />
              </button>
              <button type="button" className="uvg-button" onClick={() => scrollTo("uvg-universal-gateway")}>
                {t("استكشاف الحضارة", "Explorer la civilisation", "Explore the civilization", "Nadi tmetti")}<ChevronRight size={16} />
              </button>
            </div>
          </div>
          <div className="uvg-cosmos-core" aria-hidden="true">
            <div className="uvg-core-orbit uvg-orbit-a" />
            <div className="uvg-core-orbit uvg-orbit-b" />
            <div className="uvg-core-orbit uvg-orbit-c" />
            <div className="uvg-core-symbol"><span>T</span><i /></div>
            <strong className="uvg-core-label">TORA · ONE ECOSYSTEM</strong>
          </div>
          <div className="uvg-data-card uvg-data-left">
            <small>{t("العوالم المترابطة", "MONDES CONNECTÉS", "CONNECTED WORLDS", "IMALEN YEQQNEN")}</small>
            <strong>06</strong>
            <span>TORA UNIVERSAL</span>
          </div>
          <div className="uvg-data-card uvg-data-right">
            <small>{t("الوظائف المترابطة", "FONCTIONS CONNECTÉES", "CONNECTED FUNCTIONS", "TIXEDMIN YEQQNEN")}</small>
            <strong>22</strong>
            <span>ONE IDENTITY · RBAC</span>
          </div>
        </section>

        <section className="uvg-dash-grid" aria-label={t("نظرة على المنظومة", "Vue de l’écosystème", "Ecosystem overview", "Tamuɣli n unagraw")}>
          <article className="uvg-dash-panel">
            <div className="uvg-panel-top"><strong>UNIVERSAL NETWORK</strong><span><i /> LIVE MAP</span></div>
            <div className="uvg-network-visual" aria-hidden="true">
              <i className="uvg-net-ring" /><i className="uvg-net-ring uvg-nr2" />
              <div className="uvg-net-hub">T</div>
              {["np1", "np2", "np3", "np4", "np5"].map(point => <i key={point} className={`uvg-net-point uvg-${point}`} />)}
            </div>
            <p className="uvg-panel-note">ARACHNÉ · LIVING MESH<br />{t("علاقات وكيانات ومعرفة مترابطة", "Relations, entités et connaissances reliées", "Connected relationships, entities, and knowledge", "Isaɣen, yiferdisen d tamussni yeqqnen")}</p>
          </article>
          <article className="uvg-dash-panel">
            <div className="uvg-panel-top"><strong>GLOBAL COMMAND</strong><span>V29</span></div>
            <div className="uvg-metric"><span>{t("عوالم مترابطة", "Mondes connectés", "Connected worlds", "Imalen yeqqnen")}</span><b>06</b></div>
            <div className="uvg-metric"><span>{t("وظائف محكومة", "Fonctions gouvernées", "Governed functions", "Tixedmin yettwasefreken")}</span><b>22</b></div>
            <div className="uvg-metric"><span>{t("هوية موحدة", "Identité unifiée", "Unified identity", "Tanutnim yemsaḍen")}</span><b>01</b></div>
            <div className="uvg-signal-bars" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <i key={index} />)}</div>
          </article>
          <article className="uvg-dash-panel uvg-world-panel">
            <div className="uvg-panel-top"><strong>UNIVERSAL SEARCH</strong><Search size={13} /></div>
            <form className="uvg-search-wrap" onSubmit={event => {
              event.preventDefault();
              const first = visiblePrimary[0] || visibleSecondary[0] || visibleCapabilities[0];
              if (first) openTarget(entryTarget(first));
            }}>
              <label className="uvg-search">
                <Search size={15} aria-hidden="true" />
                <span className="uvg-sr-only">{t("ابحث في العوالم", "Rechercher dans les mondes", "Search the worlds", "Nadi deg imalen")}</span>
                <input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("ابحث في العوالم والقدرات…", "Rechercher dans les mondes…", "Search worlds and capabilities…", "Nadi deg imalen…")} />
              </label>
              <button type="submit" className="uvg-button uvg-primary" disabled={!resultCount}>{t("استكشاف", "Explorer", "Explore", "Nadi")}</button>
            </form>
            <div className="uvg-mini-tags">
              {["ERP", "Intelligence", "Network", "Trust"].map(tag => <button type="button" key={tag} onClick={() => setQuery(tag)}>{tag}</button>)}
            </div>
            <p className="uvg-panel-note uvg-search-note">
              {normalizedQuery
                ? t(`${resultCount} نتيجة مطابقة`, `${resultCount} résultat(s) correspondant(s)`, `${resultCount} matching result(s)`, `${resultCount} n igmahilen`)
                : t("بحث حتمي داخل الوظائف الحقيقية", "Recherche déterministe dans les fonctions réelles", "Deterministic search across real functions", "Anadi yettwasenqed deg tixedmin n deṣṣa")}
            </p>
          </article>
        </section>

        <section id="uvg-universal-gateway" className="uvg-section">
          <div className="uvg-sectionhead"><h2>UNIVERSAL GATEWAY</h2><small>{t("دخول موحد إلى العوالم والقدرات", "Accès unifié aux mondes et aux capacités", "Unified access to worlds and capabilities", "Unekcum yemsaḍen ɣer imalen d tnumiwin")}</small></div>
          {visiblePrimary.length ? renderEntries(visiblePrimary) : null}
          {visibleSecondary.length ? <div className="uvg-extra-gateway">{renderEntries(visibleSecondary)}</div> : null}
        </section>

        <section className="uvg-section uvg-capability-section">
          <div className="uvg-sectionhead"><h2>UNIVERSAL CAPABILITIES</h2><small>{t("محركات مترابطة، وليست وظائف معزولة", "Moteurs reliés, pas des fonctions isolées", "Connected engines, not isolated functions", "Iḥerqen yeqqnen, mačči tixedmin yemḥerzen")}</small></div>
      {visibleCapabilities.length ? renderEntries(visibleCapabilities, "uvg-capabilities") : null}
          {!resultCount && <p className="uvg-empty" role="status">{t("لا توجد نتيجة مطابقة. جرّب ERP أو Network أو Trust.", "Aucun résultat. Essayez ERP, Network ou Trust.", "No matching result. Try ERP, Network, or Trust.", "Ulac igmahil. Ɛreḍ ERP, Network neɣ Trust.")}</p>}
        </section>

        <div className="uvg-strip">
          <span><i />{session
            ? t(`متصل بحساب TORA Universal: ${session.name}`, `Compte TORA Universal connecté : ${session.name}`, `Signed in with TORA Universal: ${session.name}`, `Yettuqqen s umiḍan TORA Universal: ${session.name}`)
            : t("الوصول يتطلب حسابًا وجلسة آمنة", "L’accès requiert un compte et une session sécurisée", "Access requires an account and a secure session", "Anekcum yesra amiḍan d tiɣimit taɣelsant")}</span>
          <span>ONE IDENTITY · SIX WORLDS · V29 ENGINE</span>
          <span>{t("محلي أولًا · صلاحيات حسب الدور", "Local d’abord · droits selon le rôle", "Local first · role-based permissions", "Adigan amezwaru · izerfan s twuri")}</span>
        </div>
        <footer className="uvg-footer">© 2026 TORA UNIVERSAL LIVING CIVILIZATION · TARIK OULDRAMDANE · V29</footer>
      </div>


      {identityOpen && (
        <div
          className="uvg-auth-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setIdentityOpen(false);
          }}
        >
          <section className="uvg-auth" role="dialog" aria-modal="true" aria-labelledby="uvg-id-title">
            <button
              type="button"
              className="uvg-auth-close"
              onClick={() => setIdentityOpen(false)}
              aria-label="إغلاق"
            >
              <X size={19} />
            </button>
            <div className="uvg-auth-brand">
              <span className="uvg-brandmark">TO</span>
              <span>
                <strong>TORA IDENTITY &amp; MATRICULE</strong>
                <small>LEVELS 01 · 02 · 03</small>
              </span>
            </div>
            <h2 id="uvg-id-title">
              {t(
                "اكتشاف المؤسسة والمطابقة المهنية وطلبات الأقسام",
                "Découverte entreprise, identité pro & accès départements",
                "Company discovery, pro identity & department access",
                "Tifin n tkebbanit, tanutnim tasadurt d yigezdawen"
              )}
            </h2>

            <div className="uvg-auth-form">
              <label className="field">
                <span>{t("بحث عن مؤسسة مسجلة", "Rechercher une entreprise", "Search organization", "Nadi tkebbanit")}</span>
                <input
                  value={companiesQuery}
                  onChange={e => setCompaniesQuery(e.target.value)}
                  placeholder="BETOBAG..."
                />
              </label>

              <label className="field">
                <span>{t("اختر المؤسسة", "Sélectionner l'entreprise", "Select organization", "Fren tkebbanit")}</span>
                <select
                  value={selectedOrgId ?? ""}
                  onChange={e => setSelectedOrgId(Number(e.target.value) || null)}
                >
                  <option value="">—</option>
                  {(companiesQueryHook.data ?? []).map(org => (
                    <option key={org.id} value={org.id}>
                      {org.name} ({org.country}){org.activity ? ` · ${org.activity}` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <div className="field-row">
                <label className="field">
                  <span>{t("اللقب", "Nom", "Last name", "Asegmea")}</span>
                  <input
                    value={idForm.nom}
                    onChange={e => setIdForm(p => ({ ...p, nom: e.target.value }))}
                    placeholder="Ouldrimdane"
                  />
                </label>
                <label className="field">
                  <span>{t("الاسم", "Prénom", "First name", "Isem")}</span>
                  <input
                    value={idForm.prenom}
                    onChange={e => setIdForm(p => ({ ...p, prenom: e.target.value }))}
                    placeholder="Tarik"
                  />
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span>{t("الوظيفة / المنصب", "Fonction", "Job title", "Axeddim")}</span>
                  <input
                    value={idForm.fonction}
                    onChange={e => setIdForm(p => ({ ...p, fonction: e.target.value }))}
                    placeholder="Magasinier"
                  />
                </label>
                <label className="field">
                  <span>{t("رقم الهاتف", "Téléphone", "Phone", "Tilifun")}</span>
                  <input
                    value={idForm.phone}
                    onChange={e => setIdForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="05..."
                    dir="ltr"
                  />
                </label>
              </div>

              <button
                type="button"
                className="primary-button uvg-auth-submit"
                disabled={!selectedOrgId || identifyMutation.isPending}
                onClick={() => {
                  if (!selectedOrgId) return;
                  identifyMutation.mutate({
                    orgId: selectedOrgId,
                    nom: idForm.nom,
                    prenom: idForm.prenom,
                    fonction: idForm.fonction,
                    phone: idForm.phone,
                    email: idForm.email || undefined,
                  });
                }}
              >
                <span>
                  {identifyMutation.isPending
                    ? t("جاري التحقق من السجل...", "Vérification RH...", "Verifying...", "Asenqed...")
                    : t("مطابقة الهوية المهنية وتوليد Matricule", "Vérifier identité & Matricule", "Verify identity & Matricule", "Senqed tanutnim d Matricule")}
                </span>
              </button>

              {identifyMutation.error && (
                <div className="uvg-error" role="alert">
                  <span>{identifyMutation.error.message}</span>
                </div>
              )}

              {idResult && (
                <div className="uvg-first-access">
                  <strong>{idResult.organization}</strong> — {idResult.jobTitle} ({idResult.department})
                  <br />
                  <span>Matricule: <b>{idResult.matricule}</b> · UUID: {idResult.employeeUuid}</span>
                </div>
              )}

              {session && (
                <>
                  <hr />
                  <strong>{t("طلب انضمام أو صلاحية لقسم آخر", "Demande d'accès inter-départements", "Cross-department request", "Assuter n unekcum É£er ugezdu nniá¸ en")}</strong>
                  <div className="field-row">
                    <label className="field">
                      <span>{t("القسم المطلوب", "Département cible", "Target department", "Agezdu")}</span>
                      <select
                        value={deptForm.targetDepartment}
                        onChange={e => setDeptForm(p => ({ ...p, targetDepartment: e.target.value }))}
                      >
                        <option value="Maintenance">Maintenance</option>
                        <option value="Stock & Magasin">Stock &amp; Magasin</option>
                        <option value="Production">Production</option>
                        <option value="Administration & RH">Administration &amp; RH</option>
                        <option value="Comptabilité">Comptabilité</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>{t("المدة", "Type", "Duration", "Tazmert")}</span>
                      <select
                        value={deptForm.accessType}
                        onChange={e => setDeptForm(p => ({ ...p, accessType: e.target.value as "temporary" | "permanent" }))}
                      >
                        <option value="permanent">Permanent</option>
                        <option value="temporary">Temporary</option>
                      </select>
                    </label>
                  </div>
                  <label className="field">
                    <span>{t("مبرر الطلب", "Motif", "Reason", "Sebba")}</span>
                    <input
                      value={deptForm.reason}
                      onChange={e => setDeptForm(p => ({ ...p, reason: e.target.value }))}
                      placeholder="Coordination inter-services..."
                    />
                  </label>
                  <button
                    type="button"
                    className="uvg-button uvg-primary"
                    disabled={deptReqMutation.isPending || deptForm.reason.trim().length < 5}
                    onClick={() => {
                      deptReqMutation.mutate({
                        targetDepartment: deptForm.targetDepartment,
                        reason: deptForm.reason,
                        accessType: deptForm.accessType,
                      });
                    }}
                  >
                    {t("إرسال طلب القسم", "Envoyer la demande", "Send request", "Azen assuter")}
                  </button>
                  {deptMessage && <p className="uvg-first-access">{deptMessage}</p>}
                </>
              )}
            </div>
          </section>
        </div>
      )}
      {authOpen && (
        <div className="uvg-auth-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setAuthOpen(false); }}>
          <section className="uvg-auth" role="dialog" aria-modal="true" aria-labelledby="uvg-auth-title">
            <button type="button" className="uvg-auth-close" onClick={() => setAuthOpen(false)} aria-label={t("إغلاق", "Fermer", "Close", "Mdel")}><X size={19} /></button>
            <div className="uvg-auth-brand"><span className="uvg-brandmark">TO</span><span><strong>TORA UNIVERSAL</strong><small>SECURE UNIFIED ACCESS</small></span></div>
            <div className="uvg-auth-security"><ShieldCheck size={16} />{t("اتصال مشفر وجلسة خادمية آمنة", "Connexion chiffrée et session serveur sécurisée", "Encrypted connection and secure server session", "Tuqqna tettwawgelhant d tiɣimit taɣelsant")}</div>
            <div className="uvg-auth-heading">
              <span>{mode === "login" ? "01" : "02"}</span>
              <h2 id="uvg-auth-title">{mode === "login" ? t("مرحبًا بعودتك", "Bon retour parmi nous", "Welcome back", "Ansuf deffir") : t("أنشئ حساب TORA Universal", "Créez votre compte TORA Universal", "Create your TORA Universal account", "Rnu amiḍan TORA Universal")}</h2>
              <p>{mode === "login" ? t("أدخل بياناتك للوصول إلى البوابة الزرقاء الجامعة وعوالمها.", "Accédez à la passerelle bleue universelle et à ses mondes.", "Sign in to access the blue universal gateway and its worlds.", "Kcem s yisefka-ik ɣer tbridt tamiḍit tamaḍlant d imalen-ines.") : t("حساب واحد للحضارة الجامعة. اختر مساحة شخصية أو مساحة مؤسسة؛ Nexus أحد العوالم التي تدخلها بالحساب نفسه.", "Un seul compte pour toute la civilisation. Choisissez un espace individuel ou entreprise ; Nexus est l’un des mondes accessibles avec ce compte.", "One account for the whole civilization. Choose an individual or enterprise space; Nexus is one world within the same account.", "Yiwen umiḍan i tmetti meṛṛa. Fren tallunt udmawant neɣ ta n tkebbanit; Nexus d yiwen deg imalen n umiḍan-agi.")}</p>
            </div>
            <div className="uvg-auth-tabs" role="tablist" aria-label={t("نوع الوصول", "Type d’accès", "Access type", "Anaw n unekcum")}>
              <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => switchMode("login")}>{t("تسجيل الدخول", "Connexion", "Sign in", "Kcem")}</button>
              <button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "active" : ""} onClick={() => switchMode("register")}>{t("إنشاء حساب", "Créer un compte", "Create account", "Rnu amiḍan")}</button>
            </div>

            {mutation.error && (
              <div className="uvg-error" role="alert">
                <span>{visibleError()}</span>
                {mode === "login" && mutation.error?.message === "E-mail ou mot de passe incorrect." && <button type="button" onClick={() => switchMode("register")}>{t("إنشاء حساب بهذا البريد", "Créer un compte avec cet e-mail", "Create an account with this email", "Rnu amiḍan s imayl-agi")}</button>}
              </div>
            )}
            {sessionBlocked && (
              <div className="uvg-error" role="alert">
                <span>{t("تم التحقق من الحساب، لكن المتصفح منع حفظ جلسة الدخول داخل المعاينة. افتح TORA في تبويب مستقل أو اسمح بملفات الارتباط ثم أعد المحاولة.", "Le compte est validé, mais le navigateur a bloqué la session dans l’aperçu. Ouvrez TORA dans un onglet indépendant ou autorisez les cookies, puis réessayez.", "Your account was verified, but the browser blocked the sign-in session inside the preview. Open TORA in a separate tab or allow cookies, then try again.", "Amiḍan yettwasenqed, maca iminig yessewqed tiɣimit deg uḍris n tmeskint. Ldi TORA deg iccer yemḥerzen neɣ sireg inafaden, u ɛreḍ tikelt-nniḍen.")}</span>
                <button type="button" onClick={() => window.open(window.location.href, "_blank", "noopener,noreferrer")}>{t("فتح TORA في تبويب مستقل", "Ouvrir TORA dans un onglet indépendant", "Open TORA in a separate tab", "Ldi TORA deg iccer yemḥerzen")}</button>
              </div>
            )}
            {mode === "login" && !mutation.error && !sessionBlocked && <p className="uvg-first-access">{t("أول استخدام؟ أنشئ حساب TORA Universal شخصيًا أو لمؤسستك من الواجهة نفسها.", "Première utilisation ? Créez un compte TORA Universal individuel ou entreprise depuis cette interface.", "First visit? Create an individual or enterprise TORA Universal account from this interface.", "Tikelt tamezwarut? Rnu amiḍan TORA Universal udmawan neɣ n tkebbanit seg ugrudem-agi.")}</p>}

            <form className="uvg-auth-form" onSubmit={submit}>
              {mode === "register" && (
                <>
                  <div className="uvg-workspace-types" role="group" aria-label={t("نوع المساحة", "Type d’espace", "Space type", "Anaw n tallunt")}>
                    <button type="button" className={workspaceType === "individual" ? "active" : ""} onClick={() => { setWorkspaceType("individual"); register.reset(); }}>
                      <UserRound size={18} /><span><strong>{t("حساب شخصي", "Individuel", "Individual", "Udmawan")}</strong><small>{t("هوية TORA ومساحة شخصية فارغة", "Identité TORA et espace personnel vide", "TORA identity and an empty personal space", "Tanutnim TORA d tallunt udmawant tilemt")}</small></span>
                    </button>
                    <button type="button" className={workspaceType === "enterprise" ? "active" : ""} onClick={() => { setWorkspaceType("enterprise"); register.reset(); }}>
                      <Building2 size={18} /><span><strong>{t("مساحة مؤسسة", "Entreprise", "Enterprise", "Tkebbanit")}</strong><small>{t("مؤسسة مستقلة وحساب مسؤولها", "Organisation isolée et compte administrateur", "Isolated organization and administrator account", "Tkebbanit yemḥerzen d umiḍan n usefrek")}</small></span>
                    </button>
                  </div>
                  {workspaceType === "enterprise" && <div className="field-row">
                    <label className="field"><span>{t("اسم المؤسسة", "Nom de l’entreprise", "Organization name", "Isem n tkebbanit")}</span><div className="input-wrap"><Building2 size={17} /><input required minLength={2} value={form.organization} onChange={event => update("organization", event.target.value)} placeholder="BETOBAG" autoComplete="organization" /></div></label>
                    <label className="field"><span>{t("النشاط", "Activité", "Activity", "Armud")}</span><input value={form.activity} onChange={event => update("activity", event.target.value)} placeholder={t("البناء والخرسانة", "BTP & béton", "Construction & concrete", "BTP d beṭun")} /></label>
                  </div>}
                  <div className="field-row">
                    <label className="field"><span>{t("الاسم الكامل", "Nom complet", "Full name", "Isem ummid")}</span><div className="input-wrap"><UserRound size={17} /><input required minLength={2} value={form.name} onChange={event => update("name", event.target.value)} placeholder={t("الاسم واللقب", "Nom et prénom", "First and last name", "Isem d usegmea")} autoComplete="name" /></div></label>
                    {workspaceType === "enterprise" && <label className="field"><span>{t("المنصب", "Fonction", "Job title", "Axeddim")}</span><input value={form.jobTitle} onChange={event => update("jobTitle", event.target.value)} placeholder={t("المدير العام", "Direction générale", "General management", "Tanɛwart tamatart")} autoComplete="organization-title" /></label>}
                  </div>
                </>
              )}
              <label className="field"><span>{t("البريد الإلكتروني", "Adresse e-mail", "Email address", "Imayl")}</span><div className="input-wrap"><Mail size={17} /><input autoFocus required type="email" value={form.email} onChange={event => update("email", event.target.value)} placeholder="nom@entreprise.com" autoComplete="email" dir="ltr" /></div></label>
              <label className="field"><span>{t("كلمة المرور", "Mot de passe", "Password", "Awal uffir")}</span><div className="input-wrap"><LockKeyhole size={17} /><input required minLength={8} type={showPassword ? "text" : "password"} value={form.password} onChange={event => update("password", event.target.value)} placeholder={t("8 أحرف على الأقل", "8 caractères minimum", "At least 8 characters", "8 yisekkilen ma afella")} autoComplete={mode === "login" ? "current-password" : "new-password"} dir="ltr" /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? t("إخفاء كلمة المرور", "Masquer le mot de passe", "Hide password", "Ffer awal uffir") : t("إظهار كلمة المرور", "Afficher le mot de passe", "Show password", "Ssken awal uffir")}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
              {mode === "register" && <div className="uvg-password-note"><Check size={14} /><span>{t("استخدم 8 أحرف على الأقل. تُحفظ كلمة المرور كبصمة مشفرة.", "8 caractères minimum. Le mot de passe est stocké sous forme de hash sécurisé.", "Use at least 8 characters. The password is stored as a secure hash.", "Seqdec 8 yisekkilen ma afella. Awal uffir yettwakles am udlis yewgelhen.")}</span></div>}
              <button className="primary-button uvg-auth-submit" type="submit" disabled={mutation.isPending}>
                <span>{mutation.isPending ? t("جارٍ تأمين الاتصال…", "Sécurisation en cours…", "Securing connection…", "Awgelhan iteddu…") : mode === "login" ? t("دخول إلى TORA Universal", "Entrer dans TORA Universal", "Enter TORA Universal", "Kcem ɣer TORA Universal") : t("إنشاء الحساب ودخول الحضارة", "Créer le compte et entrer dans la civilisation", "Create account and enter the civilization", "Rnu amiḍan u kcem ɣer tmetti")}</span>
                {!mutation.isPending && <DirectionIcon size={19} />}
              </button>
            </form>
            <div className="uvg-auth-footer"><span className="uvg-footer-led" /><span>{t("وصول خادمي محمي بالصلاحيات", "Accès serveur protégé par les autorisations", "Server access protected by permissions", "Anekcum n uqeddac yettwamɣar s izerfan")}</span><span>NODE · DB · RBAC</span></div>
          </section>
        </div>
      )}
    </main>
  );
}





