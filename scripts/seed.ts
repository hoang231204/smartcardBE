import 'dotenv/config';
import bcrypt from 'bcryptjs';
import {
  sequelize,
  User,
  Student,
  Wallet,
  MenuItem,
} from '../src/api/v1/models';
import { encryptProfile, decryptProfile } from '../src/api/v1/utils/aesCrypto';

async function seed(): Promise<void> {
  try {
    await sequelize.authenticate();
    console.log('1. Kết nối MySQL thành công.');

    // Tạo toàn bộ 10 bảng từ Sequelize Models
    await sequelize.sync();
    console.log('2. Đã đồng bộ schema 10 bảng.');

    // Seed danh mục món ăn căn tin
    const menuData = [
      { code: 'COM_GA', name: 'Cơm gà xối mỡ', price: 35000, isAvailable: true },
      { code: 'COM_SUON', name: 'Cơm sườn bì chả', price: 40000, isAvailable: true },
      { code: 'PHO_BO', name: 'Phở bò tái nạm', price: 45000, isAvailable: true },
      { code: 'BANH_MI', name: 'Bánh mì thịt nướng', price: 20000, isAvailable: true },
      { code: 'TRA_SUA', name: 'Trà sữa trân châu', price: 25000, isAvailable: true },
      { code: 'CAFE_SUA', name: 'Cà phê sữa đá', price: 15000, isAvailable: true },
      { code: 'COMBO_A', name: 'Combo Trưa Đặc Biệt', price: 50000, isAvailable: true },
    ];

    for (const item of menuData) {
      await MenuItem.upsert(item);
    }
    console.log('3. Đã seed 7 món ăn căn tin.');

    // Seed 3 tài khoản theo 3 vai trò trong đề cương
    const defaultPassHash = await bcrypt.hash('123456', 10);

    const [adminUser] = await User.findOrCreate({
      where: { username: 'admin' },
      defaults: {
        username: 'admin',
        passwordHash: defaultPassHash,
        role: 'ADMIN',
        isActive: true,
      },
    });

    const [staffUser] = await User.findOrCreate({
      where: { username: 'canteen01' },
      defaults: {
        username: 'canteen01',
        passwordHash: defaultPassHash,
        role: 'CANTEEN_STAFF',
        isActive: true,
      },
    });

    const [studentUser] = await User.findOrCreate({
      where: { username: 'sv001' },
      defaults: {
        username: 'sv001',
        passwordHash: defaultPassHash,
        role: 'STUDENT',
        isActive: true,
      },
    });
    console.log(
      `4. Đã seed tài khoản: ${adminUser.username}, ${staffUser.username}, ${studentUser.username} (mật khẩu: 123456).`
    );

    // Seed hồ sơ sinh viên SV001 mã hóa AES-256-GCM + Ví khởi tạo 0 VND
    const rawProfile = {
      fullName: 'Nguyễn Văn A',
      className: 'CNTT K20',
      faculty: 'CNTT',
    };
    const encrypted = encryptProfile(rawProfile);

    const [student] = await Student.findOrCreate({
      where: { studentId: 'SV001' },
      defaults: {
        studentId: 'SV001',
        userId: studentUser.id,
        profileCiphertext: encrypted.ciphertext,
        profileIv: encrypted.ivHex,
        profileAuthTag: encrypted.authTagHex,
      },
    });

    await Wallet.findOrCreate({
      where: { studentId: student.studentId },
      defaults: { studentId: student.studentId, balance: 0 },
    });

    // Kiểm tra giải mã thử để xác nhận dữ liệu toàn vẹn
    const checkDecrypt = decryptProfile({
      ciphertext: student.profileCiphertext,
      ivHex: student.profileIv,
      authTagHex: student.profileAuthTag,
    });
    console.log('5. Đã seed SV001 & Ví (0 VND). Giải mã kiểm tra:', checkDecrypt);

    process.exit(0);
  } catch (err) {
    console.error('Lỗi khi khởi tạo database:', err);
    process.exit(1);
  }
}

seed();
