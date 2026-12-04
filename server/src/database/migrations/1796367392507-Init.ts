import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1796367392507 implements MigrationInterface {
    name = 'Init1796367392507'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "users" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "email" character varying NOT NULL,
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email")
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."meals_trigger_enum" AS ENUM(
                'hunger',
                'routine',
                'stress',
                'craving',
                'boredom',
                'social'
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."meals_mood_enum" AS ENUM('bad', 'ok', 'super')
        `);
        await queryRunner.query(`
            CREATE TABLE "meals" (
                "id" uuid NOT NULL,
                "photo_hash" character varying NOT NULL,
                "date_iso" TIMESTAMP WITH TIME ZONE NOT NULL,
                "trigger" "public"."meals_trigger_enum" NOT NULL,
                "mood" "public"."meals_mood_enum" NOT NULL,
                "note" text,
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "user_id" integer NOT NULL,
                CONSTRAINT "PK_e6f830ac9b463433b58ad6f1a59" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_c35784e7fc0abaf6823fc3c506" ON "meals" ("user_id", "updated_at")
        `);
        await queryRunner.query(`
            ALTER TABLE "meals"
            ADD CONSTRAINT "FK_d89009b328c39e42964f8b3f95b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "meals" DROP CONSTRAINT "FK_d89009b328c39e42964f8b3f95b"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_c35784e7fc0abaf6823fc3c506"
        `);
        await queryRunner.query(`
            DROP TABLE "meals"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."meals_mood_enum"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."meals_trigger_enum"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_97672ac88f789774dd47f7c8be"
        `);
        await queryRunner.query(`
            DROP TABLE "users"
        `);
    }

}
