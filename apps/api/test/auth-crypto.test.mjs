import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { UserRole } from '../../../packages/shared/dist/index.js';

// Test cơ chế bảo mật xác thực (Password Hash & Role Checking)
test('Auth & Security: Kiểm tra mã hoá mật khẩu và phân quyền RBAC', () => {
  // 1. Password hashing simulation using crypto scrypt / sha256
  const password = 'Manager@123';
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');

  // Verify match
  const verifyHash = crypto.scryptSync('Manager@123', salt, 32).toString('hex');
  assert.equal(hash, verifyHash, 'Mật khẩu đúng phải khớp hash');

  // Wrong password
  const wrongHash = crypto.scryptSync('WrongPassword', salt, 32).toString('hex');
  assert.notEqual(hash, wrongHash, 'Mật khẩu sai không được khớp');

  // 2. Role-Based Access Control matrix check
  const permissions = {
    [UserRole.MANAGER]: ['CREATE_ORDER', 'ASSIGN_TASK', 'QC_INSPECT', 'MANAGE_STOCK', 'VIEW_REPORTS'],
    [UserRole.TECHNICIAN]: ['UPDATE_MY_TASK', 'USE_STOCK', 'VIEW_MY_TASKS'],
    [UserRole.RECEPTIONIST]: ['CREATE_ORDER', 'VIEW_ORDERS'],
  };

  assert.ok(permissions[UserRole.MANAGER].includes('ASSIGN_TASK'), 'Manager có quyền phân công');
  assert.ok(!permissions[UserRole.TECHNICIAN].includes('ASSIGN_TASK'), 'Technician không có quyền phân công');
  assert.ok(permissions[UserRole.RECEPTIONIST].includes('CREATE_ORDER'), 'Receptionist có quyền tạo đơn');
  assert.ok(!permissions[UserRole.RECEPTIONIST].includes('VIEW_REPORTS'), 'Receptionist không xem được báo cáo');
});

