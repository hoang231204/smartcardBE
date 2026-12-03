import { Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { MenuItem, Order, OrderItem, sequelize } from '../models';

interface CreateOrderItemInput {
  menuItemId: number;
  quantity: number;
}

export async function createOrder(req: Request, res: Response): Promise<void> {
  const body = req.body as {
    studentId?: string | null;
    items?: CreateOrderItemInput[];
  };
  const studentId =
    req.user?.role === 'STUDENT' ? (req.user.studentId ?? null) : (body.studentId ?? null);
  const items = body.items;

  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('items array is required and must not be empty', 400, 'INVALID_REQUEST');
  }

  const menuIds = items.map((i) => Number(i.menuItemId));
  const menuRows = await MenuItem.findAll({ where: { id: menuIds } });
  const menuMap = new Map(menuRows.map((m) => [Number(m.id), m]));

  let totalAmount = 0;
  const preparedItems: Array<{
    menuItemId: number;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }> = [];

  for (const item of items) {
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      throw new AppError('Each item quantity must be a positive integer', 400, 'INVALID_QUANTITY');
    }
    const menu = menuMap.get(Number(item.menuItemId));
    if (!menu) {
      throw new AppError(`Menu item not found: ${item.menuItemId}`, 404, 'MENU_ITEM_NOT_FOUND');
    }
    if (!menu.isAvailable) {
      throw new AppError(`Menu item is unavailable: ${menu.name}`, 400, 'MENU_ITEM_UNAVAILABLE');
    }
    const unitPrice = Number(menu.price);
    const lineTotal = unitPrice * qty;
    totalAmount += lineTotal;
    preparedItems.push({
      menuItemId: Number(menu.id),
      quantity: qty,
      unitPrice,
      lineTotal,
    });
  }

  const orderCode = `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const created = await sequelize.transaction(async (t) => {
    const order = await Order.create(
      {
        orderCode,
        staffId: req.user!.userId,
        studentId,
        totalAmount,
        status: 'PENDING',
      },
      { transaction: t }
    );

    const orderItems = await OrderItem.bulkCreate(
      preparedItems.map((p) => ({
        orderId: Number(order.id),
        menuItemId: p.menuItemId,
        quantity: p.quantity,
        unitPrice: p.unitPrice,
        lineTotal: p.lineTotal,
      })),
      { transaction: t }
    );

    return { order, orderItems };
  });

  res.status(201).json({
    success: true,
    data: {
      id: Number(created.order.id),
      orderCode: created.order.orderCode,
      staffId: Number(created.order.staffId),
      studentId: created.order.studentId,
      totalAmount: Number(created.order.totalAmount),
      status: created.order.status,
      items: created.orderItems.map((oi) => ({
        id: Number(oi.id),
        menuItemId: Number(oi.menuItemId),
        quantity: Number(oi.quantity),
        unitPrice: Number(oi.unitPrice),
        lineTotal: Number(oi.lineTotal),
      })),
      createdAt: created.order.createdAt,
    },
  });
}

export async function getOrderById(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const order = await Order.findByPk(id, {
    include: [{ model: OrderItem, as: 'items', include: [{ model: MenuItem, as: 'menuItem' }] }],
  });

  if (!order) {
    throw new AppError(`Order not found: ${id}`, 404, 'ORDER_NOT_FOUND');
  }

  if (
    req.user?.role === 'STUDENT' &&
    order.studentId &&
    order.studentId !== req.user.studentId
  ) {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  res.status(200).json({ success: true, data: order });
}
