import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../../../config/database';
import { MenuItem } from './MenuItem';
import { Order } from './Order';

export class OrderItem extends Model<
  InferAttributes<OrderItem>,
  InferCreationAttributes<OrderItem>
> {
  declare id: CreationOptional<number>;
  declare orderId: ForeignKey<Order['id']>;
  declare menuItemId: ForeignKey<MenuItem['id']>;
  declare quantity: number;
  declare unitPrice: number;
  declare lineTotal: number;
}

OrderItem.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    orderId: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      field: 'order_id',
    },
    menuItemId: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      field: 'menu_item_id',
    },
    quantity: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      validate: { min: 1 },
    },
    unitPrice: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      field: 'unit_price',
    },
    lineTotal: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      field: 'line_total',
    },
  },
  {
    sequelize,
    tableName: 'order_items',
    timestamps: false,
  }
);
