import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, profileTable } from "@workspace/db";
import { UpdateProfileBody } from "@workspace/api-zod";

const router: IRouter = Router();

const USER_ID = "default-user";

function serialize(row: typeof profileTable.$inferSelect) {
  return {
    id: row.id,
    displayName: row.displayName,
    email: row.email,
    telegramId: row.telegramId,
    dietPreferences: row.dietPreferences,
    theme: row.theme as "light" | "dark",
    createdAt: row.createdAt.toISOString(),
  };
}

async function getOrCreate() {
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

router.get("/profile", async (_req, res): Promise<void> => {
  const row = await getOrCreate();
  res.json(serialize(row));
});

router.put("/profile", async (req, res): Promise<void> => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await getOrCreate();

  const [row] = await db
    .update(profileTable)
    .set(parsed.data)
    .where(eq(profileTable.id, USER_ID))
    .returning();

  res.json(serialize(row));
});

export default router;
