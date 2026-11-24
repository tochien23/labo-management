'use client';

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api/orders';
import { customersApi } from '@/lib/api/customers';
import { useAuthStore } from '@/lib/store/auth-store';
import { UserRole, OrderType, OrderStatus } from '@labo/shared';
import {
  Plus,
  Eye,
  LayoutGrid,
  Printer,
  Pencil,
  Clock,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  X,
  Trash2,
  Search,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RotateCcw,
} from 'lucide-react';
import { format, isPast } from 'date-fns';
import Link from 'next/link';
import { DentalChart, DentalBridge } from '@/components/dental/dental-chart';
import { ShadeSelector } from '@/components/dental/shade-selector';
import { Spinner } from '@/components/ui/spinner';
import { TableRowSkeleton } from '@/components/ui/skeleton';
import { formatDentalTeeth } from '@/lib/dental-utils';

type SortField = 'created_at' | 'deadline' | 'order_code' | 'progress';
type SortOrder = 'asc' | 'desc';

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

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [customerFilter, setCustomerFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortField>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Đếm đơn trễ hạn để cảnh báo
  const overdueCount = useMemo(() => {
    return orders.filter((o: any) => {
      if (!o.deadline || o.status === OrderStatus.DONE || o.status === OrderStatus.CANCELLED) return false;
      return isPast(new Date(o.deadline));
    }).length;
  }, [orders]);

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      all: orders.length,
      overdue: overdueCount,
      received: orders.filter((o: any) => o.status === OrderStatus.RECEIVED).length,
      inProgress: orders.filter((o: any) => o.status === OrderStatus.IN_PROGRESS).length,
      qc: orders.filter((o: any) => o.status === OrderStatus.QC).length,
      done: orders.filter((o: any) => o.status === OrderStatus.DONE).length,
      cancelled: orders.filter((o: any) => o.status === OrderStatus.CANCELLED).length,
    };
  }, [orders, overdueCount]);

  // Filter & Sort Logic
  const filteredAndSortedOrders = useMemo(() => {
    return orders
      .filter((order: any) => {
        // 1. Search Query
        if (searchTerm.trim()) {
          const query = searchTerm.toLowerCase().trim();
          const details = order.product_details || {};
          const code = (order.order_code || '').toLowerCase();
          const customer = (order.customer?.name || '').toLowerCase();
          const clinic = (order.customer?.clinic_name || '').toLowerCase();
          const doctor = (order.doctor_name || details.doctor_name || '').toLowerCase();
          const patient = (order.patient_name || details.patient_name || '').toLowerCase();
          const shade = (details.shade || '').toLowerCase();
          const teeth = formatDentalTeeth(details);

          const matches =
            code.includes(query) ||
            customer.includes(query) ||
            clinic.includes(query) ||
            doctor.includes(query) ||
            patient.includes(query) ||
            shade.includes(query) ||
            teeth.includes(query);

          if (!matches) return false;
        }

        // 2. Status Filter
        if (statusFilter === 'OVERDUE') {
          const isOverdue =
            order.deadline &&
            isPast(new Date(order.deadline)) &&
            order.status !== OrderStatus.DONE &&
            order.status !== OrderStatus.CANCELLED;
          if (!isOverdue) return false;
        } else if (statusFilter !== 'ALL') {
          if (order.status !== statusFilter) return false;
        }

        // 3. Customer / Clinic Filter
        if (customerFilter !== 'ALL') {
          if (order.customer_id !== customerFilter) return false;
        }

        // 4. Type Filter
        if (typeFilter !== 'ALL') {
          if (order.type !== typeFilter) return false;
        }

        return true;
      })
      .sort((a: any, b: any) => {
        let aVal: any = 0;
        let bVal: any = 0;

        if (sortBy === 'created_at') {
          aVal = a.created_at ? new Date(a.created_at).getTime() : 0;
          bVal = b.created_at ? new Date(b.created_at).getTime() : 0;
        } else if (sortBy === 'deadline') {
          aVal = a.deadline ? new Date(a.deadline).getTime() : sortOrder === 'asc' ? Infinity : -Infinity;
          bVal = b.deadline ? new Date(b.deadline).getTime() : sortOrder === 'asc' ? Infinity : -Infinity;
        } else if (sortBy === 'order_code') {
          aVal = a.order_code || '';
          bVal = b.order_code || '';
          return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
        } else if (sortBy === 'progress') {
          const aTasks = a.tasks || [];
          const bTasks = b.tasks || [];
          const aProg = aTasks.length ? aTasks.filter((t: any) => t.status === 'DONE').length / aTasks.length : 0;
          const bProg = bTasks.length ? bTasks.filter((t: any) => t.status === 'DONE').length / bTasks.length : 0;
          aVal = aProg;
          bVal = bProg;
        }

        if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
  }, [orders, searchTerm, statusFilter, customerFilter, typeFilter, sortBy, sortOrder]);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const isFiltered =
    searchTerm.trim() !== '' ||
    statusFilter !== 'ALL' ||
    customerFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    sortBy !== 'created_at' ||
    sortOrder !== 'desc';

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setCustomerFilter('ALL');
    setTypeFilter('ALL');
    setSortBy('created_at');
    setSortOrder('desc');
  };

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
          <button
            onClick={() => setStatusFilter('OVERDUE')}
            className="font-semibold text-rose-700 dark:text-rose-300 underline hover:text-rose-900 cursor-pointer"
          >
            Lọc ngay đơn quá hạn
          </button>
        </div>
      )}

      {/* Toolbar Tìm kiếm & Bộ lọc đa năng */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-100 dark:border-slate-800 p-3.5 sm:p-4 space-y-3 transition-colors">
        {/* Hàng 1: Search box + Dropdowns */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          {/* Ô tìm kiếm tức thì */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo mã đơn, nha khoa, bác sĩ, bệnh nhân, răng (11-48), màu (A1-D4)..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                title="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Lọc theo Nha khoa / Phòng khám */}
          <div className="w-full md:w-56">
            <select
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs sm:text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
            >
              <option value="ALL">Tất cả nha khoa ({customers.length})</option>
              {customers.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.clinic_name ? `(${c.clinic_name})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Lọc theo Loại phục hình */}
          <div className="w-full md:w-44">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs sm:text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
            >
              <option value="ALL">Tất cả loại răng</option>
              <option value={OrderType.NON_METAL}>Toàn sứ (Non-metal)</option>
              <option value={OrderType.METAL}>Kim loại (Metal)</option>
            </select>
          </div>

          {/* Nút đặt lại bộ lọc */}
          {isFiltered && (
            <button
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition whitespace-nowrap"
              title="Đặt lại bộ lọc"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Đặt lại
            </button>
          )}
        </div>

        {/* Hàng 2: Tab phân loại nhanh trạng thái (Status Pills) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 no-scrollbar border-t border-slate-100 dark:border-slate-800/80">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap inline-flex items-center gap-1.5 ${
              statusFilter === 'ALL'
                ? 'bg-slate-900 dark:bg-sky-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Tất cả
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              statusFilter === 'ALL'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}>
              {tabCounts.all}
            </span>
          </button>

          {tabCounts.overdue > 0 && (
            <button
              onClick={() => setStatusFilter('OVERDUE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap inline-flex items-center gap-1.5 ${
                statusFilter === 'OVERDUE'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40'
              }`}
            >
              Trễ hạn
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                statusFilter === 'OVERDUE' ? 'bg-white/20 text-white' : 'bg-rose-200 dark:bg-rose-800 text-rose-800 dark:text-rose-100'
              }`}>
                {tabCounts.overdue}
              </span>
            </button>
          )}

          <button
            onClick={() => setStatusFilter(OrderStatus.RECEIVED)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap inline-flex items-center gap-1.5 ${
              statusFilter === OrderStatus.RECEIVED
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Tiếp nhận
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              statusFilter === OrderStatus.RECEIVED ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}>
              {tabCounts.received}
            </span>
          </button>

          <button
            onClick={() => setStatusFilter(OrderStatus.IN_PROGRESS)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap inline-flex items-center gap-1.5 ${
              statusFilter === OrderStatus.IN_PROGRESS
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Đang sản xuất
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              statusFilter === OrderStatus.IN_PROGRESS ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}>
              {tabCounts.inProgress}
            </span>
          </button>

          <button
            onClick={() => setStatusFilter(OrderStatus.QC)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap inline-flex items-center gap-1.5 ${
              statusFilter === OrderStatus.QC
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Kiểm tra QC
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              statusFilter === OrderStatus.QC ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}>
              {tabCounts.qc}
            </span>
          </button>

          <button
            onClick={() => setStatusFilter(OrderStatus.DONE)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap inline-flex items-center gap-1.5 ${
              statusFilter === OrderStatus.DONE
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Hoàn thành
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              statusFilter === OrderStatus.DONE ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}>
              {tabCounts.done}
            </span>
          </button>

          {tabCounts.cancelled > 0 && (
            <button
              onClick={() => setStatusFilter(OrderStatus.CANCELLED)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap inline-flex items-center gap-1.5 ${
                statusFilter === OrderStatus.CANCELLED
                  ? 'bg-rose-700 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Đã hủy
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                statusFilter === OrderStatus.CANCELLED ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}>
                {tabCounts.cancelled}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Bảng danh sách đơn hàng */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-100 dark:border-slate-800 overflow-hidden transition-colors">
        {/* Scroll hint on mobile */}
        <div className="md:hidden px-3.5 py-1.5 bg-sky-50/70 dark:bg-sky-950/40 border-b border-sky-100 dark:border-sky-900/50 flex items-center justify-between text-[11px] text-sky-700 dark:text-sky-300">
          <span>👉 Vuốt ngang bảng để xem đủ 10 cột</span>
          <span className="font-semibold">{filteredAndSortedOrders.length} / {orders.length} đơn</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[960px]">
            <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-slate-300 text-xs uppercase border-b border-gray-100 dark:border-slate-800">
              <tr>
                {/* Cột 1: Số (Mã đơn) - Sortable */}
                <th
                  onClick={() => toggleSort('order_code')}
                  className="text-left px-3.5 py-3 font-semibold whitespace-nowrap cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 select-none group"
                >
                  <div className="inline-flex items-center gap-1">
                    <span>Số</span>
                    {sortBy === 'order_code' ? (
                      sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> : <ArrowDown className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>
                </th>

                {/* Cột 2: Nhận lúc - Sortable */}
                <th
                  onClick={() => toggleSort('created_at')}
                  className="text-left px-3.5 py-3 font-semibold whitespace-nowrap cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 select-none group"
                >
                  <div className="inline-flex items-center gap-1">
                    <span>Nhận lúc</span>
                    {sortBy === 'created_at' ? (
                      sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> : <ArrowDown className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>
                </th>

                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap">Nha khoa</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap">Bác sĩ</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap">Bệnh nhân</th>
                <th className="text-left px-3.5 py-3 font-semibold whitespace-nowrap min-w-[200px]">Răng & Phục hình</th>

                {/* Cột 7: Hẹn giao - Sortable */}
                <th
                  onClick={() => toggleSort('deadline')}
                  className="text-left px-3.5 py-3 font-semibold whitespace-nowrap cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 select-none group"
                >
                  <div className="inline-flex items-center gap-1">
                    <span>Hẹn giao</span>
                    {sortBy === 'deadline' ? (
                      sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> : <ArrowDown className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>
                </th>

                {/* Cột 8: Tiến độ - Sortable */}
                <th
                  onClick={() => toggleSort('progress')}
                  className="text-center px-3 py-3 font-semibold whitespace-nowrap w-24 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 select-none group"
                >
                  <div className="inline-flex items-center justify-center gap-1">
                    <span>Tiến độ</span>
                    {sortBy === 'progress' ? (
                      sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> : <ArrowDown className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>
                </th>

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
                filteredAndSortedOrders.map((order: any) => {
                  const details = order.product_details || {};
                  const teethLabel: string = formatDentalTeeth(details);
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
                          {teethLabel ? (
                            <span className="font-mono text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded">
                              R: {teethLabel}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400 dark:text-slate-600">—</span>
                          )}
                          {shade && (
                            <span className="font-mono text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800/50">
                              {shade}
                            </span>
                          )}
                          <span className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${
                            order.type === OrderType.MIXED
                              ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300'
                              : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                          }`}>
                            {order.type === OrderType.NON_METAL ? 'Toàn sứ' : order.type === OrderType.MIXED ? 'KL + Sứ' : 'Kim loại'}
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
          <div className="text-center py-16 text-gray-400 dark:text-slate-500 text-sm">
            Chưa có đơn hàng nào trong hệ thống
          </div>
        )}
        {!isLoading && orders.length > 0 && filteredAndSortedOrders.length === 0 && (
          <div className="text-center py-14 px-4 space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <Search className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Không tìm thấy đơn hàng nào khớp với điều kiện lọc
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
              Thử thay đổi từ khóa tìm kiếm hoặc chọn lại trạng thái/nha khoa để tìm được kết quả mong muốn.
            </p>
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-medium transition shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Xóa toàn bộ bộ lọc
            </button>
          </div>
        )}
        {!isLoading && orders.length > 0 && (
          <div className="px-4 py-2.5 border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/30 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400">
              <span>
                Hiển thị <span className="font-semibold text-gray-800 dark:text-slate-200">{filteredAndSortedOrders.length}</span> / {orders.length} đơn hàng
              </span>
              {isFiltered && (
                <span className="text-[11px] bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 px-2 py-0.5 rounded font-medium">
                  Đang lọc kết quả
                </span>
              )}
            </div>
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

  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState({
    order_code: '',
    customer_id: '',
    doctor_name: '',
    patient_name: '',
    type: OrderType.METAL,
    deadline: '',
    notes: '',
  });

  // State cho đơn đơn thuần (METAL / NON_METAL)
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
  const [selectedBridges, setSelectedBridges] = useState<DentalBridge[]>([]);
  const [selectedShade, setSelectedShade] = useState<string>('A2');

  // State cho đơn MIXED — mảng 2 nhóm: [0]=KL, [1]=Sứ
  const [mixedItems, setMixedItems] = useState<Array<{
    teeth: number[];
    bridges: DentalBridge[];
    shade: string;
    type: 'METAL' | 'NON_METAL';
  }>>([
    { teeth: [], bridges: [], shade: 'A2', type: 'METAL' },
    { teeth: [], bridges: [], shade: 'A2', type: 'NON_METAL' },
  ]);

  const isMixed = form.type === OrderType.MIXED;

  // Tổng số răng (để hiển thị trên nút)
  const totalTeethCount = isMixed
    ? mixedItems.reduce((s, g) => s + g.teeth.length, 0)
    : selectedTeeth.length;
  const [errors, setErrors] = useState<{ customer?: string; deadline?: string; teeth?: string }>({});
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const activeOrderCode = form.order_code || codeData?.next_code || '';

  const isDirty = useMemo(() => {
    return (
      Boolean(form.customer_id) ||
      Boolean(form.patient_name) ||
      Boolean(form.doctor_name) ||
      Boolean(form.deadline) ||
      totalTeethCount > 0 ||
      Boolean(form.notes)
    );
  }, [form, totalTeethCount]);

  const handleSafeClose = () => {
    if (isDirty) {
      setShowCancelConfirm(true);
    } else {
      onClose();
    }
  };

  const validateStep1 = () => {
    const errs: { customer?: string; deadline?: string } = {};
    if (!form.customer_id) errs.customer = 'Vui lòng chọn phòng khám / nha khoa đối tác';
    if (!form.deadline) errs.deadline = 'Vui lòng chỉ định ngày và giờ hẹn giao hàng';
    setErrors((prev) => ({ ...prev, ...errs }));
    return Object.keys(errs).length === 0;
  };

  const handleNextStep = () => {
    if (validateStep1()) {
      setErrors((prev) => ({ ...prev, customer: undefined, deadline: undefined }));
      setStep(2);
    }
  };

  const handleSubmit = () => {
    const step1Valid = validateStep1();

    // Validate teeth
    if (isMixed) {
      const hasAny = mixedItems.some((g) => g.teeth.length > 0);
      if (!hasAny) {
        setErrors((prev) => ({ ...prev, teeth: 'Vui lòng chọn ít nhất 1 răng trên một trong các sơ đồ' }));
        setStep(2);
        return;
      }
    } else {
      if (selectedTeeth.length === 0) {
        setErrors((prev) => ({ ...prev, teeth: 'Vui lòng chọn ít nhất 1 răng cần phục hình trên sơ đồ' }));
        setStep(2);
        return;
      }
    }

    if (!step1Valid) { setStep(1); return; }

    // Build product_details
    const product_details = isMixed
      ? {
          items: mixedItems
            .filter((g) => g.teeth.length > 0)
            .map((g) => ({
              teeth_numbers: g.teeth,
              bridges: g.bridges,
              shade: g.shade,
              type: g.type,
            })),
          doctor_name: form.doctor_name,
          patient_name: form.patient_name,
        }
      : {
          teeth_numbers: selectedTeeth,
          bridges: selectedBridges,
          shade: selectedShade,
          doctor_name: form.doctor_name,
          patient_name: form.patient_name,
        };

    onCreate({
      ...form,
      order_code: activeOrderCode || undefined,
      product_details,
    });
  };

  const selectedCustomer = customers.find((c: any) => c.id === form.customer_id);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 rounded-2xl shadow-2xl p-4 sm:p-6 w-full max-w-4xl border border-gray-100 dark:border-slate-800 my-2 sm:my-6 transition-colors flex flex-col max-h-[92vh]">
        {/* Header with Step Wizard Indicators */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-slate-800 flex-shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                Tiếp nhận đơn mới
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                {activeOrderCode || 'Đang cấp mã...'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 mt-0.5">
              {step === 1 ? '1. Thông tin chung & Đặt lịch hẹn' : '2. Sơ đồ cung răng & Màu sắc phục hình'}
            </h2>
          </div>

          {/* Stepper Navigation Buttons */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
            <button
              onClick={() => setStep(1)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                step === 1
                  ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              1. Ca bệnh & Khách
            </button>
            <button
              onClick={handleNextStep}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                step === 2
                  ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              2. Sơ đồ răng & Màu
            </button>
            <button
              onClick={handleSafeClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 p-1 ml-1"
              title="Đóng modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {/* STEP 1: General Info & Prescription Details */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Row 1: Code & Workflow Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                    Mã đơn hàng
                  </label>
                  <input
                    type="text"
                    value={form.order_code}
                    onChange={(e) => setForm({ ...form, order_code: e.target.value })}
                    placeholder={codeData?.next_code || 'ORD-YYMMDD-001'}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400"
                  />
                  <p className="text-[11px] text-gray-400 dark:text-slate-500 mt-1">
                    Để trống sẽ tự động lấy mã tăng dần tiếp theo của hệ thống.
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                    Quy trình sản xuất *
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as OrderType })}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value={OrderType.METAL}>Phục hình Kim loại Co-Cr (8 công đoạn)</option>
                    <option value={OrderType.NON_METAL}>Phục hình Toàn sứ CAD/CAM Cercon (8 công đoạn)</option>
                    <option value={OrderType.MIXED}>Hỗn hợp: Kim loại + Toàn sứ trong 1 ca</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Customer & Doctor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase flex items-center justify-between">
                    <span>Nha khoa / Phòng khám đối tác *</span>
                    {errors.customer && (
                      <span className="text-[11px] text-rose-500 font-normal lowercase">{errors.customer}</span>
                    )}
                  </label>
                  <select
                    value={form.customer_id}
                    onChange={(e) => {
                      setForm({ ...form, customer_id: e.target.value });
                      setErrors((prev) => ({ ...prev, customer: undefined }));
                    }}
                    className={`w-full mt-1 px-3 py-2 border ${
                      errors.customer
                        ? 'border-rose-400 ring-2 ring-rose-200 dark:ring-rose-950'
                        : 'border-gray-200 dark:border-slate-700'
                    } bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500`}
                  >
                    <option value="">-- Chọn nha khoa đối tác --</option>
                    {customers.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.clinic_name ? `(${c.clinic_name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                    Bác sĩ điều trị / chỉ định
                  </label>
                  <input
                    type="text"
                    value={form.doctor_name}
                    onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
                    placeholder="Ví dụ: BS. Nguyễn Văn A..."
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400"
                  />
                </div>
              </div>

              {/* Row 3: Patient & Deadline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                    Tên bệnh nhân
                  </label>
                  <input
                    type="text"
                    value={form.patient_name}
                    onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                    placeholder="Ví dụ: Trần Thị B..."
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase flex items-center justify-between">
                    <span>Hạn giao hàng hẹn trước *</span>
                    {errors.deadline && (
                      <span className="text-[11px] text-rose-500 font-normal lowercase">{errors.deadline}</span>
                    )}
                  </label>
                  <input
                    type="datetime-local"
                    value={form.deadline}
                    onChange={(e) => {
                      setForm({ ...form, deadline: e.target.value });
                      setErrors((prev) => ({ ...prev, deadline: undefined }));
                    }}
                    className={`w-full mt-1 px-3 py-2 border ${
                      errors.deadline
                        ? 'border-rose-400 ring-2 ring-rose-200 dark:ring-rose-950'
                        : 'border-gray-200 dark:border-slate-700'
                    } bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500`}
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                  Yêu cầu kỹ thuật đặc biệt từ Bác sĩ
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  placeholder="Đường hoàn tất bờ vai, mài cùi giả kim loại, men răng trong suốt cạnh cắn..."
                  className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400"
                />
              </div>

              {/* Step 1 Quick Summary Callout */}
              <div className="bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/50 rounded-xl p-3 flex items-center justify-between text-xs text-sky-800 dark:text-sky-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>
                    Tiếp theo: Nhấp vào <strong>"Chọn răng & màu sứ"</strong> để định vị vị trí răng trên sơ đồ cung hàm FDI.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="font-semibold text-sky-700 dark:text-sky-300 underline hover:text-sky-900 whitespace-nowrap ml-2"
                >
                  Sang bước 2 →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Dental Odontogram & Shade Selection */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Context Summary Bar */}
              <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 px-3 flex items-center justify-between gap-2 text-xs flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {selectedCustomer?.name || 'Chưa chọn khách'}
                  </span>
                  {form.patient_name && (
                    <>
                      <span className="text-slate-300 dark:text-slate-600">|</span>
                      <span>BN: {form.patient_name}</span>
                    </>
                  )}
                  {form.deadline && (
                    <>
                      <span className="text-slate-300 dark:text-slate-600">|</span>
                      <span>Hạn: {format(new Date(form.deadline), 'dd/MM/yyyy HH:mm')}</span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-sky-600 dark:text-sky-400 font-medium hover:underline text-[11px]"
                >
                  Sửa thông tin ca bệnh
                </button>
              </div>

              {/* Clinical Guardrail Error Callout if 0 teeth */}
              {errors.teeth && (
                <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-3 flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errors.teeth}</span>
                </div>
              )}

              {/* Sơ đồ chọn vị trí răng */}
              {isMixed ? (
                /* ── MIXED: 2 chart riêng biệt ── */
                <div className="space-y-4">
                  {mixedItems.map((group, idx) => (
                    <div key={idx} className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
                      {/* Header của nhóm */}
                      <div className={`px-3 py-2 flex items-center gap-2 text-xs font-semibold ${
                        group.type === 'METAL'
                          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-b border-amber-200 dark:border-amber-800/50'
                          : 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-b border-sky-200 dark:border-sky-800/50'
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${group.type === 'METAL' ? 'bg-amber-500' : 'bg-sky-500'}`} />
                        <span>
                          {group.type === 'METAL'
                            ? `Nhóm 1 — Kim loại Co-Cr (${group.teeth.length} răng)`
                            : `Nhóm 2 — Toàn sứ CAD/CAM (${group.teeth.length} răng)`}
                        </span>
                      </div>
                      <div className="p-3">
                        <DentalChart
                          selectedTeeth={group.teeth}
                          bridges={group.bridges}
                          onChange={(teeth, bridges) => {
                            const updated = [...mixedItems];
                            updated[idx] = { ...updated[idx], teeth, bridges };
                            setMixedItems(updated);
                            if (teeth.length > 0) setErrors((prev) => ({ ...prev, teeth: undefined }));
                          }}
                          productName={group.type === 'METAL' ? 'KIM LOẠI CO-CR' : 'CERCON / TOÀN SỨ'}
                        />
                        <div className="mt-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                          <ShadeSelector
                            value={group.shade}
                            onChange={(shade) => {
                              const updated = [...mixedItems];
                              updated[idx] = { ...updated[idx], shade };
                              setMixedItems(updated);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* ── Đơn thuần ── */
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-900">
                  <DentalChart
                    selectedTeeth={selectedTeeth}
                    bridges={selectedBridges}
                    onChange={(teeth, bridges) => {
                      setSelectedTeeth(teeth);
                      setSelectedBridges(bridges);
                      if (teeth.length > 0) {
                        setErrors((prev) => ({ ...prev, teeth: undefined }));
                      }
                    }}
                    productName={form.type === OrderType.NON_METAL ? 'CERCON / TOÀN SỨ' : 'KIM LOẠI CO-CR'}
                  />
                </div>
              )}

              {/* Bảng chọn màu sắc (chỉ cho đơn thuần) */}
              {!isMixed && (
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-900">
                  <ShadeSelector value={selectedShade} onChange={setSelectedShade} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-3.5 border-t border-gray-100 dark:border-slate-800 flex-shrink-0">
          <button
            type="button"
            onClick={handleSafeClose}
            className="w-full sm:w-auto px-4 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
          >
            Huỷ bỏ
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {step === 1 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="w-full sm:w-auto px-5 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-semibold hover:bg-sky-700 transition shadow-xs inline-flex items-center justify-center gap-1.5"
              >
                Tiếp tục: Chọn răng & màu →
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-full sm:w-auto px-3.5 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
                >
                  ← Quay lại
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full sm:w-auto px-5 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 transition shadow-xs inline-flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Spinner size="sm" color="text-white" />
                      <span>Đang tạo đơn & chạy quy trình...</span>
                    </>
                  ) : (
                    `Tạo đơn (${totalTeethCount} răng)`
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation when closing dirty modal */}
      {showCancelConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-60 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl p-5 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-2xl space-y-3">
            <h3 className="font-bold text-sm text-gray-900 dark:text-slate-100">Xác nhận huỷ tiếp nhận?</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Bạn đã nhập thông tin ca bệnh và chọn răng. Nếu huỷ bây giờ, toàn bộ dữ liệu đang nhập sẽ bị xoá.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 py-1.5 border border-gray-200 dark:border-slate-700 text-xs font-medium text-gray-600 dark:text-slate-300 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 transition"
              >
                Tiếp tục nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCancelConfirm(false);
                  onClose();
                }}
                className="flex-1 py-1.5 bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white rounded-lg transition"
              >
                Xác nhận huỷ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Modal Chỉnh Sửa Đơn Hàng (Nâng Cấp Tabbed & Guardrails) ───────────────────

function EditOrderModal({ order, customers, onClose, onUpdate, loading }: any) {
  const details = order.product_details || {};
  const isMixedOrder = order.type === OrderType.MIXED;
  const [step, setStep] = useState<1 | 2>(1);

  const [form, setForm] = useState({
    customer_id: order.customer_id || order.customer?.id || '',
    doctor_name: order.doctor_name || details.doctor_name || '',
    patient_name: order.patient_name || details.patient_name || '',
    type: (order.type as OrderType) || OrderType.METAL,
    status: (order.status as OrderStatus) || OrderStatus.RECEIVED,
    deadline: order.deadline ? format(new Date(order.deadline), "yyyy-MM-dd'T'HH:mm") : '',
    notes: order.notes || '',
  });

  // State đơn thuần
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>(
    isMixedOrder ? [] : (details.teeth_numbers || [])
  );
  const [selectedBridges, setSelectedBridges] = useState<DentalBridge[]>(
    isMixedOrder ? [] : (details.bridges || [])
  );
  const [selectedShade, setSelectedShade] = useState<string>(
    isMixedOrder ? 'A2' : (details.shade || 'A2')
  );

  // State MIXED
  const [mixedItems, setMixedItemsEdit] = useState<Array<{
    teeth: number[];
    bridges: DentalBridge[];
    shade: string;
    type: 'METAL' | 'NON_METAL';
  }>>(
    isMixedOrder && Array.isArray(details.items)
      ? details.items.map((it: any) => ({
          teeth: it.teeth_numbers || [],
          bridges: it.bridges || [],
          shade: it.shade || 'A2',
          type: it.type || 'METAL',
        }))
      : [
          { teeth: [], bridges: [], shade: 'A2', type: 'METAL' as const },
          { teeth: [], bridges: [], shade: 'A2', type: 'NON_METAL' as const },
        ]
  );

  const isCurrentMixed = form.type === OrderType.MIXED;
  const totalTeeth = isCurrentMixed
    ? mixedItems.reduce((s, g) => s + g.teeth.length, 0)
    : selectedTeeth.length;

  const [errors, setErrors] = useState<{ customer?: string; deadline?: string; teeth?: string }>({});

  const validate = () => {
    const errs: { customer?: string; deadline?: string; teeth?: string } = {};
    if (!form.customer_id) errs.customer = 'Chưa chọn khách hàng';
    if (!form.deadline) errs.deadline = 'Chưa chọn hạn giao hàng';
    if (isCurrentMixed) {
      if (mixedItems.every((g) => g.teeth.length === 0)) errs.teeth = 'Cần ít nhất 1 răng trên sơ đồ';
    } else {
      if (selectedTeeth.length === 0) errs.teeth = 'Cần ít nhất 1 răng phục hình trên sơ đồ';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = () => {
    if (!validate()) {
      if (totalTeeth === 0) setStep(2);
      else setStep(1);
      return;
    }

    const product_details = isCurrentMixed
      ? {
          ...details,
          items: mixedItems
            .filter((g) => g.teeth.length > 0)
            .map((g) => ({
              teeth_numbers: g.teeth,
              bridges: g.bridges,
              shade: g.shade,
              type: g.type,
            })),
          doctor_name: form.doctor_name,
          patient_name: form.patient_name,
        }
      : {
          ...details,
          teeth_numbers: selectedTeeth,
          bridges: selectedBridges,
          shade: selectedShade,
          doctor_name: form.doctor_name,
          patient_name: form.patient_name,
        };

    onUpdate({ ...form, product_details });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 rounded-2xl shadow-2xl p-4 sm:p-6 w-full max-w-4xl border border-gray-100 dark:border-slate-800 my-2 sm:my-6 transition-colors flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800 flex-shrink-0">
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Chỉnh sửa đơn hàng
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">
                {order.order_code}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 mt-0.5">
              {step === 1 ? '1. Cập nhật thông tin & Trạng thái' : '2. Điều chỉnh Sơ đồ răng & Màu sắc'}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
            <button
              onClick={() => setStep(1)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                step === 1
                  ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              1. Thông tin
            </button>
            <button
              onClick={() => setStep(2)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                step === 2
                  ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              2. Sơ đồ răng ({totalTeeth})
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 p-1 ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {step === 1 ? (
            <div className="space-y-4">
              {/* Trạng thái & Quy trình */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                    Trạng thái đơn hàng
                  </label>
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
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                    Quy trình sản xuất
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as OrderType })}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value={OrderType.METAL}>Phục hình Kim loại Co-Cr</option>
                    <option value={OrderType.NON_METAL}>Phục hình Toàn sứ CAD/CAM</option>
                    <option value={OrderType.MIXED}>Hỗn hợp: Kim loại + Toàn sứ</option>
                  </select>
                </div>
              </div>

              {/* Nha khoa & Bác sĩ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase flex items-center justify-between">
                    <span>Nha khoa / Khách hàng *</span>
                    {errors.customer && (
                      <span className="text-[11px] text-rose-500 font-normal lowercase">{errors.customer}</span>
                    )}
                  </label>
                  <select
                    value={form.customer_id}
                    onChange={(e) => {
                      setForm({ ...form, customer_id: e.target.value });
                      setErrors((prev) => ({ ...prev, customer: undefined }));
                    }}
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
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                    Bác sĩ điều trị / chỉ định
                  </label>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                    Tên bệnh nhân
                  </label>
                  <input
                    type="text"
                    value={form.patient_name}
                    onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                    placeholder="Bệnh nhân..."
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase flex items-center justify-between">
                    <span>Hạn giao hàng *</span>
                    {errors.deadline && (
                      <span className="text-[11px] text-rose-500 font-normal lowercase">{errors.deadline}</span>
                    )}
                  </label>
                  <input
                    type="datetime-local"
                    value={form.deadline}
                    onChange={(e) => {
                      setForm({ ...form, deadline: e.target.value });
                      setErrors((prev) => ({ ...prev, deadline: undefined }));
                    }}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                  Yêu cầu kỹ thuật đặc biệt
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {errors.teeth && (
                <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-3 flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errors.teeth}</span>
                </div>
              )}

              {/* Sơ đồ chọn vị trí răng */}
              {isCurrentMixed ? (
                <div className="space-y-4">
                  {mixedItems.map((group, idx) => (
                    <div key={idx} className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
                      <div className={`px-3 py-2 flex items-center gap-2 text-xs font-semibold ${
                        group.type === 'METAL'
                          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-b border-amber-200 dark:border-amber-800/50'
                          : 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-b border-sky-200 dark:border-sky-800/50'
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${group.type === 'METAL' ? 'bg-amber-500' : 'bg-sky-500'}`} />
                        <span>
                          {group.type === 'METAL'
                            ? `Nhóm 1 — Kim loại Co-Cr (${group.teeth.length} răng)`
                            : `Nhóm 2 — Toàn sứ CAD/CAM (${group.teeth.length} răng)`}
                        </span>
                      </div>
                      <div className="p-3">
                        <DentalChart
                          selectedTeeth={group.teeth}
                          bridges={group.bridges}
                          onChange={(teeth, bridges) => {
                            const updated = [...mixedItems];
                            updated[idx] = { ...updated[idx], teeth, bridges };
                            setMixedItemsEdit(updated);
                            if (teeth.length > 0) setErrors((prev) => ({ ...prev, teeth: undefined }));
                          }}
                          productName={group.type === 'METAL' ? 'KIM LOẠI CO-CR' : 'CERCON / TOÀN SỨ'}
                        />
                        <div className="mt-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                          <ShadeSelector
                            value={group.shade}
                            onChange={(shade) => {
                              const updated = [...mixedItems];
                              updated[idx] = { ...updated[idx], shade };
                              setMixedItemsEdit(updated);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-900">
                  <DentalChart
                    selectedTeeth={selectedTeeth}
                    bridges={selectedBridges}
                    onChange={(teeth, bridges) => {
                      setSelectedTeeth(teeth);
                      setSelectedBridges(bridges);
                      if (teeth.length > 0) setErrors((prev) => ({ ...prev, teeth: undefined }));
                    }}
                    productName={form.type === OrderType.NON_METAL ? 'CERCON / TOÀN SỨ' : 'KIM LOẠI CO-CR'}
                  />
                </div>
              )}

              {/* Bảng chọn màu sắc (chỉ cho đơn thuần) */}
              {!isCurrentMixed && (
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-900">
                  <ShadeSelector value={selectedShade} onChange={setSelectedShade} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-3.5 border-t border-gray-100 dark:border-slate-800 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
          >
            Huỷ
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {step === 1 ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full sm:w-auto px-4 py-2 bg-slate-800 dark:bg-slate-700 text-white rounded-lg text-sm font-medium hover:bg-slate-900 transition"
              >
                Chỉnh sửa răng & màu ({totalTeeth}) →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full sm:w-auto px-3.5 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
              >
                ← Thông tin chung
              </button>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition shadow-xs"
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
    </div>
  );
}
