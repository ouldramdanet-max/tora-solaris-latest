import React from "react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import "./index.css";
import App from "./App.tsx";
import { TRPCProvider } from "@/providers/trpc";
import { PreferencesProvider } from "@/lib/preferences";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TRPCProvider>
      <PreferencesProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </PreferencesProvider>
    </TRPCProvider>
  </StrictMode>
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}


function resolveCultureLang(): "fr" | "ar" | "en" | "kab" {
  try {
    const val = (
      localStorage.getItem("tora_lang") ||
      localStorage.getItem("lang") ||
      localStorage.getItem("i18nextLng") ||
      document.documentElement.lang ||
      "fr"
    ).toLowerCase();
    if (val.startsWith("ar")) return "ar";
    if (val.startsWith("en")) return "en";
    if (val.startsWith("kab") || val.startsWith("tzm") || val.includes("amazigh")) return "kab";
    return "fr";
  } catch {
    return "fr";
  }
}

export function ToraAmazighWorldPage() {
  const [lang, setLang] = React.useState<"fr" | "ar" | "en" | "kab">(resolveCultureLang);
  const [selected, setSelected] = React.useState<string>("tamusni");

  React.useEffect(() => {
    const sync = () => setLang(resolveCultureLang());
    const timer = window.setInterval(sync, 400);
    window.addEventListener("storage", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("storage", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const view = {
    fr: {
      back: "Passerelle",
      title: "Civilisations & Échanges Culturels",
      sub: "Espace indépendant de TORA Nexus ERP",
      note: "Périmètre isolé : indépendant de TORA Nexus ERP (entrepôts, personnel et opérations).",
      pillars: [
        { id: "tamusni", code: "TAMUSNI", name: "Tamusni — Savoir", desc: "Transmission des connaissances et vulgarisation claire." },
        { id: "tiwizi", code: "TIWIZI", name: "Tiwizi — Entraide", desc: "Coopération collective et partage des compétences." },
        { id: "tgemmi", code: "TGEMMI", name: "Tgemmi — Patrimoine", desc: "Préservation de la mémoire, de la langue et de l'identité." },
        { id: "arachne", code: "ARACHNÉ", name: "Arachné — Maillage", desc: "Connexion des idées et échanges interculturels." }
      ]
    },
    ar: {
      back: "البوابة",
      title: "الحضارات والتبادل الثقافي",
      sub: "فضاء مستقل عن TORA Nexus ERP",
      note: "نطاق مستقل: منفصل عن TORA Nexus ERP الخاص بالمخزن والعمال والوظائف.",
      pillars: [
        { id: "tamusni", code: "TAMUSNI", name: "تاموسني — المعرفة", desc: "نقل المعرفة وتبسيط العلوم بوضوح." },
        { id: "tiwizi", code: "TIWIZI", name: "تيويزي — التضامن", desc: "التعاون الجماعي وتبادل المهارات." },
        { id: "tgemmi", code: "TGEMMI", name: "تگمّي — التراث والهوية", desc: "حفظ الذاكرة واللغة والهوية الثقافية." },
        { id: "arachne", code: "ARACHNÉ", name: "أراكنى — الشبكة والروابط", desc: "ربط الأفكار والتبادل بين الثقافات." }
      ]
    },
    en: {
      back: "Gateway",
      title: "Civilizations & Cultural Exchanges",
      sub: "Independent space from TORA Nexus ERP",
      note: "Isolated scope: independent from TORA Nexus ERP (warehouse, staff, operations).",
      pillars: [
        { id: "tamusni", code: "TAMUSNI", name: "Tamusni — Knowledge", desc: "Sharing knowledge and clear scientific explanation." },
        { id: "tiwizi", code: "TIWIZI", name: "Tiwizi — Solidarity", desc: "Collective cooperation and skill sharing." },
        { id: "tgemmi", code: "TGEMMI", name: "Tgemmi — Heritage", desc: "Preserving memory, language, and cultural identity." },
        { id: "arachne", code: "ARACHNÉ", name: "Arachné — Network", desc: "Connecting ideas and intercultural exchange." }
      ]
    },
    kab: {
      back: "Taggurt",
      title: "Tɣermiwin & Ibaddilen Idelsanen",
      sub: "Tallunt tilellit ɣef TORA Nexus ERP",
      note: "Aḥric ilelli: yemgarad ɣef TORA Nexus ERP.",
      pillars: [
        { id: "tamusni", code: "TAMUSNI", name: "Tamusni — Tamussni", desc: "Asiwel n tmussni d usisfes n tussna." },
        { id: "tiwizi", code: "TIWIZI", name: "Tiwizi — Afus deg ufus", desc: "Amɛawan ucrik d ubṭay n tmuzayin." },
        { id: "tgemmi", code: "TGEMMI", name: "Tgemmi — Agemmi d tmagit", desc: "Aḥraz n tkatut, tutlayt d tmagit." },
        { id: "arachne", code: "ARACHNÉ", name: "Arachné — Azeṭṭa", desc: "Asqades n tikta d umbaddel gar yidelsan." }
      ]
    }
  }[lang];

  const active = view.pillars.find((p) => p.id === selected) || view.pillars[0];
  const isRtl = lang === "ar";

  return (
    <div dir={isRtl ? "rtl" : "ltr"} style={{ minHeight: "100vh", padding: "1rem 1.25rem", background: "#070e1c", color: "#f1f5f9", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div style={{ maxWidth: "1000px", margin: "0 auto", display: "grid", gap: "0.8rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", padding: "0.7rem 0.95rem", borderRadius: "10px", border: "1px solid rgba(125,211,252,0.25)", background: "#0f172a" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span style={{ fontSize: "1.15rem", fontWeight: 700, color: "#7dd3fc" }}>ⵣ</span>
            <div>
              <div style={{ fontSize: "0.94rem", fontWeight: 700 }}>{view.title}</div>
              <div style={{ fontSize: "0.74rem", color: "#94a3b8" }}>{view.sub}</div>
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
              style={{ marginInlineStart: "0.2rem", padding: "0.25rem 0.6rem", borderRadius: "6px", border: "1px solid rgba(125,211,252,0.4)", background: "#1e293b", color: "#f8fafc", textDecoration: "none", fontSize: "0.75rem", fontWeight: 600 }}
            >
              ← {view.back}
            </a>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.65rem" }}>
          {view.pillars.map((p) => {
            const sel = p.id === active.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p.id)}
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
                <span style={{ fontSize: "0.66rem", fontWeight: 700, color: "#7dd3fc" }}>ⵣ · {p.code}</span>
                <span style={{ fontSize: "0.86rem", fontWeight: 700 }}>{p.name}</span>
                <span style={{ fontSize: "0.75rem", color: "#cbd5e1", lineHeight: 1.35 }}>{p.desc}</span>
              </button>
            );
          })}
        </div>

        <div style={{ padding: "0.7rem 0.9rem", borderRadius: "10px", border: "1px solid rgba(125,211,252,0.2)", background: "#0f172a", display: "grid", gap: "0.2rem" }}>
          <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#7dd3fc" }}>{active.name}</div>
          <div style={{ fontSize: "0.78rem", color: "#e2e8f0" }}>{active.desc}</div>
          <div style={{ fontSize: "0.71rem", color: "#94a3b8" }}>{view.note}</div>
        </div>
      </div>
    </div>
  );
}

// TORA_AMAZIGH_DIRECT_MOUNT
(function mountToraInspiringCosmos() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const PORTAL_ID = "tora-culture-portal-view";
  let activePlanet = "tamusni";

  function isCultureHash() {
    const h = (window.location.hash || "").toLowerCase();
    return h.includes("amazigh") || h.includes("civilisations") || h.includes("echanges-culturels");
  }

  function getLang() {
    try {
      const v = (
        localStorage.getItem("tora_lang") ||
        localStorage.getItem("lang") ||
        localStorage.getItem("i18nextLng") ||
        document.documentElement.lang ||
        "fr"
      ).toLowerCase();
      if (v.startsWith("ar")) return "ar";
      if (v.startsWith("en")) return "en";
      if (v.startsWith("kab") || v.startsWith("tzm") || v.includes("amazigh")) return "kab";
      return "fr";
    } catch {
      return "fr";
    }
  }

  const cosmosData = {
    fr: {
      back: "Retour",
      title: "Civilisations & Échanges Culturels",
      sub: "Cosmos des mondes culturels · ⵣ",
      planetLabel: "Monde actif",
      webLabel: "Le fil vivant de ce monde",
      planets: [
        {
          id: "tamusni",
          tag: "TAMUSNI",
          name: "Tamusni",
          orbit: "Orbite du Savoir",
          desc: "Là où chaque question devient lumière et où l’idée trace son chemin.",
          nodes: ["Lumière", "Idée", "Clarté", "Élan"],
          events: "Ce qui vibre dans cet univers : des fils de clarté qui éclairent chaque découverte."
        },
        {
          id: "tiwizi",
          tag: "TIWIZI",
          name: "Tiwizi",
          orbit: "Orbite de l'Entraide",
          desc: "Une force qui grandit quand les mains s’unissent et que les pas convergent.",
          nodes: ["Mains unies", "Élan", "Partage", "Horizon"],
          events: "Ce qui vibre dans cet univers : des pas qui se rejoignent pour faire grandir l’élan commun."
        },
        {
          id: "tgemmi",
          tag: "TGEMMI",
          name: "Tgemmi",
          orbit: "Orbite du Patrimoine",
          desc: "Des racines vivantes qui respirent et une mémoire qui éclaire l’avenir.",
          nodes: ["Racines", "Mémoire", "Souffle", "Avenir"],
          events: "Ce qui vibre dans cet univers : des racines vivantes qui font rayonner la mémoire vers l’avenir."
        },
        {
          id: "arachne",
          tag: "ARACHNÉ",
          name: "Arachné",
          orbit: "Orbite du Maillage",
          desc: "Des fils subtils qui relient les mondes et font résonner chaque idée.",
          nodes: ["Fils subtils", "Résonance", "Liens", "Écho"],
          events: "Ce qui vibre dans cet univers : des fils qui tissent des ponts et font résonner chaque idée."
        }
      ]
    },
    ar: {
      back: "رجوع",
      title: "الحضارات والتبادل الثقافي",
      sub: "كون العوالم الثقافية · ⵣ",
      planetLabel: "الكوكب النابض",
      webLabel: "نبض الشبكة الداخلية للكوكب",
      planets: [
        {
          id: "tamusni",
          tag: "TAMUSNI",
          name: "تاموسني",
          orbit: "مدار المعرفة",
          desc: "حيث تتحول الأسئلة إلى نور، وتنسج الفكرة طريقها بوضوح.",
          nodes: ["النور", "الفكرة", "الوضوح", "الإلهام"],
          events: "ما ينبض الآن في هذا الكوكب: خيوط من الوضوح تضيء كل سؤال جديد."
        },
        {
          id: "tiwizi",
          tag: "TIWIZI",
          name: "تيويزي",
          orbit: "مدار التضامن",
          desc: "قوة تتضاعف حين تتلاقى الأيدي، وخطوات تلتقي لتصنع الأثر.",
          nodes: ["تلاقي الأيدي", "الأثر", "التشارك", "الاندفاع"],
          events: "ما ينبض الآن في هذا الكوكب: خطوات تتقارب لتصنع أثراً يمتد."
        },
        {
          id: "tgemmi",
          tag: "TGEMMI",
          name: "تگمّي",
          orbit: "مدار التراث والهوية",
          desc: "جذور راسخة تنبض بالحياة، وصوت الذاكرة يضيء المستقبل.",
          nodes: ["الجذور", "الذاكرة", "النبض", "المستقبل"],
          events: "ما ينبض الآن في هذا الكوكب: جذور تتنفس لتجعل صوت الذاكرة منارة للمستقبل."
        },
        {
          id: "arachne",
          tag: "ARACHNÉ",
          name: "أراكنى",
          orbit: "مدار الشبكة والروابط",
          desc: "خيوط دقيقة تصل العوالم، وتمنح كل فكرة صدى يتجاوز حدودها.",
          nodes: ["خيوط دقيقة", "الصدى", "الروابط", "التناغم"],
          events: "ما ينبض الآن في هذا الكوكب: خيوط تتقاطع لتمنح كل فكرة صدى أوسع."
        }
      ]
    },
    en: {
      back: "Back",
      title: "Civilizations & Cultural Exchanges",
      sub: "Cosmos of cultural worlds · ⵣ",
      planetLabel: "Living planet",
      webLabel: "The living thread of this world",
      planets: [
        {
          id: "tamusni",
          tag: "TAMUSNI",
          name: "Tamusni",
          orbit: "Orbit of Knowledge",
          desc: "Where every question turns into light and every idea finds its clear path.",
          nodes: ["Light", "Idea", "Clarity", "Spark"],
          events: "What pulses in this world: threads of clarity illuminating every spark of curiosity."
        },
        {
          id: "tiwizi",
          tag: "TIWIZI",
          name: "Tiwizi",
          orbit: "Orbit of Solidarity",
          desc: "Strength multiplies as hands unite and footsteps move together toward impact.",
          nodes: ["United Hands", "Impact", "Sharing", "Momentum"],
          events: "What pulses in this world: footsteps converging to create lasting momentum."
        },
        {
          id: "tgemmi",
          tag: "TGEMMI",
          name: "Tgemmi",
          orbit: "Orbit of Heritage",
          desc: "Living roots that breathe and a memory that lights the way ahead.",
          nodes: ["Living Roots", "Memory", "Pulse", "Tomorrow"],
          events: "What pulses in this world: living roots carrying memory like light toward tomorrow."
        },
        {
          id: "arachne",
          tag: "ARACHNÉ",
          name: "Arachné",
          orbit: "Orbit of Connection",
          desc: "Delicate threads linking worlds and giving every idea a wider resonance.",
          nodes: ["Fine Threads", "Resonance", "Links", "Echo"],
          events: "What pulses in this world: fine threads weaving resonance across every idea."
        }
      ]
    },
    kab: {
      back: "Uɣal",
      title: "Tɣermiwin & Ibaddilen Idelsanen",
      sub: "Allun n yimḍanen idelsanen · ⵣ",
      planetLabel: "Amḍan yeddren",
      webLabel: "Azeṭṭa yeddren n umḍan-a",
      planets: [
        {
          id: "tamusni",
          tag: "TAMUSNI",
          name: "Tamusni",
          orbit: "Aɣaras n Tmussni",
          desc: "Anda tuttra ttuɣal d tafat, tikta ttarran-t abrid s talwit.",
          nodes: ["Tafat", "Tikti", "Talwit", "Asnerni"],
          events: "Ayen yeddren deg umḍan-a: iḍfar n tafat i d-yettawin asnerni i yal tuttra."
        },
        {
          id: "tiwizi",
          tag: "TIWIZI",
          name: "Tiwizi",
          orbit: "Aɣaras n Tiwizi",
          desc: "Tazmert yettnerni mi munn afassen, d yisurifen i d-yettawin lɣella.",
          nodes: ["Afus deg ufus", "Lɣella", "Abṭay", "Tazmert"],
          events: "Ayen yeddren deg umḍan-a: isurifen i d-mlalen akken ad yernu lɣella."
        },
        {
          id: "tgemmi",
          tag: "TGEMMI",
          name: "Tgemmi",
          orbit: "Aɣaras n Ugemmi",
          desc: "Iẓuran yeddren s yiseɣ, d tkatut i d-yettawin tafat i uzekka.",
          nodes: ["Iẓuran", "Takatut", "Iseɣ", "Azekka"],
          events: "Ayen yeddren deg umḍan-a: iẓuran yeddren s yiseɣ i d-yettawin tafat i uzekka."
        },
        {
          id: "arachne",
          tag: "ARACHNÉ",
          name: "Arachné",
          orbit: "Aɣaras n Uzeṭṭa",
          desc: "Iḍfar i d-yessqadayen imḍanen, yerna yettak i yal tikti tamɣa-s.",
          nodes: ["Iḍfar", "Tamɣa", "Isɣan", "Amsal"],
          events: "Ayen yeddren deg umḍan-a: iḍfar i d-yessqadayen tikta s umbaddel."
        }
      ]
    }
  };

  function exitPortalClean() {
    const portal = document.getElementById(PORTAL_ID);
    if (portal) portal.remove();
    const homeUrl = window.location.origin + window.location.pathname + "#/";
    window.location.replace(homeUrl);
    window.location.reload();
  }

  function render() {
    const prev = document.getElementById(PORTAL_ID);
    if (!isCultureHash()) {
      if (prev) prev.remove();
      return;
    }

    const lang = getLang();
    const view = cosmosData[lang] || cosmosData.fr;
    const planet = view.planets.find((p) => p.id === activePlanet) || view.planets[0];
    const rtl = lang === "ar";

    let host = prev;
    if (!host) {
      host = document.createElement("div");
      host.id = PORTAL_ID;
      document.body.appendChild(host);
    }

    host.dir = rtl ? "rtl" : "ltr";
    host.style.cssText = "position:fixed;inset:0;z-index:99999;overflow-y:auto;background:radial-gradient(circle at 50% 20%, #0d1d3a 0%, #060b16 70%);color:#f1f5f9;padding:1rem 1.25rem;font-family:system-ui,-apple-system,sans-serif;";

    const langBtns = ["fr", "ar", "en", "kab"]
      .map((c) => {
        const on = c === lang;
        return `<button type="button" data-set-lang="${c}" style="padding:0.22rem 0.5rem;border-radius:6px;border:${on ? "1px solid #38bdf8" : "1px solid rgba(148,163,184,0.25)"};background:${on ? "rgba(56,189,248,0.22)" : "transparent"};color:${on ? "#7dd3fc" : "#cbd5e1"};font-size:0.74rem;cursor:pointer;">${c.toUpperCase()}</button>`;
      })
      .join("");

    const planetOrbits = view.planets
      .map((p) => {
        const selected = p.id === planet.id;
        return `
          <button
            type="button"
            data-set-planet="${p.id}"
            style="
              position:relative;
              cursor:pointer;
              padding:0.9rem;
              border-radius:16px;
              border:${selected ? "1px solid #38bdf8" : "1px dashed rgba(125,211,252,0.26)"};
              background:${selected ? "radial-gradient(circle at 50% 35%, rgba(56,189,248,0.22), rgba(15,23,42,0.92))" : "rgba(15,23,42,0.72)"};
              color:#f1f5f9;
              text-align:${rtl ? "right" : "left"};
              display:grid;
              gap:0.35rem;
              box-shadow:${selected ? "0 0 24px rgba(56,189,248,0.16)" : "none"};
            "
          >
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;">
              <span style="display:inline-flex;align-items:center;gap:0.35rem;font-size:0.68rem;font-weight:700;color:#7dd3fc;">
                <span style="width:9px;height:9px;border-radius:999px;background:#38bdf8;box-shadow:0 0 8px #38bdf8;display:inline-block;"></span>
                ${p.tag}
              </span>
              <span style="font-size:0.65rem;color:#94a3b8;">${p.orbit}</span>
            </div>
            <div style="font-size:0.95rem;font-weight:700;">${p.name}</div>
            <div style="font-size:0.76rem;color:#cbd5e1;line-height:1.4;">${p.desc}</div>
          </button>
        `;
      })
      .join("");

    const webSvg = `
      <svg viewBox="0 0 360 150" style="width:100%;max-width:440px;height:132px;margin:0 auto;display:block;overflow:visible;">
        <line x1="180" y1="75" x2="65" y2="28" stroke="rgba(125,211,252,0.45)" stroke-width="1.2" stroke-dasharray="3 3" />
        <line x1="180" y1="75" x2="295" y2="28" stroke="rgba(125,211,252,0.45)" stroke-width="1.2" stroke-dasharray="3 3" />
        <line x1="180" y1="75" x2="65" y2="122" stroke="rgba(125,211,252,0.45)" stroke-width="1.2" stroke-dasharray="3 3" />
        <line x1="180" y1="75" x2="295" y2="122" stroke="rgba(125,211,252,0.45)" stroke-width="1.2" stroke-dasharray="3 3" />
        <polygon points="180,18 308,75 180,132 52,75" fill="none" stroke="rgba(56,189,248,0.25)" stroke-width="1" />
        <line x1="65" y1="28" x2="295" y2="28" stroke="rgba(148,163,184,0.22)" stroke-width="0.9" />
        <line x1="65" y1="122" x2="295" y2="122" stroke="rgba(148,163,184,0.22)" stroke-width="0.9" />
        <circle cx="180" cy="75" r="22" fill="#0f2942" stroke="#38bdf8" stroke-width="1.6" />
        <text x="180" y="79" text-anchor="middle" fill="#e0f2fe" font-size="11" font-weight="700">ⵣ</text>
        <circle cx="65" cy="28" r="5" fill="#7dd3fc" />
        <text x="65" y="16" text-anchor="middle" fill="#cbd5e1" font-size="9.5">${planet.nodes[0] || ""}</text>
        <circle cx="295" cy="28" r="5" fill="#7dd3fc" />
        <text x="295" y="16" text-anchor="middle" fill="#cbd5e1" font-size="9.5">${planet.nodes[1] || ""}</text>
        <circle cx="65" cy="122" r="5" fill="#7dd3fc" />
        <text x="65" y="140" text-anchor="middle" fill="#cbd5e1" font-size="9.5">${planet.nodes[2] || ""}</text>
        <circle cx="295" cy="122" r="5" fill="#7dd3fc" />
        <text x="295" y="140" text-anchor="middle" fill="#cbd5e1" font-size="9.5">${planet.nodes[3] || ""}</text>
      </svg>
    `;

    host.innerHTML = `
      <div style="max-width:1040px;margin:0 auto;display:grid;gap:0.85rem;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.6rem;padding:0.7rem 0.95rem;border-radius:12px;border:1px solid rgba(125,211,252,0.25);background:rgba(15,23,42,0.88);">
          <div style="display:flex;align-items:center;gap:0.6rem;">
            <span style="font-size:1.2rem;font-weight:700;color:#7dd3fc;">ⵣ</span>
            <div>
              <div style="font-size:0.95rem;font-weight:700;">${view.title}</div>
              <div style="font-size:0.74rem;color:#94a3b8;">${view.sub}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:0.35rem;flex-wrap:wrap;">
            ${langBtns}
            <button type="button" id="tora-close-culture-btn" style="margin-inline-start:0.25rem;padding:0.26rem 0.65rem;border-radius:6px;border:1px solid rgba(125,211,252,0.4);background:#1e293b;color:#f8fafc;cursor:pointer;font-size:0.76rem;font-weight:600;">← ${view.back}</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:0.75rem;">
          ${planetOrbits}
        </div>

        <div style="padding:0.85rem 1rem;border-radius:14px;border:1px solid rgba(125,211,252,0.24);background:rgba(15,23,42,0.88);display:grid;gap:0.4rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.4rem;">
            <span style="font-size:0.86rem;font-weight:700;color:#7dd3fc;">${view.planetLabel}: ${planet.name}</span>
            <span style="font-size:0.72rem;color:#94a3b8;">${view.webLabel}</span>
          </div>
          ${webSvg}
          <div style="font-size:0.8rem;color:#e2e8f0;text-align:center;">${planet.events}</div>
        </div>
      </div>
    `;

    const closeBtn = host.querySelector("#tora-close-culture-btn");
    if (closeBtn) closeBtn.addEventListener("click", exitPortalClean);

    host.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = btn.getAttribute("data-set-lang") || "fr";
        try { localStorage.setItem("tora_lang", chosen); } catch {}
        render();
      });
    });

    host.querySelectorAll("[data-set-planet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activePlanet = btn.getAttribute("data-set-planet") || "tamusni";
        render();
      });
    });
  }

  document.addEventListener("click", (ev) => {
    const target = ev.target instanceof Element ? ev.target.closest("a,button,[role='button']") : null;
    if (!target) return;
    const href = (target.getAttribute("href") || "").toLowerCase();
    const txt = (target.textContent || "").toLowerCase();
    if (href.includes("amazigh") || href.includes("civilisations") || txt.includes("civilisations") || txt.includes("échanges culturels")) {
      setTimeout(render, 50);
    }
  }, true);

  window.addEventListener("hashchange", render);
  window.addEventListener("DOMContentLoaded", render);
  render();
})();
// END_TORA_AMAZIGH_DIRECT_MOUNT
// TORA_SOLARIS_GATEWAY_MOUNT
(() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const W = {"fr":{"name":"TORA SOLARIS","sub":"Centre de lumière, de savoir et de coordination · 6 mondes","openAction":"Ouvrir SOLARIS ↗","title":"TORA SOLARIS — THE UNIVERSAL INTELLIGENCE & KNOWLEDGE CENTER","desc":"Éclaire, découvre et coordonne sans jamais contrôler l’autonomie de chaque galaxie.","copy":"Copier le titre","copied":"Copié","close":"Fermer","w":[["01","Carte Vivante du Cosmos","Lire le pouls vivant des galaxies, mondes et ponts actifs.",["Toutes les galaxies enregistrées dans TORA","Planètes et services au sein de chaque galaxie","État de chaque galaxie : active, en pause ou en développement","Relations et passerelles existantes entre elles","Galaxies nécessitant une évolution ou une maintenance"]],["02","UNIVERSAL KNOWLEDGE","Bibliothèque vivante des savoirs partagés avec clarté et traçabilité.",["Découverte des nouveaux savoirs","Organisation des informations et connexion des concepts","Recherche intelligente multilingue","Construction d’une carte de connaissances reliées","Conservation de la source et de la date de chaque information"]],["03","INTELLIGENCE & DISCOVERY","Révéler les horizons fertiles et anticiper ce qui peut naître.",["Découverte de nouvelles opportunités de galaxies ou planètes","Analyse des besoins et des défis","Proposition de solutions et d’améliorations","Détection des doublons et contradictions","Présentation de scénarios d’avenir"]],["04","GALACTIC COORDINATION","Tisser des coopérations choisies en respectant la souveraineté de chacun.",["Demande de liaison entre deux galaxies","Proposition d’un pont pour échanger un service ou une donnée","Définition des données autorisées au partage","Suivi de l’état d’intégration","Annulation ou ajustement du lien si besoin — chaque galaxie garde sa décision"]],["05","UNIVERSAL EVOLUTION","Laboratoire d’élan où chaque idée mûrit avant d’être adoptée.",["Proposition de nouvelles galaxies","Évolution de planètes existantes","Analyse d’impact avant adoption","Test des idées dans un espace d’essai","Validation des changements par l’autorité habilitée"]],["06","GOVERNANCE & TRUST","Veiller à la clarté, aux limites justes et à la confiance durable.",["Surveillance de l’intégrité de l’architecture","Suivi des autorisations","Journal des décisions et changements","Contrôle des limites d’accès entre galaxies","Rapports de transparence et d’audit"]]]},"ar":{"name":"TORA SOLARIS","sub":"مركز نور ومعرفة وتنسيق · 6 عوالم","openAction":"فتح SOLARIS ↗","title":"TORA SOLARIS — THE UNIVERSAL INTELLIGENCE & KNOWLEDGE CENTER","desc":"يضيء ويكتشف وينسّق التعاون دون تحكم في أي مجرة أو إلغاء لاستقلاليتها.","copy":"نسخ العنوان","copied":"تم النسخ","close":"إغلاق","w":[["01","خريطة الكون الحية","رؤية حية لنبض المجرات والكواكب والجسور العاملة.",["جميع المجرات المسجلة في TORA","الكواكب والخدمات الموجودة داخل كل مجرة","حالة كل مجرة: تعمل، متوقفة، أو قيد التطوير","العلاقات والجسور الموجودة بينها","المجرات التي تحتاج إلى تطوير أو صيانة"]],["02","UNIVERSAL KNOWLEDGE — المعرفة الكونية","مكتبة معرفية تنبض بالمعرفة المصرح بها وتصون أصلها.",["اكتشاف المعارف الجديدة","تنظيم المعلومات وربط المفاهيم","البحث الذكي متعدد اللغات","بناء خريطة معرفية مترابطة","الاحتفاظ بمصدر كل معلومة وتاريخها"]],["03","INTELLIGENCE & DISCOVERY — الذكاء والاكتشاف","استشراف الفرص الحية واكتشاف ما يثري العوالم.",["اكتشاف فرص جديدة لإنشاء مجرات أو كواكب","تحليل الاحتياجات والمشكلات","اقتراح حلول وتطويرات","اكتشاف التكرار والتعارض","تقديم سيناريوهات مستقبلية"]],["04","GALACTIC COORDINATION — تنسيق المجرات","جسور تعاون مختارة تحفظ لكل مجرة قرارها واستقلالها.",["طلب ربط مجرتين","اقتراح جسر لتبادل خدمة أو معلومة","تحديد البيانات المسموح بمشاركتها","متابعة حالة التكامل","إلغاء الاتصال أو تعديله عند الحاجة — كل مجرة تحتفظ بقرارها واستقلالها"]],["05","UNIVERSAL EVOLUTION — التطور المستمر","مختبر حي لاختبار الرؤى ونضج التطوير قبل اعتماده.",["اقتراح مجرات جديدة","تطوير كواكب موجودة","تحليل أثر أي تغيير قبل اعتماده","اختبار الأفكار في بيئة تجريبية","اعتماد التغييرات من صاحب الصلاحية"]],["06","GOVERNANCE & TRUST — الحوكمة والثقة","حفظ الصفاء والحدود العادلة والشفافية المستدامة.",["مراقبة سلامة البنية","متابعة الصلاحيات","سجل القرارات والتغييرات","مراقبة حدود الوصول بين المجرات","تقارير الشفافية والتدقيق"]]]}};
  const SUN = "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='#7dd3fc' stroke-width='2.1' stroke-linecap='round' style='flex-shrink:0'><circle cx='12' cy='12' r='4.5' fill='#38bdf8'/><line x1='12' y1='2' x2='12' y2='5'/><line x1='12' y1='19' x2='12' y2='22'/><line x1='2' y1='12' x2='5' y2='12'/><line x1='19' y1='12' x2='22' y2='12'/><line x1='4.9' y1='4.9' x2='7.1' y2='7.1'/><line x1='16.9' y1='16.9' x2='19.1' y2='19.1'/><line x1='19.1' y1='4.9' x2='16.9' y2='7.1'/><line x1='7.1' y1='16.9' x2='4.9' y2='19.1'/></svg>";
  const BGSUN = "<svg viewBox='0 0 260 150' preserveAspectRatio='xMidYMid slice' style='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0.26'><defs><radialGradient id='solBlueCore' cx='62%' cy='50%' r='48%'><stop offset='0%' stop-color='#bae6fd' stop-opacity='0.42'/><stop offset='45%' stop-color='#3b82f6' stop-opacity='0.18'/><stop offset='100%' stop-color='#0f172a' stop-opacity='0'/></radialGradient></defs><rect width='260' height='150' fill='url(#solBlueCore)'/><g stroke='#93c5fd' stroke-linecap='round' opacity='0.55'><line x1='161' y1='75' x2='161' y2='18' stroke-width='1.1'/><line x1='161' y1='75' x2='161' y2='132' stroke-width='1.1'/><line x1='161' y1='75' x2='96' y2='75' stroke-width='1.1'/><line x1='161' y1='75' x2='226' y2='75' stroke-width='1.1'/><line x1='161' y1='75' x2='116' y2='30' stroke-width='0.9'/><line x1='161' y1='75' x2='206' y2='120' stroke-width='0.9'/><line x1='161' y1='75' x2='206' y2='30' stroke-width='0.9'/><line x1='161' y1='75' x2='116' y2='120' stroke-width='0.9'/></g><ellipse cx='74' cy='42' rx='15' ry='7' transform='rotate(-22 74 42)' fill='none' stroke='#7dd3fc' stroke-width='0.8' opacity='0.5'/><ellipse cx='226' cy='40' rx='13' ry='6' transform='rotate(18 226 40)' fill='none' stroke='#7dd3fc' stroke-width='0.8' opacity='0.45'/><ellipse cx='82' cy='116' rx='16' ry='7' transform='rotate(-14 82 116)' fill='none' stroke='#7dd3fc' stroke-width='0.8' opacity='0.45'/><ellipse cx='216' cy='112' rx='14' ry='6' transform='rotate(24 216 112)' fill='none' stroke='#7dd3fc' stroke-width='0.8' opacity='0.45'/><circle cx='161' cy='75' r='16' fill='rgba(125,211,252,0.16)' stroke='#bfdbfe' stroke-width='1'/><circle cx='161' cy='75' r='6' fill='#e0f2fe' opacity='0.7'/></svg>";
  let open = false, idx = 0, copied = false;
  const getLang = () => {
    try {
      const v = (localStorage.getItem('tora_lang') || localStorage.getItem('lang') || document.documentElement.lang || 'fr').toLowerCase();
      return v.startsWith('ar') ? 'ar' : 'fr';
    } catch { return 'fr'; }
  };
  const copyText = (txt: string) => {
    if (!txt) return;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch {}
    ta.remove(); copied = true; draw();
    setTimeout(() => { copied = false; draw(); }, 1600);
  };
  const findGridBox = () => {
    const cards = Array.from(document.querySelectorAll('div,section,article,a,button')).filter((el) => {
      if (el.id === 'tora-solaris-planet-card' || el.closest('#tora-solaris-gateway-modal')) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 160 || r.width > 420 || r.height < 90 || r.height > 240) return false;
      return /Ouvrir dans mon compte/i.test(el.textContent || '');
    });
    if (!cards.length) return null;
    const parent = cards[0].parentElement;
    if (!parent) return null;
    return { parent, sample: cards[0] };
  };
  const mountCard = () => {
    document.getElementById('tora-solaris-top-icon-btn')?.remove();
    document.getElementById('tora-solaris-gateway-bar')?.remove();
    const found = findGridBox();
    if (!found) return;
    const { parent, sample } = found;
    const sRect = sample.getBoundingClientRect();
    const d = W[getLang()] || W.fr;
    let card = document.getElementById('tora-solaris-planet-card');
    if (!card) {
      card = document.createElement('button');
      card.id = 'tora-solaris-planet-card';
      card.setAttribute('type', 'button');
      card.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); open = !open; draw(); });
    }
    const hVal = sRect && sRect.height > 75 ? Math.round(sRect.height) + 'px' : '128px';
    card.style.cssText = 'position:relative;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:0.4rem;padding:1rem;border-radius:12px;border:1px solid rgba(125,211,252,0.45);background:linear-gradient(145deg,rgba(29,78,216,0.34),rgba(15,23,42,0.72));color:#e0f2fe;text-align:start;width:100%;height:' + hVal + ';';
    card.innerHTML = BGSUN + '<div style="position:relative;z-index:1;display:flex;align-items:center;gap:0.45rem;">' + SUN + '<span style="font-size:0.95rem;font-weight:700;color:#f8fafc;">' + d.name + '</span></div><div style="position:relative;z-index:1;font-size:0.75rem;color:#cbd5e1;opacity:0.95;line-height:1.35;">' + d.sub + '</div><div style="position:relative;z-index:1;font-size:0.73rem;font-weight:700;color:#7dd3fc;">' + d.openAction + '</div>';
    if (card.parentElement !== parent) parent.appendChild(card);
  };
  const draw = () => {
    mountCard();
    const l = getLang(), d = W[l] || W.fr, cur = d.w[idx] || d.w[0], rtl = l === 'ar';
    let m = document.getElementById('tora-solaris-gateway-modal');
    if (!open) { if (m) m.remove(); return; }
    if (!m) { m = document.createElement('div'); m.id = 'tora-solaris-gateway-modal'; document.body.appendChild(m); }
    m.dir = rtl ? 'rtl' : 'ltr';
    m.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(4,8,18,0.82);overflow-y:auto;padding:1.25rem;display:flex;align-items:flex-start;justify-content:center;font-family:system-ui,-apple-system,sans-serif;';
    const tabs = d.w.map((x, i) => '<button type="button" data-sw="' + i + '" style="cursor:pointer;padding:0.48rem 0.68rem;border-radius:10px;border:' + (i===idx?'1px solid #38bdf8':'1px solid rgba(125,211,252,0.25)') + ';background:' + (i===idx?'rgba(56,189,248,0.22)':'rgba(15,23,42,0.85)') + ';color:' + (i===idx?'#e0f2fe':'#cbd5e1') + ';font-size:0.74rem;font-weight:700;text-align:' + (rtl?'right':'left') + ';">' + x[0] + ' · ' + x[1] + '</button>').join('');
    const lis = (Array.isArray(cur[3]) ? cur[3] : [cur[3]]).map((t) => '<li style="padding:0.2rem 0;color:#e2e8f0;font-size:0.79rem;">' + t + '</li>').join('');
    const copyLabel = copied ? d.copied : d.copy;
    m.innerHTML = '<div style="width:100%;max-width:960px;margin:auto;padding:1.05rem 1.2rem;border-radius:16px;border:1px solid rgba(125,211,252,0.45);background:radial-gradient(circle at 50% 0%,rgba(56,189,248,0.16),rgba(10,18,36,0.97) 58%);color:#f8fafc;display:grid;gap:0.8rem;"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;flex-wrap:wrap;"><div style="display:grid;gap:0.25rem;"><div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">' + SUN + '<span style="font-size:0.98rem;font-weight:700;color:#f8fafc;user-select:text;cursor:text;">' + d.title + '</span><button type="button" id="tora-solaris-copy-btn" style="padding:0.2rem 0.55rem;border-radius:6px;border:1px solid rgba(125,211,252,0.45);background:rgba(56,189,248,0.16);color:#e0f2fe;cursor:pointer;font-size:0.7rem;font-weight:700;">' + copyLabel + '</button></div><div style="font-size:0.77rem;color:#cbd5e1;">' + d.desc + '</div></div><button type="button" id="tora-solaris-modal-close" style="padding:0.3rem 0.7rem;border-radius:8px;border:1px solid rgba(125,211,252,0.45);background:#1e293b;color:#e0f2fe;cursor:pointer;font-size:0.75rem;font-weight:700;">' + d.close + '</button></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:0.5rem;">' + tabs + '</div><div style="padding:0.85rem 1rem;border-radius:12px;border:1px solid rgba(125,211,252,0.24);background:rgba(6,11,22,0.78);display:grid;gap:0.35rem;"><div style="font-size:0.88rem;font-weight:700;color:#7dd3fc;">' + cur[0] + ' · ' + cur[1] + '</div><div style="font-size:0.8rem;color:#f8fafc;">' + cur[2] + '</div><ul style="margin:0.2rem 0 0;padding-inline-start:1.2rem;">' + lis + '</ul></div></div>';
    const cp = m.querySelector('#tora-solaris-copy-btn');
    if (cp) cp.addEventListener('click', () => copyText(d.title));
    const cb = m.querySelector('#tora-solaris-modal-close');
    if (cb) cb.addEventListener('click', () => { open = false; draw(); });
    m.querySelectorAll('[data-sw]').forEach((el) => el.addEventListener('click', () => { idx = Number(el.getAttribute('data-sw') || 0); draw(); }));
  };
  setInterval(mountCard, 1500);
  window.addEventListener('hashchange', draw);
  setTimeout(draw, 300);
})();
// END_TORA_SOLARIS_GATEWAY_MOUNT
// TORA_SOLARIS_BG_IMG_PATCH
(() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const cosmicSvg = "<svg viewBox='0 0 320 180' preserveAspectRatio='xMidYMid slice' xmlns='http://www.w3.org/2000/svg' style='width:100%;height:100%;display:block;'><defs><radialGradient id='solSunGlow' cx='64%' cy='52%' r='52%'><stop offset='0%' stop-color='#bae6fd' stop-opacity='0.34'/><stop offset='38%' stop-color='#38bdf8' stop-opacity='0.16'/><stop offset='72%' stop-color='#1d4ed8' stop-opacity='0.08'/><stop offset='100%' stop-color='#0f172a' stop-opacity='0'/></radialGradient><radialGradient id='solCore' cx='50%' cy='50%' r='50%'><stop offset='0%' stop-color='#e0f2fe' stop-opacity='0.48'/><stop offset='55%' stop-color='#60a5fa' stop-opacity='0.14'/><stop offset='100%' stop-color='#3b82f6' stop-opacity='0'/></radialGradient></defs><rect width='320' height='180' fill='url(#solSunGlow)'/><g stroke='#93c5fd' stroke-linecap='round' opacity='0.24'><line x1='205' y1='94' x2='205' y2='14' stroke-width='1.1'/><line x1='205' y1='94' x2='205' y2='170' stroke-width='1.1'/><line x1='205' y1='94' x2='110' y2='94' stroke-width='1.1'/><line x1='205' y1='94' x2='305' y2='94' stroke-width='1.1'/><line x1='205' y1='94' x2='135' y2='24' stroke-width='0.9'/><line x1='205' y1='94' x2='275' y2='164' stroke-width='0.9'/><line x1='205' y1='94' x2='275' y2='24' stroke-width='0.9'/><line x1='205' y1='94' x2='135' y2='164' stroke-width='0.9'/><line x1='205' y1='94' x2='165' y2='18' stroke-width='0.7'/><line x1='205' y1='94' x2='248' y2='168' stroke-width='0.7'/><line x1='205' y1='94' x2='286' y2='54' stroke-width='0.7'/><line x1='205' y1='94' x2='124' y2='134' stroke-width='0.7'/></g><ellipse cx='78' cy='48' rx='22' ry='9' transform='rotate(-24 78 48)' fill='none' stroke='#7dd3fc' stroke-width='0.8' opacity='0.22'/><ellipse cx='278' cy='44' rx='18' ry='7' transform='rotate(19 278 44)' fill='none' stroke='#7dd3fc' stroke-width='0.8' opacity='0.2'/><ellipse cx='88' cy='142' rx='24' ry='9' transform='rotate(-15 88 142)' fill='none' stroke='#7dd3fc' stroke-width='0.8' opacity='0.2'/><ellipse cx='268' cy='138' rx='19' ry='8' transform='rotate(22 268 138)' fill='none' stroke='#7dd3fc' stroke-width='0.8' opacity='0.2'/><circle cx='205' cy='94' r='34' fill='url(#solCore)'/><circle cx='205' cy='94' r='13' fill='none' stroke='#bae6fd' stroke-width='1' opacity='0.34'/></svg>";
  const applyBg = () => {
    const card = document.getElementById('tora-solaris-planet-card');
    if (!card) return;
    card.style.background = 'linear-gradient(145deg, rgba(29,78,216,0.34), rgba(15,23,42,0.78))';
    let layer = card.querySelector<HTMLElement>('[data-solaris-cosmic-layer]');
    if (!layer) {
      layer = document.createElement('div');
      layer.setAttribute('data-solaris-cosmic-layer', '1');
      layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:0;opacity:0.85;';
      layer.innerHTML = cosmicSvg;
      card.insertBefore(layer, card.firstChild);
    }
    Array.from(card.children).forEach((ch) => {
      if (ch !== layer && ch instanceof HTMLElement) {
        ch.style.position = 'relative';
        ch.style.zIndex = '1';
      }
    });
  };
  setInterval(applyBg, 1000);
  setTimeout(applyBg, 300);
})();
// END_TORA_SOLARIS_BG_IMG_PATCH
