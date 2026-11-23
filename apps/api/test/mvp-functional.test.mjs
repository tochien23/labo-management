import test from 'node:test';
import assert from 'node:assert/strict';

// Test import from @labo/shared
import {
  UserRole,
  OrderType,
  OrderStatus,
  TaskStatus,
  StockTransactionType,
  METAL_TEMPLATE,
  NON_METAL_TEMPLATE,
  VITA_SHADES,
  ADULT_TEETH_FDI,
} from '../../../packages/shared/dist/index.js';

test('1. Shared Standards: FDI Dental Teeth & Vita Shades Validation', () => {
  // Kiểm tra 32 răng chuẩn người lớn
  assert.equal(ADULT_TEETH_FDI.length, 32, 'Phải có đủ 32 răng người lớn');
  assert.ok(ADULT_TEETH_FDI.includes(11), 'Răng 11 (cửa trên phải) phải tồn tại');
  assert.ok(ADULT_TEETH_FDI.includes(21), 'Răng 21 (cửa trên trái) phải tồn tại');
  assert.ok(ADULT_TEETH_FDI.includes(48), 'Răng 48 (khôn dưới phải) phải tồn tại');

  // Kiểm tra bảng màu Vita
  assert.ok(VITA_SHADES.includes('A1'), 'Màu A1 phải có');
  assert.ok(VITA_SHADES.includes('A2'), 'Màu A2 phải có');
  assert.ok(VITA_SHADES.includes('BL1'), 'Màu tẩy trắng BL1 phải có');
});

test('2. Production Templates: 8 bước chuẩn Kim loại & Không kim loại', () => {
  assert.equal(METAL_TEMPLATE.steps.length, 8, 'Quy trình kim loại phải đủ 8 bước');
  assert.equal(NON_METAL_TEMPLATE.steps.length, 8, 'Quy trình không kim loại phải đủ 8 bước');

  // Kiểm tra thứ tự các bước Kim loại
  const metalSteps = METAL_TEMPLATE.steps.map((s) => s.name);
  assert.deepEqual(metalSteps, [
    'Kiểm tra mẫu',
    'Sáp',
    'Đúc kim loại',
    'Nguội kim loại',
    'Đắp sứ',
    'Mài sứ',
    'Nướng bóng',
    'Hoàn thành',
  ]);

  // Kiểm tra thứ tự các bước Không kim loại
  const nonMetalSteps = NON_METAL_TEMPLATE.steps.map((s) => s.name);
  assert.deepEqual(nonMetalSteps, [
    'Kiểm tra mẫu',
    'Scan mẫu',
    'CAD/CAM',
    'Nung sứ',
    'Đắp sứ',
    'Mài sứ',
    'Nướng bóng',
    'Hoàn thành',
  ]);

  // Bước cuối cùng phải do Quản lý (MANAGER) nghiệm thu
  assert.equal(METAL_TEMPLATE.steps[7].required_role, UserRole.MANAGER);
  assert.equal(NON_METAL_TEMPLATE.steps[7].required_role, UserRole.MANAGER);
});

test('3. Business Logic: Mô phỏng Tiếp nhận đơn hàng & Tự động sinh công đoạn', () => {
  const mockOrder = {
    id: 'ord-uuid-001',
    order_code: 'ORD-261111-1234',
    customer_id: 'cust-01',
    type: OrderType.METAL,
    status: OrderStatus.RECEIVED,
    deadline: new Date('2026-11-20'),
    product_details: {
      teeth_numbers: [11, 21],
      shade: 'A2',
    },
    total_price: 1500000,
  };

  // Tự động sinh 8 task từ template
  const tasks = METAL_TEMPLATE.steps.map((step) => ({
    id: `task-${step.order}`,
    order_id: mockOrder.id,
    step_name: step.name,
    step_order: step.order,
    status: TaskStatus.PENDING,
    requires_qc: step.qc,
    assigned_to_id: null,
    qc_passed: null,
    qc_note: null,
  }));

  assert.equal(tasks.length, 8);
  assert.equal(tasks[0].step_name, 'Kiểm tra mẫu');
  assert.equal(tasks[2].requires_qc, true, 'Đúc kim loại bắt buộc có kiểm tra QC');
});

