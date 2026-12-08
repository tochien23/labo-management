'use client';

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi, CustomerData } from '@/lib/api/customers';
import { ordersApi } from '@/lib/api/orders';
import { useAuthStore } from '@/lib/store/auth-store';
import { UserRole, OrderStatus } from '@labo/shared';
import {
  Building2,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Pencil,
  FileSpreadsheet,
  X,
  RotateCcw,
  LayoutGrid,
  List,
  ExternalLink,
  Clock,
  CheckCircle2,
  Package,
  AlertCircle,
  Download,
  Upload,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { Spinner } from '@/components/ui/spinner';
import { format } from 'date-fns';
import { formatDentalTeeth } from '@/lib/dental-utils';

type ViewMode = 'grid' | 'table';
type FilterStatus = 'ALL' | 'ACTIVE_ORDERS' | 'NO_ORDERS';
type SortOption = 'name_asc' | 'name_desc' | 'orders_desc' | 'newest';

export default function CustomersPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL');
  const [sortOption, setSortOption] = useState<SortOption>('name_asc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerData | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<CustomerData | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [viewingOrdersCustomer, setViewingOrdersCustomer] = useState<CustomerData | null>(null);

  // Queries
  const { data: customers = [], isLoading: loadingCustomers } = useQuery({
    queryKey: ['customers'],
    queryFn: customersApi.getAll,
  });

  const { data: orders = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['orders'],
    queryFn: () => ordersApi.getAll(),
  });

  const canManage = user?.role === UserRole.MANAGER || user?.role === UserRole.RECEPTIONIST;

  // Map orders count and active orders count per customer
  const customerStatsMap = useMemo(() => {
    const map: Record<string, { total: number; active: number; orders: any[] }> = {};
    orders.forEach((o: any) => {
      const cId = o.customer_id || o.customer?.id;
      if (!cId) return;
      if (!map[cId]) {
        map[cId] = { total: 0, active: 0, orders: [] };
      }
      map[cId].total += 1;
      map[cId].orders.push(o);
      if (o.status !== OrderStatus.DONE && o.status !== OrderStatus.CANCELLED) {
        map[cId].active += 1;
      }
    });
    return map;
  }, [orders]);

  // Overall KPI metrics
  const totalClinics = customers.length;
  const activeClinicsCount = useMemo(() => {
    return customers.filter((c: CustomerData) => {
      const stats = customerStatsMap[c.id || ''];
      return stats && stats.active > 0;
    }).length;
  }, [customers, customerStatsMap]);

  const totalOrdersLinked = orders.length;

  // Filter & Sort Logic
  const filteredAndSortedCustomers = useMemo(() => {
    return customers
      .filter((c: CustomerData) => {
        // Search
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase().trim();
          const name = (c.name || '').toLowerCase();
          const clinic = (c.clinic_name || '').toLowerCase();
          const phone = (c.phone || '').toLowerCase();
          const email = (c.email || '').toLowerCase();
          const address = (c.address || '').toLowerCase();

          const matches =
            name.includes(q) ||
            clinic.includes(q) ||
            phone.includes(q) ||
            email.includes(q) ||
            address.includes(q);

          if (!matches) return false;
        }

        // Status filter
        const stats = customerStatsMap[c.id || ''] || { total: 0, active: 0, orders: [] };
        if (filterStatus === 'ACTIVE_ORDERS' && stats.active === 0) return false;
        if (filterStatus === 'NO_ORDERS' && stats.total > 0) return false;

        return true;
      })
      .sort((a: CustomerData, b: CustomerData) => {
        const statsA = customerStatsMap[a.id || ''] || { total: 0, active: 0, orders: [] };
        const statsB = customerStatsMap[b.id || ''] || { total: 0, active: 0, orders: [] };

        if (sortOption === 'name_asc') {
          const nameA = a.clinic_name || a.name || '';
          const nameB = b.clinic_name || b.name || '';
          return nameA.localeCompare(nameB, 'vi');
        }
        if (sortOption === 'name_desc') {
          const nameA = a.clinic_name || a.name || '';
          const nameB = b.clinic_name || b.name || '';
          return nameB.localeCompare(nameA, 'vi');
        }
        if (sortOption === 'orders_desc') {
          return statsB.total - statsA.total;
        }
        if (sortOption === 'newest') {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return dateB - dateA;
        }
        return 0;
      });
  }, [customers, searchTerm, filterStatus, sortOption, customerStatsMap]);

  const isFiltered = searchTerm.trim() !== '' || filterStatus !== 'ALL' || sortOption !== 'name_asc';

  const resetFilters = () => {
    setSearchTerm('');
    setFilterStatus('ALL');
    setSortOption('name_asc');
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100">
              Nha khoa & Phòng khám đối tác
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300">
              {customers.length} đối tác
            </span>
          </div>
          <p className="text-gray-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
            Quản lý mạng lưới bác sĩ chỉ định, thông tin giao nhận mẫu hàm và theo dõi tổng lượng ca chế tác
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowImportModal(true)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 px-3.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition text-xs sm:text-sm font-medium shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Nhập file CSV</span>
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-sky-600 text-white px-3.5 sm:px-4 py-2 rounded-lg hover:bg-sky-700 transition text-xs sm:text-sm font-medium shadow-xs whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm nha khoa mới</span>
            </button>
          </div>
        )}
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-xl shadow-xs transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Tổng số phòng khám
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/70 flex items-center justify-center text-sky-600 dark:text-sky-400">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-2 font-mono">
            {totalClinics}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Đối tác đang kết nối với Labo
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-xl shadow-xs transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
              Đang có ca sản xuất
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/70 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-2 font-mono">
            {activeClinicsCount}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Phòng khám có răng đang đúc, nướng, mài
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 rounded-xl shadow-xs transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
              Tổng số ca phục hình
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-2 font-mono">
            {totalOrdersLinked}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Đơn hàng đã được ghi nhận vào hệ thống
          </p>
        </div>
      </div>

      {/* Toolbar Tìm kiếm, Lọc & Sắp xếp */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-100 dark:border-slate-800 p-3.5 sm:p-4 space-y-3 transition-colors">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          {/* Ô tìm kiếm */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm theo tên phòng khám, bác sĩ đại diện, số điện thoại, địa chỉ..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Lọc trạng thái đơn */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
              className="py-2 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs sm:text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="ALL">Tất cả phòng khám ({customers.length})</option>
              <option value="ACTIVE_ORDERS">Đang có ca sản xuất ({activeClinicsCount})</option>
              <option value="NO_ORDERS">Chưa phát sinh ca</option>
            </select>

            {/* Sắp xếp */}
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as SortOption)}
              className="py-2 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs sm:text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="name_asc">Tên (A → Z)</option>
              <option value="name_desc">Tên (Z → A)</option>
              <option value="orders_desc">Nhiều đơn nhất</option>
              <option value="newest">Mới thêm gần đây</option>
            </select>

            {/* Chuyển đổi Grid / Table view */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700/70">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-xs'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
                title="Dạng thẻ lưới"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-xs'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
                title="Dạng bảng danh sách"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Nút reset */}
            {isFiltered && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
                title="Đặt lại bộ lọc"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {loadingCustomers ? (
        <div className="p-16 text-center">
          <Spinner size="lg" color="text-sky-600" />
          <p className="mt-3 text-xs text-slate-500">Đang tải danh sách nha khoa đối tác...</p>
        </div>
      ) : customers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center text-sky-600 mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">
            Chưa có nha khoa đối tác nào
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Hãy bắt đầu bằng cách thêm mới đối tác hoặc nhập danh sách hàng loạt từ file CSV.
          </p>
          {canManage && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold hover:bg-sky-700 transition shadow-xs"
            >
              <Plus className="w-4 h-4" /> Thêm phòng khám đầu tiên
            </button>
          )}
        </div>
      ) : filteredAndSortedCustomers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Không tìm thấy phòng khám nào phù hợp
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto">
            Thử thay đổi từ khóa tìm kiếm hoặc bỏ chọn các điều kiện lọc.
          </p>
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 text-white rounded-lg text-xs font-medium hover:bg-sky-700 transition shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xóa bộ lọc
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* ─── Grid View ─────────────────────────────────────────────── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAndSortedCustomers.map((customer: CustomerData) => {
            const stats = customerStatsMap[customer.id || ''] || { total: 0, active: 0, orders: [] };
            const initials = (customer.clinic_name || customer.name || 'NK')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase();

            return (
              <div
                key={customer.id}
                className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-2xs">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">
                          {customer.clinic_name || customer.name}
                        </h3>
                        {customer.clinic_name && customer.name && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            BS. {customer.name}
                          </p>
                        )}
                      </div>
                    </div>

                    {canManage && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          onClick={() => setEditingCustomer(customer)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition"
                          title="Chỉnh sửa thông tin"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingCustomer(customer)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                          title="Xóa phòng khám"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Status Badge */}
                  <div className="mt-3 flex items-center gap-2">
                    {stats.active > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                        {stats.active} ca đang chế tác
                      </span>
                    ) : stats.total > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Đã hoàn tất toàn bộ ca
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                        Chưa phát sinh ca
                      </span>
                    )}
                  </div>

                  {/* Contact Info */}
                  <div className="mt-3.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    {customer.phone && (
                      <div className="flex items-center gap-2 truncate">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <a
                          href={`tel:${customer.phone}`}
                          className="hover:text-sky-600 dark:hover:text-sky-400 font-mono"
                        >
                          {customer.phone}
                        </a>
                      </div>
                    )}
                    {customer.email && (
                      <div className="flex items-center gap-2 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{customer.email}</span>
                      </div>
                    )}
                    {customer.address && (
                      <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{customer.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                  <button
                    onClick={() => setViewingOrdersCustomer(customer)}
                    disabled={stats.total === 0}
                    className="font-medium text-sky-600 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1"
                  >
                    <span>Xem {stats.total} ca bệnh</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>

                  <Link
                    href={`/orders`}
                    className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium transition"
                  >
                    Tạo ca mới
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ─── Table View ────────────────────────────────────────────── */
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-100 dark:border-slate-800 overflow-hidden transition-colors">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[850px]">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-slate-300 text-xs uppercase border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Phòng khám / Nha khoa</th>
                  <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Bác sĩ đại diện</th>
                  <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Điện thoại</th>
                  <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Email</th>
                  <th className="text-left px-4 py-3 font-semibold whitespace-nowrap min-w-[180px]">Địa chỉ</th>
                  <th className="text-center px-4 py-3 font-semibold whitespace-nowrap w-28">Tổng số ca</th>
                  <th className="text-center px-4 py-3 font-semibold whitespace-nowrap w-24">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredAndSortedCustomers.map((customer: CustomerData) => {
                  const stats = customerStatsMap[customer.id || ''] || { total: 0, active: 0, orders: [] };

                  return (
                    <tr key={customer.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-800 dark:text-slate-100 text-xs sm:text-sm">
                          {customer.clinic_name || customer.name}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-700 dark:text-slate-300 whitespace-nowrap">
                        {customer.name || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-gray-600 dark:text-slate-300 whitespace-nowrap">
                        {customer.phone || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600 dark:text-slate-400 whitespace-nowrap">
                        {customer.email || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 dark:text-slate-400">
                        {customer.address || '—'}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <button
                          onClick={() => setViewingOrdersCustomer(customer)}
                          disabled={stats.total === 0}
                          className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline disabled:opacity-40"
                        >
                          {stats.total} ca {stats.active > 0 && <span className="text-amber-600 font-normal">({stats.active} đang làm)</span>}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {canManage && (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => setEditingCustomer(customer)}
                              className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
                              title="Chỉnh sửa"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingCustomer(customer)}
                              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition"
                              title="Xóa phòng khám"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Modal Thêm Nha Khoa Mới ──────────────────────────────── */}
      {showCreateModal && (
        <CustomerFormModal
          title="Thêm phòng khám / nha khoa đối tác mới"
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            qc.invalidateQueries({ queryKey: ['customers'] });
          }}
        />
      )}

      {/* ─── Modal Chỉnh Sửa Nha Khoa ─────────────────────────────── */}
      {editingCustomer && (
        <CustomerFormModal
          title={`Chỉnh sửa: ${editingCustomer.clinic_name || editingCustomer.name}`}
          initialData={editingCustomer}
          onClose={() => setEditingCustomer(null)}
          onSuccess={() => {
            setEditingCustomer(null);
            qc.invalidateQueries({ queryKey: ['customers'] });
          }}
        />
      )}

      {/* ─── Modal Xóa Nha Khoa ────────────────────────────────────── */}
      {deletingCustomer && (
        <ConfirmDeleteCustomerModal
          customer={deletingCustomer}
          orderCount={customerStatsMap[deletingCustomer.id || '']?.total || 0}
          onClose={() => setDeletingCustomer(null)}
          onSuccess={() => {
            setDeletingCustomer(null);
            qc.invalidateQueries({ queryKey: ['customers'] });
          }}
        />
      )}

      {/* ─── Modal Import Hàng Loạt từ CSV ───────────────────────── */}
      {showImportModal && (
        <ImportCsvModal
          onClose={() => setShowImportModal(false)}
          onSuccess={() => {
            setShowImportModal(false);
            qc.invalidateQueries({ queryKey: ['customers'] });
          }}
        />
      )}

      {/* ─── Modal Xem Đơn Hàng Của Phòng Khám ───────────────────── */}
      {viewingOrdersCustomer && (
        <CustomerOrdersDrawer
          customer={viewingOrdersCustomer}
          orders={customerStatsMap[viewingOrdersCustomer.id || '']?.orders || []}
          onClose={() => setViewingOrdersCustomer(null)}
        />
      )}
    </div>
  );
}

// ─── Component: Modal Tạo / Sửa Nha Khoa ──────────────────────────────────────

interface CustomerFormModalProps {
  title: string;
  initialData?: CustomerData;
  onClose: () => void;
  onSuccess: () => void;
}

function CustomerFormModal({ title, initialData, onClose, onSuccess }: CustomerFormModalProps) {
  const [form, setForm] = useState({
    name: initialData?.name || '',
    clinic_name: initialData?.clinic_name || '',
    phone: initialData?.phone || '',
    email: initialData?.email || '',
    address: initialData?.address || '',
  });

  const [errors, setErrors] = useState<{ name?: string; clinic_name?: string }>({});

  const mutation = useMutation({
    mutationFn: (data: Partial<CustomerData>) => {
      if (initialData?.id) {
        return customersApi.update(initialData.id, data);
      }
      return customersApi.create(data);
    },
    onSuccess: () => {
      onSuccess();
    },
  });

  const errorMessage = useMemo(() => {
    if (!mutation.error) return null;
    const err = mutation.error as any;
    const resData = err.response?.data;
    const status = err.response?.status;
    if (status === 401) {
      return 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.';
    }
    if (resData?.message) {
      return Array.isArray(resData.message) ? resData.message.join(' · ') : String(resData.message);
    }
    if (err.code === 'ERR_NETWORK' || err.message?.includes('Network Error')) {
      return 'Không thể kết nối máy chủ API (http://localhost:3001). Vui lòng đảm bảo dịch vụ backend đang chạy.';
    }
    return err.message || 'Không thể lưu thông tin phòng khám. Vui lòng kiểm tra lại.';
  }, [mutation.error]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { name?: string; clinic_name?: string } = {};
    if (!form.name.trim()) errs.name = 'Vui lòng nhập tên bác sĩ hoặc người đại diện';
    if (!form.clinic_name.trim()) errs.clinic_name = 'Vui lòng nhập tên phòng khám / nha khoa';

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const payload: Partial<CustomerData> = {
      name: form.name.trim(),
      clinic_name: form.clinic_name.trim() || undefined,
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
    };

    mutation.mutate(payload);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 rounded-2xl shadow-2xl p-5 sm:p-6 w-full max-w-lg border border-gray-100 dark:border-slate-800 my-4 transition-colors">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-100 dark:border-slate-800">
          <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase flex items-center justify-between">
              <span>Tên Phòng khám / Nha khoa *</span>
              {errors.clinic_name && (
                <span className="text-[11px] text-rose-500 font-normal lowercase">{errors.clinic_name}</span>
              )}
            </label>
            <input
              type="text"
              value={form.clinic_name}
              onChange={(e) => {
                setForm({ ...form, clinic_name: e.target.value });
                setErrors((prev) => ({ ...prev, clinic_name: undefined }));
              }}
              placeholder="Ví dụ: Nha khoa Peace Dentistry, Nha khoa Quốc tế Elite..."
              className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase flex items-center justify-between">
              <span>Bác sĩ chỉ định / Người đại diện *</span>
              {errors.name && (
                <span className="text-[11px] text-rose-500 font-normal lowercase">{errors.name}</span>
              )}
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Ví dụ: BS. Nguyễn Văn Hùng..."
              className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                Số điện thoại liên hệ
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0901234567..."
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="phongkham@gmail.com..."
                className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
              Địa chỉ nhận & trả mẫu hàm
            </label>
            <textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              rows={2}
              placeholder="Số nhà, đường, phường, quận/huyện, tỉnh/thành phố..."
              className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {mutation.isError && errorMessage && (
            <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-lg p-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <div className="space-y-0.5">
                <span className="font-semibold block">
                  Lỗi {(mutation.error as any)?.response?.status ?? ''} · Không thể lưu
                </span>
                <span>{errorMessage}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-xs sm:text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-5 py-2 bg-sky-600 text-white rounded-lg text-xs sm:text-sm font-semibold hover:bg-sky-700 transition shadow-xs inline-flex items-center gap-2 disabled:opacity-50"
            >
              {mutation.isPending ? (
                <>
                  <Spinner size="sm" color="text-white" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                'Lưu thông tin'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Component: Modal Import Hàng Loạt từ CSV ────────────────────────────────

function ImportCsvModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [csvContent, setCsvContent] = useState('');
  const [result, setResult] = useState<{ count: number } | null>(null);

  const sampleCsv = `Tên bác sĩ,Phòng khám,SĐT,Email,Địa chỉ
BS. Nguyễn Văn Hưng,Nha khoa Peace Dentistry,0901234567,peace@gmail.com,123 Nguyễn Thị Minh Khai Q.1 TP.HCM
BS. Trần Thị Thu Lan,Nha khoa Quốc tế Elite,0912345678,elite@gmail.com,54 Tú Xương P.7 Q.3 TP.HCM
BS. Lê Hoàng Long,Phòng khám Răng Hàm Mặt Sài Gòn,0987654321,long@saigondental.vn,200 Ba Tháng Hai Q.10 TP.HCM`;

  const mutation = useMutation({
    mutationFn: (csv: string) => customersApi.importCsv(csv),
    onSuccess: (data) => {
      setResult({ count: data.importedCount });
      setTimeout(() => {
        onSuccess();
      }, 1500);
    },
  });

  const errorMessage = useMemo(() => {
    if (!mutation.error) return null;
    const err = mutation.error as any;
    const resData = err.response?.data;
    if (resData?.message) {
      return Array.isArray(resData.message) ? resData.message.join(', ') : String(resData.message);
    }
    if (err.code === 'ERR_NETWORK' || err.message?.includes('Network Error')) {
      return 'Không thể kết nối máy chủ API (http://localhost:3001). Vui lòng đảm bảo dịch vụ backend đang chạy.';
    }
    return err.message || 'Có lỗi xảy ra khi nhập dữ liệu. Vui lòng kiểm tra định dạng CSV.';
  }, [mutation.error]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setCsvContent(evt.target?.result as string);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDownloadSample = () => {
    const blob = new Blob([sampleCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau_danh_sach_nha_khoa.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 rounded-2xl shadow-2xl p-5 sm:p-6 w-full max-w-xl border border-gray-100 dark:border-slate-800 my-4 transition-colors">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">
              Nhập danh sách phòng khám từ CSV
            </h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Cấu trúc cột chuẩn CSV:</span>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="text-sky-600 dark:text-sky-400 font-medium hover:underline inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Tải file mẫu .csv
              </button>
            </div>
            <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-800 overflow-x-auto">
              Tên bác sĩ,Phòng khám,SĐT,Email,Địa chỉ
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase block mb-1">
              Cách 1: Chọn file CSV từ máy tính
            </label>
            <label className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-sky-500 dark:hover:border-sky-500 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition text-center bg-slate-50/50 dark:bg-slate-800/40">
              <Upload className="w-6 h-6 text-slate-400 mb-1" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Nhấp để tải lên tệp .csv
              </span>
              <span className="text-[11px] text-slate-400">hoặc kéo thả tệp vào đây</span>
              <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase block mb-1">
              Cách 2: Hoặc dán trực tiếp dữ liệu CSV
            </label>
            <textarea
              value={csvContent}
              onChange={(e) => setCsvContent(e.target.value)}
              rows={4}
              placeholder="Dán nội dung CSV vào đây..."
              className="w-full px-3 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {result && (
            <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Đã nhập thành công <strong>{result.count}</strong> phòng khám vào hệ thống!</span>
            </div>
          )}

          {mutation.isError && errorMessage && (
            <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-lg p-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <div className="space-y-0.5">
                <span className="font-semibold block">Lỗi nhập file CSV</span>
                <span>{errorMessage}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-xs sm:text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => mutation.mutate(csvContent)}
              disabled={!csvContent.trim() || mutation.isPending}
              className="px-5 py-2 bg-emerald-600 text-white rounded-lg text-xs sm:text-sm font-semibold hover:bg-emerald-700 transition shadow-xs inline-flex items-center gap-2 disabled:opacity-50"
            >
              {mutation.isPending ? (
                <>
                  <Spinner size="sm" color="text-white" />
                  <span>Đang nhập...</span>
                </>
              ) : (
                'Bắt đầu nhập dữ liệu'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Component: Drawer Xem Danh Sách Đơn Của Phòng Khám ─────────────────────

function CustomerOrdersDrawer({
  customer,
  orders,
  onClose,
}: {
  customer: CustomerData;
  orders: any[];
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-end z-50 overflow-hidden">
      <div className="bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 w-full max-w-lg h-full p-5 sm:p-6 border-l border-gray-200 dark:border-slate-800 shadow-2xl flex flex-col transition-all">
        {/* Drawer Header */}
        <div className="flex items-start justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
          <div>
            <span className="text-xs font-bold uppercase text-sky-600 dark:text-sky-400">
              Lịch sử ca chế tác
            </span>
            <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 mt-0.5">
              {customer.clinic_name || customer.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tổng cộng {orders.length} ca đã được tiếp nhận
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Orders list in drawer */}
        <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
          {orders.map((order: any) => {
            const details = order.product_details || {};
            const teeth = details.teeth_numbers || [];
            const teethLabel = formatDentalTeeth(details);
            const isDone = order.status === OrderStatus.DONE;
            const isCancelled = order.status === OrderStatus.CANCELLED;

            return (
              <div
                key={order.id}
                className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2 hover:border-sky-500 transition"
              >
                <div className="flex items-center justify-between">
                  <Link
                    href={`/orders/${order.id}`}
                    className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>{order.order_code}</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                      isDone
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : isCancelled
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-semibold">Bệnh nhân:</span> {order.patient_name || details.patient_name || '—'}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                  <span className="font-mono">Răng: {teethLabel || (teeth.length > 0 ? teeth.join(', ') : '—')}</span>
                  {order.deadline && (
                    <span>Hạn: {format(new Date(order.deadline), 'dd/MM/yyyy')}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Drawer Footer */}
        <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="w-full py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Component: Modal Xác Nhận Xóa Phòng Khám ─────────────────────────────────

interface ConfirmDeleteCustomerModalProps {
  customer: CustomerData;
  orderCount: number;
  onClose: () => void;
  onSuccess: () => void;
}

function ConfirmDeleteCustomerModal({
  customer,
  orderCount,
  onClose,
  onSuccess,
}: ConfirmDeleteCustomerModalProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: () => customersApi.delete(customer.id!),
    onSuccess: () => {
      onSuccess();
    },
    onError: (err: any) => {
      setErrorMessage(
        err?.response?.data?.message || err?.message || 'Có lỗi xảy ra khi xóa phòng khám'
      );
    },
  });

  const hasOrders = orderCount > 0;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200/60 dark:border-rose-900/40">
              <Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            </div>
            <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">
              Xóa phòng khám đối tác
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Customer Summary Card */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <div className="font-bold text-gray-900 dark:text-slate-100 text-sm">
              {customer.clinic_name || customer.name}
            </div>
            {customer.name && customer.clinic_name && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Bác sĩ đại diện: {customer.name}
              </p>
            )}
            {customer.phone && (
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                Điện thoại: {customer.phone}
              </p>
            )}
            <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Số lượng ca trong hệ thống:</span>
              <span
                className={`font-mono font-bold px-2 py-0.5 rounded-md ${
                  hasOrders
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {orderCount} ca
              </span>
            </div>
          </div>

          {/* Warning if has orders */}
          {hasOrders ? (
            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Không thể xóa phòng khám này</span>
              </div>
              <p className="leading-relaxed">
                Phòng khám hiện có <strong>{orderCount} ca chế tác</strong> liên kết trong hệ thống. Để bảo đảm tính toàn vẹn dữ liệu đơn hàng, đối soát công nợ và lịch sử thẻ bảo hành, hệ thống không cho phép xóa phòng khám đã phát sinh dữ liệu ca làm.
              </p>
            </div>
          ) : (
            <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <p>
                Bạn có chắc chắn muốn xóa phòng khám này không?
              </p>
              <p className="text-rose-600 dark:text-rose-400 font-medium">
                Dữ liệu phòng khám sẽ bị xóa hoàn toàn khỏi danh bạ đối tác và không thể hoàn tác.
              </p>
            </div>
          )}

          {/* Mutation Error */}
          {errorMessage && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 dark:bg-slate-800/40 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg transition"
          >
            {hasOrders ? 'Đóng' : 'Hủy bỏ'}
          </button>
          {!hasOrders && (
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate()}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg shadow-sm transition inline-flex items-center gap-1.5"
            >
              {deleteMutation.isPending ? (
                <>
                  <Spinner size="sm" />
                  <span>Đang xóa...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xác nhận xóa</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
