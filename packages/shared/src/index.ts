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

export type Meal = z.infer<typeof Meal>;
