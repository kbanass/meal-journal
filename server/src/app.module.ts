import { Module } from "@nestjs/common";
import { createObserveModule } from "@nestjs/observe";
import { TypeOrmModule } from "@nestjs/typeorm";
import { HealthController } from "./health/health.controller.js";
import { databaseOptions } from "./database/database.options.js";

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? "YOUR_APP_KEY",
      appSecret: process.env.OBSERVE_APP_SECRET ?? "YOUR_APP_SECRET",
      serviceId: "server",
    }),
    // autoLoadEntities: entities registered with TypeOrmModule.forFeature()
    // in feature modules are added to the connection automatically
    TypeOrmModule.forRoot({ ...databaseOptions, autoLoadEntities: true }),
  ],
  controllers: [HealthController],
})
export class AppModule {}
