import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, historyTable } from "@workspace/db";
import {
  CreateHistoryBody,
  ListHistoryQueryParams,
  RateHistoryBody,
  RateHistoryParams,
  DeleteHistoryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

function serialize(row: typeof historyTable.$inferSelect) {
  return {
    id: row.id,
    recipeName: row.recipeName,
    category: row.category,
    ingredientsUsed: row.ingredientsUsed,
    cookingTimeMinutes: row.cookingTimeMinutes,
    rating: row.rating,
    completedAt: row.completedAt.toISOString(),
  };
}

router.get("/history", requireAuth, async (req, res): Promise<void> => {
  const params = ListHistoryQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conditions = [eq(historyTable.userId, req.userId!)];
  if (params.data.category) {
    conditions.push(eq(historyTable.category, params.data.category));
  }

  const rows = await db
    .select()
    .from(historyTable)
    .where(and(...conditions))
    .orderBy(desc(historyTable.completedAt));

  res.json(rows.map(serialize));
});

router.post("/history", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateHistoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [row] = await db
    .insert(historyTable)
    .values({ userId: req.userId!, ...parsed.data })
    .returning();

  res.status(201).json(serialize(row));
});

router.delete("/history/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteHistoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db
    .delete(historyTable)
    .where(
      and(
        eq(historyTable.id, params.data.id),
        eq(historyTable.userId, req.userId!),
      ),
    );

  res.sendStatus(204);
});

router.post("/history/:id/rate", requireAuth, async (req, res): Promise<void> => {
  const params = RateHistoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = RateHistoryBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [row] = await db
    .update(historyTable)
    .set({ rating: body.data.rating })
    .where(
      and(
        eq(historyTable.id, params.data.id),
        eq(historyTable.userId, req.userId!),
      ),
    )
    .returning();

  if (!row) {
    res.status(404).json({ error: "История не найдена" });
    return;
  }

  res.json(serialize(row));
});

export default router;
