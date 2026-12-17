
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateStaffDto } from "./dto/create-staff.dto";
import { UpdateStaffDto } from "./dto/update-staff.dto";
import * as bcrypt from "bcryptjs";

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async create(branchId: string, dto: CreateStaffDto) {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.prisma.staffUser.findUnique({
      where: { email },
    });

    if (existing) {
      throw new ConflictException(
        "A staff account with this email already exists.",
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    try {
      return await this.prisma.staffUser.create({
        data: {
          name: dto.name.trim(),
          email,
          passwordHash,
          role: "KITCHEN",
          branchId,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          branchId: true,
          isActive: true,
          createdAt: true,
        },
      });
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "A staff account with this email already exists.",
        );
      }

      throw error;
    }
  }

  async findAll(branchId: string) {
    return this.prisma.staffUser.findMany({
      where: { branchId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async update(branchId: string, id: string, dto: UpdateStaffDto) {
    const data: { name?: string; email?: string } = {};

    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }

    if (dto.email !== undefined) {
      data.email = dto.email.trim().toLowerCase();
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        "Provide at least one field to update.",
      );
    }

    const staff = await this.prisma.staffUser.findFirst({
      where: { id, branchId },
      select: { id: true },
    });

    if (!staff) {
      throw new NotFoundException("Staff account not found.");
    }

    try {
      return await this.prisma.staffUser.update({
        where: { id },
        data,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
        },
      });
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException("That email is already registered.");
      }

      throw error;
    }
  }

  async setActive(
    branchId: string,
    id: string,
    isActive: boolean,
    actorId: string,
  ) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const staff = await tx.staffUser.findFirst({
            where: { id, branchId },
          });

          if (!staff) {
            throw new NotFoundException("Staff account not found.");
          }

          if (!isActive && staff.id === actorId) {
            throw new ForbiddenException(
              "You cannot deactivate your own account.",
            );
          }

          if (!isActive && staff.role === "ADMIN" && staff.isActive) {
            const activeAdmins = await tx.staffUser.count({
              where: {
                branchId,
                role: "ADMIN",
                isActive: true,
              },
            });

            if (activeAdmins <= 1) {
              throw new ForbiddenException(
                "The last active admin in a branch cannot be deactivated.",
              );
            }
          }

          return tx.staffUser.update({
            where: { id },
            data: { isActive },
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              isActive: true,
            },
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        throw new ConflictException(
          "This staff update conflicted with another operation. Please retry.",
        );
      }

      throw error;
    }
  }
}
