import 'dotenv/config';
import { connectDatabase } from '../../config/database.js';
import User from '../../modules/users/user.model.js';
import { hashPassword } from '../../shared/utils/hashPassword.js';
import { ROLES, ROLE_LABELS } from '../../config/roles.js';

const DEFAULT_PASSWORD = 'Pmtthc@123';

/** Một tài khoản mỗi vai trò (trừ admin, sinh viên, hiệu trưởng) */
const STAFF_ROLE_USERS = [
  {
    email: 'phohieu@student.ctuet.edu.vn',
    fullName: 'PGS.TS. Lê Văn Phó',
    role: ROLES.VICE_PRINCIPAL,
    department: 'Ban Giám hiệu',
  },
  {
    email: 'truongphong@student.ctuet.edu.vn',
    fullName: 'Nguyễn Thị Mai',
    role: ROLES.DEPARTMENT_HEAD,
    department: 'Phòng Đào tạo',
  },
  {
    email: 'phophong@student.ctuet.edu.vn',
    fullName: 'Trần Văn Đức',
    role: ROLES.DEPUTY_DEPARTMENT_HEAD,
    department: 'Phòng Đào tạo',
  },
  {
    email: 'truongkhoa@student.ctuet.edu.vn',
    fullName: 'PGS.TS. Nguyễn Văn Hùng',
    role: ROLES.FACULTY_MANAGER,
    faculty: 'Khoa Công nghệ Thông tin',
  },
  {
    email: 'photruongkhoa@student.ctuet.edu.vn',
    fullName: 'TS. Phạm Minh Tuấn',
    role: ROLES.DEPUTY_FACULTY_MANAGER,
    faculty: 'Khoa Công nghệ Thông tin',
  },
  {
    email: 'truongbomon@student.ctuet.edu.vn',
    fullName: 'ThS. Lê Thanh Hương',
    role: ROLES.DEPARTMENT_CHAIR,
    department: 'Bộ môn Khoa học Máy tính',
  },
  {
    email: 'photruongbomon@student.ctuet.edu.vn',
    fullName: 'ThS. Hoàng Văn Nam',
    role: ROLES.DEPUTY_DEPARTMENT_CHAIR,
    department: 'Bộ môn Khoa học Máy tính',
  },
  {
    email: 'nthoahttt2211016@student.ctuet.edu.vn',
    fullName: 'ThS. Trần Quốc Bình',
    role: ROLES.ACADEMIC_ADVISOR,
    department: 'Bộ môn Khoa học Máy tính',
  },
];

const run = async () => {
  await connectDatabase();
  const hashed = await hashPassword(DEFAULT_PASSWORD);

  let created = 0;
  let skipped = 0;

  console.log('\n=== Tài khoản vai trò cán bộ (mật khẩu: Pmtthc@123) ===\n');

  for (const userData of STAFF_ROLE_USERS) {
    const exists = await User.findOne({ email: userData.email });
    if (exists) {
      skipped++;
      console.log(`[SKIP] ${userData.email} — đã tồn tại (${ROLE_LABELS[exists.role]})`);
      continue;
    }

    await User.create({
      ...userData,
      password: hashed,
      isActive: true,
    });
    created++;
    console.log(`[OK]   ${userData.email} — ${ROLE_LABELS[userData.role]}`);
  }

  console.log(`\nTạo mới: ${created}, bỏ qua: ${skipped}\n`);
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
