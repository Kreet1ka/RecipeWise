import { MainLayout } from "@/components/layout/main-layout";
import { 
  useGetStatsSummary, 
  useGetStatsTimeline, 
  useGetStatsCategories,
  useListHistory,
  useRateHistory
} from "@workspace/api-client-react";
import { ChefHat, Timer, Star, Flame, Loader2 } from "lucide-react";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getListHistoryQueryKey, getGetStatsSummaryQueryKey } from "@workspace/api-client-react";

const COLORS = ['hsl(24 95% 53%)', 'hsl(45 93% 47%)', 'hsl(15 80% 55%)', 'hsl(142 71% 45%)', 'hsl(200 90% 40%)'];

export default function Stats() {
  const queryClient = useQueryClient();
  const { data: summary, isLoading: loadingSummary } = useGetStatsSummary();
  const { data: timeline = [], isLoading: loadingTimeline } = useGetStatsTimeline();
  const { data: categories = [], isLoading: loadingCategories } = useGetStatsCategories();
  const { data: history = [], isLoading: loadingHistory } = useListHistory();

  const rateHistory = useRateHistory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
      }
    }
  });

  const handleRate = (id: string, rating: number) => {
    rateHistory.mutate({ id, data: { rating } });
  };

  const isLoading = loadingSummary || loadingTimeline || loadingCategories || loadingHistory;

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-[50vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  const timelineData = timeline.map(pt => ({
    date: format(parseISO(pt.date), 'd MMM', { locale: ru }),
    count: pt.count
  }));

  const pieData = categories.filter(c => c.count > 0);

  return (
    <MainLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Статистика</h1>
        <p className="text-muted-foreground">Ваш кулинарный прогресс.</p>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-3 gap-6 mb-8">
        <div className="bg-card rounded-3xl p-6 border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Всего блюд</p>
            <h3 className="text-2xl font-bold">{summary?.totalCooked || 0}</h3>
          </div>
        </div>
        <div className="bg-card rounded-3xl p-6 border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-accent text-accent-foreground flex items-center justify-center shrink-0">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Любимая категория</p>
            <h3 className="text-xl font-bold line-clamp-1">{summary?.favoriteCategory || "Нет данных"}</h3>
          </div>
        </div>
        <div className="bg-card rounded-3xl p-6 border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
            <Timer className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">В среднем</p>
            <h3 className="text-2xl font-bold">{summary?.averageCookingTimeMinutes ? Math.round(summary.averageCookingTimeMinutes) : 0} мин</h3>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8 mb-8">
        {/* Timeline Chart */}
        <div className="bg-card rounded-3xl p-6 border shadow-sm">
          <h3 className="font-bold mb-6">Активность (30 дней)</h3>
          <div className="h-[300px]">
            {timelineData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: 'var(--shadow-md)' }}
                    cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4' }}
                  />
                  <Line type="monotone" dataKey="count" name="Приготовлено" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">Нет данных за период</div>
            )}
          </div>
        </div>

        {/* Categories Chart */}
        <div className="bg-card rounded-3xl p-6 border shadow-sm">
          <h3 className="font-bold mb-6">Категории</h3>
          <div className="h-[300px]">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="45%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="count"
                    nameKey="category"
                  >
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: 'var(--shadow-md)' }} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
               <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">Нет данных</div>
            )}
          </div>
        </div>
      </div>

      {/* Recent History Table */}
      <div className="bg-card rounded-3xl overflow-hidden border shadow-sm">
        <div className="p-6 border-b border-border">
          <h3 className="font-bold">Последние блюда</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-secondary/50 text-muted-foreground">
              <tr>
                <th className="px-6 py-4 font-medium">Название</th>
                <th className="px-6 py-4 font-medium">Дата</th>
                <th className="px-6 py-4 font-medium">Категория</th>
                <th className="px-6 py-4 font-medium text-right">Оценка</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {history.slice(0, 10).map(entry => (
                <tr key={entry.id} className="hover:bg-secondary/20 transition-colors">
                  <td className="px-6 py-4 font-medium text-foreground">{entry.recipeName}</td>
                  <td className="px-6 py-4 text-muted-foreground">{format(new Date(entry.completedAt), 'dd.MM.yyyy')}</td>
                  <td className="px-6 py-4 text-muted-foreground">{entry.category}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button 
                          key={star}
                          onClick={() => handleRate(entry.id, star)}
                          className={`p-1 transition-colors hover:scale-110 focus:outline-none ${
                            (entry.rating || 0) >= star ? 'text-yellow-400' : 'text-muted-foreground/30 hover:text-yellow-400/50'
                          }`}
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">
                    История пуста
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </MainLayout>
  );
}
