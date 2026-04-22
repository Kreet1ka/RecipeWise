import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Mic, Search, X, Loader2, Sparkles, Timer, ChefHat, Play, CheckCircle2, RotateCcw, ArrowLeft, ArrowRight } from "lucide-react";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useGenerateRecipes, useCreateHistory } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQueryClient } from "@tanstack/react-query";
import { getListHistoryQueryKey, getGetStatsSummaryQueryKey } from "@workspace/api-client-react";

const DIETS = [
  { id: "gluten-free", label: "Без глютена" },
  { id: "vegan", label: "Веган" },
  { id: "vegetarian", label: "Вегетарианское" },
  { id: "nut-free", label: "Без орехов" },
  { id: "dairy-free", label: "Без лактозы" },
  { id: "low-calorie", label: "Низкокалорийное" },
];

export default function Cook() {
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [selectedDiets, setSelectedDiets] = useState<string[]>([]);
  const { toast } = useToast();
  
  const queryClient = useQueryClient();

  const { isListening, startListening, stopListening, transcript, isSupported } = useSpeechRecognition({
    onResult: (text) => {
      // Very simple parser: split by commas or "и"
      const items = text.split(/,| и /).map(i => i.trim().toLowerCase()).filter(Boolean);
      if (items.length > 0) {
        setIngredients(prev => {
          const combined = new Set([...prev, ...items]);
          return Array.from(combined);
        });
      }
    },
    onError: (err) => {
      toast({
        title: "Ошибка микрофона",
        description: err,
        variant: "destructive"
      });
    }
  });

  const addIngredient = () => {
    if (!inputValue.trim()) return;
    const items = inputValue.split(',').map(i => i.trim().toLowerCase()).filter(Boolean);
    setIngredients(prev => {
      const combined = new Set([...prev, ...items]);
      return Array.from(combined);
    });
    setInputValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addIngredient();
    }
  };

  const removeIngredient = (ing: string) => {
    setIngredients(prev => prev.filter(i => i !== ing));
  };

  const generateRecipes = useGenerateRecipes({
    mutation: {
      onError: (err: any) => {
        toast({
          title: "Ошибка генерации",
          description: err?.message || "Не удалось придумать рецепты. Попробуйте еще раз.",
          variant: "destructive"
        });
      }
    }
  });

  const handleGenerate = () => {
    if (ingredients.length === 0) {
      toast({
        title: "Пустой холодильник?",
        description: "Добавьте хотя бы один ингредиент, чтобы мы могли предложить рецепты."
      });
      return;
    }
    generateRecipes.mutate({
      data: {
        ingredients,
        diet: selectedDiets.length > 0 ? selectedDiets : undefined
      }
    });
  };

  const recipes = generateRecipes.data?.recipes || [];

  // Cooking Mode State
  const [selectedRecipe, setSelectedRecipe] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState(0);

  const createHistory = useCreateHistory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
        toast({
          title: "Отлично!",
          description: "Блюдо сохранено в вашей истории."
        });
        setSelectedRecipe(null);
        setCurrentStep(0);
      }
    }
  });

  const handleFinishCooking = () => {
    if (!selectedRecipe) return;
    createHistory.mutate({
      data: {
        recipeName: selectedRecipe.name,
        category: selectedRecipe.category,
        ingredientsUsed: selectedRecipe.ingredients,
        cookingTimeMinutes: selectedRecipe.cookingTimeMinutes
      }
    });
  };

  if (selectedRecipe) {
    const isFirstStep = currentStep === 0;
    const isLastStep = currentStep === selectedRecipe.steps.length - 1;

    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto animate-in fade-in zoom-in-95 duration-300">
          <Button 
            variant="ghost" 
            onClick={() => {
              setSelectedRecipe(null);
              setCurrentStep(0);
            }}
            className="mb-6 gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Назад к рецептам
          </Button>

          <div className="bg-card rounded-3xl p-6 md:p-10 shadow-sm border border-border">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
              <div>
                <h1 className="text-3xl font-bold mb-2 font-serif text-primary">{selectedRecipe.name}</h1>
                <div className="flex items-center gap-4 text-muted-foreground text-sm">
                  <span className="flex items-center gap-1"><Timer className="w-4 h-4" /> {selectedRecipe.cookingTimeMinutes} мин</span>
                  <span className="flex items-center gap-1"><ChefHat className="w-4 h-4" /> {
                    selectedRecipe.difficulty === 'easy' ? 'Легко' : 
                    selectedRecipe.difficulty === 'medium' ? 'Средне' : 'Сложно'
                  }</span>
                </div>
              </div>
              
              <div className="bg-secondary/50 rounded-2xl p-4 md:w-64 text-sm">
                <h3 className="font-semibold mb-2 text-secondary-foreground">Ингредиенты:</h3>
                <ul className="space-y-1">
                  {selectedRecipe.ingredients.map((ing: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-muted-foreground">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-1.5 flex-shrink-0" />
                      <span>{ing}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="relative">
              {/* Step Progress indicator */}
              <div className="flex justify-between mb-8 relative">
                <div className="absolute top-1/2 left-0 right-0 h-1 bg-secondary -translate-y-1/2 rounded-full overflow-hidden">
                   <div 
                     className="h-full bg-primary transition-all duration-500 ease-out" 
                     style={{ width: `${(currentStep / (selectedRecipe.steps.length - 1)) * 100}%`}} 
                   />
                </div>
                {selectedRecipe.steps.map((_: any, i: number) => (
                  <div 
                    key={i} 
                    className={`w-8 h-8 rounded-full flex items-center justify-center relative z-10 font-medium text-sm transition-colors duration-300
                      ${i < currentStep ? 'bg-primary text-primary-foreground' : 
                        i === currentStep ? 'bg-background border-2 border-primary text-primary shadow-lg shadow-primary/20' : 
                        'bg-secondary text-muted-foreground border-2 border-secondary'}`}
                  >
                    {i < currentStep ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                  </div>
                ))}
              </div>

              {/* Current Step Content */}
              <div className="min-h-[200px] flex items-center justify-center py-8">
                <p className="text-2xl md:text-3xl text-center font-medium text-foreground leading-relaxed animate-in slide-in-from-right-4 fade-in duration-300" key={currentStep}>
                  {selectedRecipe.steps[currentStep]}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-8 border-t">
                <Button 
                  variant="outline" 
                  size="lg" 
                  onClick={() => setCurrentStep(p => Math.max(0, p - 1))}
                  disabled={isFirstStep}
                  className="w-full sm:w-auto rounded-xl h-14 px-8"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" /> Пред. шаг
                </Button>

                {!isLastStep ? (
                  <Button 
                    size="lg" 
                    onClick={() => setCurrentStep(p => Math.min(selectedRecipe.steps.length - 1, p + 1))}
                    className="w-full sm:w-auto rounded-xl h-14 px-8 shadow-lg shadow-primary/20"
                  >
                    Следующий шаг <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button 
                    size="lg" 
                    onClick={handleFinishCooking}
                    disabled={createHistory.isPending}
                    className="w-full sm:w-auto rounded-xl h-14 px-8 bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-600/20"
                  >
                    {createHistory.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <CheckCircle2 className="w-5 h-5 mr-2" />}
                    Готово, сохранить
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="flex flex-col md:flex-row gap-8 h-full">
        {/* Left Column - Input */}
        <div className="w-full md:w-80 flex-shrink-0 flex flex-col gap-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Что есть в холодильнике?</h1>
            <p className="text-muted-foreground">Назовите ингредиенты или напишите их через запятую.</p>
          </div>

          <div className="flex justify-center">
            {isSupported ? (
              <Button
                variant={isListening ? "default" : "outline"}
                size="icon"
                className={`w-32 h-32 rounded-full border-4 shadow-xl transition-all duration-300 ${
                  isListening 
                    ? "bg-primary border-primary/20 shadow-primary/30 animate-pulse scale-105" 
                    : "border-primary/10 hover:border-primary/30 hover:scale-105 bg-card"
                }`}
                onClick={isListening ? stopListening : startListening}
              >
                <Mic className={`w-12 h-12 ${isListening ? "text-primary-foreground" : "text-primary"}`} />
              </Button>
            ) : (
              <div className="p-4 bg-secondary/50 rounded-xl text-center text-sm text-muted-foreground w-full">
                Голосовой ввод не поддерживается в этом браузере.
              </div>
            )}
          </div>
          {transcript && (
             <div className="text-center italic text-muted-foreground text-sm min-h-[20px]">
               "{transcript}"
             </div>
          )}

          <div className="space-y-4 bg-card p-5 rounded-3xl border shadow-sm">
            <div className="flex gap-2">
              <Input
                placeholder="Например: курица, рис, соль"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                className="rounded-xl bg-background border-border h-12"
              />
              <Button onClick={addIngredient} size="icon" className="h-12 w-12 rounded-xl shrink-0">
                <Search className="w-5 h-5" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 min-h-[40px]">
              {ingredients.map(ing => (
                <div key={ing} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium group transition-colors hover:bg-primary/20">
                  {ing}
                  <button onClick={() => removeIngredient(ing)} className="opacity-60 hover:opacity-100 focus:outline-none">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {ingredients.length === 0 && (
                <span className="text-sm text-muted-foreground py-1.5">Пока пусто...</span>
              )}
            </div>
          </div>

          <div className="bg-card p-5 rounded-3xl border shadow-sm space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Диета</h3>
            <div className="space-y-3">
              {DIETS.map(diet => (
                <div key={diet.id} className="flex items-center space-x-3">
                  <Checkbox 
                    id={diet.id} 
                    className="rounded-md"
                    checked={selectedDiets.includes(diet.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedDiets(prev => [...prev, diet.id]);
                      } else {
                        setSelectedDiets(prev => prev.filter(d => d !== diet.id));
                      }
                    }}
                  />
                  <label 
                    htmlFor={diet.id} 
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {diet.label}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <Button 
            size="lg" 
            className="w-full rounded-2xl h-14 text-lg shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform"
            onClick={handleGenerate}
            disabled={generateRecipes.isPending || ingredients.length === 0}
          >
            {generateRecipes.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
            ) : (
              <Sparkles className="w-5 h-5 mr-2" />
            )}
            Найти рецепты
          </Button>
        </div>

        {/* Right Column - Results */}
        <div className="flex-1 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Рецепты для вас</h2>
            {recipes.length > 0 && (
              <span className="text-sm font-medium text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                Найдено: {recipes.length}
              </span>
            )}
          </div>

          <ScrollArea className="flex-1 pr-4 -mr-4">
            {generateRecipes.isPending ? (
              <div className="grid gap-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="bg-card rounded-3xl p-6 border shadow-sm animate-pulse flex gap-6">
                    <div className="flex-1 space-y-4">
                      <div className="h-6 bg-secondary rounded-md w-1/3" />
                      <div className="h-4 bg-secondary rounded-md w-2/3" />
                      <div className="h-4 bg-secondary rounded-md w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recipes.length > 0 ? (
              <div className="grid gap-6">
                {recipes.map((recipe: any, i: number) => (
                  <div 
                    key={recipe.id} 
                    className="bg-card rounded-3xl p-6 border shadow-sm hover:shadow-md transition-all duration-300 group animate-in slide-in-from-bottom-8 fade-in fill-mode-both"
                    style={{ animationDelay: `${i * 150}ms` }}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                      <div>
                        <h3 className="text-xl font-bold font-serif text-primary mb-1">{recipe.name}</h3>
                        <p className="text-muted-foreground text-sm">{recipe.description}</p>
                      </div>
                      <Button 
                        onClick={() => setSelectedRecipe(recipe)}
                        className="rounded-full sm:opacity-0 sm:group-hover:opacity-100 transition-opacity whitespace-nowrap"
                      >
                        <Play className="w-4 h-4 mr-2" /> Выбрать
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-sm mb-4">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Timer className="w-4 h-4" /> {recipe.cookingTimeMinutes} мин
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <ChefHat className="w-4 h-4" /> 
                        {recipe.difficulty === 'easy' ? 'Легко' : recipe.difficulty === 'medium' ? 'Средне' : 'Сложно'}
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="font-medium text-foreground">{recipe.category}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {recipe.ingredients.slice(0, 5).map((ing: string, j: number) => (
                        <span key={j} className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded-md">
                          {ing}
                        </span>
                      ))}
                      {recipe.ingredients.length > 5 && (
                        <span className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded-md">
                          +{recipe.ingredients.length - 5}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-[400px] flex flex-col items-center justify-center text-center p-8 bg-card/50 rounded-3xl border border-dashed">
                <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center text-muted-foreground mb-4">
                  <ChefHat className="w-8 h-8 opacity-50" />
                </div>
                <h3 className="text-xl font-bold mb-2">Здесь пока пусто</h3>
                <p className="text-muted-foreground max-w-sm">
                  Добавьте ингредиенты и нажмите "Найти рецепты", чтобы AI-шеф предложил вам идеи для ужина.
                </p>
              </div>
            )}
          </ScrollArea>
        </div>
      </div>
    </MainLayout>
  );
}
