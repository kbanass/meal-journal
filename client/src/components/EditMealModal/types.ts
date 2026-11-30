import type { Meal } from "shared";

export type MealEditorProps =
  | (Pick<Meal, "dateIso"> & { imageFile: File })
  | (Meal & { imageBlob: Blob })
  | undefined;
