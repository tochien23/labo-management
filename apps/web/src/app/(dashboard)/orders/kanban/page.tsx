'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api/orders';
import { OrderStatus, OrderType } from '@labo/shared';
import { format } from 'date-fns';
import Link from 'next/link';
import { Eye, Clock, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { KanbanCardSkeleton } from '@/components/ui/skeleton';

const COLUMNS = [
  { id: OrderStatus.RECEIVED, title: 'Tiếp nhận mới', color: 'border-t-blue-500 bg-blue-50/20' },
  { id: OrderStatus.IN_PROGRESS, title: 'Đang sản xuất', color: 'border-t-amber-500 bg-amber-50/20' },
  { id: OrderStatus.QC, title: 'Kiểm tra chất lượng (QC)', color: 'border-t-purple-500 bg-purple-50/20' },
  { id: OrderStatus.DONE, title: 'Đã hoàn thành', color: 'border-t-emerald-500 bg-emerald-50/20' },
];

export default function OrdersKanbanPage() {
  const qc = useQueryClient();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => ordersApi.getAll(),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      ordersApi.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  return (
    <div className="space-y-4 sm:space-y-5 max-w-7xl mx-auto h-[calc(100vh-100px)] sm:h-[calc(100vh-110px)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-shrink-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100">Kanban Tiến độ Đơn hàng</h1>
          <p className="text-gray-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">Theo dõi trực quan dòng chảy sản xuất của toàn bộ Labo</p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/orders"
            className="text-xs bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 font-medium transition"
          >
            ← Xem dạng bảng
          </Link>
        </div>
      </div>

      {/* 4 Kanban Columns with Mobile Horizontal Snap Scroll */}
      <div className="flex lg:grid lg:grid-cols-4 gap-3 sm:gap-4 flex-1 min-h-0 overflow-x-auto pb-2 snap-x">
        {COLUMNS.map((col) => {
          const colOrders = orders.filter((o: any) => o.status === col.id);
          return (
            <div
              key={col.id}
              className={`w-[85vw] sm:w-[320px] lg:w-auto shrink-0 snap-start flex flex-col bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl border-t-4 ${col.color} p-3 overflow-hidden transition-colors`}
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="font-bold text-xs uppercase text-slate-700 dark:text-slate-200">{col.title}</span>
                <span className="text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                  {colOrders.length}
                </span>
              </div>

              {/* Card List */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <KanbanCardSkeleton key={i} />
                  ))
                ) : colOrders.length === 0 ? (
                  <div className="h-28 flex items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400 dark:text-slate-500">
                    Trống
                  </div>
                ) : (
                  colOrders.map((order: any) => {
                  const details = order.product_details || {};
                  const teeth = details.teeth_numbers || [];
                  const shade = details.shade;

                  return (
                    <div
                      key={order.id}
                      className="bg-white dark:bg-slate-805/90 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 shadow-xs hover:shadow-md transition"
                    >
                      <div className="flex items-start justify-between">
                        <Link
                          href={`/orders/${order.id}`}
                          className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline"
                        >
                          {order.order_code}
                        </Link>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                            order.type === OrderType.METAL
                              ? 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                              : 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                          }`}
                        >
                          {order.type === OrderType.METAL ? 'Kim loại' : 'Toàn sứ'}
                        </span>
                      </div>

                      <p className="font-semibold text-sm text-gray-800 dark:text-slate-200 mt-2 truncate">
                        {order.customer?.name}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-slate-500 truncate">
                        {order.customer?.clinic_name || 'Phòng khám'}
                      </p>

                      {/* Dental details */}
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs">
                        {teeth.length > 0 && (
                          <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300 font-semibold">
                            R: {teeth.join(',')}
                          </span>
                        )}
                        {shade && (
                          <span className="font-mono text-[11px] bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded font-bold border border-amber-200 dark:border-amber-800/60">
                            Màu: {shade}
                          </span>
                        )}
                      </div>

                      {order.deadline && (
                        <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <Clock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                          Hạn: {format(new Date(order.deadline), 'dd/MM/yyyy')}
                        </div>
                      )}

                      {/* Quick Move Action */}
                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <Link
                          href={`/orders/${order.id}`}
                          className="text-xs text-sky-600 hover:text-sky-800 font-medium inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> Chi tiết
                        </Link>

                        {col.id === OrderStatus.RECEIVED && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ id: order.id, status: OrderStatus.IN_PROGRESS })}
                            className="text-[11px] bg-sky-600 text-white px-2 py-1 rounded hover:bg-sky-700 font-medium flex items-center gap-0.5"
                          >
                            Bắt đầu <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        {col.id === OrderStatus.IN_PROGRESS && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ id: order.id, status: OrderStatus.QC })}
                            className="text-[11px] bg-purple-600 text-white px-2 py-1 rounded hover:bg-purple-700 font-medium flex items-center gap-0.5"
                          >
                            Sang QC <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        {col.id === OrderStatus.QC && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ id: order.id, status: OrderStatus.DONE })}
                            className="text-[11px] bg-emerald-600 text-white px-2 py-1 rounded hover:bg-emerald-700 font-medium flex items-center gap-0.5"
                          >
                            Nghiệm thu <CheckCircle2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}

