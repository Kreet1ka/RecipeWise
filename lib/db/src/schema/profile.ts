import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const profileTable = pgTable("profile", {
  id: text("id").primaryKey(),
  displayName: text("display_name").notNull().default("Шеф"),
  email: text("email"),
  telegramId: text("telegram_id"),
  telegramLinkCode: text("telegram_link_code"),
  dietPreferences: text("diet_preferences").array().notNull().default([]),
  theme: text("theme").notNull().default("light"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ProfileRow = typeof profileTable.$inferSelect;
