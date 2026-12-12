import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Meal } from "./meal.entity.js";
import { Meal as MealContract } from "shared";
import { toMealContract, toMealEntity } from "./meal.mapper.js";

@Injectable()
export class MealsService {
  constructor(
    @InjectRepository(Meal)
    private mealsRepository: Repository<Meal>,
  ) {}

  async save(meal: MealContract, userId: number) {
    return toMealContract(
      await this.mealsRepository.save(toMealEntity(meal, userId)),
    );
  }
}
