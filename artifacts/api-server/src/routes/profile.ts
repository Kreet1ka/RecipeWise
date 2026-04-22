import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { clerkClient, getAuth } from "@clerk/express";
import { db, profileTable } from "@workspace/db";
import { UpdateProfileBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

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

async function getOrCreate(userId: string, req: Parameters<typeof getAuth>[0]) {
  const [existing] = await db
    .select()
    .from(profileTable)
    .where(eq(profileTable.id, userId));
  if (existing) return existing;

  let displayName = "Шеф";
  let email: string | null = null;
  try {
    const user = await clerkClient.users.getUser(userId);
    const first = user.firstName?.trim();
    const last = user.lastName?.trim();
    const full = [first, last].filter(Boolean).join(" ");
    displayName = full || user.username || user.emailAddresses[0]?.emailAddress?.split("@")[0] || "Шеф";
    email = user.emailAddresses[0]?.emailAddress ?? null;
  } catch (err) {
    req.log?.warn({ err }, "Failed to load Clerk user");
  }

  const [created] = await db
    .insert(profileTable)
    .values({ id: userId, displayName, email })
    .returning();
  return created;
}

router.get("/profile", requireAuth, async (req, res): Promise<void> => {
  const row = await getOrCreate(req.userId!, req);
  res.json(serialize(row));
});

router.put("/profile", requireAuth, async (req, res): Promise<void> => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await getOrCreate(req.userId!, req);

  const [row] = await db
    .update(profileTable)
    .set(parsed.data)
    .where(eq(profileTable.id, req.userId!))
    .returning();

  res.json(serialize(row));
});

export default router;
