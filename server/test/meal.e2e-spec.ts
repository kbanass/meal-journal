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
import { toMealEntity } from "../src/meals/meal.mapper.js";

describe("MealsController (e2e)", () => {
  let app: INestApplication<App>;
  let dbMeal: Repository<Meal>;
  let dbUser: Repository<User>;
  let userId: number;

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

    const { id } = await dbUser.save({
      email: "kacper.test@example.com",
    });
    userId = id;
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

  it("/meals(:id) (PUT) (save/update) (older updatedAt lose and returns current db value)", async () => {
    const updatedAtFirst = new Date(validMeal.updatedAt);
    const updatedAtSecond = new Date(updatedAtFirst);
    updatedAtSecond.setTime(updatedAtFirst.getTime() - 100);

    await request(app.getHttpServer())
      .put(`/meals/${validMeal.id}`)
      .send(validMeal)
      .expect(200)
      .expect(validMeal);

    const entry = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry).toBeTruthy();
    expect(entry?.updatedAt).toStrictEqual(updatedAtFirst);

    await request(app.getHttpServer())
      .put(`/meals/${validMeal.id}`)
      .send({
        ...validMeal,
        updatedAt: updatedAtSecond.toISOString(),
      })
      .expect(200)
      .expect({
        ...validMeal,
        updatedAt: updatedAtFirst.toISOString(),
      });

    const entry2 = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry2).toBeTruthy();
    expect(entry2?.updatedAt).toStrictEqual(updatedAtFirst);
  });

  it("/meals(:id) (PUT) (save/update) (newer updatedAt wins)", async () => {
    const updatedAtFirst = new Date(validMeal.updatedAt);
    const updatedAtSecond = new Date(updatedAtFirst);
    updatedAtSecond.setTime(updatedAtFirst.getTime() + 200);

    await request(app.getHttpServer())
      .put(`/meals/${validMeal.id}`)
      .send(validMeal)
      .expect(200)
      .expect(validMeal);

    const entry = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry).toBeTruthy();
    expect(entry?.updatedAt).toStrictEqual(updatedAtFirst);

    const newerValidMeal = {
      ...validMeal,
      updatedAt: updatedAtSecond.toISOString(),
      note: "new note",
    };
    await request(app.getHttpServer())
      .put(`/meals/${validMeal.id}`)
      .send(newerValidMeal)
      .expect(200)
      .expect(newerValidMeal);

    const entry2 = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry2).toBeTruthy();
    expect(entry2?.updatedAt).toStrictEqual(new Date(newerValidMeal.updatedAt));
    expect(entry2?.note).toStrictEqual(newerValidMeal.note);
  });

  it("/meals(:id) (PUT) (save/update) (meal that belongs to another user can't be saved)", async () => {
    const updatedAt = new Date(validMeal.updatedAt);
    const updatedAtNewer = new Date(updatedAt);
    updatedAtNewer.setTime(updatedAt.getTime() + 200);

    const { id: secondUserId } = await dbUser.save({
      email: "kacper.test.2@example.com",
    });

    await dbMeal.save(toMealEntity(validMeal, secondUserId));

    await request(app.getHttpServer())
      .put(`/meals/${validMeal.id}`)
      .send({
        ...validMeal,
        note: "new note",
        updatedAt: updatedAtNewer.toISOString(),
      })
      .expect(403);

    const entry = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry).toBeTruthy();
    expect(entry?.updatedAt).toStrictEqual(updatedAt);
    expect(entry?.note).toStrictEqual(validMeal.note);
  });

  it("/meals(:id) (PUT) (save/update) (endpoint doesn't return deletedAt if meal is deleted)", async () => {
    await dbMeal.save({
      ...toMealEntity(validMeal, userId),
      deletedAt: new Date("2026-12-10T19:20:05.512Z"),
    });

    await request(app.getHttpServer())
      .put(`/meals/${validMeal.id}`)
      .send({ ...validMeal, updatedAt: "2026-11-06T06:45:12.345Z" })
      .expect(200)
      .expect(validMeal);
  });

  // ===================================================================================================
  // ===================================== GET =========================================================
  // ===================================================================================================

  const validMealsList: MealContract[] = [
    {
      id: "019b1a3e-2f10-7c41-9a2e-3d4b5c6e7f80",
      updatedAt: "2026-12-10T19:20:05.512Z",
      photoHash:
        "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
      dateIso: "2026-12-10T19:00:00.000Z",
      trigger: "stress",
      mood: "bad",
      note: "Zimna pizza z wczoraj, bez apetytu",
    },
    {
      id: "019b0a55-1d03-7e9a-8f60-71829304a5b6",
      updatedAt: "2026-12-08T08:05:47.890Z",
      photoHash:
        "fcde2b2edba56bf408601fb721fe9b5c338d10ee429ea04fae5511b68fbf8fb9",
      dateIso: "2026-12-07T07:50:00.000Z",
      trigger: "hunger",
      mood: "super",
      note: "Jogurt grecki z malinami i miodem",
    },
    {
      id: "019b0f7a-8c22-7d13-b4f5-6a7b8c9d0e1f",
      updatedAt: "2026-12-07T12:41:30.004Z",
      photoHash:
        "2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae",
      dateIso: "2026-12-06T12:15:00.000Z",
      trigger: "routine",
      mood: "ok",
    },
    {
      id: "019af8c4-6e5b-7f27-a1d8-c9e0f1a2b3c4",
      updatedAt: "2026-12-05T21:12:00.120Z",
      photoHash:
        "b5bb9d8014a0f9b1d61e21e796d78dccdf1352f23cd32812f4850b878ae4944c",
      dateIso: "2026-12-05T20:30:00.000Z",
      trigger: "boredom",
      mood: "ok",
      note: "Garść orzechów i jabłko",
    },
  ];

  it("/meals (GET) (get)", async () => {
    const { id: secondUserId } = await dbUser.save({
      email: "kacper.test.2@example.com",
    });

    await dbMeal.save(toMealEntity(validMeal, secondUserId));

    for (let i = validMealsList.length - 1; i >= 0; i--) {
      await dbMeal.save(toMealEntity(validMealsList[i], userId));
    }

    await request(app.getHttpServer())
      .get(`/meals`)
      .expect(200)
      .expect(validMealsList);

    await dbMeal.save({
      ...toMealEntity(validMealsList[0], userId),
      deletedAt: new Date("2026-12-10T19:20:15.512Z"),
    });

    const withDeleted = validMealsList.map((m, i) =>
      i === 0 ? { ...m, deletedAt: "2026-12-10T19:20:15.512Z" } : m,
    );

    await request(app.getHttpServer())
      .get(`/meals`)
      .expect(200)
      .expect(withDeleted);
  });

  // ===================================================================================================
  // ===================================== DELETE ======================================================
  // ===================================================================================================

  it("/meals(:id) (DELETE) (delete) (with newer updatedAt deletes meal)", async () => {
    for (let i = validMealsList.length - 1; i >= 0; i--) {
      await dbMeal.save(toMealEntity(validMealsList[i], userId));
    }

    const requestTime = new Date().getTime();
    await request(app.getHttpServer())
      .delete(`/meals/${validMealsList[0].id}`)
      .send({
        updatedAt: new Date(
          new Date(validMealsList[0].updatedAt).getTime() + 200,
        ),
      })
      .expect(200);

    const responseTime = new Date().getTime();

    const entry = await dbMeal.findOneBy({ id: validMealsList[0].id });
    expect(entry).toBeTruthy();
    expect(entry?.deletedAt?.getTime()).toBeGreaterThanOrEqual(requestTime);
    expect(entry?.deletedAt?.getTime()).toBeLessThanOrEqual(responseTime);

    expect(entry?.updatedAt).toStrictEqual(
      new Date(new Date(validMealsList[0].updatedAt).getTime() + 200),
    );
  });

  it("/meals(:id) (DELETE) (delete) (with older updatedAt doesn't delete meal)", async () => {
    for (let i = validMealsList.length - 1; i >= 0; i--) {
      await dbMeal.save(toMealEntity(validMealsList[i], userId));
    }

    await request(app.getHttpServer())
      .delete(`/meals/${validMealsList[0].id}`)
      .send({
        updatedAt: new Date(
          new Date(validMealsList[0].updatedAt).getTime() - 200,
        ),
      })
      .expect(200);

    const entry = await dbMeal.findOneBy({ id: validMealsList[0].id });
    expect(entry).toBeTruthy();
    expect(entry?.deletedAt).toBe(null);
  });

  it("/meals(:id) (DELETE) (delete) (with unknown id returns 200)", async () => {
    for (let i = validMealsList.length - 1; i >= 0; i--) {
      await dbMeal.save(toMealEntity(validMealsList[i], userId));
    }

    await request(app.getHttpServer())
      .delete(`/meals/${validMeal.id}`)
      .send({
        updatedAt: new Date(
          new Date(validMealsList[0].updatedAt).getTime() + 500,
        ),
      })
      .expect(200);

    const entry = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry).toBeFalsy();
  });

  it("/meals(:id) (DELETE) (delete) (delete second time doesn't change anything)", async () => {
    for (let i = validMealsList.length - 1; i >= 0; i--) {
      await dbMeal.save(toMealEntity(validMealsList[i], userId));
    }

    await request(app.getHttpServer())
      .delete(`/meals/${validMealsList[0].id}`)
      .send({
        updatedAt: new Date(
          new Date(validMealsList[0].updatedAt).getTime() + 500,
        ),
      })
      .expect(200);

    const entry1 = await dbMeal.findOneBy({ id: validMealsList[0].id });
    expect(entry1).toBeTruthy();
    expect(entry1?.deletedAt).not.toBe(null);

    await request(app.getHttpServer())
      .delete(`/meals/${validMealsList[0].id}`)
      .send({
        updatedAt: new Date(
          new Date(validMealsList[0].updatedAt).getTime() + 500,
        ),
      })
      .expect(200);

    const entry2 = await dbMeal.findOneBy({ id: validMealsList[0].id });
    expect(entry2).toBeTruthy();
    expect(entry2?.deletedAt).toStrictEqual(entry1?.deletedAt);
  });

  it("/meals(:id) (DELETE) (delete) (can't delete other user's meals)", async () => {
    const { id: secondUserId } = await dbUser.save({
      email: "kacper.test.2@example.com",
    });

    await dbMeal.save(toMealEntity(validMeal, secondUserId));

    await request(app.getHttpServer())
      .delete(`/meals/${validMeal.id}`)
      .send({
        updatedAt: new Date(new Date(validMeal.updatedAt).getTime() + 500),
      })
      .expect(403);

    const entry = await dbMeal.findOneBy({ id: validMeal.id });
    expect(entry).toBeTruthy();
    expect(entry?.deletedAt).toBe(null);
  });

  it("/meals(:id) (DELETE) (delete) (invalid uuidv7)", async () => {
    const uuidv4 = "249e2daa-a347-44fa-8e61-f6a903759bc7";

    await request(app.getHttpServer())
      .delete(`/meals/${uuidv4}`)
      .send({
        updatedAt: new Date(
          new Date(validMealsList[0].updatedAt).getTime() + 500,
        ),
      })

      .expect(400);
  });

  it("/meals(:id) (DELETE) (delete) (invalid body)", async () => {
    await request(app.getHttpServer())
      .delete(`/meals/${validMeal.id}`)
      .send({})
      .expect(400);
  });

  afterEach(async () => {
    await app.close();
  });
});
