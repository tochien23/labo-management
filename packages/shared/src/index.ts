// ─── Enums ────────────────────────────────────────────────────────────────────

export enum UserRole {
  MANAGER = 'MANAGER',
  TECHNICIAN = 'TECHNICIAN',
  RECEPTIONIST = 'RECEPTIONIST',
}

export enum OrderType {
  METAL = 'METAL',
  NON_METAL = 'NON_METAL',
  /** Đơn hỗn hợp: có cả răng kim loại và toàn sứ trong cùng 1 ca */
  MIXED = 'MIXED',
}

export enum OrderStatus {
  DRAFT = 'DRAFT',
  RECEIVED = 'RECEIVED',
  IN_PROGRESS = 'IN_PROGRESS',
  QC = 'QC',
  DONE = 'DONE',
  CANCELLED = 'CANCELLED',
}

export enum TaskStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
  BLOCKED = 'BLOCKED',
}

export enum StockTransactionType {
  IN = 'IN',
  OUT = 'OUT',
  ADJUST = 'ADJUST',
}

// ─── Dental Clinical Enums & Standards ────────────────────────────────────────

export const VITA_SHADES = [
  'A1', 'A2', 'A3', 'A3.5', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D2', 'D3', 'D4',
  'BL1', 'BL2', 'BL3', 'BL4',
] as const;
export type VitaShade = typeof VITA_SHADES[number];

export const ADULT_TEETH_FDI = [
  18, 17, 16, 15, 14, 13, 12, 11,
  21, 22, 23, 24, 25, 26, 27, 28,
  48, 47, 46, 45, 44, 43, 42, 41,
  31, 32, 33, 34, 35, 36, 37, 38,
] as const;

export interface DentalProductItem {
  teeth_numbers: number[];
  shade?: string;
  product_type: string;
  quantity: number;
  unit_price: number;
  notes?: string;
}

// ─── Bill of Materials (BOM) – Định mức nguyên vật liệu tiêu hao ───────────────

export interface BomItem {
  sku: string;
  name: string;
  standard_qty_per_unit: number; // Định mức tiêu hao trên 1 đơn vị sản phẩm
  unit: string;
}

export const METAL_BOM: BomItem[] = [
  { sku: 'GYP-001', name: 'Bột thạch cao', standard_qty_per_unit: 0.15, unit: 'kg' },
  { sku: 'WAX-001', name: 'Sáp nha khoa', standard_qty_per_unit: 0.03, unit: 'kg' },
  { sku: 'ALY-001', name: 'Hợp kim Cobalt-Chrome', standard_qty_per_unit: 6.0, unit: 'g' },
  { sku: 'CER-001', name: 'Bột sứ Vita', standard_qty_per_unit: 2.5, unit: 'g' },
];

export const NON_METAL_BOM: BomItem[] = [
  { sku: 'GYP-001', name: 'Bột thạch cao', standard_qty_per_unit: 0.15, unit: 'kg' },
  { sku: 'ZIR-001', name: 'Khối sứ Zirconia', standard_qty_per_unit: 1.0, unit: 'khối' },
  { sku: 'CER-001', name: 'Bột sứ Vita', standard_qty_per_unit: 1.5, unit: 'g' },
  { sku: 'CLN-001', name: 'Dung dịch tẩy rửa', standard_qty_per_unit: 0.05, unit: 'lít' },
];

// ─── Shared Interfaces ────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProductionStep {
  order: number;
  name: string;
  required_role: UserRole;
  qc: boolean;
  description?: string;
}

export interface ProductionTemplate {
  type: OrderType;
  steps: ProductionStep[];
}

// ─── Production Templates (source of truth) ───────────────────────────────────

