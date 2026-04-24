import { MainLayout } from "@/components/layout/main-layout";
import { useQuery } from "@tanstack/react-query";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  Area,
  AreaChart,
} from "recharts";
import {
  Users,
  ChefHat,
  Activity,
  Star,
  Timer,
  TrendingUp,
  AlertTriangle,
  Loader2,
  Send,
  Repeat,
  Flame,
  Clock,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";

const PRIMARY = "hsl(24 95% 53%)";
const PRIMARY_SOFT = "hsl(24 95% 53% / 0.15)";
const SECONDARY = "hsl(45 93% 47%)";
const ACCENT = "hsl(15 80% 55%)";
const SUCCESS = "hsl(142 71% 45%)";
const INFO = "hsl(200 90% 40%)";
const PALETTE = [PRIMARY, SECONDARY, ACCENT, SUCCESS, INFO, "hsl(280 70% 55%)", "hsl(340 75% 55%)", "hsl(180 60% 45%)"];

interface Dashboard {
  generatedAt: string;
  overview: {
    totalUsers: number;
    newUsers7: number;
    newUsers30: number;
    activeUsers: number;
    activationRate: number;
    telegramLinked: number;
    telegramLinkedShare: number;
    usersWithDiet: number;
    totalCooks: number;
    cooks7: number;
    cooks30: number;
    cooksPerActiveUser: number;
    avgRating: number;
    avgCookTime: number;
    dau: number;
    wau: number;
    mau: number;
    stickiness: number;
  };
  timeline: Array<{ date: string; newUsers: number; cooks: number; activeUsers: number }>;
  topCategories: Array<{ category: string; count: number }>;
  topIngredients: Array<{ ingredient: string; count: number }>;
  cooksPerUserHist: Array<{ bucket: string; users: number }>;
  retention: { cohortSize: number; d1: number; d7: number; d30: number };
  hourHistogram: Array<{ hour: number; count: number }>;
  health: {
    inactiveUsers: number;
    inactiveShare: number;
    ratedShare: number;
    lowRatedShare: number;
    telegramUnlinkedShare: number;
  };
}

function useDashboard() {
  return useQuery<Dashboard>({
    queryKey: ["analytics-dashboard"],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/analytics/dashboard`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to load analytics");
      return res.json();
    },
    refetchInterval: 60_000,
  });
}

interface KpiProps {
  icon: React.ElementType;
  label: string;
  value: string | number;
  delta?: string;
  hint?: string;
  tone?: "default" | "warn" | "good";
}

function Kpi({ icon: Icon, label, value, delta, hint, tone = "default" }: KpiProps) {
  const toneClass =
    tone === "warn"
      ? "text-amber-600 bg-amber-500/10"
      : tone === "good"
        ? "text-emerald-600 bg-emerald-500/10"
        : "text-primary bg-primary/10";
  return (
    <div className="bg-card rounded-3xl p-5 border shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${toneClass}`}>
          <Icon className="w-5 h-5" />
        </div>
        {delta ? (
          <span className="text-xs font-medium px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
            {delta}
          </span>
        ) : null}
      </div>
      <div className="mt-4 text-3xl font-bold tracking-tight tabular-nums">{value}</div>
      <div className="text-sm text-muted-foreground mt-1">{label}</div>
      {hint ? <div className="text-xs text-muted-foreground/80 mt-2">{hint}</div> : null}
    </div>
  );
}

function Section({
  title,
  description,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-card rounded-3xl p-6 border shadow-sm ${className}`}
    >
      <div className="mb-4">
        <h3 className="text-lg font-bold tracking-tight">{title}</h3>
        {description ? (
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function formatDate(d: string) {
  try {
    return format(parseISO(d), "d MMM", { locale: ru });
  } catch {
    return d;
  }
}

export default function Analytics() {
  const { data, isLoading, error } = useDashboard();

  if (isLoading || !data) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-3" />
          Загружаем продуктовую аналитику…
        </div>
      </MainLayout>
    );
  }

  if (error) {
    return (
      <MainLayout>
        <div className="text-destructive">Не удалось загрузить аналитику.</div>
      </MainLayout>
    );
  }

  const { overview, timeline, topCategories, topIngredients, cooksPerUserHist, retention, hourHistogram, health } = data;

  return (
    <MainLayout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium mb-3">
              <Activity className="w-3.5 h-3.5" /> Продуктовая аналитика
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              Дашборд RecipeWise
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              Ключевые показатели аудитории, активности и здоровья продукта.
              Данные обновляются каждую минуту из боевой базы.
            </p>
          </div>
          <div className="text-xs text-muted-foreground">
            Обновлено: {format(parseISO(data.generatedAt), "d MMMM, HH:mm", { locale: ru })}
          </div>
        </header>

        {/* Audience KPIs */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Аудитория
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Kpi
              icon={Users}
              label="Всего пользователей"
              value={overview.totalUsers}
              delta={`+${overview.newUsers7} за 7 дн`}
            />
            <Kpi
              icon={TrendingUp}
              label="Новых за 30 дней"
              value={overview.newUsers30}
              hint="Из них активировались — см. Activation"
            />
            <Kpi
              icon={Activity}
              label="Активных пользователей"
              value={overview.activeUsers}
              delta={`${overview.activationRate}% активация`}
              tone={overview.activationRate >= 50 ? "good" : overview.activationRate >= 25 ? "default" : "warn"}
              hint="Хотя бы один приготовленный рецепт"
            />
            <Kpi
              icon={Send}
              label="Привязали Telegram"
              value={overview.telegramLinked}
              delta={`${overview.telegramLinkedShare}%`}
              tone={overview.telegramLinkedShare >= 30 ? "good" : "default"}
            />
          </div>
        </div>

        {/* Engagement KPIs */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Использование продукта
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Kpi icon={ChefHat} label="Всего готовок" value={overview.totalCooks} delta={`+${overview.cooks7} за 7 дн`} />
            <Kpi
              icon={Repeat}
              label="Готовок на активного"
              value={overview.cooksPerActiveUser}
              hint="Глубина использования"
              tone={overview.cooksPerActiveUser >= 3 ? "good" : "default"}
            />
            <Kpi
              icon={Star}
              label="Средняя оценка"
              value={overview.avgRating || "—"}
              hint={`Оценено ${health.ratedShare}% готовок`}
              tone={overview.avgRating >= 4 ? "good" : overview.avgRating >= 3 ? "default" : "warn"}
            />
            <Kpi
              icon={Timer}
              label="Среднее время"
              value={`${overview.avgCookTime} мин`}
              hint="Длительность одного рецепта"
            />
          </div>
        </div>

        {/* Retention / DAU */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Регулярность
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Kpi icon={Flame} label="DAU" value={overview.dau} hint="Активны сегодня" />
            <Kpi icon={Users} label="WAU" value={overview.wau} hint="За 7 дней" />
            <Kpi icon={Users} label="MAU" value={overview.mau} hint="За 30 дней" />
            <Kpi
              icon={Activity}
              label="Stickiness DAU/MAU"
              value={`${overview.stickiness}%`}
              tone={overview.stickiness >= 20 ? "good" : overview.stickiness >= 10 ? "default" : "warn"}
              hint="Доля MAU, заходящих ежедневно"
            />
          </div>
        </div>

        {/* Timeseries */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Section
            title="Активность за 30 дней"
            description="Готовки, новые пользователи и DAU по дням"
            className="lg:col-span-2"
          >
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={timeline} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="cooksGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PRIMARY} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={PRIMARY} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="usersGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={INFO} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={INFO} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="hsl(40 15% 90%)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid hsl(40 15% 85%)" }}
                  labelFormatter={(d) => format(parseISO(d as string), "d MMMM yyyy", { locale: ru })}
                  formatter={(value: number, name: string) => {
                    const map: Record<string, string> = {
                      cooks: "Готовок",
                      newUsers: "Новых пользователей",
                      activeUsers: "Активных",
                    };
                    return [value, map[name] ?? name];
                  }}
                />
                <Legend
                  formatter={(value) => {
                    const map: Record<string, string> = {
                      cooks: "Готовки",
                      newUsers: "Новые пользователи",
                      activeUsers: "Активные пользователи",
                    };
                    return <span className="text-xs text-muted-foreground">{map[value as string] ?? value}</span>;
                  }}
                />
                <Area type="monotone" dataKey="cooks" stroke={PRIMARY} fill="url(#cooksGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="newUsers" stroke={INFO} fill="url(#usersGrad)" strokeWidth={2} />
                <Line type="monotone" dataKey="activeUsers" stroke={SUCCESS} strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </Section>

          <Section
            title="Удержание новых пользователей"
            description={`Когорта: ${retention.cohortSize} пользователей`}
          >
            <div className="space-y-4">
              {[
                { label: "День 1", value: retention.d1, hint: "Сготовили в первые сутки" },
                { label: "День 7", value: retention.d7, hint: "Вернулись в первую неделю" },
                { label: "День 30", value: retention.d30, hint: "Активны в первый месяц" },
              ].map((r) => (
                <div key={r.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div>
                      <div className="text-sm font-semibold">{r.label}</div>
                      <div className="text-xs text-muted-foreground">{r.hint}</div>
                    </div>
                    <div className="text-2xl font-bold tabular-nums">{r.value}%</div>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${Math.min(100, r.value)}%` }}
                    />
                  </div>
                </div>
              ))}
              {retention.cohortSize === 0 ? (
                <p className="text-xs text-muted-foreground italic">
                  Пока недостаточно данных: нужны пользователи, зарегистрированные более суток назад.
                </p>
              ) : null}
            </div>
          </Section>
        </div>

        {/* Categories + Hour distribution */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Section
            title="Популярные категории"
            description="Что люди готовят чаще всего"
          >
            {topCategories.length === 0 ? (
              <EmptyState message="Пока ни одного блюда" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={topCategories}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={2}
                  >
                    {topCategories.map((_, i) => (
                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: "1px solid hsl(40 15% 85%)" }}
                    formatter={(value: number, name: string) => [value, name]}
                  />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{ fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </Section>

          <Section
            title="Время приготовления (час дня)"
            description="Когда пользователи реально готовят"
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={hourHistogram} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="hsl(40 15% 90%)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 10 }}
                  stroke="hsl(20 10% 50%)"
                  tickFormatter={(h) => `${h}`}
                />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid hsl(40 15% 85%)" }}
                  labelFormatter={(h) => `${h}:00 — ${h}:59`}
                  formatter={(v: number) => [v, "Готовок"]}
                />
                <Bar dataKey="count" fill={PRIMARY} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Section>
        </div>

        {/* Cohort distribution + Top ingredients */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Section
            title="Распределение пользователей по числу готовок"
            description="Сколько пользователей попадает в каждую группу глубины использования"
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={cooksPerUserHist} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="hsl(40 15% 90%)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(20 10% 50%)" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid hsl(40 15% 85%)" }}
                  formatter={(v: number) => [v, "Пользователей"]}
                  labelFormatter={(l) => `Готовок: ${l}`}
                />
                <Bar dataKey="users" fill={INFO} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Section>

          <Section
            title="Топ-10 ингредиентов"
            description="Что чаще всего используют в рецептах"
          >
            {topIngredients.length === 0 ? (
              <EmptyState message="Пока нет данных об ингредиентах" />
            ) : (
              <div className="space-y-2.5">
                {topIngredients.map((ing, i) => {
                  const max = topIngredients[0]?.count ?? 1;
                  const pct = (ing.count / max) * 100;
                  return (
                    <div key={ing.ingredient} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium capitalize">
                          {i + 1}. {ing.ingredient}
                        </span>
                        <span className="text-muted-foreground tabular-nums">{ing.count}</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: PRIMARY }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        </div>

        {/* Health signals */}
        <Section
          title="Здоровье продукта"
          description="Сигналы, требующие внимания продуктовой команды"
        >
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <HealthTile
              label="Неактивные пользователи"
              value={`${health.inactiveShare}%`}
              detail={`${health.inactiveUsers} человек ни разу не приготовили`}
              level={health.inactiveShare >= 50 ? "high" : health.inactiveShare >= 25 ? "mid" : "low"}
            />
            <HealthTile
              label="Готовки без оценки"
              value={`${100 - health.ratedShare}%`}
              detail={`Оценено только ${health.ratedShare}% готовок`}
              level={health.ratedShare < 30 ? "high" : health.ratedShare < 60 ? "mid" : "low"}
            />
            <HealthTile
              label="Низкие оценки (≤2★)"
              value={`${health.lowRatedShare}%`}
              detail="Доля плохих оценок среди оценённых"
              level={health.lowRatedShare >= 25 ? "high" : health.lowRatedShare >= 10 ? "mid" : "low"}
            />
            <HealthTile
              label="Без Telegram-бота"
              value={`${health.telegramUnlinkedShare}%`}
              detail="Канал реактивации не используется"
              level={health.telegramUnlinkedShare >= 70 ? "high" : health.telegramUnlinkedShare >= 40 ? "mid" : "low"}
            />
          </div>
        </Section>
      </div>
    </MainLayout>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

function HealthTile({
  label,
  value,
  detail,
  level,
}: {
  label: string;
  value: string;
  detail: string;
  level: "low" | "mid" | "high";
}) {
  const styles = {
    low: "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400",
    mid: "border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-400",
    high: "border-red-500/30 bg-red-500/5 text-red-700 dark:text-red-400",
  }[level];

  return (
    <div className={`rounded-2xl border p-4 ${styles}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider opacity-80">
          {label}
        </span>
        {level === "high" ? <AlertTriangle className="w-4 h-4" /> : null}
      </div>
      <div className="text-3xl font-bold mt-2 tabular-nums">{value}</div>
      <div className="text-xs mt-1 opacity-80">{detail}</div>
    </div>
  );
}

void Clock;
