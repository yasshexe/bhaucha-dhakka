
import { createHash } from "node:crypto";
import { OrderStatus, StaffRole, Prisma } from "@prisma/client";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateOrderDto } from "./dto/create-order.dto";

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrderDto) {
    const requestHash = createHash("sha256")
      .update(
        JSON.stringify({
          branchId: dto.branchId,
          type: dto.type,
          tableToken: dto.tableToken ?? null,
          customerName: dto.customerName ?? null,
          customerPhone: dto.customerPhone ?? null,
          paymentMethod: dto.paymentMethod,
          notes: dto.notes ?? null,
          items: dto.items.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
          })),
        }),
      )
      .digest("hex");

    // Check whether this request was already processed.
    const previous = await this.prisma.order.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
      include: {
        items: true,
        table: { select: { name: true } },
      },
    });

    if (previous) {
      if (previous.requestHash !== requestHash) {
        throw new ConflictException(
          "This idempotency key was already used for a different order",
        );
      }

      return previous;
    }

    if (dto.type === "DINE_IN" && !dto.tableToken) {
      throw new BadRequestException(
        "A valid table QR is required for dine-in orders",
      );
    }

    if (dto.type === "TAKEAWAY" && dto.tableToken) {
      throw new BadRequestException(
        "Takeaway orders cannot be attached to a dining table",
      );
    }

    const branch = await this.prisma.branch.findFirst({
      where: {
        id: dto.branchId,
        isActive: true,
        restaurant: { isActive: true },
      },
      select: { id: true },
    });

    if (!branch) {
      throw new NotFoundException("Branch not found or inactive");
    }

    let tableId: string | undefined;

    if (dto.type === "DINE_IN") {
      const table = await this.prisma.diningTable.findFirst({
        where: {
          qrToken: dto.tableToken,
          branchId: dto.branchId,
          isActive: true,
        },
        select: { id: true },
      });

      if (!table) {
        throw new BadRequestException(
          "Table QR does not belong to this branch",
        );
      }

      tableId = table.id;
    }

    const requestedIds = [
      ...new Set(dto.items.map((item) => item.menuItemId)),
    ];

    if (requestedIds.length !== dto.items.length) {
      throw new BadRequestException(
        "Duplicate menu item rows are not allowed",
      );
    }

    const menuItems = await this.prisma.menuItem.findMany({
      where: {
        id: { in: requestedIds },
        branchId: dto.branchId,
        isAvailable: true,
        category: { isActive: true },
      },
      select: {
        id: true,
        name: true,
        price: true,
      },
    });

    if (menuItems.length !== requestedIds.length) {
      throw new BadRequestException(
        "One or more items are unavailable; refresh the menu",
      );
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
          paymentStatus: "PENDING",
          subtotal,
          total: subtotal,
          idempotencyKey: dto.idempotencyKey,
          requestHash,
          notes: dto.notes,
          items: {
            create: lines,
          },
        },
        include: {
          items: true,
          table: { select: { name: true } },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const duplicate = await this.prisma.order.findUnique({
          where: { idempotencyKey: dto.idempotencyKey },
          include: {
            items: true,
            table: { select: { name: true } },
          },
        });

        if (duplicate) {
          if (duplicate.requestHash !== requestHash) {
            throw new ConflictException(
              "This idempotency key was already used for a different order",
            );
          }

          return duplicate;
        }

        throw new ConflictException("Duplicate order request");
      }

      throw error;
    }
  }

  
async findAll(branchId: string) {
  if (!branchId) {
    throw new BadRequestException("Branch ID is required");
  }

  const include = {
    items: true,
    table: { select: { name: true } },
  };

  const [activeOrders, completedOrders] = await Promise.all([
    this.prisma.order.findMany({
      where: {
        branchId,
        status: {
          notIn: ["COMPLETED", "CANCELLED"],
        },
      },
      orderBy: { createdAt: "desc" },
      include,
    }),

    this.prisma.order.findMany({
      where: {
        branchId,
        status: {
          in: ["COMPLETED", "CANCELLED"],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
      include,
    }),
  ]);

  return [...activeOrders, ...completedOrders].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
}


  async updateStatus(
    id: string,
    status: OrderStatus,
    branchId: string,
    role: StaffRole,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id, branchId },
      include: {
        items: true,
        table: { select: { name: true } },
      },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    if (order.status === status) {
      return order;
    }

    const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
      NEW: ["ACCEPTED", "CANCELLED"],
      ACCEPTED: ["PREPARING", "CANCELLED"],
      PREPARING: ["READY"],
      READY: ["SERVED", "COLLECTED"],
      SERVED: ["COMPLETED"],
      COLLECTED: ["COMPLETED"],
      COMPLETED: [],
      CANCELLED: [],
    };

    if (!allowedTransitions[order.status].includes(status)) {
      throw new BadRequestException(
        `Cannot change order from ${order.status} to ${status}`,
      );
    }

    if (
      role === StaffRole.KITCHEN &&
      !(
        (order.status === "NEW" && status === "ACCEPTED") ||
        (order.status === "ACCEPTED" && status === "PREPARING") ||
        (order.status === "PREPARING" && status === "READY")
      )
    ) {
      throw new ForbiddenException(
        "Kitchen staff cannot perform this status change",
      );
    }

    if (order.type === "DINE_IN" && status === "COLLECTED") {
      throw new BadRequestException(
        "Dine-in orders must be marked SERVED",
      );
    }

    if (order.type === "TAKEAWAY" && status === "SERVED") {
      throw new BadRequestException(
        "Takeaway orders must be marked COLLECTED",
      );
    }

    const result = await this.prisma.order.updateMany({
      where: {
        id,
        branchId,
        status: order.status,
      },
      data: { status },
    });

    if (result.count !== 1) {
      throw new ConflictException(
        "Order status changed by another staff member. Refresh and try again.",
      );
    }

    return this.prisma.order.findFirst({
      where: { id, branchId },
      include: {
        items: true,
        table: { select: { name: true } },
      },
    });
  }
}
