import { pgTable, text, timestamp, integer, uuid } from "drizzle-orm/pg-core";

export const historyTable = pgTable("history", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().default("default-user"),
  recipeName: text("recipe_name").notNull(),
  category: text("category").notNull(),
  ingredientsUsed: text("ingredients_used").array().notNull(),
  cookingTimeMinutes: integer("cooking_time_minutes").notNull(),
  rating: integer("rating"),
  completedAt: timestamp("completed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type HistoryRow = typeof historyTable.$inferSelect;
