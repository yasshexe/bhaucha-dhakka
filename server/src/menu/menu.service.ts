import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicMenu(restaurantSlug: string, branchSlug: string) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        slug: branchSlug,
        isActive: true,
        restaurant: { slug: restaurantSlug, isActive: true },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        restaurant: { select: { name: true, slug: true } },
        categories: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            sortOrder: true,
            items: {
              where: { isAvailable: true },
              orderBy: { name: "asc" },
              select: {
                id: true,
                name: true,
                description: true,
                imageUrl: true,
                price: true,
                isVeg: true,
              },
            },
          },
        },
      },
    });

    if (!branch) return null;

    return {
      restaurant: branch.restaurant,
      branch: { id: branch.id, name: branch.name, slug: branch.slug },
      categories: branch.categories,
    };
  }
}
