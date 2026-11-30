import type { EntityTable } from "dexie";
import type { MealRepository } from "./ports";
import type { Meal } from "shared";

export class DexieMealRepository implements MealRepository {
  private mealsTable: EntityTable<Meal, "id">;

  constructor(mealsTable: EntityTable<Meal, "id">) {
    this.mealsTable = mealsTable;
  }

  async save(meal: Meal) {
    await this.mealsTable.add(meal);
  }
  async update(meal: Meal) {
    await this.mealsTable.put(meal);
  }
  async findByDateRange(start: string, end: string) {
    return await this.mealsTable.where("dateIso").between(start, end).toArray();
  }
  async delete(id: string) {
    await this.mealsTable.delete(id);
  }
}
