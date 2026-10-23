import type { Meal } from "shared";

export interface PhotoStore {
  savePhoto(photoHash: string, blob: Blob): Promise<void>;
  loadPhoto(photoHash: string): Promise<Blob>;
  deletePhoto(photoHash: string): Promise<void>;
}

export interface MealRepository {
  save(meal: Meal): Promise<void>;
  update(meal: Meal): Promise<void>;
  findByDateRange(start: string, end: string): Promise<Meal[]>;
  delete(id: string): Promise<void>;
}
