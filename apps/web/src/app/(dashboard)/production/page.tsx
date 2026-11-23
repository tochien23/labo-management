'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productionApi } from '@/lib/api/production';
import { TaskStatus } from '@labo/shared';
import { CheckCircle2, Clock } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { TaskRowSkeleton } from '@/components/ui/skeleton';

export default function ProductionPage() {
  const qc = useQueryClient();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['my-tasks'],
    queryFn: productionApi.getMyTasks,
  });

  const updateMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      productionApi.updateTaskStatus(taskId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-tasks'] }),
  });

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100">Công việc của tôi</h1>
        <p className="text-gray-500 dark:text-slate-400 text-sm mt-0.5">Danh sách công đoạn được phân công cho bạn</p>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <TaskRowSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && tasks.length === 0 && (
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 text-gray-400 dark:text-slate-500 text-sm">
          Hiện tại bạn chưa có công việc nào được phân công.
        </div>
      )}

      <div className="space-y-3">
        {tasks.map((task: any) => {
          const isDone = task.status === TaskStatus.DONE;
          const isInProgress = task.status === TaskStatus.IN_PROGRESS;

          return (
            <div key={task.id} className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition hover:border-slate-300 dark:hover:border-slate-700">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded">
                    {task.order?.order_code}
                  </span>
                  <span className="font-semibold text-gray-800 dark:text-slate-100 text-sm">{task.step_name}</span>
                  {task.requires_qc && (
                    <span className="text-[10px] bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded font-semibold uppercase">QC</span>
                  )}
                </div>
                <div className="text-xs text-gray-500 dark:text-slate-400 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <span>Phòng khám: {task.order?.customer?.name}</span>
                  {task.order?.deadline && (
                    <span>Hạn giao: {format(new Date(task.order.deadline), 'dd/MM/yyyy')}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-auto">
                <Link href={`/orders/${task.order_id}`} className="text-xs text-sky-600 dark:text-sky-400 hover:underline font-medium">
                  Xem đơn
                </Link>
                {!isDone && (
                  <button
                    onClick={() => updateMutation.mutate({
                      taskId: task.id,
                      status: task.status === TaskStatus.PENDING ? TaskStatus.IN_PROGRESS : TaskStatus.DONE,
                    })}
                    className={`text-xs px-3.5 py-2 sm:py-1.5 rounded-lg font-medium text-white transition shadow-xs ${
                      task.status === TaskStatus.PENDING ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}>
                    {task.status === TaskStatus.PENDING ? 'Bắt đầu làm' : 'Hoàn thành bước'}
                  </button>
                )}
                {isDone && (
                  <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-4 h-4" /> Đã xong
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
