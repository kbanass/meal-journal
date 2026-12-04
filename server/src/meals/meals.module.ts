import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Meal } from "./meal.entity.js";

@Module({
  imports: [TypeOrmModule.forFeature([Meal])],
})
export class MealsModule {}
