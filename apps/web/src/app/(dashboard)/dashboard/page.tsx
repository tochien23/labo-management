'use client';

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api/orders';
import { stockApi } from '@/lib/api/stock';
import { useAuthStore } from '@/lib/store/auth-store';
import { formatDentalTeeth } from '@/lib/dental-utils';
import { OrderStatus, OrderType, UserRole } from '@labo/shared';
import { format, isToday, isBefore, startOfToday, differenceInDays } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  Package,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  LayoutGrid,
  Plus,
  Building2,
  Calendar,
} from 'lucide-react';
import Link from 'next/link';
import { CardSkeleton, TableRowSkeleton } from '@/components/ui/skeleton';

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  badgeColor: string;
  href: string;
  subtitle?: string;
}

function StatCard({ title, value, icon: Icon, badgeColor, href, subtitle }: StatCardProps) {
  return (
    <Link
      href={href}
      className="group bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-100 dark:border-slate-800 p-4 sm:p-5 flex items-center justify-between transition hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className={`p-3 rounded-xl ${badgeColor} shrink-0 transition-transform group-hover:scale-105`}>
          <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-gray-500 dark:text-slate-400 font-medium uppercase tracking-wider truncate">
            {title}
          </p>
          <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-slate-100 mt-0.5">
            {value}
          </p>
          {subtitle && (
            <p className="text-[11px] text-gray-400 dark:text-slate-500 truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      <ArrowRight className="w-4 h-4 text-gray-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition shrink-0" />
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();

  const {
    data: orders = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['orders'],
    queryFn: () => ordersApi.getAll(),
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ['stock', 'low'],
    queryFn: () => stockApi.getLowStock(),
    enabled: user?.role === UserRole.MANAGER,
  });

  // KPI Metrics Calculation
  const inProgress = useMemo(
    () => orders.filter((o: any) => o.status === OrderStatus.IN_PROGRESS).length,
    [orders]
  );
  const pending = useMemo(
    () => orders.filter((o: any) => o.status === OrderStatus.RECEIVED).length,
    [orders]
  );
  const qcCount = useMemo(
    () => orders.filter((o: any) => o.status === OrderStatus.QC).length,
    [orders]
  );
  const done = useMemo(
    () => orders.filter((o: any) => o.status === OrderStatus.DONE).length,
    [orders]
  );

  // Delivery Urgency Analytics
  const urgentOrders = useMemo(() => {
    const today = startOfToday();
    return orders.filter((o: any) => {
      if (!o.deadline || o.status === OrderStatus.DONE || o.status === OrderStatus.CANCELLED) {
        return false;
      }
      const d = new Date(o.deadline);
      return isBefore(d, today) || isToday(d);
    });
  }, [orders]);

  const overdueCount = useMemo(() => {
    const today = startOfToday();
    return orders.filter((o: any) => {
      if (!o.deadline || o.status === OrderStatus.DONE || o.status === OrderStatus.CANCELLED) {
        return false;
      }
      return isBefore(new Date(o.deadline), today);
    }).length;
  }, [orders]);

  const dueTodayCount = useMemo(() => {
    return orders.filter((o: any) => {
      if (!o.deadline || o.status === OrderStatus.DONE || o.status === OrderStatus.CANCELLED) {
        return false;
      }
      return isToday(new Date(o.deadline));
    }).length;
  }, [orders]);

  const currentDateString = useMemo(() => {
    try {
      return format(new Date(), 'EEEE, dd/MM/yyyy', { locale: vi });
    } catch {
      return format(new Date(), 'dd/MM/yyyy');
    }
  }, []);

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      {/* ─── Header: Greeting & Quick Workstation Actions ─────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-gray-100 dark:border-slate-800/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-slate-100">
            Tổng quan điều phối xưởng
          </h1>
          <p className="text-gray-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5 flex items-center gap-1.5 capitalize">
            <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <span>{currentDateString}</span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span>Xin chào, <strong>{user?.full_name}</strong></span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/orders/kanban"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition shadow-2xs"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>Kanban xưởng</span>
          </Link>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tiếp nhận ca mới</span>
          </Link>
        </div>
      </div>

      {/* ─── Interactive KPI Cards (Drill-down Links) ─────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          <>
            <StatCard
              title="Đang sản xuất"
              value={inProgress}
              icon={Clock}
              badgeColor="bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
              href="/orders?status=IN_PROGRESS"
              subtitle="Ca đang tại bàn KTV"
            />
            <StatCard
              title="Chờ tiếp nhận"
              value={pending}
              icon={Package}
              badgeColor="bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400"
              href="/orders?status=RECEIVED"
              subtitle="Cần phân đoạn việc"
            />
            <StatCard
              title="Kiểm tra QC"
              value={qcCount}
              icon={ShieldCheck}
              badgeColor="bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400"
              href="/orders?status=QC"
              subtitle="Chờ duyệt chất lượng"
            />
            <StatCard
              title="Đã hoàn thành"
              value={done}
              icon={CheckCircle2}
              badgeColor="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
              href="/orders?status=DONE"
              subtitle="Sẵn sàng bàn giao"
            />
          </>
        )}
      </div>

      {/* ─── Urgency Warning: Quá hạn hoặc Đến hạn giao hôm nay ───────── */}
      {(overdueCount > 0 || dueTodayCount > 0) && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start sm:items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-900/80 text-rose-600 dark:text-rose-300 shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <div>
              <p className="font-bold text-rose-900 dark:text-rose-200 text-sm">
                Cảnh báo tiến độ giao hàng cho phòng khám
              </p>
              <p className="text-rose-700 dark:text-rose-300 mt-0.5">
                {overdueCount > 0 && (
                  <span className="font-semibold text-rose-800 dark:text-rose-200">
                    {overdueCount} ca đã quá hạn hẹn khách!{' '}
                  </span>
                )}
                {dueTodayCount > 0 && (
                  <span>
                    {dueTodayCount} ca cần hoàn tất và giao trong hôm nay.
                  </span>
                )}
              </p>
            </div>
          </div>
          <Link
            href="/orders?status=IN_PROGRESS"
            className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-300 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 hover:bg-rose-100/50 dark:hover:bg-slate-800 transition shrink-0 self-start sm:self-auto shadow-2xs"
          >
            <span>Xử lý ca gấp</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* ─── Manager Alert: Low Stock ─────────────────────────────────── */}
      {user?.role === UserRole.MANAGER && lowStock.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl p-3.5 sm:p-4 flex items-start justify-between gap-3 transition">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
                Cảnh báo tồn kho vật liệu ({lowStock.length} mặt hàng dưới ngưỡng an toàn)
              </h3>
              <div className="flex gap-1.5 mt-2 flex-wrap">
                {lowStock.map((m: any) => (
                  <span
                    key={m.id}
                    className="text-[11px] bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-md font-medium"
                  >
                    {m.name}: còn <strong>{m.quantity} {m.unit}</strong> (tối thiểu {m.min_threshold})
                  </span>
                ))}
              </div>
            </div>
          </div>
          <Link
            href="/stock"
            className="text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline shrink-0 hidden sm:inline"
          >
            Quản lý kho →
          </Link>
        </div>
      )}

      {/* ─── Error State Resilience ───────────────────────────────────── */}
      {isError && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-5 text-center space-y-2">
          <AlertTriangle className="w-6 h-6 text-rose-500 mx-auto" />
          <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
            Không thể tải dữ liệu đơn hàng từ máy chủ
          </p>
          <p className="text-xs text-rose-600 dark:text-rose-400">
            Vui lòng kiểm tra lại kết nối mạng hoặc trạng thái máy chủ backend.
          </p>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-medium hover:bg-rose-700 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Thử lại
          </button>
        </div>
      )}

      {/* ─── Recent Active Orders Table (Rich Dental Specifics) ────────── */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-100 dark:border-slate-800 overflow-hidden transition">
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-gray-900 dark:text-slate-100 text-sm sm:text-base">
              Ca chế tác mới & Đang tiến hành
            </h2>
            <span className="text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full">
              {orders.length} ca
            </span>
          </div>
          <Link
            href="/orders"
            aria-label="Xem tất cả đơn hàng"
            className="text-xs text-sky-600 dark:text-sky-400 hover:underline font-semibold inline-flex items-center gap-1"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm min-w-[760px]">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 text-xs uppercase border-b border-gray-100 dark:border-slate-800 font-semibold tracking-wider">
              <tr>
                <th className="text-left px-4 py-3">Mã ca</th>
                <th className="text-left px-4 py-3">Nha khoa & Bác sĩ</th>
                <th className="text-left px-4 py-3">Bệnh nhân</th>
                <th className="text-left px-4 py-3">Chỉ định răng & Màu</th>
                <th className="text-left px-4 py-3">Trạng thái</th>
                <th className="text-left px-4 py-3">Hạn giao khách</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <TableRowSkeleton key={idx} columns={6} />
                ))
              ) : (
                orders.slice(0, 10).map((order: any) => {
                  const details = order.product_details || {};
                  const teethLabel = formatDentalTeeth(details);
                  const shade = details.shade || details.color || '';
                  const patientName = order.patient_name || details.patient_name;
                  const clinicName = order.customer?.clinic_name || order.customer?.name || '—';
                  const doctorName = order.doctor_name || details.doctor_name;

                  // Deadline categorization
                  const deadlineDate = order.deadline ? new Date(order.deadline) : null;
                  const isDone = order.status === OrderStatus.DONE || order.status === OrderStatus.CANCELLED;
                  const isOverdue = deadlineDate && !isDone && isBefore(deadlineDate, startOfToday());
                  const isDueToday = deadlineDate && !isDone && isToday(deadlineDate);

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition group"
                    >
                      {/* Mã ca */}
                      <td className="px-4 py-3 font-mono font-bold text-sky-700 dark:text-sky-400 whitespace-nowrap">
                        <Link href={`/orders/${order.id}`} className="hover:underline flex items-center gap-1">
                          {order.order_code}
                        </Link>
                      </td>

                      {/* Nha khoa & Bác sĩ */}
                      <td className="px-4 py-3">
                        <div className="min-w-[140px] max-w-[200px]">
                          <p className="font-semibold text-slate-800 dark:text-slate-200 truncate flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{clinicName}</span>
                          </p>
                          {doctorName && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate pl-4">
                              BS. {doctorName}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Bệnh nhân */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {patientName ? (
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {patientName}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600 italic">Chưa nhập</span>
                        )}
                      </td>

                      {/* Chỉ định răng & Màu sắc */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {teethLabel && (
                            <span className="font-mono text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                              R: {teethLabel}
                            </span>
                          )}

                          {shade && (
                            <span className="font-mono text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800/60">
                              {shade}
                            </span>
                          )}

                          {order.type && (
                            <span className={`text-[11px] px-1.5 py-0.5 rounded font-medium border ${
                              order.type === OrderType.MIXED
                                ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/50'
                                : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-100 dark:border-sky-900/50'
                            }`}>
                              {order.type === OrderType.NON_METAL ? 'Toàn sứ' : order.type === OrderType.MIXED ? 'KL + Sứ' : 'Kim loại'}
                            </span>
                          )}

                          {!teethLabel && !shade && !order.type && (
                            <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                          )}
                        </div>
                      </td>

                      {/* Trạng thái */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={order.status} />
                      </td>

                      {/* Hạn giao khách */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {deadlineDate ? (
                          <div className="space-y-0.5">
                            {isDone ? (
                              <div className="text-slate-600 dark:text-slate-400 text-xs">
                                <p className="font-medium text-slate-700 dark:text-slate-300">
                                  {format(deadlineDate, 'dd/MM/yyyy')}
                                </p>
                                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                                  {order.status === OrderStatus.DONE ? '✓ Đã hoàn thành' : 'Đã huỷ'}
                                </p>
                              </div>
                            ) : isOverdue ? (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                                  Trễ {Math.max(1, Math.abs(differenceInDays(deadlineDate, startOfToday())))} ngày
                                </span>
                                <p className="text-[10px] text-rose-600 dark:text-rose-400 font-mono">
                                  Hạn: {format(deadlineDate, 'dd/MM/yyyy')}
                                </p>
                              </div>
                            ) : isDueToday ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                <Clock className="w-3 h-3 text-amber-600" />
                                Hôm nay {format(deadlineDate, 'HH:mm')}
                              </span>
                            ) : (
                              <div className="text-slate-700 dark:text-slate-300 text-xs">
                                <p className="font-medium">{format(deadlineDate, 'dd/MM/yyyy')}</p>
                                <p className="text-[10px] text-slate-400">
                                  {differenceInDays(deadlineDate, startOfToday()) === 1
                                    ? 'Ngày mai'
                                    : `còn ${differenceInDays(deadlineDate, startOfToday())} ngày`}
                                </p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {!isLoading && orders.length === 0 && (
            <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-sm">
              Chưa có đơn hàng nào được ghi nhận
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    DRAFT: {
      label: 'Nháp',
      cls: 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700',
    },
    RECEIVED: {
      label: 'Tiếp nhận',
      cls: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    },
    IN_PROGRESS: {
      label: 'Đang chế tác',
      cls: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    },
    QC: {
      label: 'Kiểm tra QC',
      cls: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    },
    DONE: {
      label: 'Hoàn thành',
      cls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    },
    CANCELLED: {
      label: 'Đã huỷ',
      cls: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    },
  };
  const s = map[status] || {
    label: status,
    cls: 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${s.cls}`}>
      {s.label}
    </span>
  );
}
