'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api/orders';
import { productionApi } from '@/lib/api/production';
import { usersApi } from '@/lib/api/users';
import { useAuthStore } from '@/lib/store/auth-store';
import { TaskStatus, UserRole } from '@labo/shared';
import { format } from 'date-fns';
import { CheckCircle2, Clock, AlertCircle, User, ArrowLeft, Printer, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { DentalChart } from '@/components/dental/dental-chart';
import { PageLoading, Spinner } from '@/components/ui/spinner';
import { Skeleton } from '@/components/ui/skeleton';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const qc = useQueryClient();

  // State for QC rejection modal & updating task
  const [rejectingTaskId, setRejectingTaskId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => ordersApi.getOne(id),
  });

  const { data: technicians = [] } = useQuery({
    queryKey: ['users'],
    queryFn: usersApi.getAll,
    enabled: user?.role === UserRole.MANAGER,
  });

  const assignMutation = useMutation({
    mutationFn: ({ taskId, userId }: { taskId: string; userId: string }) =>
      productionApi.assignTask(taskId, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['order', id] }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) => {
      setUpdatingTaskId(taskId);
      return productionApi.updateTaskStatus(taskId, status);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['order', id] }),
    onSettled: () => setUpdatingTaskId(null),
  });

  const qcRejectMutation = useMutation({
    mutationFn: ({ taskId, reason }: { taskId: string; reason: string }) =>
      productionApi.qcReject(taskId, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['order', id] });
      setRejectingTaskId(null);
      setRejectReason('');
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-100 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-100 dark:border-slate-800 shadow-xs flex flex-col items-center justify-center min-h-[220px]">
          <PageLoading text="Đang tải dữ liệu hồ sơ đơn hàng..." />
        </div>
      </div>
    );
  }
  if (!order) return <div className="text-center py-24 text-rose-500 font-medium">Không tìm thấy đơn hàng</div>;

  const tasks = order.tasks?.sort((a: any, b: any) => a.step_order - b.step_order) || [];
  const completedCount = tasks.filter((t: any) => t.status === 'DONE').length;
  const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
  const details = order.product_details || {};
  const teeth = details.teeth_numbers || [];

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <Link href="/orders" className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 transition">
          <ArrowLeft className="w-3.5 h-3.5" /> Quay lại danh sách đơn hàng
        </Link>
        <Link
          href={`/orders/${id}/print`}
          className="inline-flex items-center justify-center gap-1.5 bg-slate-900 dark:bg-slate-800 text-white text-xs px-3 py-2 sm:py-1.5 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-700 font-medium shadow-sm transition self-start sm:self-auto"
        >
          <Printer className="w-3.5 h-3.5" /> In phiếu xưởng (Print Slip)
        </Link>
      </div>

      {/* Order Summary Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-mono text-gray-400 dark:text-slate-500 uppercase">Mã đơn hàng</span>
            <h1 className="text-xl sm:text-2xl font-bold font-mono text-gray-900 dark:text-slate-100 mt-0.5">{order.order_code}</h1>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              order.type === 'MIXED'
                ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300'
                : order.type === 'METAL'
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                : 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300'
            }`}
          >
            {order.type === 'MIXED' ? 'Hỗn hợp (KL + Sứ)' : order.type === 'METAL' ? 'Kim loại' : 'Không kim loại'}
          </span>
        </div>

        <div className="mt-4 sm:mt-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 pt-4 border-t border-gray-100 dark:border-slate-800 text-sm">
          <div>
            <p className="text-xs text-gray-400 dark:text-slate-500 uppercase font-medium">Khách hàng / Nha khoa</p>
            <p className="font-semibold text-gray-800 dark:text-slate-200 mt-0.5">{order.customer?.name}</p>
            <p className="text-xs text-gray-500 dark:text-slate-400">{order.customer?.clinic_name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 dark:text-slate-500 uppercase font-medium">Bác sĩ & Bệnh nhân</p>
            <p className="font-semibold text-gray-800 dark:text-slate-200 mt-0.5">
              {order.doctor_name || details.doctor_name || '—'}
            </p>
            <p className="text-xs text-sky-600 dark:text-sky-400 font-medium">
              BN: {order.patient_name || details.patient_name || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 dark:text-slate-500 uppercase font-medium">Màu sứ chỉ định</p>
            <p className="font-mono font-bold text-amber-700 dark:text-amber-400 mt-0.5">
              {Array.isArray(details.items) && details.items.length > 0
                ? details.items.map((it: any) => `${it.shade || 'Mặc định'} (${it.type === 'METAL' ? 'KL' : 'Sứ'})`).join(', ')
                : details.shade || 'Mặc định'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 dark:text-slate-500 uppercase font-medium">Hạn giao hàng</p>
            <p className="font-semibold text-gray-800 dark:text-slate-200 mt-0.5">
              {order.deadline ? format(new Date(order.deadline), 'dd/MM/yyyy') : '—'}
            </p>
            {order.deadline && String(order.deadline).includes('T') && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {format(new Date(order.deadline), 'HH:mm')}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-gray-400 dark:text-slate-500 uppercase font-medium">Ngày tiếp nhận</p>
            <p className="font-semibold text-gray-800 dark:text-slate-200 mt-0.5">
              {order.created_at ? format(new Date(order.created_at), 'dd/MM/yyyy HH:mm') : '—'}
            </p>
          </div>
        </div>

        {/* Selected teeth diagram */}
        {Array.isArray(details.items) && details.items.length > 0 ? (
          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 space-y-4">
            {details.items.map((item: any, idx: number) => (
              <div key={idx} className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-slate-50/50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {item.type === 'METAL' ? 'Nhóm Phục hình Kim loại Co-Cr' : 'Nhóm Phục hình Toàn sứ (CAD/CAM)'}
                  </span>
                  <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400">
                    Màu: {item.shade || 'Mặc định'}
                  </span>
                </div>
                <DentalChart
                  selectedTeeth={item.teeth_numbers || []}
                  bridges={item.bridges || []}
                  productName={item.type === 'NON_METAL' ? 'CERCON / TOÀN SỨ' : 'KIM LOẠI CO-CR'}
                  readOnly
                />
              </div>
            ))}
          </div>
        ) : teeth.length > 0 ? (
          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800">
            <DentalChart
              selectedTeeth={teeth}
              bridges={details.bridges || []}
              productName={order.type === 'NON_METAL' ? 'CERCON / TOÀN SỨ' : 'KIM LOẠI CO-CR'}
              readOnly
            />
          </div>
        ) : null}

        {order.notes && (
          <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg text-xs text-slate-600 dark:text-slate-300 border border-transparent dark:border-slate-800">
            <span className="font-semibold text-slate-800 dark:text-slate-200">Ghi chú của bác sĩ:</span> {order.notes}
          </div>
        )}
      </div>

      {/* Production Workflow Tracking */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-gray-800 dark:text-slate-100">Quy trình sản xuất ({completedCount}/{tasks.length} bước)</h2>
          <span className="text-sm font-bold text-sky-600 dark:text-sky-400">{progress}%</span>
        </div>

        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 mb-6 overflow-hidden">
          <div className="bg-sky-500 h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>

        <div className="space-y-3">
          {tasks.map((task: any, idx: number) => {
            const isDone = task.status === TaskStatus.DONE;
            const isInProgress = task.status === TaskStatus.IN_PROGRESS;
            const isBlocked = task.status === TaskStatus.BLOCKED;
            const isLocked = idx > 0 && tasks[idx - 1].status !== TaskStatus.DONE;
            const canUpdate = task.assigned_to_id === user?.id || user?.role === UserRole.MANAGER;

            return (
              <div
                key={task.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl border transition ${
                  isBlocked
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-900/60'
                    : isDone
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50'
                    : isInProgress
                    ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50'
                    : isLocked
                    ? 'opacity-40 bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/60'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div
                    className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0 mt-0.5 sm:mt-0 ${
                      isBlocked
                        ? 'bg-rose-600 text-white'
                        : isDone
                        ? 'bg-emerald-500 text-white'
                        : isInProgress
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {task.step_order}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm text-gray-800 dark:text-slate-100">{task.step_name}</p>
                      {task.requires_qc && (
                        <span className="text-[10px] bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded font-semibold uppercase">
                          QC Checkpoint
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-slate-400 flex-wrap">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {task.assigned_to?.full_name || <span className="text-gray-400 dark:text-slate-500 italic">Chưa phân công</span>}
                      </span>
                      {task.completed_at && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">✓ {format(new Date(task.completed_at), 'HH:mm dd/MM')}</span>
                      )}
                    </div>
                    {task.qc_note && (
                      <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 font-medium bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded w-fit border border-rose-200 dark:border-rose-900/60">
                        {task.qc_note}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions Row */}
                <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto pl-10 sm:pl-0">
                  {/* Manager Assignment */}
                  {user?.role === UserRole.MANAGER && !isDone && (
                    <select
                      value={task.assigned_to_id || ''}
                      onChange={(e) => assignMutation.mutate({ taskId: task.id, userId: e.target.value })}
                      className="text-xs border border-gray-200 dark:border-slate-700 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 max-w-[140px] sm:max-w-none"
                    >
                      <option value="">-- Phân công --</option>
                      {technicians
                        .filter((t: any) => t.role === 'TECHNICIAN')
                        .map((t: any) => (
                          <option key={t.id} value={t.id}>
                            {t.full_name}
                          </option>
                        ))}
                    </select>
                  )}

                  {task.requires_qc && isInProgress && user?.role === UserRole.MANAGER && (
                    <button
                      onClick={() => setRejectingTaskId(task.id)}
                      className="text-xs px-2.5 py-1.5 rounded-lg font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/70 hover:bg-rose-100 dark:hover:bg-rose-900/50 flex items-center gap-1 transition"
                      title="Lỗi kỹ thuật - trả lại bước trước"
                    >
                      <RotateCcw className="w-3 h-3" /> Trả lại
                    </button>
                  )}

                  {canUpdate && !isLocked && !isDone && (
                    <button
                      onClick={() =>
                        updateStatusMutation.mutate({
                          taskId: task.id,
                          status: task.status === TaskStatus.PENDING ? TaskStatus.IN_PROGRESS : TaskStatus.DONE,
                        })
                      }
                      disabled={updateStatusMutation.isPending && updatingTaskId === task.id}
                      className={`min-h-[40px] text-xs sm:text-sm px-4 py-2 rounded-xl font-semibold text-white transition shadow-xs flex items-center justify-center gap-1.5 active:scale-95 ${
                        task.status === TaskStatus.PENDING
                          ? 'bg-amber-500 hover:bg-amber-600'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {updateStatusMutation.isPending && updatingTaskId === task.id ? (
                        <>
                          <Spinner size="sm" color="text-white" />
                          <span>Đang cập nhật...</span>
                        </>
                      ) : task.status === TaskStatus.PENDING ? (
                        'Bắt đầu làm'
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Hoàn thành bước</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* Cho phép hoàn tác nếu bấm nhầm hoàn thành */}
                  {canUpdate && isDone && (user?.role === UserRole.MANAGER || idx === completedCount - 1) && (
                    <button
                      onClick={() =>
                        updateStatusMutation.mutate({
                          taskId: task.id,
                          status: TaskStatus.IN_PROGRESS,
                        })
                      }
                      disabled={updateStatusMutation.isPending && updatingTaskId === task.id}
                      className="min-h-[36px] text-xs px-3 py-1.5 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition inline-flex items-center gap-1"
                      title="Hoàn tác trạng thái về Đang làm"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Lùi lại bước này</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* QC Rejection Modal */}
      {rejectingTaskId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-100 dark:border-slate-800">
            <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base mb-2">Hoàn trả công đoạn do lỗi kiểm soát chất lượng (QC)</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mb-4">
              Nhập chi tiết lỗi (sai màu, lệch khớp cắn, bọt khí, hở bờ viền...) để KTV thực hiện lại:
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Ví dụ: Men răng nướng bị rỗ khí, màu tối hơn mẫu so màu A2..."
              className="w-full border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 placeholder-gray-400 dark:placeholder-slate-500"
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setRejectingTaskId(null)}
                className="flex-1 py-2 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-slate-800 transition"
              >
                Đóng
              </button>
              <button
                onClick={() => qcRejectMutation.mutate({ taskId: rejectingTaskId, reason: rejectReason })}
                disabled={!rejectReason.trim() || qcRejectMutation.isPending}
                className="flex-1 py-2 bg-rose-600 text-white rounded-lg text-sm font-semibold hover:bg-rose-700 disabled:opacity-50 transition"
              >
                {qcRejectMutation.isPending ? 'Đang hoàn trả...' : 'Xác nhận hoàn trả'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
