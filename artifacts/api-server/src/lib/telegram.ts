import { Bot } from "grammy";
import { eq } from "drizzle-orm";
import { db, profileTable, historyTable } from "@workspace/db";
import { openai } from "./ai";
import { logger } from "./logger";

const USER_ID = "default-user";

let botInstance: Bot | null = null;
let botUsername: string | null = null;

const SYSTEM_PROMPT = `Ты — шеф-повар приложения RecipeWise. Пользователь присылает список продуктов (через запятую или построчно). Предложи 3 рецепта на русском. Верни строго JSON без markdown:
{
  "recipes": [
    {
      "name": "Название",
      "description": "Краткое описание",
      "category": "Завтрак|Обед|Ужин|Закуска|Десерт|Суп|Салат|Гарнир",
      "cookingTimeMinutes": 30,
      "difficulty": "easy|medium|hard",
      "ingredients": ["..."],
      "steps": ["...", "..."]
    }
  ]
}
Шагов 4-8, кратко.`;

function formatRecipe(r: {
  name: string;
  description: string;
  category: string;
  cookingTimeMinutes: number;
  difficulty: string;
  ingredients: string[];
  steps: string[];
}): string {
  const diffMap: Record<string, string> = {
    easy: "Легко",
    medium: "Средне",
    hard: "Сложно",
  };
  return [
    `🍳 *${r.name}*`,
    `_${r.description}_`,
    ``,
    `Категория: ${r.category} • ${r.cookingTimeMinutes} мин • ${diffMap[r.difficulty] ?? r.difficulty}`,
    ``,
    `*Ингредиенты:*`,
    r.ingredients.map((i) => `• ${i}`).join("\n"),
    ``,
    `*Шаги:*`,
    r.steps.map((s, i) => `${i + 1}. ${s}`).join("\n"),
  ].join("\n");
}

async function ensureProfile() {
  const [existing] = await db
    .select()
    .from(profileTable)
    .where(eq(profileTable.id, USER_ID));
  if (existing) return existing;
  const [created] = await db
    .insert(profileTable)
    .values({ id: USER_ID, displayName: "Шеф" })
    .returning();
  return created;
}

export function getBotUsername(): string | null {
  return botUsername;
}

export function getBotDeepLink(): string | null {
  return botUsername ? `https://t.me/${botUsername}` : null;
}

export async function startTelegramBot(): Promise<void> {
  const token = process.env["TELEGRAM_BOT_TOKEN"];
  if (!token) {
    logger.warn("TELEGRAM_BOT_TOKEN not set, skipping bot startup");
    return;
  }

  const bot = new Bot(token);

  bot.command("start", async (ctx) => {
    const chatId = String(ctx.chat.id);
    await ensureProfile();
    await db
      .update(profileTable)
      .set({ telegramId: chatId })
      .where(eq(profileTable.id, USER_ID));

    await ctx.reply(
      [
        `Привет! Я кулинарный AI-ассистент RecipeWise.`,
        ``,
        `Просто пришли мне список продуктов — например:`,
        `«курица, рис, лук, морковь»`,
        ``,
        `И я предложу 3 рецепта, которые можно из них приготовить.`,
        ``,
        `Команды:`,
        `/start — начать заново`,
        `/history — последние приготовления`,
      ].join("\n"),
    );
  });

  bot.command("history", async (ctx) => {
    const rows = await db
      .select()
      .from(historyTable)
      .where(eq(historyTable.userId, USER_ID))
      .limit(5);

    if (rows.length === 0) {
      await ctx.reply("Пока ничего не приготовлено. Откройте приложение и начните!");
      return;
    }

    const text = rows
      .map(
        (r, i) =>
          `${i + 1}. ${r.recipeName} (${r.category}, ${r.cookingTimeMinutes} мин)`,
      )
      .join("\n");

    await ctx.reply(`Последние приготовления:\n\n${text}`);
  });

  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text.trim();
    if (text.startsWith("/")) return;

    const ingredients = text
      .split(/[,\n;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (ingredients.length === 0) {
      await ctx.reply("Пришлите список продуктов через запятую.");
      return;
    }

    const thinking = await ctx.reply("Думаю над рецептами...");

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5-mini",
        max_completion_tokens: 4000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Продукты: ${ingredients.join(", ")}` },
        ],
      });

      const raw = completion.choices[0]?.message?.content;
      if (!raw) throw new Error("Empty AI response");

      const parsed = JSON.parse(raw) as {
        recipes: Array<Parameters<typeof formatRecipe>[0]>;
      };

      const recipes = parsed.recipes ?? [];
      if (recipes.length === 0) {
        await ctx.reply("Не получилось придумать рецепты. Попробуйте другие продукты.");
        return;
      }

      await ctx.api.deleteMessage(ctx.chat.id, thinking.message_id).catch(() => {});

      for (const r of recipes) {
        await ctx.reply(formatRecipe(r), { parse_mode: "Markdown" });
      }
    } catch (err) {
      logger.error({ err }, "Telegram bot AI error");
      await ctx.reply("Что-то пошло не так. Попробуйте ещё раз чуть позже.");
    }
  });

  bot.catch((err) => {
    logger.error({ err: err.error }, "Telegram bot error");
  });

  try {
    const me = await bot.api.getMe();
    botUsername = me.username;
    botInstance = bot;

    bot
      .start({ drop_pending_updates: true })
      .catch((err) => logger.error({ err }, "Bot polling crashed"));

    logger.info({ username: botUsername }, "Telegram bot started");
  } catch (err) {
    logger.error({ err }, "Failed to start Telegram bot");
  }
}

export function getBotInstance(): Bot | null {
  return botInstance;
}
