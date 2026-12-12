import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  async resolveQrToken(token: string) {
    const table = await this.prisma.diningTable.findFirst({
      where: {
        qrToken: token,
        isActive: true,
        branch: { isActive: true, restaurant: { isActive: true } },
      },
      select: {
        id: true,
        name: true,
        branch: {
          select: {
            id: true,
            name: true,
            slug: true,
            restaurant: { select: { name: true, slug: true } },
          },
        },
      },
    });

    if (!table) return null;
    return {
      table: { id: table.id, name: table.name },
      branch: table.branch,
    };
  }
}
