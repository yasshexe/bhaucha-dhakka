import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateOrderDto } from "./dto/create-order.dto";

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrderDto) {
    const previous = await this.prisma.order.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
      include: { items: true },
    });
    if (previous) return previous;

    if (dto.type === "DINE_IN" && !dto.tableToken) {
      throw new BadRequestException("A valid table QR is required for dine-in orders");
    }
    if (dto.type === "TAKEAWAY" && dto.tableToken) {
      throw new BadRequestException("Takeaway orders cannot be attached to a dining table");
    }

    const branch = await this.prisma.branch.findFirst({
      where: { id: dto.branchId, isActive: true, restaurant: { isActive: true } },
      select: { id: true },
    });
    if (!branch) throw new NotFoundException("Branch not found or inactive");

    let tableId: string | undefined;
    if (dto.type === "DINE_IN") {
      const table = await this.prisma.diningTable.findFirst({
        where: { qrToken: dto.tableToken, branchId: dto.branchId, isActive: true },
        select: { id: true },
      });
      if (!table) throw new BadRequestException("Table QR does not belong to this branch");
      tableId = table.id;
    }

    const requestedIds = [...new Set(dto.items.map((item) => item.menuItemId))];
    if (requestedIds.length !== dto.items.length) {
      throw new BadRequestException("Duplicate menu item rows are not allowed");
    }

    const menuItems = await this.prisma.menuItem.findMany({
      where: {
        id: { in: requestedIds },
        branchId: dto.branchId,
        isAvailable: true,
        category: { isActive: true },
      },
      select: { id: true, name: true, price: true },
    });
    if (menuItems.length !== requestedIds.length) {
      throw new BadRequestException("One or more items are unavailable; refresh the menu");
    }

    const byId = new Map(menuItems.map((item) => [item.id, item]));
    const lines = dto.items.map((requested) => {
      const item = byId.get(requested.menuItemId)!;
      const unitPrice = new Prisma.Decimal(item.price);
      const lineTotal = unitPrice.mul(requested.quantity);
      return {
        menuItemId: item.id,
        itemName: item.name,
        quantity: requested.quantity,
        unitPrice,
        lineTotal,
      };
    });
    const subtotal = lines.reduce(
      (sum, line) => sum.add(line.lineTotal),
      new Prisma.Decimal(0),
    );

    try {
      return await this.prisma.order.create({
        data: {
          branchId: dto.branchId,
          tableId,
          type: dto.type,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          paymentMethod: dto.paymentMethod,
          paymentStatus: dto.paymentMethod === "COUNTER" ? "PENDING" : "PENDING",
          subtotal,
          total: subtotal,
          idempotencyKey: dto.idempotencyKey,
          notes: dto.notes,
          items: { create: lines },
        },
        include: { items: true, table: { select: { name: true } } },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const duplicate = await this.prisma.order.findUnique({
          where: { idempotencyKey: dto.idempotencyKey },
          include: { items: true },
        });
        if (duplicate) return duplicate;
        throw new ConflictException("Duplicate order request");
      }
      throw error;
    }
  }
}
