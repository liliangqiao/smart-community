export interface User {
  id?: number;
  username: string;
  password?: string;
  fullName: string;
  role: 'ADMIN' | 'MANAGER' | 'TECHNICIAN';
  phone?: string;
  avatarUrl?: string;
}

export interface RepairOrder {
  id?: number;
  orderId: string;
  title: string;
  description: string;
  type: string;
  location?: string;
  status: 'PENDING' | 'ASSIGNED' | 'DEPARTED' | 'ARRIVED' | 'IN_REPAIR' | 'COMPLETED';
  priority: 'NORMAL' | 'URGENT';
  reporterName: string;
  reporterPhone?: string;
  technicianId?: number;
  technicianName?: string;
  technicianPhone?: string;
  acceptedAt?: string;
  departedAt?: string;
  arrivedAt?: string;
  startedAt?: string;
  estimatedCompletionTime?: string;
  completedAt?: string;
  repairFee?: number;
  repairFeeRemark?: string;
  repairBillId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Bill {
  id: number;
  billId: string;
  ownerName: string;
  ownerPhone: string;
  propertyAddress: string;
  propertyArea: number;
  unitPrice: number;
  propertyFee: number;
  waterFee?: number;
  electricityFee?: number;
  gasFee?: number;
  parkingFee?: number;
  otherFees?: number;
  totalAmount: number;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  billingPeriod: string;
  dueDate?: string;
  paidAt?: string;
  paymentMethod?: string; // 支付方式：微信支付/支付宝/银行转账/线下
  createdAt: string;
}

// 用于调度的技师
export interface Technician {
  id: number;
  name: string;
  avatar: string;
  avatarUrl?: string;
  skills: string[];  // 水电维修, 家电维修, etc.
  workload: number;  // 当前工单数
  status: 'available' | 'busy' | 'offline';
  phone: string;
}

// 调度结果
export interface DispatchResult {
  order: RepairOrder;
  technician: Technician;
  reason: string;
}

// 业主
export interface Owner {
  id?: number;
  userId?: number;       // 关联User表ID
  name: string;
  phone: string;
  building: string;
  unit: string;
  roomNumber: string;
  area: number;
  rate: number;
  status: '正常' | '欠费' | '逾期' | '未激活' | '已迁出';
  checkInDate?: string;  // 入住时间 YYYY-MM-DD
  checkOutDate?: string; // 搬出时间 YYYY-MM-DD
  owedFee?: number;      // 应缴费用（一期3个月）
  createdAt?: string;
  updatedAt?: string;
}

// 公告
export interface Notice {
  id: number;
  title: string;
  content: string;
  author: string;
  isPinned: boolean;
  publishDate: string;
  likes: number;
  dislikes: number;
  views: number;
}
