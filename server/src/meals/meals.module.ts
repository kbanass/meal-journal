import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Meal } from "./meal.entity.js";
import { MealsController } from "./meals.controller.js";
import { MealsService } from "./meals.service.js";

@Module({
  imports: [TypeOrmModule.forFeature([Meal])],
  controllers: [MealsController],
  providers: [MealsService],
})
export class MealsModule {}
