import { Module } from "@nestjs/common";
import { createObserveModule } from "@nestjs/observe";
import { TypeOrmModule } from "@nestjs/typeorm";
import { databaseOptions } from "./database/database.options.js";
import { HealthController } from "./health/health.controller.js";
import { MealsModule } from "./meals/meals.module.js";
import { UsersModule } from "./users/users.module.js";
import { AuthGuard } from "./auth/auth.guard.js";
import { APP_GUARD } from "@nestjs/core";

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? "YOUR_APP_KEY",
      appSecret: process.env.OBSERVE_APP_SECRET ?? "YOUR_APP_SECRET",
      serviceId: "server",
    }),
    TypeOrmModule.forRoot({ ...databaseOptions, autoLoadEntities: true }),
    MealsModule,
    UsersModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
