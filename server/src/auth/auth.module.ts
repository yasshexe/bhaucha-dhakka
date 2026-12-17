import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { StaffService } from "./staff.service";
import { StaffController } from "./staff.controller";
import { JwtAuthGuard } from "./jwt-auth/jwt-auth.guard";
import { RolesGuard } from "./roles/roles.guard";

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;

        if (!secret) {
          throw new Error("JWT_SECRET is not configured.");
        }

        return {
          secret,
          signOptions: {
            expiresIn: "8h",
          },
        };
      },
    }),
  ],
  providers: [AuthService, StaffService, JwtAuthGuard, RolesGuard],
  controllers: [AuthController, StaffController],
  exports: [JwtModule, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
