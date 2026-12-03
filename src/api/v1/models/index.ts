import { sequelize } from '../../../config/database';
import { ApduLog } from './ApduLog';
import { Card } from './Card';
import { MenuItem } from './MenuItem';
import { Order } from './Order';
import { OrderItem } from './OrderItem';
import { PaymentChallenge } from './PaymentChallenge';
import { Student } from './Student';
import { Transaction } from './Transaction';
import { User } from './User';
import { Wallet } from './Wallet';

function setupAssociations(): void {
  // User <-> Student (1:1)
  User.hasOne(Student, { foreignKey: 'userId', as: 'studentProfile', onDelete: 'RESTRICT' });
  Student.belongsTo(User, { foreignKey: 'userId', as: 'user' });

  // Student <-> Card (1:N)
  Student.hasMany(Card, { foreignKey: 'studentId', as: 'cards', onDelete: 'RESTRICT' });
  Card.belongsTo(Student, { foreignKey: 'studentId', as: 'student' });

  // Student <-> Wallet (1:1)
  Student.hasOne(Wallet, { foreignKey: 'studentId', as: 'wallet', onDelete: 'RESTRICT' });
  Wallet.belongsTo(Student, { foreignKey: 'studentId', as: 'student' });

  // Order & OrderItems
  User.hasMany(Order, { foreignKey: 'staffId', as: 'createdOrders', onDelete: 'RESTRICT' });
  Order.belongsTo(User, { foreignKey: 'staffId', as: 'staff' });

  Student.hasMany(Order, { foreignKey: 'studentId', as: 'orders', onDelete: 'RESTRICT' });
  Order.belongsTo(Student, { foreignKey: 'studentId', as: 'student' });

  Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', onDelete: 'CASCADE' });
  OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

  MenuItem.hasMany(OrderItem, { foreignKey: 'menuItemId', as: 'orderItems', onDelete: 'RESTRICT' });
  OrderItem.belongsTo(MenuItem, { foreignKey: 'menuItemId', as: 'menuItem' });

  // PaymentChallenge
  Order.hasMany(PaymentChallenge, { foreignKey: 'orderId', as: 'challenges', onDelete: 'RESTRICT' });
  PaymentChallenge.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

  Card.hasMany(PaymentChallenge, { foreignKey: 'cardId', as: 'challenges', onDelete: 'RESTRICT' });
  PaymentChallenge.belongsTo(Card, { foreignKey: 'cardId', as: 'card' });

  // Transactions
  Student.hasMany(Transaction, { foreignKey: 'studentId', as: 'transactions', onDelete: 'RESTRICT' });
  Transaction.belongsTo(Student, { foreignKey: 'studentId', as: 'student' });

  Card.hasMany(Transaction, { foreignKey: 'cardId', as: 'transactions', onDelete: 'RESTRICT' });
  Transaction.belongsTo(Card, { foreignKey: 'cardId', as: 'card' });

  Order.hasMany(Transaction, { foreignKey: 'orderId', as: 'transactions', onDelete: 'RESTRICT' });
  Transaction.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

  User.hasMany(Transaction, { foreignKey: 'actorUserId', as: 'actedTransactions', onDelete: 'RESTRICT' });
  Transaction.belongsTo(User, { foreignKey: 'actorUserId', as: 'actor' });
}

setupAssociations();

export {
  sequelize,
  User,
  Student,
  Card,
  Wallet,
  MenuItem,
  Order,
  OrderItem,
  PaymentChallenge,
  Transaction,
  ApduLog,
};
