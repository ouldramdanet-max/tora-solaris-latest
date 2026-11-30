import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Printer, TrendingUp } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";

const chartColors = [
  "#22d3ee",
  "#34d399",
  "#fbbf24",
  "#f87171",
  "#60a5fa",
  "#f472b6",
];

export default function ReportsPage() {
  const { t } = usePreferences();
  const itemsQuery = trpc.stock.items.useQuery();
  const tasksQuery = trpc.workflow.list.useQuery();
  const eventsQuery = trpc.workspace.events.useQuery({ limit: 100 });
  const items = itemsQuery.data || [];
  const trackedItems = items.filter(item => item.stockTracked);
  const tasks = tasksQuery.data || [];
  const categories = useMemo(
    () =>
      Object.entries(
        trackedItems.reduce<Record<string, number>>((result, item) => {
          result[item.category] = (result[item.category] || 0) + item.quantity;
          return result;
        }, {})
      ).map(([name, value]) => ({ name, value })),
    [items]
  );
  const sites = useMemo(
    () =>
      Object.entries(
        trackedItems.reduce<Record<string, number>>((result, item) => {
          result[item.site] = (result[item.site] || 0) + item.quantity;
          return result;
        }, {})
      ).map(([name, value]) => ({ name, value })),
    [items]
  );
  const workflowData = useMemo(
    () =>
      ["pending", "in_progress", "done", "cancelled"]
        .map(status => ({
          name: status,
          value: tasks.filter(task => task.status === status).length,
        }))
        .filter(item => item.value),
    [tasks]
  );
  const eventData = useMemo(
    () =>
      Object.entries(
        (eventsQuery.data || []).reduce<Record<string, number>>(
          (result, event) => {
            result[event.category] = (result[event.category] || 0) + 1;
            return result;
          },
          {}
        )
      )
        .map(([name, value]) => ({ name, value }))
        .slice(0, 8),
    [eventsQuery.data]
  );
  function exportReport() {
    const rows = [
      ["Indicateur", "Valeur"],
      ["Articles", items.length],
      ["Quantite totale", trackedItems.reduce((sum, item) => sum + item.quantity, 0)],
      ["Alertes", trackedItems.filter(item => item.quantity <= item.minStock).length],
      ["Workflows", tasks.length],
      ["Evenements", eventsQuery.data?.length || 0],
    ];
    const url = URL.createObjectURL(
      new Blob(["\ufeff" + rows.map(row => row.join(";")).join("\n")], {
        type: "text/csv",
      })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "TORA_RAPPORT.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="native-page reports-page page-enter">
      <div className="page-heading">
        <div>
          <span className="system-kicker">TORA / DETERMINISTIC ANALYTICS</span>
          <h1>{t("التقارير والتحليلات", "Rapports et analytique")}</h1>
          <p>
            {t(
              "مؤشرات محسوبة مباشرة من بيانات مؤسستك، بلا أرقام تجريبية في الرسوم.",
              "Indicateurs calculés directement depuis vos données, sans chiffres fictifs dans les graphiques."
            )}
          </p>
        </div>
        <div className="heading-actions">
          <button className="secondary-button" onClick={() => window.print()}>
            <Printer size={16} />
            {t("طباعة", "Imprimer")}
          </button>
          <button className="primary-button" onClick={exportReport}>
            <Download size={16} />
            {t("تصدير الملخص", "Exporter la synthèse")}
          </button>
        </div>
      </div>
      <div className="inline-metrics">
        <div>
          <span>{t("إجمالي الكميات", "Quantité totale")}</span>
          <strong>
            {items
              .reduce((sum, item) => sum + item.quantity, 0)
              .toLocaleString()}
          </strong>
        </div>
        <div>
          <span>{t("قيمة التنوع", "Diversité catalogue")}</span>
          <strong>
            {categories.length} {t("فئات", "familles")}
          </strong>
        </div>
        <div className="warning">
          <span>{t("مخزون منخفض", "Stock bas")}</span>
          <strong>
            {trackedItems.filter(item => item.quantity <= item.minStock).length}
          </strong>
        </div>
        <div>
          <span>{t("إنجاز المهام", "Clôture workflows")}</span>
          <strong>
            {tasks.length
              ? Math.round(
                  (tasks.filter(task => task.status === "done").length /
                    tasks.length) *
                    100
                )
              : 0}
            %
          </strong>
        </div>
      </div>
      <div className="report-grid">
        <section className="report-panel report-wide">
          <header>
            <div>
              <span>01 / STOCK</span>
              <h2>{t("الكميات حسب الفئة", "Quantités par famille")}</h2>
            </div>
            <TrendingUp size={18} />
          </header>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categories}
                margin={{ top: 12, right: 12, bottom: 0, left: -16 }}
              >
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--panel-raised)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    color: "var(--text)",
                  }}
                />
                <Bar dataKey="value" fill="#22d3ee" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="report-panel">
          <header>
            <div>
              <span>02 / WORKFLOW</span>
              <h2>{t("توزيع حالات المهام", "Statuts des workflows")}</h2>
            </div>
          </header>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={workflowData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {workflowData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={chartColors[index % chartColors.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--panel-raised)",
                    border: "1px solid var(--border)",
                    color: "var(--text)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="chart-center-label">
              <strong>{tasks.length}</strong>
              <span>WORKFLOWS</span>
            </div>
          </div>
        </section>
        <section className="report-panel">
          <header>
            <div>
              <span>03 / SITES</span>
              <h2>{t("التوزيع حسب المواقع", "Répartition par site")}</h2>
            </div>
          </header>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sites}
                layout="vertical"
                margin={{ left: 16, right: 16 }}
              >
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={90}
                  tick={{ fill: "var(--muted)", fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--panel-raised)",
                    border: "1px solid var(--border)",
                    color: "var(--text)",
                  }}
                />
                <Bar dataKey="value" fill="#34d399" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="report-panel report-wide">
          <header>
            <div>
              <span>04 / EVENT BUS</span>
              <h2>{t("نشاط الوحدات", "Activité par module")}</h2>
            </div>
          </header>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={eventData}
                margin={{ top: 12, right: 12, bottom: 0, left: -16 }}
              >
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--panel-raised)",
                    border: "1px solid var(--border)",
                    color: "var(--text)",
                  }}
                />
                <Bar dataKey="value" fill="#60a5fa" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
