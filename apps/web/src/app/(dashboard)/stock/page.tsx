'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { stockApi } from '@/lib/api/stock';
import { useAuthStore } from '@/lib/store/auth-store';
import { UserRole, StockTransactionType, METAL_BOM, NON_METAL_BOM } from '@labo/shared';
import { Plus, AlertTriangle, ArrowDownUp, History, Layers, Package, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { format } from 'date-fns';
import { TableRowSkeleton } from '@/components/ui/skeleton';

export default function StockPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<'inventory' | 'history' | 'bom'>('inventory');
  const [showTx, setShowTx] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [filterType, setFilterType] = useState<string>('');

  const { data: materials = [], isLoading } = useQuery({ queryKey: ['materials'], queryFn: stockApi.getMaterials });
  const { data: lowStock = [] } = useQuery({ queryKey: ['low-stock'], queryFn: stockApi.getLowStock });
  const { data: transactions = [] } = useQuery({
    queryKey: ['stock-transactions', filterType],
    queryFn: () => stockApi.getAllTransactions(filterType ? { type: filterType as StockTransactionType } : undefined),
    enabled: activeTab === 'history',
  });

  const txMutation = useMutation({
    mutationFn: stockApi.createTransaction,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['materials'] });
      qc.invalidateQueries({ queryKey: ['low-stock'] });
      qc.invalidateQueries({ queryKey: ['stock-transactions'] });
      setShowTx(null);
    },
  });

  const addMaterialMutation = useMutation({
    mutationFn: stockApi.createMaterial,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['materials'] });
      setShowAdd(false);
    },
  });

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100">Quản lý Kho & Định mức Vật liệu</h1>
          <p className="text-gray-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">Kiểm soát xuất nhập tồn, tự động hóa định mức BOM và cảnh báo thiếu hàng</p>
        </div>
        {user?.role === UserRole.MANAGER && (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 bg-sky-600 text-white px-3.5 sm:px-4 py-2 rounded-lg hover:bg-sky-700 transition text-xs sm:text-sm font-medium shadow-sm self-start sm:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" /> Thêm vật liệu mới
          </button>
        )}
      </div>

      {/* Low stock alert banner */}
      {lowStock.length > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-500 dark:text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-800 dark:text-rose-200 text-sm">
              Cảnh báo thiếu hàng: {lowStock.length} loại vật liệu dưới ngưỡng tồn kho an toàn!
            </p>
            <p className="text-xs text-rose-600 dark:text-rose-400 mt-0.5">
              {lowStock.map((m: any) => `${m.name} (còn ${m.quantity} ${m.unit} / tối thiểu ${m.min_threshold})`).join(' • ')}
            </p>
          </div>
        </div>
      )}

      {/* Tabs with Horizontal Scroll on Mobile */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto flex-nowrap">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition shrink-0 ${activeTab === 'inventory' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
        >
          <Package className="w-4 h-4" /> Danh mục Tồn kho
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition shrink-0 ${activeTab === 'history' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
        >
          <History className="w-4 h-4" /> Nhật ký Xuất / Nhập ({transactions.length})
        </button>
        <button
          onClick={() => setActiveTab('bom')}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition shrink-0 ${activeTab === 'bom' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
        >
          <Layers className="w-4 h-4" /> Định mức tiêu hao (BOM)
        </button>
      </div>

      {/* Tab 1: Current Inventory */}
      {activeTab === 'inventory' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-slate-400 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Tên vật liệu</th>
                <th className="text-left px-4 py-3">Mã SKU</th>
                <th className="text-right px-4 py-3">Số lượng tồn</th>
                <th className="text-right px-4 py-3">Ngưỡng tối thiểu</th>
                <th className="text-right px-4 py-3">Đơn giá</th>
                <th className="text-left px-4 py-3">Tình trạng</th>
                <th className="px-4 py-3 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRowSkeleton key={idx} columns={7} />
                ))
              ) : (
                materials.map((m: any) => {
                  const isLow = Number(m.quantity) <= Number(m.min_threshold);
                  return (
                    <tr key={m.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3 font-semibold text-gray-800 dark:text-slate-200">{m.name}</td>
                      <td className="px-4 py-3 text-gray-400 dark:text-slate-500 text-xs font-mono">{m.sku}</td>
                      <td className={`px-4 py-3 text-right font-bold ${isLow ? 'text-rose-600 dark:text-rose-400' : 'text-gray-800 dark:text-slate-200'}`}>
                        {m.quantity} {m.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-400 dark:text-slate-500 text-xs">{m.min_threshold} {m.unit}</td>
                      <td className="px-4 py-3 text-right text-xs font-medium text-gray-700 dark:text-slate-300">
                        {Number(m.unit_price).toLocaleString('vi-VN')} ₫
                      </td>
                      <td className="px-4 py-3">
                        {isLow ? (
                          <span className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-0.5 rounded font-medium border border-rose-100 dark:border-rose-900/60">
                            <AlertTriangle className="w-3 h-3" /> Cảnh báo sắp hết
                          </span>
                        ) : (
                          <span className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded font-medium border border-emerald-100 dark:border-emerald-900/60">
                            Đủ hàng an toàn
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => setShowTx(m.id)}
                          className="inline-flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 font-medium"
                        >
                          <ArrowDownUp className="w-3.5 h-3.5" /> Xuất / Nhập
                        </button>
                      </td>
                    </tr>
                  );
                }))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* Tab 2: Transaction History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex gap-2 items-center overflow-x-auto pb-1 flex-nowrap">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase shrink-0">Lọc theo loại:</span>
            {['', 'IN', 'OUT', 'ADJUST'].map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1 rounded text-xs font-semibold transition shrink-0 ${filterType === t
                  ? 'bg-slate-800 dark:bg-sky-600 text-white'
                  : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
              >
                {t === '' ? 'Tất cả' : t === 'IN' ? 'Nhập kho (+)' : t === 'OUT' ? 'Xuất kho (-)' : 'Kiểm kê (=)'}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[700px]">
                <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="text-left px-4 py-3">Thời gian</th>
                    <th className="text-left px-4 py-3">Loại giao dịch</th>
                    <th className="text-left px-4 py-3">Vật liệu</th>
                    <th className="text-right px-4 py-3">Số lượng</th>
                    <th className="text-right px-4 py-3">Tồn trước/sau</th>
                    <th className="text-left px-4 py-3">Mã đơn / Ghi chú</th>
                    <th className="text-left px-4 py-3">Người thực hiện</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {transactions.map((tx: any) => {
                    const isOut = tx.type === StockTransactionType.OUT;
                    const isIn = tx.type === StockTransactionType.IN;

                    return (
                      <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition">
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                          {format(new Date(tx.created_at), 'dd/MM/yyyy HH:mm')}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded font-semibold ${isIn ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' :
                              isOut ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300'
                              }`}
                          >
                            {isIn ? <ArrowDownLeft className="w-3 h-3" /> : isOut ? <ArrowUpRight className="w-3 h-3" /> : null}
                            {isIn ? 'Nhập kho' : isOut ? 'Xuất kho' : 'Điều chỉnh'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">{tx.material?.name}</td>
                        <td className={`px-4 py-3 text-right font-bold ${isOut ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                          {isOut ? '-' : '+'}{tx.quantity} {tx.material?.unit}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-slate-400 dark:text-slate-500 font-mono">
                          {tx.quantity_before} → <span className="text-slate-800 dark:text-slate-200 font-bold">{tx.quantity_after}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {tx.reference && <span className="font-mono font-bold text-sky-700 dark:text-sky-400 mr-1.5">[{tx.reference}]</span>}
                          {tx.note || '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{tx.created_by?.full_name || 'Hệ thống'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {transactions.length === 0 && (
              <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-sm">Chưa có giao dịch kho nào được ghi nhận</div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Bill of Materials (BOM) */}
      {activeTab === 'bom' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-gray-800 dark:text-slate-100 text-base">Định mức Phục hình Kim loại</h3>
                <p className="text-xs text-gray-400 dark:text-slate-500">Định mức tiêu hao tính trên 1 đơn vị răng phục hình</p>
              </div>
              <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded font-semibold">METAL_BOM</span>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase font-semibold">
                <tr>
                  <th className="text-left px-3 py-2">Mã SKU</th>
                  <th className="text-left px-3 py-2">Tên vật liệu</th>
                  <th className="text-right px-3 py-2">Định mức / răng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {METAL_BOM.map((b) => (
                  <tr key={b.sku}>
                    <td className="px-3 py-2.5 font-mono text-slate-400 dark:text-slate-500">{b.sku}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">{b.name}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-sky-700 dark:text-sky-400">
                      {b.standard_qty_per_unit} {b.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-gray-800 dark:text-slate-100 text-base">Định mức Phục hình Toàn sứ CAD/CAM</h3>
                <p className="text-xs text-gray-400 dark:text-slate-500">Định mức tiêu hao tính trên 1 đơn vị răng Zirconia</p>
              </div>
              <span className="text-xs bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 px-2.5 py-1 rounded font-semibold">NON_METAL_BOM</span>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase font-semibold">
                <tr>
                  <th className="text-left px-3 py-2">Mã SKU</th>
                  <th className="text-left px-3 py-2">Tên vật liệu</th>
                  <th className="text-right px-3 py-2">Định mức / răng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {NON_METAL_BOM.map((b) => (
                  <tr key={b.sku}>
                    <td className="px-3 py-2.5 font-mono text-slate-400 dark:text-slate-500">{b.sku}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">{b.name}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-sky-700 dark:text-sky-400">
                      {b.standard_qty_per_unit} {b.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Transaction Modal */}
      {showTx && (
        <StockTxModal
          materialId={showTx}
          material={materials.find((m: any) => m.id === showTx)}
          onClose={() => setShowTx(null)}
          onSubmit={(data: any) => txMutation.mutate(data)}
          loading={txMutation.isPending}
        />
      )}

      {/* Add Material Modal */}
      {showAdd && (
        <AddMaterialModal
          onClose={() => setShowAdd(false)}
          onSubmit={(data: any) => addMaterialMutation.mutate(data)}
          loading={addMaterialMutation.isPending}
        />
      )}
    </div>
  );
}

function StockTxModal({ materialId, material, onClose, onSubmit, loading }: any) {
  const [form, setForm] = useState({ material_id: materialId, type: StockTransactionType.IN, quantity: '', note: '' });
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm border border-gray-100 dark:border-slate-800">
        <h2 className="font-bold text-gray-800 dark:text-slate-100 text-lg mb-4">Giao dịch kho — {material?.name}</h2>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Loại giao dịch</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as StockTransactionType })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value={StockTransactionType.IN}>Nhập kho (+)</option>
              <option value={StockTransactionType.OUT}>Xuất kho (-)</option>
              <option value={StockTransactionType.ADJUST}>Điều chỉnh kiểm kê (=)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
              Số lượng ({material?.unit}) — Hiện còn: {material?.quantity} {material?.unit}
            </label>
            <input
              type="number"
              step="0.001"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              placeholder="0"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Ghi chú / Đơn hàng</label>
            <input
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              placeholder="Lô hàng nhập, xuất cho đơn..."
            />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition">
            Huỷ
          </button>
          <button
            onClick={() => onSubmit({ ...form, quantity: Number(form.quantity) })}
            disabled={!form.quantity || loading}
            className="flex-1 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 transition"
          >
            {loading ? 'Đang xử lý...' : 'Xác nhận'}
          </button>
        </div>
      </div>
    </div>
  );
}

function AddMaterialModal({ onClose, onSubmit, loading }: any) {
  const [form, setForm] = useState({ name: '', sku: '', unit: 'cái', min_threshold: '', unit_price: '', supplier: '' });
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-100 dark:border-slate-800">
        <h2 className="font-bold text-gray-800 dark:text-slate-100 text-lg mb-4">Thêm nguyên vật liệu mới</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Tên vật liệu *</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              placeholder="Bột sứ Vita..."
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Mã SKU *</label>
            <input
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              placeholder="CER-002"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Đơn vị tính</label>
            <input
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              placeholder="kg, g, cái..."
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Tồn kho tối thiểu</label>
            <input
              type="number"
              value={form.min_threshold}
              onChange={(e) => setForm({ ...form, min_threshold: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              placeholder="10"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Đơn vị giá (₫)</label>
            <input
              type="number"
              value={form.unit_price}
              onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              placeholder="150000"
            />
          </div>
          <div className="col-span-2">
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Nhà cung cấp</label>
            <input
              value={form.supplier}
              onChange={(e) => setForm({ ...form, supplier: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              placeholder="Công ty thiết bị nha khoa..."
            />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition">
            Huỷ
          </button>
          <button
            onClick={() => onSubmit({ ...form, min_threshold: Number(form.min_threshold), unit_price: Number(form.unit_price) })}
            disabled={!form.name || !form.sku || loading}
            className="flex-1 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 transition"
          >
            {loading ? 'Đang thêm...' : 'Lưu vật liệu'}
          </button>
        </div>
      </div>
    </div>
  );
}
