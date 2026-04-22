import { Router, type IRouter } from "express";
import {
  GenerateRecipesBody,
  GenerateRecipesResponse,
} from "@workspace/api-zod";
import { openai } from "../lib/ai";
import { randomUUID } from "node:crypto";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

const SYSTEM_PROMPT = `Ты — опытный шеф-повар из приложения RecipeWise. Тебе дают список продуктов из холодильника пользователя, а также (опционально) диетические ограничения. Предложи 3 разнообразных рецепта, которые можно приготовить преимущественно из этих продуктов (можно предполагать наличие соли, перца, масла, воды). Все ответы — только на русском языке.

Верни строго валидный JSON без markdown следующего вида:
{
  "recipes": [
    {
      "name": "Название блюда",
      "description": "Короткое аппетитное описание в 1-2 предложения",
      "category": "Одна из: Завтрак, Обед, Ужин, Закуска, Десерт, Суп, Салат, Гарнир",
      "cookingTimeMinutes": 30,
      "difficulty": "easy" | "medium" | "hard",
      "ingredients": ["продукт 1", "продукт 2", ...],
      "steps": ["Шаг 1...", "Шаг 2...", "Шаг 3...", ...]
    }
  ]
}

Шагов должно быть от 4 до 8, формулируй их кратко и понятно. Учитывай диетические ограничения строго.`;

router.post("/recipes/generate", requireAuth, async (req, res): Promise<void> => {
  const parsed = GenerateRecipesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { ingredients, diet } = parsed.data;

  if (ingredients.length === 0) {
    res.status(400).json({ error: "Укажите хотя бы один продукт" });
    return;
  }

  const userPrompt = `Продукты: ${ingredients.join(", ")}.${
    diet && diet.length > 0
      ? `\nДиетические ограничения: ${diet.join(", ")}.`
      : ""
  }`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 4000,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) {
      res.status(502).json({ error: "Пустой ответ от AI" });
      return;
    }

    const parsedJson = JSON.parse(raw) as {
      recipes: Array<{
        name: string;
        description: string;
        category: string;
        cookingTimeMinutes: number;
        difficulty: "easy" | "medium" | "hard";
        ingredients: string[];
        steps: string[];
      }>;
    };

    const recipes = (parsedJson.recipes ?? []).map((r) => ({
      id: randomUUID(),
      name: r.name,
      description: r.description,
      category: r.category,
      cookingTimeMinutes: r.cookingTimeMinutes,
      difficulty: r.difficulty,
      ingredients: r.ingredients,
      steps: r.steps,
    }));

    res.json(GenerateRecipesResponse.parse({ recipes }));
  } catch (err) {
    req.log.error({ err }, "Failed to generate recipes");
    res.status(502).json({ error: "Не удалось сгенерировать рецепты" });
  }
});

export default router;
