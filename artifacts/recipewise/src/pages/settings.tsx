import { MainLayout } from "@/components/layout/main-layout";
import { useGetProfile, useUpdateProfile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Loader2, Save, Send } from "lucide-react";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetProfileQueryKey } from "@workspace/api-client-react";

const DIETS = [
  { id: "gluten-free", label: "Без глютена" },
  { id: "vegan", label: "Веган" },
  { id: "vegetarian", label: "Вегетарианское" },
  { id: "nut-free", label: "Без орехов" },
  { id: "dairy-free", label: "Без лактозы" },
  { id: "low-calorie", label: "Низкокалорийное" },
];

export default function Settings() {
  const { data: profile, isLoading } = useGetProfile();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [displayName, setDisplayName] = useState("");
  const [telegramId, setTelegramId] = useState("");

  const { data: telegramInfo, refetch: refetchTelegram } = useQuery<{
    enabled: boolean;
    username: string | null;
    deepLink: string | null;
    linked: boolean;
  }>({
    queryKey: ["telegram-info"],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/telegram/info`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch telegram info");
      return res.json();
    },
    refetchInterval: 5000,
  });

  const handleUnlink = async () => {
    await fetch(`${import.meta.env.BASE_URL}api/telegram/unlink`, {
      method: "POST",
      credentials: "include",
    });
    await refetchTelegram();
    queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
  };
  const [dietPreferences, setDietPreferences] = useState<string[]>([]);
  const [isDark, setIsDark] = useState(false);

  // Sync to local state when profile loads
  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || "");
      setTelegramId(profile.telegramId || "");
      setDietPreferences(profile.dietPreferences || []);
      setIsDark(profile.theme === "dark");
      
      // Apply theme to document immediately
      if (profile.theme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }
  }, [profile]);

  const handleSave = () => {
    const theme = isDark ? "dark" : "light";
    
    updateProfile.mutate({
      data: {
        displayName,
        telegramId: telegramId || null,
        dietPreferences,
        theme
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Сохранено",
          description: "Ваши настройки успешно обновлены."
        });
        queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
        
        // Apply theme
        if (theme === "dark") {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
        localStorage.setItem("theme", theme);
      }
    });
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-[50vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Настройки</h1>
          <p className="text-muted-foreground">Управляйте своим профилем и предпочтениями.</p>
        </div>

        <div className="space-y-8">
          {/* Profile Section */}
          <section className="bg-card p-6 md:p-8 rounded-3xl border shadow-sm">
            <h2 className="text-xl font-bold mb-6">Профиль</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Имя</Label>
                <Input 
                  id="name" 
                  value={displayName} 
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="rounded-xl h-12 bg-background"
                />
              </div>
            </div>
          </section>

          {/* Preferences Section */}
          <section className="bg-card p-6 md:p-8 rounded-3xl border shadow-sm">
            <h2 className="text-xl font-bold mb-6">Предпочтения</h2>
            
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Темная тема</Label>
                  <p className="text-sm text-muted-foreground">Приглушенные цвета для уютной готовки вечером.</p>
                </div>
                <Switch 
                  checked={isDark} 
                  onCheckedChange={setIsDark}
                />
              </div>

              <div className="pt-4 border-t">
                <Label className="text-base mb-4 block">Диетические ограничения</Label>
                <div className="grid sm:grid-cols-2 gap-4">
                  {DIETS.map(diet => (
                    <div key={diet.id} className="flex items-center space-x-3 bg-background p-3 rounded-xl border">
                      <Checkbox 
                        id={`settings-diet-${diet.id}`} 
                        checked={dietPreferences.includes(diet.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setDietPreferences(prev => [...prev, diet.id]);
                          } else {
                            setDietPreferences(prev => prev.filter(d => d !== diet.id));
                          }
                        }}
                      />
                      <label 
                        htmlFor={`settings-diet-${diet.id}`} 
                        className="text-sm font-medium leading-none cursor-pointer flex-1"
                      >
                        {diet.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Integrations */}
          <section className="bg-card p-6 md:p-8 rounded-3xl border shadow-sm">
            <h2 className="text-xl font-bold mb-6">Telegram-бот</h2>

            {!telegramInfo?.enabled ? (
              <p className="text-sm text-muted-foreground">
                Бот пока не подключён. Администратору нужно задать TELEGRAM_BOT_TOKEN.
              </p>
            ) : telegramInfo.linked ? (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Telegram-бот привязан к вашему аккаунту. Пришлите боту список продуктов, и он ответит рецептами.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                  <div className="flex-1 px-4 py-3 rounded-xl bg-background border font-mono text-sm break-all">
                    @{telegramInfo.username}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleUnlink}
                    className="h-12 px-6 rounded-xl shrink-0"
                  >
                    Отвязать
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Нажмите кнопку ниже — откроется бот с уникальной ссылкой для привязки.
                  После /start в Telegram бот будет знать, что это ваш аккаунт.
                </p>
                {telegramInfo.deepLink ? (
                  <a
                    href={telegramInfo.deepLink}
                    target="_blank"
                    rel="noreferrer"
                    className="block"
                  >
                    <Button
                      type="button"
                      className="h-12 px-6 rounded-xl gap-2 w-full sm:w-auto"
                    >
                      <Send className="w-4 h-4" /> Привязать @{telegramInfo.username}
                    </Button>
                  </a>
                ) : null}
              </div>
            )}
          </section>

          <div className="flex justify-end pt-4">
            <Button 
              size="lg" 
              onClick={handleSave}
              disabled={updateProfile.isPending}
              className="rounded-xl px-8 h-14 shadow-lg shadow-primary/20 hover:scale-105 transition-transform"
            >
              {updateProfile.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-2" />}
              Сохранить изменения
            </Button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
