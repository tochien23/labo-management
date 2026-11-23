'use client';

import { useQuery } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api/orders';
import { stockApi } from '@/lib/api/stock';
import { useAuthStore } from '@/lib/store/auth-store';
import { OrderStatus, UserRole } from '@labo/shared';
import { format } from 'date-fns';
import { Package, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';
import { CardSkeleton, TableRowSkeleton } from '@/components/ui/skeleton';

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-100 dark:border-slate-800 p-3.5 sm:p-5 flex items-center gap-3 sm:gap-4 transition-colors">
      <div className={`p-2.5 sm:p-3 rounded-xl ${color} shrink-0`}>
        <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] sm:text-xs text-gray-500 dark:text-slate-400 font-medium uppercase truncate">{title}</p>
        <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100">{value}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => ordersApi.getAll(),
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ['stock', 'low'],
    queryFn: () => stockApi.getLowStock(),
    enabled: user?.role === UserRole.MANAGER,
  });

  const inProgress = orders.filter((o: any) => o.status === OrderStatus.IN_PROGRESS).length;
  const done = orders.filter((o: any) => o.status === OrderStatus.DONE).length;
  const pending = orders.filter((o: any) => o.status === OrderStatus.RECEIVED).length;

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100">Tổng quan sản xuất</h1>
        <p className="text-gray-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">Xin chào, {user?.full_name}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          <>
            <StatCard title="Đang sản xuất" value={inProgress} icon={Clock} color="bg-blue-500" />
            <StatCard title="Chờ xử lý" value={pending} icon={Package} color="bg-amber-500" />
            <StatCard title="Hoàn thành" value={done} icon={CheckCircle} color="bg-emerald-500" />
            <StatCard title="Vật liệu sắp hết" value={lowStock.length} icon={AlertTriangle} color="bg-rose-500" />
          </>
        )}
      </div>

      {user?.role === UserRole.MANAGER && lowStock.length > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl p-4 flex items-start gap-3 transition-colors">
          <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-rose-800 dark:text-rose-300 text-sm">Cảnh báo tồn kho ({lowStock.length} mặt hàng dưới mức tối thiểu)</h3>
            <div className="flex gap-2 mt-2 flex-wrap">
              {lowStock.map((m: any) => (
                <span key={m.id} className="text-xs bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 px-2.5 py-1 rounded-md font-medium">
                  {m.name}: còn {m.quantity} {m.unit} (tối thiểu {m.min_threshold})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-100 dark:border-slate-800 overflow-hidden transition-colors">
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
          <h2 className="font-semibold text-gray-800 dark:text-slate-100">Đơn hàng mới tiếp nhận</h2>
          <Link href="/orders" className="text-xs text-sky-600 dark:text-sky-400 hover:underline font-medium">Xem tất cả →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-slate-300 text-xs uppercase border-b border-gray-100 dark:border-slate-800">
              <tr>
                <th className="text-left px-4 py-3">Mã đơn</th>
                <th className="text-left px-4 py-3">Khách hàng</th>
                <th className="text-left px-4 py-3">Loại</th>
                <th className="text-left px-4 py-3">Trạng thái</th>
                <th className="text-left px-4 py-3">Hạn giao</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRowSkeleton key={idx} columns={5} />
                ))
              ) : (
                orders.slice(0, 8).map((order: any) => (
                  <tr key={order.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-sky-700 dark:text-sky-400">
                      <Link href={`/orders/${order.id}`} className="hover:underline">{order.order_code}</Link>
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-slate-300">{order.customer?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded text-xs font-medium ${
                        order.type === 'METAL'
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          : 'bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                      }`}>
                        {order.type === 'METAL' ? 'Kim loại' : 'Không KL'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-gray-500 dark:text-slate-400 text-xs">{order.deadline ? format(new Date(order.deadline), 'dd/MM/yyyy') : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {!isLoading && orders.length === 0 && (
            <div className="text-center py-12 text-gray-400 dark:text-slate-500 text-sm">Chưa có đơn hàng nào được ghi nhận</div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    DRAFT: { label: 'Nháp', cls: 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300' },
    RECEIVED: { label: 'Tiếp nhận', cls: 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300' },
    IN_PROGRESS: { label: 'Đang SX', cls: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' },
    QC: { label: 'Kiểm tra', cls: 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300' },
    DONE: { label: 'Hoàn thành', cls: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' },
    CANCELLED: { label: 'Đã huỷ', cls: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' },
  };
  const s = map[status] || { label: status, cls: 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300' };
  return <span className={`px-2.5 py-0.5 rounded text-xs font-medium ${s.cls}`}>{s.label}</span>;
}
