'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api/orders';
import { customersApi } from '@/lib/api/customers';
import { useAuthStore } from '@/lib/store/auth-store';
import { UserRole, OrderType, OrderStatus } from '@labo/shared';
import { Plus, Eye, LayoutGrid, Printer, Pencil, Clock, CheckCircle2, AlertTriangle, AlertCircle, X, Trash2 } from 'lucide-react';
import { format, isPast } from 'date-fns';
import Link from 'next/link';
import { DentalChart, DentalBridge } from '@/components/dental/dental-chart';
import { ShadeSelector } from '@/components/dental/shade-selector';
import { Spinner } from '@/components/ui/spinner';
import { TableRowSkeleton } from '@/components/ui/skeleton';

export default function OrdersPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any>(null);
  const [deletingOrder, setDeletingOrder] = useState<any>(null);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => ordersApi.getAll(),
  });

  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: customersApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: ordersApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['orders'] }); setShowCreate(false); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => ordersApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['orders'] }); setEditingOrder(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => ordersApi.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['orders'] }); setDeletingOrder(null); },
  });

  const canCreate = user?.role === UserRole.MANAGER || user?.role === UserRole.RECEPTIONIST;

  // Đếm đơn trễ hạn để cảnh báo
  const overdueCount = orders.filter((o: any) => {
    if (!o.deadline || o.status === OrderStatus.DONE || o.status === OrderStatus.CANCELLED) return false;
    return isPast(new Date(o.deadline));
  }).length;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Tiêu đề & Nút thao tác */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100">Quản lý Đơn hàng</h1>
          <p className="text-gray-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">Tiếp nhận, phân bổ quy trình và theo dõi sản xuất kỹ thuật số</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <Link
            href="/orders/kanban"
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 px-3.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition text-xs sm:text-sm font-medium shadow-xs"
          >
            <LayoutGrid className="w-4 h-4 text-sky-600 dark:text-sky-400" /> Bảng Kanban
          </Link>
          {canCreate && (
            <button
              onClick={() => setShowCreate(true)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-sky-600 text-white px-3.5 sm:px-4 py-2 rounded-lg hover:bg-sky-700 transition text-xs sm:text-sm font-medium shadow-xs whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Tiếp nhận đơn mới
            </button>
          )}
        </div>
      </div>

      {/* Cảnh báo trễ hạn nếu có */}
      {overdueCount > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-3.5 flex items-center justify-between text-xs text-rose-800 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>Có <strong>{overdueCount}</strong> đơn hàng đã quá hạn giao nhưng chưa hoàn thành!</span>
          </div>
          <span className="font-semibold text-rose-700 dark:text-rose-400">Ưu tiên xử lý</span>
        </div>
      )}

      {/* Bảng danh sách đơn hàng (Bố cục chuẩn như trên ảnh tham khảo) */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-100 dark:border-slate-800 overflow-hidden transition-colors">
        {/* Scroll hint on mobile */}
        <div className="md:hidden px-3.5 py-1.5 bg-sky-50/70 dark:bg-sky-950/40 border-b border-sky-100 dark:border-sky-900/50 flex items-center justify-between text-[11px] text-sky-700 dark:text-sky-300">
          <span>👉 Vuốt ngang bảng để xem đủ 10 cột</span>
          <span className="font-semibold">{orders.length} đơn</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[960px]">
            <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-slate-300 text-xs uppercase border-b border-gray-100 dark:border-slate-800">
              <tr>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap">Số</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap">Nhận lúc</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap">Nha khoa</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap">Bác sĩ</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap">Bệnh nhân</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap min-w-[200px]">Răng & Phục hình</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap">Hẹn giao</th>
                <th className="text-center px-3 py-3 font-semibold whitespace-nowrap w-24">Tiến độ</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap min-w-[180px]">Tiến độ sản xuất</th>
                <th className="px-3.5 py-3 text-center font-semibold whitespace-nowrap w-28">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRowSkeleton key={idx} columns={10} />
                ))
              ) : (
                orders.map((order: any) => {
                  const details = order.product_details || {};
                  const teeth: number[] = details.teeth_numbers || [];
                  const shade: string = details.shade || '';
                  const tasks: any[] = order.tasks || [];
                  
                  // Tính % tiến độ
                  const totalTasks = tasks.length || 8;
                  const completedTasks = tasks.filter((t: any) => t.status === 'DONE').length;
                  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
                  
                  // Kiểm tra quá hạn
                  const isOverdue = order.deadline && isPast(new Date(order.deadline)) && order.status !== OrderStatus.DONE && order.status !== OrderStatus.CANCELLED;

                  // Xác định mô tả tiến độ sản xuất hiện tại
                  const inProgressTask = tasks.find((t: any) => t.status === 'IN_PROGRESS');
                  const lastDoneTask = [...tasks].reverse().find((t: any) => t.status === 'DONE');
                  let prodStatusNode: React.ReactNode = <span className="text-gray-400 dark:text-slate-500">Chờ sản xuất</span>;

                  if (order.status === OrderStatus.DONE) {
                    prodStatusNode = <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Hoàn thành</span>;
                  } else if (order.status === OrderStatus.CANCELLED) {
                    prodStatusNode = <span className="text-gray-400 dark:text-slate-500">Đã hủy</span>;
                  } else if (inProgressTask) {
                    const tech = inProgressTask.assigned_to?.full_name?.split(' ').pop() || 'KTV';
                    prodStatusNode = (
                      <span className="text-sky-700 dark:text-sky-300">
                        <span className="font-bold">{tech}</span>{' '}
                        <span className="text-sky-600 dark:text-sky-400">đang làm</span>{' '}
                        {inProgressTask.step_name}
                      </span>
                    );
                  } else if (lastDoneTask) {
                    const tech = lastDoneTask.assigned_to?.full_name?.split(' ').pop() || 'KTV';
                    const doneAt = lastDoneTask.completed_at
                      ? format(new Date(lastDoneTask.completed_at), 'dd/MM')
                      : '';
                    prodStatusNode = (
                      <span className="text-slate-600 dark:text-slate-300">
                        <span className="font-bold">{tech}</span>{' '}
                        <span className="text-emerald-600 dark:text-emerald-400">hoàn thành</span>{' '}
                        {lastDoneTask.step_name}
                        {doneAt && <span className="text-gray-400 dark:text-slate-500 ml-1">lúc {doneAt}</span>}
                      </span>
                    );
                  }

                  return (
                    <tr key={order.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition">
                      {/* Cột 1: Số (Mã đơn) */}
                      <td className="px-3.5 py-3 font-mono text-xs font-bold text-sky-700 dark:text-sky-400 whitespace-nowrap">
                        <Link href={`/orders/${order.id}`} className="hover:underline">
                          {order.order_code}
                        </Link>
                      </td>

                      {/* Cột 2: Nhận lúc */}
                      <td className="px-3.5 py-3 text-xs text-gray-600 dark:text-slate-400 whitespace-nowrap">
                        {order.created_at ? format(new Date(order.created_at), 'dd/MM/yyyy HH:mm') : '—'}
                      </td>

                      {/* Cột 3: Nha khoa */}
                      <td className="px-3.5 py-3">
                        <p className="font-semibold text-gray-800 dark:text-slate-200 text-xs">{order.customer?.name}</p>
                        {order.customer?.clinic_name && (
                          <p className="text-[11px] text-gray-400 dark:text-slate-500 truncate max-w-[150px]">
                            {order.customer?.clinic_name}
                          </p>
                        )}
                      </td>

                      {/* Cột 4: Bác sĩ */}
                      <td className="px-3.5 py-3 text-xs font-medium text-gray-800 dark:text-slate-200 whitespace-nowrap">
                        {order.doctor_name || details.doctor_name || '—'}
                      </td>

                      {/* Cột 5: Bệnh nhân */}
                      <td className="px-3.5 py-3 text-xs text-gray-800 dark:text-slate-200 whitespace-nowrap">
                        {order.patient_name || details.patient_name ? (
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {order.patient_name || details.patient_name}
                          </span>
                        ) : (
                          <span className="text-gray-400 dark:text-slate-600">—</span>
                        )}
                      </td>

                      {/* Cột 6: Răng & Phục hình */}
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {teeth.length > 0 ? (
                            <span className="font-mono text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded">
                              R: {teeth.join(', ')}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400 dark:text-slate-600">—</span>
                          )}
                          {shade && (
                            <span className="font-mono text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800/50">
                              {shade}
                            </span>
                          )}
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300">
                            {order.type === OrderType.NON_METAL ? 'Toàn sứ' : 'Kim loại'}
                          </span>
                        </div>
                      </td>

                      {/* Cột 7: Hẹn giao */}
                      <td className="px-3.5 py-3 text-xs whitespace-nowrap">
                        {order.deadline ? (
                          <div className={isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-gray-700 dark:text-slate-300'}>
                            <p>{format(new Date(order.deadline), 'dd/MM/yyyy')}</p>
                            {String(order.deadline).includes('T') && (
                              <p className="text-[11px] font-mono opacity-80">
                                {format(new Date(order.deadline), 'HH:mm')}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 dark:text-slate-600">—</span>
                        )}
                      </td>

                      {/* Cột 8: Tiến độ (%) — thanh màu mini như ảnh tham khảo */}
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          <div className="w-16 h-5 rounded bg-gray-200 dark:bg-slate-700 relative overflow-hidden">
                            <div
                              className={`absolute left-0 top-0 h-full transition-all ${
                                progress === 100
                                  ? 'bg-emerald-500'
                                  : progress >= 60
                                  ? 'bg-sky-500'
                                  : progress >= 30
                                  ? 'bg-amber-500'
                                  : progress > 0
                                  ? 'bg-rose-500'
                                  : 'bg-gray-300 dark:bg-slate-600'
                              }`}
                              style={{ width: `${progress}%` }}
                            />
                            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-white drop-shadow-sm">
                              {progress}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Cột 9: Tiến độ sản xuất */}
                      <td className="px-3.5 py-3 text-xs">
                        {prodStatusNode}
                      </td>

                      {/* Cột 10: Thao tác (Sửa / Xem / In) */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Nút Chỉnh sửa */}
                          <button
                            onClick={() => setEditingOrder(order)}
                            className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
                            title="Chỉnh sửa đơn hàng"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          {/* Nút Xem chi tiết */}
                          <Link
                            href={`/orders/${order.id}`}
                            className="p-1.5 rounded-lg text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>

                          {/* Nút In phiếu */}
                          <Link
                            href={`/orders/${order.id}/print`}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                            title="In phiếu xưởng"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </Link>

                          {/* Nút Xóa */}
                          {canCreate && (
                            <button
                              onClick={() => setDeletingOrder(order)}
                              className="p-1.5 rounded-lg text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition"
                              title="Xóa đơn hàng"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {!isLoading && orders.length === 0 && (
          <div className="text-center py-16 text-gray-400 text-sm">Chưa có đơn hàng nào trong danh sách</div>
        )}
        {!isLoading && orders.length > 0 && (
          <div className="px-4 py-2.5 border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 flex items-center justify-between">
            <span className="text-xs text-gray-500 dark:text-slate-400">
              Tổng cộng <span className="font-semibold text-gray-700 dark:text-slate-200">{orders.length}</span> đơn hàng
            </span>
            {overdueCount > 0 && (
              <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                ⚠ {overdueCount} đơn quá hạn giao
              </span>
            )}
          </div>
        )}
      </div>

      {/* Modal Tiếp nhận đơn mới */}
      {showCreate && (
        <CreateOrderModal
          customers={customers}
          onClose={() => setShowCreate(false)}
          onCreate={(data: any) => createMutation.mutate(data)}
          loading={createMutation.isPending}
        />
      )}

      {/* Modal Chỉnh sửa đơn hàng */}
      {editingOrder && (
        <EditOrderModal
          order={editingOrder}
          customers={customers}
          onClose={() => setEditingOrder(null)}
          onUpdate={(data: any) => updateMutation.mutate({ id: editingOrder.id, data })}
          loading={updateMutation.isPending}
        />
      )}

      {/* Modal Xác nhận xóa đơn hàng */}
      {deletingOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm border border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              </div>
              <h2 className="font-bold text-gray-800 dark:text-slate-100 text-base">Xác nhận xóa đơn hàng</h2>
            </div>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
              Bạn có chắc muốn xóa đơn{' '}
              <span className="font-mono font-bold text-sky-700 dark:text-sky-400">{deletingOrder.order_code}</span>?
              Thao tác này <span className="font-semibold text-rose-600 dark:text-rose-400">không thể hoàn tác</span> và
              sẽ xóa toàn bộ dữ liệu liên quan.
            </p>
            {deleteMutation.isError && (
              <p className="mt-2 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-lg px-3 py-2">
                Xóa thất bại. Vui lòng thử lại.
              </p>
            )}
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setDeletingOrder(null)}
                disabled={deleteMutation.isPending}
                className="flex-1 py-2.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition disabled:opacity-50"
              >
                Huỷ
              </button>
              <button
                onClick={() => deleteMutation.mutate(deletingOrder.id)}
                disabled={deleteMutation.isPending}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-semibold transition disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-sm"
              >
                {deleteMutation.isPending ? (
                  <>
                    <Spinner size="sm" color="text-white" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Xóa đơn hàng
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    DRAFT: { label: 'Nháp', cls: 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300' },
    RECEIVED: { label: 'Tiếp nhận', cls: 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300' },
    IN_PROGRESS: { label: 'Đang SX', cls: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' },
    QC: { label: 'Kiểm tra QC', cls: 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300' },
    DONE: { label: 'Hoàn thành', cls: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' },
    CANCELLED: { label: 'Đã huỷ', cls: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' },
  };
  const s = map[status] || { label: status, cls: 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300' };
  return <span className={`px-2.5 py-0.5 rounded text-xs font-medium ${s.cls}`}>{s.label}</span>;
}

function CreateOrderModal({ customers, onClose, onCreate, loading }: any) {
  const { data: codeData } = useQuery({
    queryKey: ['next-order-code'],
    queryFn: ordersApi.getNextCode,
  });

  const [form, setForm] = useState({
    order_code: '',
    customer_id: '',
    doctor_name: '',
    patient_name: '',
    type: OrderType.METAL,
    deadline: '',
    notes: '',
  });
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
  const [selectedBridges, setSelectedBridges] = useState<DentalBridge[]>([]);
  const [selectedShade, setSelectedShade] = useState<string>('A2');

  const activeOrderCode = form.order_code || codeData?.next_code || '';

  const handleSubmit = () => {
    onCreate({
      ...form,
      order_code: activeOrderCode || undefined,
      product_details: {
        teeth_numbers: selectedTeeth,
        bridges: selectedBridges,
        shade: selectedShade,
        doctor_name: form.doctor_name,
        patient_name: form.patient_name,
      },
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 rounded-2xl shadow-2xl p-4 sm:p-6 w-full max-w-4xl border border-gray-100 dark:border-slate-800 my-2 sm:my-8 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">Tiếp nhận đơn hàng phục hình mới</h2>
          {/* Tracking mã đơn hàng tăng dần */}
          <div className="flex items-center gap-2 bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-900/60 px-3 py-1.5 rounded-lg self-start sm:self-auto">
            <span className="text-[11px] font-medium text-sky-700 dark:text-sky-300">Mã đơn tiếp theo:</span>
            <span className="font-mono text-xs font-bold text-sky-800 dark:text-sky-200">
              {activeOrderCode || 'Đang tạo...'}
            </span>
          </div>
        </div>

        <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {/* Mã đơn hàng tùy chỉnh / theo dõi & Quy trình */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                Mã đơn hàng (Tự động tăng theo quy định)
              </label>
              <input
                type="text"
                value={form.order_code}
                onChange={(e) => setForm({ ...form, order_code: e.target.value })}
                placeholder={codeData?.next_code || 'ORD-YYMMDD-001'}
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              />
              <p className="text-[11px] text-gray-400 dark:text-slate-500 mt-1">
                Quy định: <span className="font-mono">ORD-[NgàyThángNăm]-[SốThứTự]</span> (trống = mã kế tiếp)
              </p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Quy trình sản xuất *</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as OrderType })}
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value={OrderType.METAL}>Phục hình Kim loại (8 bước)</option>
                <option value={OrderType.NON_METAL}>Phục hình Toàn sứ CAD/CAM (8 bước)</option>
              </select>
            </div>
          </div>

          {/* Customer & Doctor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Nha khoa / Khách hàng *</label>
              <select
                value={form.customer_id}
                onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="">-- Chọn khách hàng / nha khoa --</option>
                {customers.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.clinic_name ? `(${c.clinic_name})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Bác sĩ điều trị / chỉ định</label>
              <input
                type="text"
                value={form.doctor_name}
                onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
                placeholder="Ví dụ: BS. Nguyễn Văn A..."
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              />
            </div>
          </div>

          {/* Patient & Deadline with Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Tên bệnh nhân</label>
              <input
                type="text"
                value={form.patient_name}
                onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                placeholder="Ví dụ: Bệnh nhân Trần Thị B..."
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                Hạn giao hàng (Ngày & Giờ giao)
              </label>
              <input
                type="datetime-local"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Sơ đồ chọn vị trí răng */}
          <div>
            <DentalChart
              selectedTeeth={selectedTeeth}
              bridges={selectedBridges}
              onChange={(teeth, bridges) => {
                setSelectedTeeth(teeth);
                setSelectedBridges(bridges);
              }}
              productName={form.type === OrderType.NON_METAL ? 'CERCON / TOÀN SỨ' : 'KIM LOẠI CO-CR'}
            />
          </div>

          {/* Bảng chọn màu sắc */}
          <div>
            <ShadeSelector value={selectedShade} onChange={setSelectedShade} />
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Yêu cầu kỹ thuật đặc biệt</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              placeholder="Đường hoàn tất bờ vai, làm cùi giả kim loại, men răng trong suốt..."
              className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-5 sm:mt-6 pt-3 sm:pt-4 border-t border-gray-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="w-full sm:flex-1 py-2.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
          >
            Huỷ
          </button>
          <button
            onClick={handleSubmit}
            disabled={!form.customer_id || loading}
            className="w-full sm:flex-1 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition shadow-sm"
          >
            {loading ? (
              <>
                <Spinner size="sm" color="text-white" />
                <span>Đang tạo đơn & chạy quy trình...</span>
              </>
            ) : (
              'Tạo đơn & Khởi chạy quy trình'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Modal Chỉnh Sửa Đơn Hàng ──────────────────────────────────────────────────

function EditOrderModal({ order, customers, onClose, onUpdate, loading }: any) {
  const details = order.product_details || {};

  const [form, setForm] = useState({
    customer_id: order.customer_id || order.customer?.id || '',
    doctor_name: order.doctor_name || details.doctor_name || '',
    patient_name: order.patient_name || details.patient_name || '',
    type: (order.type as OrderType) || OrderType.METAL,
    status: (order.status as OrderStatus) || OrderStatus.RECEIVED,
    deadline: order.deadline
      ? format(new Date(order.deadline), "yyyy-MM-dd'T'HH:mm")
      : '',
    notes: order.notes || '',
  });

  const [selectedTeeth, setSelectedTeeth] = useState<number[]>(details.teeth_numbers || []);
  const [selectedBridges, setSelectedBridges] = useState<DentalBridge[]>(details.bridges || []);
  const [selectedShade, setSelectedShade] = useState<string>(details.shade || 'A2');

  const handleSave = () => {
    onUpdate({
      ...form,
      product_details: {
        ...details,
        teeth_numbers: selectedTeeth,
        bridges: selectedBridges,
        shade: selectedShade,
        doctor_name: form.doctor_name,
        patient_name: form.patient_name,
      },
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 rounded-2xl shadow-2xl p-4 sm:p-6 w-full max-w-4xl border border-gray-100 dark:border-slate-800 my-2 sm:my-8 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <div className="min-w-0 pr-2">
            <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 truncate">
              Chỉnh sửa đơn — <span className="font-mono text-sky-600 dark:text-sky-400">{order.order_code}</span>
            </h2>
            <p className="text-xs text-gray-400 dark:text-slate-500 mt-0.5">
              Cập nhật thông tin phòng khám, bệnh nhân, quy trình và vị trí răng
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {/* Trạng thái & Quy trình */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Trạng thái đơn hàng</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as OrderStatus })}
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value={OrderStatus.RECEIVED}>Tiếp nhận mới (RECEIVED)</option>
                <option value={OrderStatus.IN_PROGRESS}>Đang sản xuất (IN_PROGRESS)</option>
                <option value={OrderStatus.QC}>Kiểm tra chất lượng (QC)</option>
                <option value={OrderStatus.DONE}>Đã hoàn thành (DONE)</option>
                <option value={OrderStatus.CANCELLED}>Đã huỷ (CANCELLED)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Quy trình sản xuất</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as OrderType })}
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value={OrderType.METAL}>Phục hình Kim loại</option>
                <option value={OrderType.NON_METAL}>Phục hình Toàn sứ CAD/CAM</option>
              </select>
            </div>
          </div>

          {/* Nha khoa & Bác sĩ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Nha khoa / Khách hàng *</label>
              <select
                value={form.customer_id}
                onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {customers.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.clinic_name ? `(${c.clinic_name})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Bác sĩ điều trị / chỉ định</label>
              <input
                type="text"
                value={form.doctor_name}
                onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
                placeholder="BS. Nguyễn Văn A..."
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Bệnh nhân & Hạn giao */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Tên bệnh nhân</label>
              <input
                type="text"
                value={form.patient_name}
                onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                placeholder="Bệnh nhân..."
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Hạn giao hàng (Ngày & Giờ)</label>
              <input
                type="datetime-local"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Sơ đồ chọn vị trí răng */}
          <div>
            <DentalChart
              selectedTeeth={selectedTeeth}
              bridges={selectedBridges}
              onChange={(teeth, bridges) => {
                setSelectedTeeth(teeth);
                setSelectedBridges(bridges);
              }}
              productName={form.type === OrderType.NON_METAL ? 'CERCON / TOÀN SỨ' : 'KIM LOẠI CO-CR'}
            />
          </div>

          {/* Bảng chọn màu sắc */}
          <div>
            <ShadeSelector value={selectedShade} onChange={setSelectedShade} />
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Yêu cầu kỹ thuật đặc biệt</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              placeholder="Đường hoàn tất bờ vai, làm cùi giả kim loại, men răng trong suốt..."
              className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-5 sm:mt-6 pt-3 sm:pt-4 border-t border-gray-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="w-full sm:flex-1 py-2.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
          >
            Huỷ
          </button>
          <button
            onClick={handleSave}
            disabled={!form.customer_id || loading}
            className="w-full sm:flex-1 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition shadow-sm"
          >
            {loading ? (
              <>
                <Spinner size="sm" color="text-white" />
                <span>Đang lưu thay đổi...</span>
              </>
            ) : (
              'Lưu thay đổi đơn hàng'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
