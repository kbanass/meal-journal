import { z } from "zod";

export const mood = ["bad", "ok", "super"] as const;
export const trigger = [
  "hunger",
  "routine",
  "stress",
  "craving",
  "boredom",
  "social",
] as const;

export const Meal = z.object({
  id: z.uuidv7(),
  updatedAt: z.iso.datetime({ precision: 3 }),
  photoHash: z.hash("sha256"),
  dateIso: z.iso.datetime({ precision: 3 }),
  trigger: z.enum(trigger),
  mood: z.enum(mood),
  note: z.string().max(48).optional(),
});

export const MealServer = Meal.extend({
  deletedAt: z.iso.datetime({ precision: 3 }).optional(),
});

export const DeleteMealSchema = Meal.pick({ updatedAt: true });

export type Meal = z.infer<typeof Meal>;
export type MealServer = z.infer<typeof MealServer>;
export type DeleteMealSchema = z.infer<typeof DeleteMealSchema>;
