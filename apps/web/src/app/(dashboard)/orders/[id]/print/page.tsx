'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api/orders';
import { format } from 'date-fns';
import { Printer, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { formatDentalTeeth } from '@/lib/dental-utils';

export default function OrderPrintSlipPage() {
  const { id } = useParams<{ id: string }>();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => ordersApi.getOne(id),
  });

  if (isLoading) return <div className="p-8 text-center text-sm text-gray-500">Đang tải phiếu sản xuất...</div>;
  if (!order) return <div className="p-8 text-center text-sm text-rose-500">Không tìm thấy đơn hàng</div>;

  const tasks = order.tasks?.sort((a: any, b: any) => a.step_order - b.step_order) || [];
  const details = order.product_details || {};
  const teeth = details.teeth_numbers || [];

  return (
    <div className="max-w-3xl mx-auto py-6 px-4">
      {/* Controls (hidden when printed) */}
      <div className="flex items-center justify-between mb-6 print:hidden">
        <Link
          href={`/orders/${id}`}
          className="inline-flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900 font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Quay lại chi tiết đơn
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 text-xs font-semibold shadow"
        >
          <Printer className="w-4 h-4" /> In phiếu xưởng (Print)
        </button>
      </div>

      {/* The Printable Work Slip */}
      <div className="bg-white border-2 border-slate-900 rounded-xl p-6 text-slate-900 shadow-sm print:border-none print:shadow-none print:p-0">
        {/* Header */}
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
          <div>
            <h1 className="text-xl font-black uppercase tracking-wide">PHIẾU SẢN XUẤT LABO NHA KHOA</h1>
            <p className="text-xs text-slate-600 mt-0.5">Xưởng phục hình răng kỹ thuật số</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Mã đơn hàng</p>
            <p className="text-xl font-mono font-black">{order.order_code}</p>
          </div>
        </div>

        {/* Customer & Patient Info */}
        <div className="grid grid-cols-3 gap-4 py-4 border-b border-slate-300 text-xs">
          <div>
            <p className="text-slate-500 uppercase font-bold text-[10px]">Phòng khám / Nha khoa</p>
            <p className="font-bold text-sm text-slate-900 mt-0.5">{order.customer?.name}</p>
            <p className="text-slate-600 mt-0.5">Cơ sở: {order.customer?.clinic_name || '—'}</p>
            <p className="text-slate-600">SĐT: {order.customer?.phone || '—'}</p>
          </div>
          <div>
            <p className="text-slate-500 uppercase font-bold text-[10px]">Bác sĩ & Bệnh nhân</p>
            <p className="font-bold text-sm text-slate-900 mt-0.5">
              BS: {order.doctor_name || details.doctor_name || '—'}
            </p>
            <p className="text-slate-700 font-semibold mt-0.5">
              BN: {order.patient_name || details.patient_name || '—'}
            </p>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-slate-500 uppercase font-bold text-[10px]">Tiếp nhận</p>
                <p className="font-semibold">{format(new Date(order.created_at), 'dd/MM/yyyy HH:mm')}</p>
              </div>
              <div>
                <p className="text-slate-500 uppercase font-bold text-[10px]">Hạn giao hàng</p>
                <p className="font-bold text-rose-700">
                  {order.deadline ? format(new Date(order.deadline), String(order.deadline).includes('T') ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy') : '—'}
                </p>
              </div>
            </div>
            <div className="mt-2">
              <p className="text-slate-500 uppercase font-bold text-[10px]">Loại phục hình</p>
              <p className="font-bold text-sky-800">
                {order.type === 'MIXED'
                  ? 'Hỗn hợp (Kim loại + Toàn sứ)'
                  : order.type === 'METAL'
                  ? 'Phục hình Kim loại'
                  : 'Phục hình Toàn sứ (CAD/CAM)'}
              </p>
            </div>
          </div>
        </div>

        {/* Dental Specifications */}
        <div className="py-4 border-b border-slate-300 text-xs">
          <p className="text-slate-500 uppercase font-bold text-[10px] mb-1">Chỉ định kỹ thuật</p>
          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div>
              <span className="text-slate-500">Vị trí răng (FDI):</span>
              <p className="font-mono font-black text-sm text-slate-900">
                {formatDentalTeeth(details) || (teeth.length ? teeth.join(', ') : 'Chưa ghi chú')}
              </p>
              {!details.items && details.bridges && details.bridges.length > 0 && (
                <p className="text-[11px] text-sky-700 font-semibold mt-0.5">
                  Cầu: {details.bridges.map((b: any) => `${b.from}->${b.to}`).join(', ')}
                </p>
              )}
            </div>
            <div>
              <span className="text-slate-500">Màu sứ (Shade):</span>
              <p className="font-mono font-black text-sm text-amber-700">
                {Array.isArray(details.items) && details.items.length > 0
                  ? details.items.map((it: any) => `${it.shade || 'Tiêu chuẩn'} (${it.type === 'METAL' ? 'KL' : 'Sứ'})`).join(', ')
                  : details.shade || 'Tiêu chuẩn'}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Giá trị đơn:</span>
              <p className="font-bold text-sm text-slate-900">
                {order.total_price ? `${Number(order.total_price).toLocaleString('vi-VN')} ₫` : '—'}
              </p>
            </div>
          </div>
          {order.notes && (
            <div className="mt-2 text-slate-700">
              <span className="font-bold">Yêu cầu đặc biệt của Bác sĩ:</span> {order.notes}
            </div>
          )}
        </div>

        {/* Technician Workflow Checklist */}
        <div className="py-4">
          <p className="text-slate-500 uppercase font-bold text-[10px] mb-2">
            Nhật ký các công đoạn sản xuất & Ký nhận KTV
          </p>
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100 text-slate-700 text-left">
                <th className="border border-slate-300 px-2.5 py-1.5 w-10 text-center">#</th>
                <th className="border border-slate-300 px-3 py-1.5">Tên công đoạn</th>
                <th className="border border-slate-300 px-3 py-1.5 w-32">KTV phụ trách</th>
                <th className="border border-slate-300 px-2 py-1.5 w-16 text-center">QC</th>
                <th className="border border-slate-300 px-3 py-1.5 w-28">Ký tên</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task: any) => (
                <tr key={task.id}>
                  <td className="border border-slate-300 px-2 py-2 text-center font-bold text-slate-600">
                    {task.step_order}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-medium">
                    {task.step_name}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-slate-700">
                    {task.assigned_to?.full_name || '.....................'}
                  </td>
                  <td className="border border-slate-300 px-2 py-2 text-center font-bold">
                    {task.requires_qc ? (task.qc_passed ? '✓ Đạt' : '[  ]') : '—'}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-slate-300 font-mono text-[10px]">
                    /............../
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Signatures */}
        <div className="grid grid-cols-3 gap-4 pt-6 mt-4 border-t-2 border-slate-900 text-xs text-center">
          <div>
            <p className="font-bold">Lễ tân tiếp nhận</p>
            <p className="text-[10px] text-slate-400 mt-0.5">(Ký và ghi rõ họ tên)</p>
          </div>
          <div>
            <p className="font-bold">Quản lý xưởng / KCS</p>
            <p className="text-[10px] text-slate-400 mt-0.5">(Nghiệm thu xuất xưởng)</p>
          </div>
          <div>
            <p className="font-bold">Người giao hàng</p>
            <p className="text-[10px] text-slate-400 mt-0.5">(Ký nhận khi xuất)</p>
          </div>
        </div>
      </div>
    </div>
  );
}

