import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { HealthController } from "./health.controller";
import { MenuModule } from "./menu/menu.module";
import { TablesModule } from "./tables/tables.module";
import { OrdersModule } from "./orders/orders.module";
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [PrismaModule, MenuModule, TablesModule, OrdersModule, AuthModule],
  controllers: [HealthController],
})
export class AppModule {}
