import { Dexie, type EntityTable } from "dexie";
import type { Meal } from "shared";

export const db = new Dexie("mealsDataStore") as Dexie & {
  meals: EntityTable<Meal, "id">;
};

db.version(1).stores({
  meals: "id, dateIso",
});

db.version(2)
  .stores({})
  .upgrade((tx) =>
    tx
      .table("meals")
      .toCollection()
      .modify((meal) => {
        meal.updatedAt = meal.dateIso;
        delete meal.isMetaSynced;
        delete meal.isPhotoSynced;
      }),
  );

export default db;
