import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, StandardSchemaValidationPipe } from "@nestjs/common";
import request from "supertest";
import { App } from "supertest/types.js";
import { AppModule } from "../src/app.module.js";
import { Meal } from "../src/meals/meal.entity.js";
import { Meal as MealContract } from "shared";
import { DataSource, Repository } from "typeorm";
import { resetDatabase } from "./setup/reset-database.js";
import { getRepositoryToken } from "@nestjs/typeorm";
import { User } from "../src/users/user.entity.js";

describe("MealsController (e2e)", () => {
  let app: INestApplication<App>;
  let dbMeal: Repository<Meal>;
  let dbUser: Repository<User>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    dbMeal = moduleFixture.get(getRepositoryToken(Meal));

    dbUser = moduleFixture.get(getRepositoryToken(User));

    app.useGlobalPipes(new StandardSchemaValidationPipe());

    await app.init();

    await resetDatabase(moduleFixture.get(DataSource));

    await dbUser.save({ email: "kacper.test@example.com" });
  });

  const validMeal: MealContract = {
    id: "019af2c1-4b3e-7a12-8c4d-5e6f7a8b9c0d",
    updatedAt: "2026-12-06T06:45:12.345Z",
    photoHash:
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    dateIso: "2026-12-06T06:30:00.000Z",
    trigger: "hunger",
    mood: "super",
    note: "Owsianka z bananem i orzechami",
  };

  it("/meals(:id) (PUT) (save/update)", async () => {
    await request(app.getHttpServer())
      .put(`/meals/${validMeal.id}`)
      .send(validMeal)
      .expect(200)
      .expect(validMeal);

    const entry = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry).toBeTruthy();
    expect(entry?.updatedAt).toStrictEqual(new Date(validMeal.updatedAt));
  });

  it("/meals(:id) (PUT) (save/update) (different id in param and body)", async () => {
    await request(app.getHttpServer())
      .put(`/meals/01a26b00-ffca-71b6-9e9c-24e26c9d35de`)
      .send(validMeal)
      .expect(400);

    const entry = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry).toBe(null);
  });

  const invalidMeal = { ...validMeal, mood: "pizza" };

  it("/meals(:id) (PUT) (save/update) (invalid body)", async () => {
    await request(app.getHttpServer())
      .put(`/meals/${validMeal.id}`)
      .send(invalidMeal)
      .expect(400);

    const entry = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry).toBe(null);
  });

  it("/meals(:id) (PUT) (save/update) (without note)", async () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { note, ...meal } = validMeal;

    await request(app.getHttpServer())
      .put(`/meals/${validMeal.id}`)
      .send(meal)
      .expect(200)
      .expect(meal);

    const entry = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry).toBeTruthy();
    expect(entry?.updatedAt).toStrictEqual(new Date(validMeal.updatedAt));
    expect(entry?.note).toBe(null);
  });

  it("/meals(:id) (PUT) (save/update) (invalid uuidv7)", async () => {
    const uuidv4 = "249e2daa-a347-44fa-8e61-f6a903759bc7";

    await request(app.getHttpServer())
      .put(`/meals/${uuidv4}`)
      .send({ ...validMeal, id: uuidv4 })
      .expect(400);

    const entry = await dbMeal.findOneBy({ id: uuidv4 });
    expect(entry).toBe(null);
  });

  afterEach(async () => {
    await app.close();
  });
});
