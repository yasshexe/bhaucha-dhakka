
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";
import { PrismaService } from "../../prisma/prisma.service";

interface StaffTokenPayload {
  sub: string;
  branchId: string;
  role: "ADMIN" | "KITCHEN";
}

export interface AuthenticatedRequest extends Request {
  user: StaffTokenPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request =
      context.switchToHttp().getRequest<AuthenticatedRequest>();

    const authorization = request.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Authentication token is required.");
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      throw new UnauthorizedException("Authentication token is required.");
    }

    let payload: StaffTokenPayload;

    try {
      payload =
        await this.jwtService.verifyAsync<StaffTokenPayload>(token);
    } catch {
      throw new UnauthorizedException(
        "Invalid or expired authentication token.",
      );
    }

    if (
      !payload.sub ||
      !payload.branchId ||
      !["ADMIN", "KITCHEN"].includes(payload.role)
    ) {
      throw new UnauthorizedException("Invalid authentication token.");
    }

    const staff = await this.prisma.staffUser.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        branchId: true,
        role: true,
        isActive: true,
      },
    });

    if (
      !staff ||
      !staff.isActive ||
      staff.branchId !== payload.branchId ||
      staff.role !== payload.role
    ) {
      throw new UnauthorizedException(
        "Staff account is inactive or changed.",
      );
    }

    request.user = payload;
    return true;
  }
}
