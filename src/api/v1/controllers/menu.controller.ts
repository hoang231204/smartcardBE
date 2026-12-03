import { Request, Response } from 'express';
import { AppError } from '../middlewares/errorHandler';
import { MenuItem } from '../models';

export async function listMenuItems(req: Request, res: Response): Promise<void> {
  const onlyAvailable = req.query.available === 'true';
  const items = await MenuItem.findAll({
    where: onlyAvailable ? { isAvailable: true } : undefined,
    order: [['id', 'ASC']],
  });

  res.status(200).json({
    success: true,
    data: items.map((i) => ({
      id: Number(i.id),
      code: i.code,
      name: i.name,
      price: Number(i.price),
      isAvailable: i.isAvailable,
      createdAt: i.createdAt,
      updatedAt: i.updatedAt,
    })),
  });
}

export async function getMenuItem(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const item = await MenuItem.findByPk(id);
  if (!item) {
    throw new AppError(`Menu item not found: ${id}`, 404, 'MENU_ITEM_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: {
      id: Number(item.id),
      code: item.code,
      name: item.name,
      price: Number(item.price),
      isAvailable: item.isAvailable,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    },
  });
}

export async function createMenuItem(req: Request, res: Response): Promise<void> {
  const { code, name, price, isAvailable = true } = req.body as {
    code?: string;
    name?: string;
    price?: number;
    isAvailable?: boolean;
  };

  if (!code || !name || price === undefined || !Number.isInteger(Number(price)) || Number(price) < 1) {
    throw new AppError('code, name, and positive integer price are required', 400, 'INVALID_REQUEST');
  }

  const existing = await MenuItem.findOne({ where: { code: code.trim() } });
  if (existing) {
    throw new AppError(`Menu item code already exists: ${code}`, 409, 'DUPLICATE_MENU_CODE');
  }

  const item = await MenuItem.create({
    code: code.trim(),
    name: name.trim(),
    price: Number(price),
    isAvailable: Boolean(isAvailable),
  });

  res.status(201).json({
    success: true,
    data: {
      id: Number(item.id),
      code: item.code,
      name: item.name,
      price: Number(item.price),
      isAvailable: item.isAvailable,
    },
  });
}

export async function updateMenuItem(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const item = await MenuItem.findByPk(id);
  if (!item) {
    throw new AppError(`Menu item not found: ${id}`, 404, 'MENU_ITEM_NOT_FOUND');
  }

  const { name, price, isAvailable } = req.body as {
    name?: string;
    price?: number;
    isAvailable?: boolean;
  };

  if (price !== undefined && (!Number.isInteger(Number(price)) || Number(price) < 1)) {
    throw new AppError('price must be a positive integer', 400, 'INVALID_REQUEST');
  }

  await item.update({
    ...(name !== undefined ? { name: name.trim() } : {}),
    ...(price !== undefined ? { price: Number(price) } : {}),
    ...(isAvailable !== undefined ? { isAvailable: Boolean(isAvailable) } : {}),
  });

  res.status(200).json({
    success: true,
    data: {
      id: Number(item.id),
      code: item.code,
      name: item.name,
      price: Number(item.price),
      isAvailable: item.isAvailable,
    },
  });
}

export async function deleteMenuItem(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const item = await MenuItem.findByPk(id);
  if (!item) {
    throw new AppError(`Menu item not found: ${id}`, 404, 'MENU_ITEM_NOT_FOUND');
  }

  await item.destroy();
  res.status(200).json({
    success: true,
    data: { id, deleted: true },
  });
}
