'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api/orders';
import { OrderStatus, OrderType } from '@labo/shared';
import { format } from 'date-fns';
import Link from 'next/link';
import { Eye, Clock, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle, RotateCcw } from 'lucide-react';
import { KanbanCardSkeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { formatDentalTeeth } from '@/lib/dental-utils';

const COLUMNS = [
  {
    id: OrderStatus.RECEIVED,
    title: 'Tiếp nhận mới',
    barColor: 'bg-blue-500',
    badgeCls: 'bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300',
  },
  {
    id: OrderStatus.IN_PROGRESS,
    title: 'Đang sản xuất',
    barColor: 'bg-amber-500',
    badgeCls: 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300',
  },
  {
    id: OrderStatus.QC,
    title: 'Kiểm tra chất lượng (QC)',
    barColor: 'bg-purple-500',
    badgeCls: 'bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300',
  },
  {
    id: OrderStatus.DONE,
    title: 'Đã hoàn thành',
    barColor: 'bg-emerald-500',
    badgeCls: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300',
  },
];

export default function OrdersKanbanPage() {
  const qc = useQueryClient();
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => ordersApi.getAll(),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => {
      setPendingOrderId(id);
      return ordersApi.update(id, { status });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
    onSettled: () => {
      setPendingOrderId(null);
    },
  });

  return (
    <div className="space-y-4 sm:space-y-5 max-w-7xl mx-auto h-[calc(100vh-100px)] sm:h-[calc(100vh-110px)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-shrink-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100">Kanban Tiến độ Đơn hàng</h1>
          <p className="text-gray-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
            Theo dõi trực quan dòng chảy sản xuất của toàn bộ Labo
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/orders"
            className="text-xs bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-300 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 font-medium transition shadow-xs"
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
              className="w-[85vw] sm:w-[320px] lg:w-auto shrink-0 snap-start flex flex-col bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 overflow-hidden transition-colors shadow-xs"
            >
              {/* Internal Accent Strip to prevent border-on-rounded anti-pattern */}
              <div className={`h-1.5 w-full rounded-full ${col.barColor} mb-2.5 opacity-90`} />

              <div className="flex items-center justify-between mb-3 px-1">
                <span className="font-bold text-xs uppercase text-slate-700 dark:text-slate-200">{col.title}</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.badgeCls}`}>
                  {colOrders.length}
                </span>
              </div>

              {/* Card List */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => <KanbanCardSkeleton key={i} />)
                ) : colOrders.length === 0 ? (
                  <div className="h-28 flex items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400 dark:text-slate-500">
                    Trống
                  </div>
                ) : (
                  colOrders.map((order: any) => {
                    const details = order.product_details || {};
                    const teethLabel = formatDentalTeeth(details);
                    const shade = details.shade;
                    const isCardPending = updateStatusMutation.isPending && pendingOrderId === order.id;

                    return (
                      <div
                        key={order.id}
                        className={`bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 shadow-xs hover:shadow-md transition ${
                          isCardPending ? 'opacity-60 pointer-events-none' : ''
                        }`}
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
                              order.type === OrderType.MIXED
                                ? 'bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300'
                                : order.type === OrderType.METAL
                                ? 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                : 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                            }`}
                          >
                            {order.type === OrderType.MIXED ? 'KL + Sứ' : order.type === OrderType.METAL ? 'Kim loại' : 'Toàn sứ'}
                          </span>
                        </div>

                        <p className="font-semibold text-sm text-gray-800 dark:text-slate-200 mt-1.5 truncate">
                          {order.customer?.name}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-slate-500 truncate">
                          {order.customer?.clinic_name || 'Phòng khám đối tác'}
                        </p>

                        {/* Dental details */}
                        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-between text-xs flex-wrap gap-1">
                          {teethLabel && (
                            <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-700/80 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300 font-semibold">
                              R: {teethLabel}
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

                        {/* Quick Move Action with Two-way Transitions */}
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-between gap-1 flex-wrap">
                          <Link
                            href={`/orders/${order.id}`}
                            className="text-xs text-sky-600 dark:text-sky-400 hover:text-sky-800 font-medium inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" /> Chi tiết
                          </Link>

                          <div className="flex items-center gap-1.5">
                            {/* Chuyển cột từ RECEIVED */}
                            {col.id === OrderStatus.RECEIVED && (
                              <button
                                onClick={() =>
                                  updateStatusMutation.mutate({ id: order.id, status: OrderStatus.IN_PROGRESS })
                                }
                                disabled={isCardPending}
                                className="text-[11px] bg-sky-600 text-white px-2.5 py-1 rounded-md hover:bg-sky-700 font-medium inline-flex items-center gap-1 transition shadow-2xs"
                              >
                                {isCardPending ? <Spinner size="sm" color="text-white" /> : <>Bắt đầu <ArrowRight className="w-3 h-3" /></>}
                              </button>
                            )}

                            {/* Chuyển cột từ IN_PROGRESS (có lùi về Tiếp nhận) */}
                            {col.id === OrderStatus.IN_PROGRESS && (
                              <>
                                <button
                                  onClick={() =>
                                    updateStatusMutation.mutate({ id: order.id, status: OrderStatus.RECEIVED })
                                  }
                                  disabled={isCardPending}
                                  title="Trả lại Tiếp nhận"
                                  className="text-[11px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 font-medium inline-flex items-center gap-0.5 transition"
                                >
                                  <ArrowLeft className="w-3 h-3" /> Trả lại
                                </button>
                                <button
                                  onClick={() =>
                                    updateStatusMutation.mutate({ id: order.id, status: OrderStatus.QC })
                                  }
                                  disabled={isCardPending}
                                  className="text-[11px] bg-purple-600 text-white px-2.5 py-1 rounded-md hover:bg-purple-700 font-medium inline-flex items-center gap-1 transition shadow-2xs"
                                >
                                  {isCardPending ? <Spinner size="sm" color="text-white" /> : <>Sang QC <ArrowRight className="w-3 h-3" /></>}
                                </button>
                              </>
                            )}

                            {/* Chuyển cột từ QC (có lùi về Đang SX) */}
                            {col.id === OrderStatus.QC && (
                              <>
                                <button
                                  onClick={() =>
                                    updateStatusMutation.mutate({ id: order.id, status: OrderStatus.IN_PROGRESS })
                                  }
                                  disabled={isCardPending}
                                  title="Trả lại xưởng sản xuất"
                                  className="text-[11px] border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/30 px-2 py-1 rounded-md hover:bg-rose-100 font-medium inline-flex items-center gap-0.5 transition"
                                >
                                  <ArrowLeft className="w-3 h-3" /> Trả lại SX
                                </button>
                                <button
                                  onClick={() =>
                                    updateStatusMutation.mutate({ id: order.id, status: OrderStatus.DONE })
                                  }
                                  disabled={isCardPending}
                                  className="text-[11px] bg-emerald-600 text-white px-2.5 py-1 rounded-md hover:bg-emerald-700 font-medium inline-flex items-center gap-1 transition shadow-2xs"
                                >
                                  {isCardPending ? <Spinner size="sm" color="text-white" /> : <>Nghiệm thu <CheckCircle2 className="w-3 h-3" /></>}
                                </button>
                              </>
                            )}

                            {/* Chuyển cột từ DONE (cho phép mở lại nếu cần) */}
                            {col.id === OrderStatus.DONE && (
                              <button
                                onClick={() =>
                                  updateStatusMutation.mutate({ id: order.id, status: OrderStatus.QC })
                                }
                                disabled={isCardPending}
                                title="Mở lại để kiểm tra QC"
                                className="text-[11px] border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 font-medium inline-flex items-center gap-1 transition"
                              >
                                <RotateCcw className="w-2.5 h-2.5" /> Mở lại
                              </button>
                            )}
                          </div>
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


