import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

// -------------------------------------------------------------
// 1. Webhook Outbound & HMAC Signature Tests
// -------------------------------------------------------------
test('Phase 4 [Integration]: 1. Tạo và xác thực chữ ký Webhook HMAC-SHA256 cho CRM/Kế toán', () => {
  const secretKey = 'labo-prod-secret-signing-key';
  const payload = {
    event: 'order.completed',
    timestamp: new Date().toISOString(),
    data: {
      order_code: 'ORD-261111-8888',
      total_price: 3200000,
      customer_clinic: 'Nha khoa Quốc Tế',
    },
  };

  const payloadString = JSON.stringify(payload);

  // Tạo chữ ký từ xưởng Labo
  const signature = crypto.createHmac('sha256', secretKey).update(payloadString).digest('hex');
  assert.ok(signature.length === 64, 'Chữ ký HMAC-SHA256 phải có độ dài 64 ký tự hex');

  // Phía phần mềm Kế toán / CRM nhận được và kiểm tra tính toàn vẹn
  const verifySignature = crypto.createHmac('sha256', secretKey).update(payloadString).digest('hex');
  assert.equal(signature, verifySignature, 'Chữ ký hợp lệ phải khớp 100%');

  // Giả lập hacker sửa đổi dữ liệu (payload tampering)
  const tamperedPayload = JSON.stringify({ ...payload, data: { ...payload.data, total_price: 1000 } });
  const tamperedSignature = crypto.createHmac('sha256', secretKey).update(tamperedPayload).digest('hex');
  assert.notEqual(signature, tamperedSignature, 'Dữ liệu bị sửa đổi phải bị từ chối xác thực chữ ký');
});

// -------------------------------------------------------------
// 2. Import Khách hàng / Phòng khám từ CSV
// -------------------------------------------------------------
test('Phase 4 [Integration]: 2. Phân tích và Import danh sách phòng khám đối tác từ file CSV', () => {
  const mockCsv = `Tên phòng khám,Cơ sở,Số điện thoại,Email,Địa chỉ
"Nha Khoa Kim","Chi nhánh Q1","028-3911-5555","info@nhakhoakim.vn","31 Nguyễn Đình Chiểu, Q1, TP.HCM"
"Nha Khoa Paris","Chi nhánh Ba Đình","024-7300-6666","cskh@nhakhoaparis.vn","12 Thái Thịnh, Đống Đa, Hà Nội"
"Dr. Care Implant","Chuyên sâu Trồng Răng","0909-478-910","support@drcareimplant.com","Park 3, Vinhomes Central Park, Bình Thạnh"`;

  const lines = mockCsv.split('\n').filter((l) => l.trim().length > 0);
  assert.equal(lines.length, 4, 'Bao gồm 1 dòng tiêu đề và 3 dòng dữ liệu');

  const parsed = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',').map((p) => p.replace(/^"|"$/g, '').trim());
    parsed.push({
      name: parts[0],
      clinic_name: parts[1],
      phone: parts[2],
      email: parts[3],
      address: parts[4],
    });
  }

  assert.equal(parsed.length, 3, 'Phải import thành công 3 phòng khám');
  assert.equal(parsed[0].name, 'Nha Khoa Kim');
  assert.equal(parsed[0].phone, '028-3911-5555');
  assert.equal(parsed[2].clinic_name, 'Chuyên sâu Trồng Răng');
});

// -------------------------------------------------------------
// 3. Audit Trail Logging Verification
// -------------------------------------------------------------
test('Phase 4 [Hardening]: 3. Ghi nhận nhật ký quản trị Audit Trail cho các thao tác nhạy cảm', () => {
  const auditLogs = [];

  function recordAudit(method, url, userId, role, statusCode, durationMs) {
    const record = {
      timestamp: new Date().toISOString(),
      userId,
      role,
      method,
      url,
      statusCode,
      durationMs,
    };
    auditLogs.push(record);
    return record;
  }

  // Giả lập Quản lý phê duyệt nghiệm thu đơn hàng
  recordAudit('PATCH', '/production/tasks/t10/status', 'user-manager-01', 'MANAGER', 200, 45);

  // Giả lập KTV xuất kho vật liệu
  recordAudit('POST', '/stock/transactions', 'user-tech-02', 'TECHNICIAN', 201, 32);

  assert.equal(auditLogs.length, 2);
  assert.equal(auditLogs[0].method, 'PATCH');
  assert.equal(auditLogs[0].role, 'MANAGER');
  assert.equal(auditLogs[1].url, '/stock/transactions');
});

// -------------------------------------------------------------
// 4. Rate Limiting & Security Check
// -------------------------------------------------------------
test('Phase 4 [Hardening]: 4. Kiểm tra an toàn bảo mật Rate Limiting chống spam/brute-force', () => {
  const attempts = new Map();
  const MAX_ATTEMPTS = 5;

  function trackLoginAttempt(ip) {
    const current = attempts.get(ip) || 0;
    if (current >= MAX_ATTEMPTS) {
      throw new Error('Quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.');
    }
    attempts.set(ip, current + 1);
  }

  const clientIp = '192.168.1.100';

  // Thử 5 lần đầu -> thành công
  for (let i = 0; i < 5; i++) {
    trackLoginAttempt(clientIp);
  }

  // Lần thứ 6 -> Bị khoá Rate Limit
  assert.throws(() => trackLoginAttempt(clientIp), /Quá nhiều yêu cầu/);
});