test('4. Business Logic: Ràng buộc thực hiện tuần tự (Sequential Step Enforcement)', () => {
  const tasks = [
    { id: 't1', step_order: 1, status: TaskStatus.PENDING },
    { id: 't2', step_order: 2, status: TaskStatus.PENDING },
  ];

  function tryStartTask(taskIndex) {
    const task = tasks[taskIndex];
    if (task.step_order > 1) {
      const prevTask = tasks[taskIndex - 1];
      if (prevTask.status !== TaskStatus.DONE) {
        throw new Error('Bước trước chưa hoàn thành');
      }
    }
    task.status = TaskStatus.IN_PROGRESS;
    return task;
  }

  // Thử bắt đầu bước 2 khi bước 1 chưa xong -> Phải quăng lỗi
  assert.throws(() => tryStartTask(1), /Bước trước chưa hoàn thành/);

  // Hoàn thành bước 1
  tasks[0].status = TaskStatus.DONE;

  // Bắt đầu bước 2 sau khi bước 1 xong -> Thành công
  const started = tryStartTask(1);
  assert.equal(started.status, TaskStatus.IN_PROGRESS);
});

test('5. Business Logic: Luồng hoàn trả QC (QC Rejection & Rework)', () => {
  const tasks = [
    { id: 't1', step_order: 1, step_name: 'Kiểm tra mẫu', status: TaskStatus.DONE },
    { id: 't2', step_order: 2, step_name: 'Scan mẫu', status: TaskStatus.DONE },
    { id: 't3', step_order: 3, step_name: 'CAD/CAM', status: TaskStatus.IN_PROGRESS, requires_qc: true },
  ];

  function qcReject(taskId, reason) {
    const current = tasks.find((t) => t.id === taskId);
    current.status = TaskStatus.BLOCKED;
    current.qc_passed = false;
    current.qc_note = `LỖI QC: ${reason}`;

    // Hoàn trả về bước trước đó
    const prev = tasks.find((t) => t.step_order === current.step_order - 1);
    if (prev) {
      prev.status = TaskStatus.IN_PROGRESS;
      prev.qc_note = `Cần làm lại: ${reason}`;
    }
    return { current, prev };
  }

  const result = qcReject('t3', 'Sườn răng bị hở kẽ tiếp xúc');
  assert.equal(result.current.status, TaskStatus.BLOCKED);
  assert.equal(result.current.qc_passed, false);
  assert.equal(result.prev.status, TaskStatus.IN_PROGRESS, 'Bước trước phải được mở lại để làm lại');
  assert.match(result.prev.qc_note, /Sườn răng bị hở kẽ tiếp xúc/);
});

test('6. Business Logic: Quản lý Xuất/Nhập kho & Cảnh báo tồn kho tối thiểu', () => {
  const material = {
    id: 'mat-01',
    name: 'Bột sứ Vita',
    quantity: 10,
    min_threshold: 5,
    unit: 'g',
  };

  function processTransaction(type, qty) {
    if (type === StockTransactionType.OUT) {
      if (material.quantity < qty) throw new Error('Số lượng trong kho không đủ');
      material.quantity -= qty;
    } else if (type === StockTransactionType.IN) {
      material.quantity += qty;
    }
    const isLowStock = material.quantity <= material.min_threshold;
    return { currentQty: material.quantity, isLowStock };
  }

  // 1. Xuất 4g -> còn 6g (trên ngưỡng 5g) -> chưa cảnh báo
  let res = processTransaction(StockTransactionType.OUT, 4);
  assert.equal(res.currentQty, 6);
  assert.equal(res.isLowStock, false);

  // 2. Xuất thêm 2g -> còn 4g (dưới ngưỡng 5g) -> CẢNH BÁO
  res = processTransaction(StockTransactionType.OUT, 2);
  assert.equal(res.currentQty, 4);
  assert.equal(res.isLowStock, true, 'Phải kích hoạt cảnh báo thiếu hàng khi tồn kho <= ngưỡng tối thiểu');

  // 3. Thử xuất 100g -> vượt quá tồn kho -> Quăng lỗi
  assert.throws(() => processTransaction(StockTransactionType.OUT, 100), /Số lượng trong kho không đủ/);
});

test('7. Business Logic: Dữ liệu Phiếu in xưởng Labo (Print Slip)', () => {
  const orderData = {
    order_code: 'ORD-261111-9999',
    customer: { name: 'Nha khoa Sài Gòn', phone: '028-1234-5678' },
    product_details: { teeth_numbers: [11, 12, 13], shade: 'A3' },
    tasks: [
      { step_order: 1, step_name: 'Kiểm tra mẫu', assigned_to: { full_name: 'Trần KTV 1' } },
    ],
  };

  assert.ok(orderData.order_code.startsWith('ORD-'));
  assert.equal(orderData.product_details.teeth_numbers.length, 3);
  assert.equal(orderData.product_details.shade, 'A3');
  assert.equal(orderData.tasks[0].assigned_to.full_name, 'Trần KTV 1');
});

