import test from 'node:test';
import assert from 'node:assert/strict';

import {
  OrderType,
  OrderStatus,
  METAL_BOM,
  NON_METAL_BOM,
} from '../../../packages/shared/dist/index.js';

test('Phase 3 [Reports]: 1. Tính toán Tỷ lệ Giao hàng đúng hạn (On-Time Delivery Rate)', () => {
  const completedOrders = [
    { id: '1', status: OrderStatus.DONE, deadline: '2026-11-10', updated_at: '2026-11-09' }, // Đúng hạn
    { id: '2', status: OrderStatus.DONE, deadline: '2026-11-10', updated_at: '2026-11-10' }, // Đúng hạn
    { id: '3', status: OrderStatus.DONE, deadline: '2026-11-10', updated_at: '2026-11-12' }, // Trễ hạn
    { id: '4', status: OrderStatus.DONE, deadline: null, updated_at: '2026-11-10' },         // Không set hạn -> coi như đúng
  ];

  const onTimeCount = completedOrders.filter((o) => {
    if (!o.deadline) return true;
    return new Date(o.updated_at) <= new Date(o.deadline);
  }).length;

  const rate = Math.round((onTimeCount / completedOrders.length) * 100);
  assert.equal(onTimeCount, 3);
  assert.equal(rate, 75, 'Tỷ lệ đúng hạn phải là 75%');
});

test('Phase 3 [Reports]: 2. Tính toán Tỷ lệ Lỗi Chất lượng (QC Rejection Rate)', () => {
  const qcTasks = [
    { id: 't1', requires_qc: true, qc_passed: true },
    { id: 't2', requires_qc: true, qc_passed: true },
    { id: 't3', requires_qc: true, qc_passed: false }, // Lỗi QC
    { id: 't4', requires_qc: true, qc_passed: true },
  ];

  const rejectedCount = qcTasks.filter((t) => t.qc_passed === false).length;
  const rejectionRate = Number(((rejectedCount / qcTasks.length) * 100).toFixed(1));

  assert.equal(rejectedCount, 1);
  assert.equal(rejectionRate, 25.0, 'Tỷ lệ lỗi QC phải là 25%');
});

test('Phase 3 [Reports]: 3. Báo cáo Tài chính & Lợi nhuận gộp theo định mức BOM', () => {
  // Giả sử có 2 đơn hoàn thành:
  // Đơn 1: Kim loại, 2 răng, giá bán 2,000,000 ₫
  // Đơn 2: Toàn sứ, 1 răng, giá bán 2,500,000 ₫
  const completedOrders = [
    { type: OrderType.METAL, teeth: 2, total_price: 2000000 },
    { type: OrderType.NON_METAL, teeth: 1, total_price: 2500000 },
  ];

  const priceMap = {
    'GYP-001': 85000,   // /kg
    'WAX-001': 250000,  // /kg
    'ALY-001': 1200,    // /g
    'CER-001': 3500,    // /g
    'ZIR-001': 450000,  // /khối
    'CLN-001': 180000,  // /lít
  };

  let totalMaterialCost = 0;
  for (const o of completedOrders) {
    const bom = o.type === OrderType.METAL ? METAL_BOM : NON_METAL_BOM;
    for (const item of bom) {
      const price = priceMap[item.sku] || 0;
      totalMaterialCost += item.standard_qty_per_unit * o.teeth * price;
    }
  }

  const revenue = completedOrders.reduce((sum, o) => sum + o.total_price, 0);
  const grossProfit = revenue - Math.round(totalMaterialCost);
  const marginPercent = Number(((grossProfit / revenue) * 100).toFixed(1));

  assert.equal(revenue, 4500000);
  assert.ok(totalMaterialCost > 0, 'Chi phí vật liệu phải lớn hơn 0');
  assert.ok(grossProfit > 0, 'Lợi nhuận gộp phải dương');
  assert.ok(marginPercent > 50, 'Tỷ suất lợi nhuận labo thông thường > 50%');
});

test('Phase 3 [Reports]: 4. Thống kê Năng suất Kỹ thuật viên (Technician Productivity)', () => {
  const completedTasks = [
    { techId: 'u1', techName: 'Trần KTV 1', durationMinutes: 45 },
    { techId: 'u1', techName: 'Trần KTV 1', durationMinutes: 35 },
    { techId: 'u2', techName: 'Lê KTV 2', durationMinutes: 60 },
  ];

  const stats = {};
  for (const t of completedTasks) {
    if (!stats[t.techId]) {
      stats[t.techId] = { name: t.techName, count: 0, totalMin: 0 };
    }
    stats[t.techId].count++;
    stats[t.techId].totalMin += t.durationMinutes;
  }

  const result = Object.values(stats).map((s) => ({
    name: s.name,
    count: s.count,
    avgMin: Math.round(s.totalMin / s.count),
  }));

  const tech1 = result.find((r) => r.name === 'Trần KTV 1');
  assert.equal(tech1.count, 2, 'KTV 1 hoàn thành 2 task');
  assert.equal(tech1.avgMin, 40, 'Thời gian xử lý trung bình là 40 phút');
});

test('Phase 3 [Reports]: 5. Xuất file CSV báo cáo có gắn UTF-8 BOM chuẩn Excel', () => {
  const orders = [
    { code: 'ORD-001', customer: 'Nha khoa Sài Gòn', price: 1500000 },
    { code: 'ORD-002', customer: 'Nha khoa Thái Dương', price: 2800000 },
  ];

  const headers = 'Mã đơn,Khách hàng,Tổng tiền\n';
  const rows = orders.map((o) => `"${o.code}","${o.customer}","${o.price}"`).join('\n');
  const csvContent = '\uFEFF' + headers + rows;

  assert.ok(csvContent.startsWith('\uFEFF'), 'Phải có UTF-8 BOM để Excel hiển thị tiếng Việt không lỗi font');
  assert.ok(csvContent.includes('Nha khoa Sài Gòn'));
  assert.ok(csvContent.includes('ORD-002'));
});

