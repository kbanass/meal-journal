import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Put,
} from "@nestjs/common";
import { DeleteMealSchema, Meal as MealContract } from "shared";
import { MealsService } from "./meals.service.js";
import { CurrentUserId } from "../auth/current-user.decorator.js";

@Controller("meals")
export class MealsController {
  constructor(private mealService: MealsService) {}

  @Put(":id")
  create(
    @Body({ schema: MealContract }) createMealDto: MealContract,
    @CurrentUserId() userId: number,
    @Param("id") id: string,
  ) {
    if (createMealDto.id !== id)
      throw new BadRequestException(
        "Id from URL param is different from id in body",
      );
    return this.mealService.save(createMealDto, userId);
  }

  @Get()
  get(@CurrentUserId() userId: number) {
    return this.mealService.getMany(userId);
  }

  @Delete(":id")
  @HttpCode(200)
  async delete(
    @Param("id", new ParseUUIDPipe({ version: "7" })) id: string,
    @Body({ schema: DeleteMealSchema })
    body: DeleteMealSchema,
    @CurrentUserId() userId: number,
  ): Promise<void> {
    await this.mealService.delete(id, body.updatedAt, userId);
  }
}
