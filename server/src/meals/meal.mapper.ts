import { Meal } from "./meal.entity.js";
import { type MealServer, Meal as MealContract } from "shared";

export function toMealContract(entity: Meal): MealContract {
  return {
    id: entity.id,
    updatedAt: entity.updatedAt.toISOString(),
    photoHash: entity.photoHash,
    dateIso: entity.dateIso.toISOString(),
    trigger: entity.trigger,
    mood: entity.mood,
    note: entity.note === null ? undefined : entity.note,
  };
}

export function toMealServer(entity: Meal): MealServer {
  return {
    ...toMealContract(entity),
    deletedAt:
      entity.deletedAt === null ? undefined : entity.deletedAt.toISOString(),
  };
}

export function toMealServerMany(entities: Meal[]): MealServer[] {
  return entities.map((entity) => toMealServer(entity));
}

export function toMealEntity(contract: MealContract, userId: number): Meal {
  return {
    id: contract.id,
    updatedAt: new Date(contract.updatedAt),
    photoHash: contract.photoHash,
    dateIso: new Date(contract.dateIso),
    trigger: contract.trigger,
    mood: contract.mood,
    note: contract.note === undefined ? null : contract.note,
    userId,
    deletedAt: null,
  };
}
