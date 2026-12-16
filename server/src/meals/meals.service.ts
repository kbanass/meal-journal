import { ForbiddenException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Meal } from "./meal.entity.js";
import { Meal as MealContract, MealServer } from "shared";
import {
  toMealContract,
  toMealServerMany,
  toMealEntity,
} from "./meal.mapper.js";

@Injectable()
export class MealsService {
  constructor(
    @InjectRepository(Meal)
    private mealsRepository: Repository<Meal>,
  ) {}

  async save(meal: MealContract, userId: number) {
    return this.mealsRepository.manager.transaction(async (em) => {
      await em
        .createQueryBuilder()
        .insert()
        .into(Meal)
        .values(toMealEntity(meal, userId))
        .orUpdate(
          [
            "photo_hash",
            "date_iso",
            "trigger",
            "mood",
            "note",
            "deleted_at",
            "updated_at",
          ],
          ["id"],
          {
            overwriteCondition: {
              where: `"meals"."user_id" = EXCLUDED."user_id" AND "meals"."updated_at" < EXCLUDED."updated_at"`,
            },
          },
        )
        .execute();

      const saved = await em.findOneBy(Meal, { id: meal.id, userId });
      if (!saved) throw new ForbiddenException("Meal belongs to another user");

      return toMealContract(saved);
    });
  }

  async getMany(userId: number): Promise<MealServer[]> {
    return toMealServerMany(
      await this.mealsRepository.find({
        where: { userId },
        order: { updatedAt: "DESC" },
      }),
    );
  }

  async delete(
    mealId: string,
    updatedAt: string,
    userId: number,
  ): Promise<void> {
    const clientUpdatedAt = new Date(updatedAt);

    await this.mealsRepository.manager.transaction(async (em) => {
      const meal = await em.findOne(Meal, {
        where: { id: mealId },
        lock: { mode: "pessimistic_write" },
      });

      if (!meal) return;
      if (meal.userId !== userId)
        throw new ForbiddenException("Meal belongs to another user");
      if (meal.updatedAt >= clientUpdatedAt) return;
      if (meal.deletedAt) return;

      await em.update(
        Meal,
        { id: mealId },
        {
          updatedAt: clientUpdatedAt,
          deletedAt: new Date(),
        },
      );
    });
  }
}
