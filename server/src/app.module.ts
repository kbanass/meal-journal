import { Module } from "@nestjs/common";
import { createObserveModule } from "@nestjs/observe";
import { HealthController } from "./health/health.controller.js";

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? "YOUR_APP_KEY",
      appSecret: process.env.OBSERVE_APP_SECRET ?? "YOUR_APP_SECRET",
      serviceId: "server",
    }),
  ],
  controllers: [HealthController],
})
export class AppModule {}