export const METAL_TEMPLATE: ProductionTemplate = {
  type: OrderType.METAL,
  steps: [
    { order: 1, name: 'Kiểm tra mẫu',  required_role: UserRole.TECHNICIAN, qc: false, description: 'Kiểm tra đường hoàn tất, khớp cắn thạch cao' },
    { order: 2, name: 'Sáp',            required_role: UserRole.TECHNICIAN, qc: false, description: 'Điêu khắc sáp khung sườn' },
    { order: 3, name: 'Đúc kim loại',   required_role: UserRole.TECHNICIAN, qc: true,  description: 'Vào lò nung & đúc hợp kim nha khoa' },
    { order: 4, name: 'Nguội kim loại', required_role: UserRole.TECHNICIAN, qc: false, description: 'Cắt cuống đúc, mài chỉnh sườn kim loại' },
    { order: 5, name: 'Đắp sứ',         required_role: UserRole.TECHNICIAN, qc: true,  description: 'Đắp bột sứ theo lớp ngà, men đúng màu' },
    { order: 6, name: 'Mài sứ',         required_role: UserRole.TECHNICIAN, qc: false, description: 'Mài chỉnh hình thể giải phẫu răng' },
    { order: 7, name: 'Nướng bóng',     required_role: UserRole.TECHNICIAN, qc: true,  description: 'Nướng phủ bóng bề mặt & kiểm tra màu' },
    { order: 8, name: 'Hoàn thành',     required_role: UserRole.MANAGER,    qc: true,  description: 'KCS nghiệm thu, khử trùng và đóng hộp giao hàng' },
  ],
};

export const NON_METAL_TEMPLATE: ProductionTemplate = {
  type: OrderType.NON_METAL,
  steps: [
    { order: 1, name: 'Kiểm tra mẫu', required_role: UserRole.TECHNICIAN, qc: false, description: 'Kiểm tra mẫu hàm và cùi răng' },
    { order: 2, name: 'Scan mẫu',     required_role: UserRole.TECHNICIAN, qc: false, description: 'Quét 3D quang học mẫu hàm' },
    { order: 3, name: 'CAD/CAM',      required_role: UserRole.TECHNICIAN, qc: true,  description: 'Thiết kế 3D và phay tiện phôi Zirconia' },
    { order: 4, name: 'Nung sứ',      required_role: UserRole.TECHNICIAN, qc: false, description: 'Nung kết tinh sườn Zirconia (Sintering)' },
    { order: 5, name: 'Đắp sứ',       required_role: UserRole.TECHNICIAN, qc: true,  description: 'Đắp sứ thẩm mỹ lớp ngoài (nếu có)' },
    { order: 6, name: 'Mài sứ',       required_role: UserRole.TECHNICIAN, qc: false, description: 'Chỉnh khớp cắn và tiếp xúc kẽ' },
    { order: 7, name: 'Nướng bóng',   required_role: UserRole.TECHNICIAN, qc: true,  description: 'Nướng bóng Glaze và lên màu hiệu ứng' },
    { order: 8, name: 'Hoàn thành',   required_role: UserRole.MANAGER,    qc: true,  description: 'KCS nghiệm thu thành phẩm và xuất xưởng' },
  ],
};

export const MIXED_TEMPLATE: ProductionTemplate = {
  type: OrderType.MIXED,
  steps: [
    { order: 1, name: 'Kiểm tra mẫu',       required_role: UserRole.TECHNICIAN, qc: false, description: 'Kiểm tra đường hoàn tất, mẫu hàm và cùi răng các nhóm' },
    { order: 2, name: 'Scan mẫu & CAD/CAM', required_role: UserRole.TECHNICIAN, qc: true,  description: 'Quét 3D và thiết kế CAD phay phôi cho nhóm răng toàn sứ' },
    { order: 3, name: 'Sáp & Đúc kim loại', required_role: UserRole.TECHNICIAN, qc: true,  description: 'Điêu khắc sáp và đúc sườn hợp kim cho nhóm răng kim loại' },
    { order: 4, name: 'Nung sứ & Nguội KL', required_role: UserRole.TECHNICIAN, qc: false, description: 'Nung kết tinh sườn Zirconia và mài chỉnh sườn kim loại' },
    { order: 5, name: 'Đắp sứ',             required_role: UserRole.TECHNICIAN, qc: true,  description: 'Đắp bột sứ theo lớp men, ngà cho cả sườn kim loại và sườn sứ' },
    { order: 6, name: 'Mài sứ',             required_role: UserRole.TECHNICIAN, qc: false, description: 'Mài chỉnh hình thể giải phẫu răng và tiếp xúc khớp cắn' },
    { order: 7, name: 'Nướng bóng',         required_role: UserRole.TECHNICIAN, qc: true,  description: 'Nướng bóng Glaze bề mặt và kiểm định độ tương thích màu' },
    { order: 8, name: 'Hoàn thành',         required_role: UserRole.MANAGER,    qc: true,  description: 'KCS nghiệm thu thành phẩm hỗn hợp và đóng hộp giao hàng' },
  ],
};
