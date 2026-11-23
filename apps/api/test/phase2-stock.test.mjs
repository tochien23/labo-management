import test from 'node:test';
import assert from 'node:assert/strict';

import {
  METAL_BOM,
  NON_METAL_BOM,
  StockTransactionType,
  OrderType,
} from '../../../packages/shared/dist/index.js';

test('Phase 2 [Stock]: 1. Xác thực định mức BOM cho phục hình nha khoa', () => {
  // Kiểm tra định mức răng kim loại
  assert.equal(METAL_BOM.length, 4, 'BOM kim loại phải gồm 4 loại nguyên vật liệu chính');
  const metalSkus = METAL_BOM.map((i) => i.sku);
  assert.ok(metalSkus.includes('GYP-001'), 'Bột thạch cao');
  assert.ok(metalSkus.includes('WAX-001'), 'Sáp nha khoa');
  assert.ok(metalSkus.includes('ALY-001'), 'Hợp kim Co-Cr');
  assert.ok(metalSkus.includes('CER-001'), 'Bột sứ Vita');

  // Kiểm tra định mức răng toàn sứ CAD/CAM
  assert.equal(NON_METAL_BOM.length, 4, 'BOM toàn sứ phải gồm 4 loại vật tư');
  const nonMetalSkus = NON_METAL_BOM.map((i) => i.sku);
  assert.ok(nonMetalSkus.includes('ZIR-001'), 'Phôi sứ Zirconia');
  assert.ok(nonMetalSkus.includes('CLN-001'), 'Dung dịch tẩy rửa');
});

test('Phase 2 [Stock]: 2. Tự động tính toán lượng tiêu hao theo số lượng răng (Auto-Deduct Calculation)', () => {
  // Giả lập ca phục hình cầu 3 răng kim loại (3 units)
  const unitsCount = 3;
  const calculatedDeductions = METAL_BOM.map((item) => ({
    sku: item.sku,
    totalDeduction: Number((item.standard_qty_per_unit * unitsCount).toFixed(3)),
    unit: item.unit,
  }));

  // Hợp kim Co-Cr: 6.0g * 3 = 18.0g
  const alloyDeduct = calculatedDeductions.find((d) => d.sku === 'ALY-001');
  assert.equal(alloyDeduct.totalDeduction, 18.0);
  assert.equal(alloyDeduct.unit, 'g');

  // Bột sứ Vita: 2.5g * 3 = 7.5g
  const cerDeduct = calculatedDeductions.find((d) => d.sku === 'CER-001');
  assert.equal(cerDeduct.totalDeduction, 7.5);

  // Sáp: 0.03kg * 3 = 0.09kg
  const waxDeduct = calculatedDeductions.find((d) => d.sku === 'WAX-001');
  assert.equal(waxDeduct.totalDeduction, 0.09);
});

test('Phase 2 [Stock]: 3. Mô phỏng Trừ kho tự động & Ghi nhận lịch sử giao dịch (Audit Trail)', () => {
  const inventory = {
    'ALY-001': { id: 'm1', name: 'Hợp kim Co-Cr', quantity: 50.0, unit: 'g', min_threshold: 10.0 },
    'CER-001': { id: 'm2', name: 'Bột sứ Vita', quantity: 20.0, unit: 'g', min_threshold: 5.0 },
  };

  const auditLog = [];

  function deductForOrder(orderCode, sku, qtyNeeded) {
    const item = inventory[sku];
    assert.ok(item, `Vật liệu ${sku} phải có trong kho`);

    if (item.quantity < qtyNeeded) {
      throw new Error(`Số lượng tồn kho không đủ (Hiện còn: ${item.quantity} ${item.unit})`);
    }

    const before = item.quantity;
    item.quantity = Number((item.quantity - qtyNeeded).toFixed(3));
    const after = item.quantity;

    const tx = {
      sku,
      type: StockTransactionType.OUT,
      quantity: qtyNeeded,
      reference: orderCode,
      quantity_before: before,
      quantity_after: after,
      created_at: new Date(),
    };
    auditLog.push(tx);
    return tx;
  }

  // Thực hiện trừ kho cho đơn ORD-001
  const tx1 = deductForOrder('ORD-001', 'ALY-001', 15.0);
  assert.equal(tx1.quantity_before, 50.0);
  assert.equal(tx1.quantity_after, 35.0);
  assert.equal(inventory['ALY-001'].quantity, 35.0);

  // Kiểm tra nhật ký giao dịch
  assert.equal(auditLog.length, 1);
  assert.equal(auditLog[0].reference, 'ORD-001');
});

test('Phase 2 [Stock]: 4. Chặn xuất vượt mức tồn kho (Overdraw Protection)', () => {
  const stockItem = { quantity: 5.0, unit: 'khối' };

  function tryExport(requested) {
    if (stockItem.quantity < requested) {
      throw new Error(`Số lượng tồn kho không đủ (Hiện còn: ${stockItem.quantity} ${stockItem.unit})`);
    }
    stockItem.quantity -= requested;
  }

  // Thử xuất 10 khối khi chỉ còn 5 khối
  assert.throws(() => tryExport(10.0), /Số lượng tồn kho không đủ/);
  // Số lượng trong kho không bị thay đổi bậy
  assert.equal(stockItem.quantity, 5.0);
});

test('Phase 2 [Stock]: 5. Thuật toán lọc và cảnh báo vật liệu sắp hết (Low-Stock Alerting)', () => {
  const materials = [
    { name: 'Sáp', quantity: 1.2, min_threshold: 1.0 }, // Đủ hàng
    { name: 'Khối Zirconia', quantity: 2.0, min_threshold: 3.0 }, // DƯỚI NGƯỠNG
    { name: 'Hợp kim', quantity: 8.0, min_threshold: 10.0 }, // DƯỚI NGƯỠNG
    { name: 'Thạch cao', quantity: 15.0, min_threshold: 5.0 }, // Đủ hàng
  ];

  const lowStockItems = materials.filter((m) => m.quantity <= m.min_threshold);

  assert.equal(lowStockItems.length, 2, 'Phải phát hiện chính xác 2 mặt hàng sắp hết');
  assert.ok(lowStockItems.some((m) => m.name === 'Khối Zirconia'));
  assert.ok(lowStockItems.some((m) => m.name === 'Hợp kim'));
});

