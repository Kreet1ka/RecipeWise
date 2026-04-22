import { Router, type IRouter } from "express";
import { eq, sql, and, gte } from "drizzle-orm";
import { db, historyTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/stats/summary", requireAuth, async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(historyTable)
    .where(eq(historyTable.userId, req.userId!));

  const totalCooked = rows.length;
  const totalTime = rows.reduce((s, r) => s + r.cookingTimeMinutes, 0);
  const averageCookingTimeMinutes =
    totalCooked > 0 ? Math.round(totalTime / totalCooked) : 0;

  const ratings = rows.filter((r) => r.rating !== null);
  const averageRating =
    ratings.length > 0
      ? Math.round(
          (ratings.reduce((s, r) => s + (r.rating ?? 0), 0) / ratings.length) *
            10,
        ) / 10
      : 0;

  const categoryCounts = new Map<string, number>();
  for (const r of rows) {
    categoryCounts.set(r.category, (categoryCounts.get(r.category) ?? 0) + 1);
  }
  let favoriteCategory = "—";
  let max = 0;
  for (const [cat, count] of categoryCounts) {
    if (count > max) {
      max = count;
      favoriteCategory = cat;
    }
  }

  res.json({
    totalCooked,
    favoriteCategory,
    averageCookingTimeMinutes,
    averageRating,
  });
});

router.get("/stats/timeline", requireAuth, async (req, res): Promise<void> => {
  const since = new Date();
  since.setDate(since.getDate() - 29);
  since.setHours(0, 0, 0, 0);

  const rows = await db
    .select({
      date: sql<string>`to_char(${historyTable.completedAt}, 'YYYY-MM-DD')`,
      count: sql<number>`count(*)::int`,
    })
    .from(historyTable)
    .where(
      and(
        eq(historyTable.userId, req.userId!),
        gte(historyTable.completedAt, since),
      ),
    )
    .groupBy(sql`to_char(${historyTable.completedAt}, 'YYYY-MM-DD')`);

  const map = new Map(rows.map((r) => [r.date, r.count]));
  const out: { date: string; count: number }[] = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    out.push({ date: key, count: map.get(key) ?? 0 });
  }

  res.json(out);
});

router.get("/stats/categories", requireAuth, async (req, res): Promise<void> => {
  const rows = await db
    .select({
      category: historyTable.category,
      count: sql<number>`count(*)::int`,
    })
    .from(historyTable)
    .where(eq(historyTable.userId, req.userId!))
    .groupBy(historyTable.category);

  res.json(rows);
});

export default router;
