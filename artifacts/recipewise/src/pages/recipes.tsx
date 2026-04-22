import { useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui/button";
import { useListHistory, useDeleteHistory } from "@workspace/api-client-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Timer, ChefHat, Trash2, RotateCcw, Search, Sparkles } from "lucide-react";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import { getListHistoryQueryKey, getGetStatsSummaryQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";

export default function Recipes() {
  const [filter, setFilter] = useState("");
  const queryClient = useQueryClient();
  
  const { data: history = [], isLoading } = useListHistory();
  
  const deleteHistory = useDeleteHistory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
      }
    }
  });

  const filteredHistory = history.filter(entry => 
    entry.recipeName.toLowerCase().includes(filter.toLowerCase()) || 
    entry.category.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <MainLayout>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Мои рецепты</h1>
          <p className="text-muted-foreground">История ваших кулинарных побед.</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Поиск по названию или категории..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-9 rounded-xl bg-card border-border h-10"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-card rounded-3xl border shadow-sm overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-secondary w-full" />
              <div className="p-5 space-y-3">
                <div className="h-5 bg-secondary rounded-md w-3/4" />
                <div className="h-4 bg-secondary rounded-md w-1/2" />
                <div className="pt-4 flex justify-between">
                  <div className="h-8 bg-secondary rounded-xl w-24" />
                  <div className="h-8 bg-secondary rounded-xl w-8" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredHistory.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHistory.map((entry, i) => (
            <div 
              key={entry.id} 
              className="bg-card rounded-3xl border shadow-sm overflow-hidden group hover:shadow-md transition-all duration-300 animate-in fade-in zoom-in-95"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <AspectRatio ratio={4/3} className="bg-secondary relative overflow-hidden">
                {/* Fallback gradient illustration since we can't guarantee images for every random recipe */}
                <div className={`absolute inset-0 bg-gradient-to-br from-primary/30 to-accent opacity-80`} />
                <div className="absolute inset-0 flex items-center justify-center">
                   <ChefHat className="w-16 h-16 text-primary/40" />
                </div>
                
                <div className="absolute top-3 left-3 bg-background/80 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-medium border shadow-sm">
                  {entry.category}
                </div>
              </AspectRatio>
              
              <div className="p-5">
                <h3 className="font-bold font-serif text-lg mb-1 text-foreground line-clamp-1" title={entry.recipeName}>
                  {entry.recipeName}
                </h3>
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                  <span className="flex items-center gap-1.5"><Timer className="w-3.5 h-3.5" /> {entry.cookingTimeMinutes} мин</span>
                  <span>{format(new Date(entry.completedAt), 'd MMM yyyy', { locale: ru })}</span>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <Link href="/cook">
                    <Button variant="secondary" size="sm" className="rounded-xl gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" /> Снова
                    </Button>
                  </Link>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
                    onClick={() => deleteHistory.mutate({ id: entry.id })}
                    disabled={deleteHistory.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="min-h-[400px] flex flex-col items-center justify-center text-center p-8 bg-card rounded-3xl border border-dashed">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-6">
            <Sparkles className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Ещё ничего не приготовлено</h2>
          <p className="text-muted-foreground max-w-md mb-8 text-lg">
            Ваша кулинарная книга пока пуста. Давайте найдем ваш первый идеальный рецепт!
          </p>
          <Link href="/cook">
            <Button size="lg" className="rounded-full h-14 px-8 shadow-lg shadow-primary/20">
              Подобрать рецепт
            </Button>
          </Link>
        </div>
      )}
    </MainLayout>
  );
}
