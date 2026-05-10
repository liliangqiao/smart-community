import { useState, useEffect } from 'react';
import { Download, Send, TrendingUp, ChevronLeft, ChevronRight, Home, AlertCircle, CheckCircle2, MessageSquare, CreditCard, Landmark, SendToBack as SendToMobile, Filter, Loader2, X, RefreshCw, Eye, Edit, Plus, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';
import { apiService } from '../services/api';

type BillStatus = 'PENDING' | 'PAID' | 'OVERDUE';
type FilterType = 'all' | 'unpaid' | 'paid';

interface Bill {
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
  status: BillStatus;
  billingPeriod: string;
  dueDate?: string;
  paidAt?: string;
  createdAt: string;
  checkInDate?: string;
  paymentMethod?: string;
  overdueAt?: string;
  overdueRemark?: string;
}

export default function Bills() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterOptions, setFilterOptions] = useState({
    building: '',
    status: '',
  });
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [selectedBillIds, setSelectedBillIds] = useState<Set<number>>(new Set());
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailCheckInDate, setDetailCheckInDate] = useState<string>('');
  const [editingBill, setEditingBill] = useState<Bill | null>(null);
  const [savingBill, setSavingBill] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingBill, setCreatingBill] = useState(false);
  const [newBill, setNewBill] = useState({
    ownerName: '',
    ownerPhone: '',
    propertyAddress: '',
    propertyArea: 0,
    unitPrice: 0,
    billingPeriod: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' }),
    waterFee: 0,
    electricityFee: 0,
    gasFee: 0,
    parkingFee: 0,
    otherFees: 0,
  });
  const pageSize = 10;

  // 计算本季收款数据
  const totalCollected = bills.filter(b => b.status === 'PAID').reduce((sum, b) => sum + b.totalAmount, 0);
  const totalPending = bills.filter(b => b.status !== 'PAID').reduce((sum, b) => sum + b.totalAmount, 0);
  const totalAmount = totalCollected + totalPending;
  const collectedPercent = totalAmount > 0 ? ((totalCollected / totalAmount) * 100).toFixed(1) : '0.0';
  const pendingPercent = totalAmount > 0 ? ((totalPending / totalAmount) * 100).toFixed(1) : '0.0';

  // 计算支付方式分布（基于已支付账单）
  const paidBills = bills.filter(b => b.status === 'PAID');
  const paymentMethods = ['微信支付', '支付宝', '银行转账', '线下'];
  const paymentStats = paymentMethods.map(method => {
    const count = paidBills.filter(b => b.paymentMethod === method).length;
    const total = paidBills.length || 1;
    return { method, count, percent: ((count / total) * 100).toFixed(0) };
  });

  const buildings = ['A座', 'B座', 'C座', 'D座', 'E座', 'F座'];
  const statusOptions = ['待缴费', '已缴费', '逾期'];

  const fetchBills = async (pageNum: number = 0) => {
    setLoading(true);
    try {
      const data = await apiService.bills.getAll(pageNum, pageSize);
      setBills(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
      setPage(pageNum);
    } catch (error) {
      console.error('获取账单列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, []);

  // 刷新/生成账单
  const handleRefreshBills = async () => {
    setLoading(true);
    try {
      await apiService.bills.generateAll();
      await fetchBills();
      alert('账单刷新成功！');
    } catch (error) {
      console.error('刷新账单失败:', error);
      alert('刷新失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handlePayBill = async (id: number) => {
    try {
      await apiService.bills.pay(id);
      fetchBills();
    } catch (error) {
      console.error('支付失败:', error);
    }
  };

  const handleEditBill = (bill: Bill) => {
    setEditingBill({ ...bill });
    setShowDetailModal(false);
  };

  const handleSaveBill = async () => {
    if (!editingBill) return;
    setSavingBill(true);
    try {
      await apiService.bills.update(editingBill.id, {
        ownerName: editingBill.ownerName,
        propertyArea: editingBill.propertyArea,
        unitPrice: editingBill.unitPrice,
        propertyFee: editingBill.propertyFee,
        waterFee: editingBill.waterFee,
        electricityFee: editingBill.electricityFee,
        gasFee: editingBill.gasFee,
        parkingFee: editingBill.parkingFee,
        otherFees: editingBill.otherFees,
        status: editingBill.status,
        dueDate: editingBill.dueDate,
        checkInDate: editingBill.checkInDate,
        createdAt: editingBill.createdAt,
      });
      setEditingBill(null);
      fetchBills();
    } catch (error) {
      console.error('保存失败:', error);
      alert('保存失败，请重试');
    } finally {
      setSavingBill(false);
    }
  };

  const handleViewBill = (bill: Bill) => {
    setSelectedBill(bill);
    setDetailCheckInDate(bill.checkInDate ? bill.checkInDate.split('T')[0] : '');
    setShowDetailModal(true);
  };

  const handleCreateBill = async () => {
    if (!newBill.ownerName || !newBill.ownerPhone || !newBill.propertyAddress) {
      alert('请填写必填项（姓名、电话、地址）');
      return;
    }
    setCreatingBill(true);
    try {
      await apiService.bills.generate(newBill);
      setShowCreateModal(false);
      setNewBill({
        ownerName: '',
        ownerPhone: '',
        propertyAddress: '',
        propertyArea: 0,
        unitPrice: 0,
        billingPeriod: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' }),
        waterFee: 0,
        electricityFee: 0,
        gasFee: 0,
        parkingFee: 0,
        otherFees: 0,
      });
      fetchBills();
    } catch (error) {
      console.error('创建失败:', error);
      alert('创建失败，请重试');
    } finally {
      setCreatingBill(false);
    }
  };

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('zh-CN');
  };

const handlePushBills = async () => {
    try {
      const result = await apiService.notifications.pushBills();
      alert(`推送成功！已向 ${result.pushedCount} 位业主发送账单提醒通知`);
    } catch (error) {
      console.error('推送失败:', error);
      alert('推送失败，请重试');
    }
  };

  const handlePushSelectedBills = async () => {
    if (selectedBillIds.size === 0) {
      alert('请先选择要推送的账单');
      return;
    }
    try {
      const selectedBills = bills.filter(b => selectedBillIds.has(b.id));
      const result = await apiService.notifications.pushBills(selectedBills.map(b => b.id));
      alert(`推送成功！已向 ${result.pushedCount} 位业主发送账单提醒通知`);
    } catch (error) {
      console.error('推送失败:', error);
      alert('推送失败，请重试');
    }
  };

  const toggleBillSelection = (billId: number) => {
    const newSelected = new Set(selectedBillIds);
    if (newSelected.has(billId)) {
      newSelected.delete(billId);
    } else {
      newSelected.add(billId);
    }
    setSelectedBillIds(newSelected);
  };

  const selectAllFiltered = () => {
    const unpaidBills = filteredBills.filter(b => b.status !== 'PAID');
    if (selectedBillIds.size === unpaidBills.length) {
      setSelectedBillIds(new Set());
    } else {
      setSelectedBillIds(new Set(unpaidBills.map(b => b.id)));
    }
  };

  const filteredBills = bills.filter(bill => {
    if (activeFilter === 'unpaid') {
      return bill.status === 'PENDING' || bill.status === 'OVERDUE';
    }
    if (activeFilter === 'paid') {
      return bill.status === 'PAID';
    }
    return true;
  }).filter(bill => {
    if (filterOptions.building && !bill.propertyAddress.includes(filterOptions.building)) {
      return false;
    }
    if (filterOptions.status) {
      if (filterOptions.status === '待缴费' && bill.status !== 'PENDING') return false;
      if (filterOptions.status === '已缴费' && bill.status !== 'PAID') return false;
      if (filterOptions.status === '逾期' && bill.status !== 'OVERDUE') return false;
    }
    return true;
  });

  const getStatusVariant = (status: BillStatus) => {
    if (status === 'PAID') return 'success';
    if (status === 'OVERDUE') return 'error';
    return 'neutral';
  };

  const getStatusText = (status: BillStatus) => {
    if (status === 'PAID') return '已缴费';
    if (status === 'OVERDUE') return '逾期';
    return '待缴费';
  };

  // 计算逾期天数
  const getOverdueDays = (bill: Bill): number | null => {
    if (bill.status !== 'OVERDUE' || !bill.dueDate) return null;
    const due = new Date(bill.dueDate);
    const now = new Date();
    const diff = Math.ceil((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : null;
  };

  // 根据入住日期和账单周期实时计算费用
  // 只有当账单有checkInDate时才会实时计算，否则使用账单中已存储的费用
  const calculateRealTimeFees = (bill: Bill, overrideCheckInDate?: string) => {
    const checkInDate = overrideCheckInDate || bill.checkInDate;
    
    // 如果没有入住日期，使用账单中已存储的费用
    if (!checkInDate) {
      return {
        waterFee: bill.waterFee || 0,
        electricityFee: bill.electricityFee || 0,
        gasFee: bill.gasFee || 0,
        parkingFee: bill.parkingFee || 0,
        otherFees: bill.otherFees || 0,
        propertyFee: bill.propertyFee || 0,
        totalAmount: bill.totalAmount || 0
      };
    }

    const checkIn = new Date(checkInDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 解析账单周期，获取该月1号
    const periodMatch = bill.billingPeriod.match(/(\d{4})年(\d{2})月/);
    if (!periodMatch) {
      return {
        waterFee: bill.waterFee || 0,
        electricityFee: bill.electricityFee || 0,
        gasFee: bill.gasFee || 0,
        parkingFee: bill.parkingFee || 0,
        otherFees: bill.otherFees || 0,
        propertyFee: bill.propertyFee || 0,
        totalAmount: bill.totalAmount || 0
      };
    }
    const periodYear = parseInt(periodMatch[1]);
    const periodMonth = parseInt(periodMatch[2]) - 1;
    const periodStart = new Date(periodYear, periodMonth, 1); // 该月1号

    // 计算收费起始月：入住后下个月1号
    const billingStartMonth = new Date(checkIn.getFullYear(), checkIn.getMonth() + 1, 1);

    // 计算实际住的天数：从入住日期到今天（含头含尾）
    let actualDays = 0;
    if (checkIn <= today) {
      actualDays = Math.ceil((today.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    }

    // 物业费：首月免费（billingStartMonth及之后才收）
    let propertyFee = 0;
    if (periodStart >= billingStartMonth) {
      propertyFee = (bill.propertyArea || 0) * (bill.unitPrice || 0);
    }

    // 实际天数×5项×1元
    const dailyFeeAmount = actualDays * 5;

    return {
      waterFee: dailyFeeAmount,
      electricityFee: dailyFeeAmount,
      gasFee: dailyFeeAmount,
      parkingFee: dailyFeeAmount,
      otherFees: dailyFeeAmount,
      propertyFee: propertyFee,
      totalAmount: propertyFee + dailyFeeAmount
    };
  };

  const clearFilters = () => {
    setFilterOptions({ building: '', status: '' });
  };

  const hasActiveFilters = filterOptions.building || filterOptions.status;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-8 lg:p-12 max-w-7xl mx-auto w-full flex-1"
    >
      {/* 页面头部 */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <h2 className="text-4xl font-headline font-extrabold text-primary tracking-tight mb-2">物业账单</h2>
          <p className="text-on-surface-variant text-sm max-w-xl leading-relaxed">
            宁静之序社区 2023年第四季度物业费用管理与收取详情。整体缴费进度良好，请关注逾期催缴情况。
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-primary text-on-primary px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-primary-container transition-all flex items-center gap-2 shadow-md bg-gradient-to-br from-primary to-primary-container active:scale-95 duration-150"
          >
            <Plus size={18} /> 创建账单
          </button>
          <button
            onClick={handleRefreshBills}
            disabled={loading}
            className="bg-surface-container-high text-on-surface px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-surface-container-highest transition-colors flex items-center gap-2 shadow-sm border border-surface-container disabled:opacity-50"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}
            刷新账单
          </button>
          <button className="bg-surface-container-high text-on-surface px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-surface-container-highest transition-colors flex items-center gap-2 shadow-sm border border-surface-container">
            <Download size={18} /> 导出报表
          </button>
          <button
            onClick={handlePushBills}
            className="bg-secondary-container text-on-secondary-container px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-secondary-container-high transition-all flex items-center gap-2 shadow-md active:scale-95 duration-150"
          >
            <Send size={18} /> 一键推送账单
          </button>
          <button
            onClick={handlePushSelectedBills}
            disabled={selectedBillIds.size === 0}
            className={cn(
              "px-5 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 shadow-md active:scale-95 duration-150 transition-all",
              selectedBillIds.size > 0
                ? 'bg-primary text-on-primary hover:bg-primary-container'
                : 'bg-surface-container text-on-surface-variant cursor-not-allowed'
            )}
          >
            <SendToMobile size={18} /> 推送选中账单 ({selectedBillIds.size})
          </button>
        </div>
      </div>

      {/* 卡片网格布局 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 关键指标面板 */}
        <div className="lg:col-span-4 flex flex-col gap-8">
          {/* 进度卡片 */}
          <div className="bg-surface-container-lowest rounded-2xl p-8 shadow-sm border border-surface-container relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-6 opacity-5">
              <CreditCard size={120} />
            </div>
            <h3 className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider mb-6">本季收款进度</h3>
            <div className="mb-2">
              <span className="text-5xl font-headline font-extrabold text-primary tracking-tighter">
                {collectedPercent}<span className="text-2xl text-on-surface-variant">%</span>
              </span>
            </div>
            <p className="text-sm text-on-surface-variant mb-8 flex items-center gap-1">
              <TrendingUp size={16} className="text-secondary" />
              共 {totalElements} 笔账单
            </p>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-medium mb-1.5">
                  <span className="text-on-surface">已收金额</span>
                  <span className="text-primary font-headline">¥ {totalCollected.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="h-1.5 w-full bg-surface-container-high rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${collectedPercent}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-medium mb-1.5">
                  <span className="text-on-surface-variant">待收金额</span>
                  <span className="text-on-surface-variant font-headline">¥ {totalPending.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="h-1.5 w-full bg-surface-container-high rounded-full overflow-hidden">
                  <div className="h-full bg-secondary rounded-full" style={{ width: `${pendingPercent}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* 支付方式卡片 */}
          <div className="bg-surface-container-lowest rounded-2xl p-8 shadow-sm border border-surface-container">
            <h3 className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider mb-6">支付方式偏好</h3>
            <div className="flex flex-col gap-5">
              {[
                { icon: MessageSquare, label: '微信支付', color: 'bg-primary' },
                { icon: CreditCard, label: '支付宝', color: 'bg-secondary' },
                { icon: Landmark, label: '银行转账 / 线下', color: 'bg-outline-variant' },
              ].map((method, idx) => {
                const stat = paymentStats[idx] || { count: 0, percent: '0' };
                return (
                  <div key={idx} className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-primary shadow-sm border border-surface-container">
                      <method.icon size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium text-on-surface">{method.label}</span>
                        <span className="text-sm font-headline text-on-surface-variant">{stat.percent}%</span>
                      </div>
                      <div className="h-1 w-full bg-surface-container-high rounded-full">
                        <div className={cn("h-full rounded-full", method.color)} style={{ width: `${stat.percent}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 列表区域 */}
        <div className="lg:col-span-8">
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-surface-container h-full flex flex-col overflow-hidden">
            <div className="p-6 border-b border-surface-container flex justify-between items-center bg-white/50 backdrop-blur-sm z-10 sticky top-0">
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveFilter('all')}
                  className={cn(
                    "px-4 py-1.5 rounded-full text-xs font-medium shadow-sm transition-all",
                    activeFilter === 'all'
                      ? 'bg-primary text-on-primary hover:scale-105'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  )}
                >
                  全部账单
                </button>
                <button
                  onClick={() => setActiveFilter('unpaid')}
                  className={cn(
                    "px-4 py-1.5 rounded-full text-xs font-medium transition-colors",
                    activeFilter === 'unpaid'
                      ? 'bg-primary text-on-primary shadow-sm hover:scale-105'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  )}
                >
                  待缴费
                </button>
                <button
                  onClick={() => setActiveFilter('paid')}
                  className={cn(
                    "px-4 py-1.5 rounded-full text-xs font-medium transition-colors",
                    activeFilter === 'paid'
                      ? 'bg-primary text-on-primary shadow-sm hover:scale-105'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  )}
                >
                  已缴费
                </button>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={selectAllFiltered}
                  className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 text-sm font-medium"
                >
                  {selectedBillIds.size === filteredBills.filter(b => b.status !== 'PAID').length ? '取消全选' : '全选'}
                </button>
                <button
                  onClick={() => setShowFilterModal(true)}
                  className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 text-sm font-medium relative"
                >
                  <Filter size={18} />
                  筛选
                  {hasActiveFilters && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-error rounded-full" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 size={32} className="animate-spin text-primary" />
                </div>
              ) : filteredBills.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-on-surface-variant">
                  <Home size={48} className="mb-4 opacity-30" />
                  <p>暂无账单数据</p>
                </div>
              ) : (
                filteredBills.map((bill) => {
                  const variant = getStatusVariant(bill.status);
                  const overdueDays = getOverdueDays(bill);
                  return (
                    <div
                      key={bill.id}
                      onClick={() => handleViewBill(bill)}
                      className={cn(
                        "group p-5 rounded-xl transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden border border-transparent hover:border-surface-container-high hover:shadow-md cursor-pointer",
                        variant === 'success' ? 'opacity-70 hover:opacity-100' : ''
                      )}
                    >
                      <div className="flex items-center gap-5">
                        {bill.status !== 'PAID' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBillSelection(bill.id);
                            }}
                            className={cn(
                              "w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all flex-shrink-0",
                              selectedBillIds.has(bill.id)
                                ? 'bg-primary border-primary text-on-primary'
                                : 'border-outline hover:border-primary'
                            )}
                          >
                            {selectedBillIds.has(bill.id) && <Check size={14} />}
                          </button>
                        )}
                        <div className={cn(
                          "w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm border border-white",
                          variant === 'error' ? 'bg-error-container text-on-error-container' : 'bg-surface-container text-on-surface-variant'
                        )}>
                          {variant === 'error' ? <AlertCircle size={20} /> : <Home size={20} />}
                        </div>
                        <div>
                          <div className="flex items-center gap-3 mb-1">
                            <h4 className="font-headline font-semibold text-base text-on-surface tracking-tight">{bill.ownerName}</h4>
                            <span className="text-[10px] bg-secondary-container/30 text-on-secondary-container px-2 py-0.5 rounded-sm font-medium">{bill.propertyAddress}</span>
                          </div>
                          <div className="text-[11px] text-on-surface-variant flex gap-4">
                            <span>电话: {bill.ownerPhone}</span>
                            <span>面积: {bill.propertyArea} m²</span>
                            <span>标准: {bill.unitPrice}元/m²·月</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between w-full sm:w-auto gap-8 sm:gap-12 mt-2 sm:mt-0">
                        <div className="text-right">
                          {overdueDays && (
                            <p className="text-[10px] text-error uppercase tracking-wider mb-0.5 font-medium">逾期{overdueDays}天</p>
                          )}
                          {!overdueDays && (
                            <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-0.5">
                              {bill.status === 'PAID' ? '实收金额' : '本期应缴'}
                            </p>
                          )}
                          <p className={cn(
                            "font-headline font-bold text-lg tracking-tight",
                            bill.status === 'PAID' ? 'text-on-surface-variant line-through decoration-outline-variant/30 font-medium' : 'text-primary'
                          )}>
                            ¥ {(() => {
                            const fees = calculateRealTimeFees(bill);
                            return fees.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 });
                          })()}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border",
                            bill.status === 'PAID' ? 'bg-secondary-container/50 text-on-secondary-container border-secondary/20' : 'bg-surface-container text-on-surface-variant border-surface-container-high'
                          )}>
                            {bill.status === 'PAID' ? <CheckCircle2 size={12} /> : <div className="w-1.5 h-1.5 rounded-full bg-outline" />}
                            {getStatusText(bill.status)}
                          </span>
                          {bill.status === 'PAID' && bill.paymentMethod && (
                            <span className="text-[10px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
                              {bill.paymentMethod}
                            </span>
                          )}
                          <button
                            onClick={() => handlePayBill(bill.id)}
                            disabled={bill.status === 'PAID'}
                            className={cn(
                              "p-2 rounded-full transition-all shadow-sm",
                              bill.status === 'PAID'
                                ? 'text-on-surface-variant/30 cursor-not-allowed'
                                : 'text-white bg-primary hover:bg-primary-container'
                            )}
                          >
                            <SendToMobile size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* 分页 */}
            <div className="p-4 border-t border-surface-container flex justify-between items-center bg-white group mt-auto">
              <span className="text-xs text-on-surface-variant">共 {totalElements} 条账单记录</span>
              <div className="flex gap-1">
                <button
                  onClick={() => fetchBills(page - 1)}
                  disabled={page === 0}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-30"
                >
                  <ChevronLeft size={18} />
                </button>
                {totalPages <= 5 ? (
                  // 页数≤5，显示所有页码按钮
                  Array.from({ length: totalPages }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => fetchBills(i)}
                      className={cn(
                        "w-8 h-8 flex items-center justify-center rounded-lg text-xs font-medium transition-colors",
                        i === page
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'text-on-surface hover:bg-surface-container'
                      )}
                    >
                      {i + 1}
                    </button>
                  ))
                ) : (
                  // 页数>5，显示输入框跳转
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={totalPages}
                      placeholder={`1-${totalPages}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const input = e.target as HTMLInputElement;
                          const pageNum = parseInt(input.value) - 1;
                          if (pageNum >= 0 && pageNum < totalPages) {
                            fetchBills(pageNum);
                          }
                        }
                      }}
                      className="w-16 h-8 px-2 text-center text-xs rounded-lg border border-surface-container bg-surface-container-low text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                    <span className="text-xs text-on-surface-variant">/ {totalPages} 页</span>
                  </div>
                )}
                <button
                  onClick={() => fetchBills(page + 1)}
                  disabled={page >= totalPages - 1}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-30"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 筛选弹窗 */}
      {showFilterModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setShowFilterModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface">筛选条件</h3>
              <button onClick={() => setShowFilterModal(false)} className="p-2 hover:bg-surface-container rounded-full">
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-on-surface-variant mb-3">楼栋</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setFilterOptions({ ...filterOptions, building: '' })}
                    className={cn(
                      "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                      filterOptions.building === ''
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                    )}
                  >
                    全部
                  </button>
                  {buildings.map(b => (
                    <button
                      key={b}
                      onClick={() => setFilterOptions({ ...filterOptions, building: b })}
                      className={cn(
                        "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                        filterOptions.building === b
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                      )}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-on-surface-variant mb-3">状态</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setFilterOptions({ ...filterOptions, status: '' })}
                    className={cn(
                      "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                      filterOptions.status === ''
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                    )}
                  >
                    全部
                  </button>
                  {statusOptions.map(s => (
                    <button
                      key={s}
                      onClick={() => setFilterOptions({ ...filterOptions, status: s })}
                      className={cn(
                        "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                        filterOptions.status === s
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-surface-container flex gap-3">
              <button
                onClick={clearFilters}
                className="flex-1 py-3 rounded-xl font-medium text-sm text-on-surface-variant bg-surface-container hover:bg-surface-container-high transition-colors"
              >
                清除筛选
              </button>
              <button
                onClick={() => setShowFilterModal(false)}
                className="flex-1 py-3 rounded-xl font-medium text-sm bg-primary text-on-primary hover:bg-primary-container transition-colors"
              >
                应用筛选
              </button>
            </div>
          </motion.div>
        </>
      )}

      {/* 账单详情弹窗 */}
      {showDetailModal && selectedBill && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setShowDetailModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-surface-container-lowest rounded-2xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface">账单详情</h3>
              <button onClick={() => setShowDetailModal(false)} className="p-2 hover:bg-surface-container rounded-full">
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              {/* 基本信息 */}
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-on-surface">{selectedBill.ownerName}</p>
                  <p className="text-xs text-on-surface-variant">{selectedBill.propertyAddress}</p>
                </div>
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold",
                  selectedBill.status === 'PAID' ? 'bg-green-100 text-green-700' :
                  selectedBill.status === 'OVERDUE' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                )}>
                  {selectedBill.status === 'PAID' ? '已缴费' : selectedBill.status === 'OVERDUE' ? '逾期' : '待缴费'}
                </span>
              </div>

              {/* 费用明细 - 紧凑网格 */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-surface-container rounded-lg p-2">
                  <p className="text-[10px] text-on-surface-variant">物业费</p>
                  <p className="text-sm font-medium text-on-surface">{(() => { const f = calculateRealTimeFees(selectedBill, detailCheckInDate); return f.propertyFee.toFixed(0); })()}</p>
                </div>
                <div className="bg-surface-container rounded-lg p-2">
                  <p className="text-[10px] text-on-surface-variant">水费</p>
                  <p className="text-sm font-medium text-on-surface">{(() => { const f = calculateRealTimeFees(selectedBill, detailCheckInDate); return f.waterFee.toFixed(0); })()}</p>
                </div>
                <div className="bg-surface-container rounded-lg p-2">
                  <p className="text-[10px] text-on-surface-variant">电费</p>
                  <p className="text-sm font-medium text-on-surface">{(() => { const f = calculateRealTimeFees(selectedBill, detailCheckInDate); return f.electricityFee.toFixed(0); })()}</p>
                </div>
                <div className="bg-surface-container rounded-lg p-2">
                  <p className="text-[10px] text-on-surface-variant">燃气费</p>
                  <p className="text-sm font-medium text-on-surface">{(() => { const f = calculateRealTimeFees(selectedBill, detailCheckInDate); return f.gasFee.toFixed(0); })()}</p>
                </div>
                <div className="bg-surface-container rounded-lg p-2">
                  <p className="text-[10px] text-on-surface-variant">停车费</p>
                  <p className="text-sm font-medium text-on-surface">{(() => { const f = calculateRealTimeFees(selectedBill, detailCheckInDate); return f.parkingFee.toFixed(0); })()}</p>
                </div>
                <div className="bg-surface-container rounded-lg p-2">
                  <p className="text-[10px] text-on-surface-variant">其他</p>
                  <p className="text-sm font-medium text-on-surface">{(() => { const f = calculateRealTimeFees(selectedBill, detailCheckInDate); return f.otherFees.toFixed(0); })()}</p>
                </div>
              </div>

              {/* 总计 */}
              <div className="border-t border-surface-container pt-3 flex justify-between items-center">
                <div>
                  <p className="text-xs text-on-surface-variant">{selectedBill.billingPeriod}</p>
                  <p className="text-xs text-on-surface-variant">到期: {formatDate(selectedBill.dueDate)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-on-surface-variant">费用合计</p>
                  <p className="text-xl font-headline font-bold text-primary">¥ {(() => { const f = calculateRealTimeFees(selectedBill, detailCheckInDate); return f.totalAmount.toFixed(2); })()}</p>
                </div>
              </div>

              {/* 支付信息 */}
              {(selectedBill.paymentMethod || selectedBill.paidAt || selectedBill.createdAt) && (
                <div className="border-t border-surface-container pt-3 flex flex-col gap-2 text-xs text-on-surface-variant">
                  {selectedBill.createdAt && <span>创建时间: {formatDate(selectedBill.createdAt)}</span>}
                  {selectedBill.paymentMethod && <span>支付方式: {selectedBill.paymentMethod}</span>}
                  {selectedBill.paidAt && <span>缴费时间: {formatDate(selectedBill.paidAt)}</span>}
                </div>
              )}

              {/* 逾期警告 */}
              {selectedBill.status === 'OVERDUE' && selectedBill.overdueAt && (
                <div className="border-t border-surface-container pt-3">
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
                    <p className="text-red-600 font-medium text-sm">{selectedBill.overdueRemark || '服务已停止'}</p>
                    <p className="text-red-400 text-xs mt-1">逾期时间: {formatDate(selectedBill.overdueAt)}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-surface-container flex gap-3 justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-6 py-2.5 rounded-xl font-medium text-sm bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors"
              >
                关闭
              </button>
              {selectedBill.status !== 'PAID' && (
                <button
                  onClick={() => {
                    handleEditBill(selectedBill);
                  }}
                  className="px-6 py-2.5 rounded-xl font-medium text-sm bg-secondary-container text-on-secondary-container hover:bg-secondary-container-high transition-colors"
                >
                  编辑账单
                </button>
              )}
              {selectedBill.status !== 'PAID' && (
                <button
                  onClick={() => {
                    handlePayBill(selectedBill.id);
                    setShowDetailModal(false);
                  }}
                  className="px-6 py-2.5 rounded-xl font-medium text-sm bg-primary text-on-primary hover:bg-primary-container transition-colors"
                >
                  确认缴费
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}

      {/* 编辑账单弹窗 */}
      {editingBill && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setEditingBill(null)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden max-h-[85vh] flex flex-col"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <Edit size={20} /> 编辑账单
              </h3>
              <button
                onClick={() => setEditingBill(null)}
                className="p-2 rounded-full hover:bg-surface-container transition-colors"
              >
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              <div>
                <label className="text-xs text-on-surface-variant">业主姓名</label>
                <input
                  type="text"
                  value={editingBill.ownerName}
                  onChange={(e) => setEditingBill({ ...editingBill, ownerName: e.target.value })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">房屋面积 (m²)</label>
                  <input
                    type="number"
                    value={editingBill.propertyArea}
                    onChange={(e) => setEditingBill({ ...editingBill, propertyArea: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">单价 (元/m²·月)</label>
                  <input
                    type="number"
                    value={editingBill.unitPrice}
                    onChange={(e) => setEditingBill({ ...editingBill, unitPrice: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-on-surface-variant">物业费</label>
                <input
                  type="number"
                  value={editingBill.propertyFee}
                  onChange={(e) => setEditingBill({ ...editingBill, propertyFee: parseFloat(e.target.value) || 0 })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">水费</label>
                  <input
                    type="number"
                    value={editingBill.waterFee}
                    onChange={(e) => setEditingBill({ ...editingBill, waterFee: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">电费</label>
                  <input
                    type="number"
                    value={editingBill.electricityFee}
                    onChange={(e) => setEditingBill({ ...editingBill, electricityFee: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">燃气费</label>
                  <input
                    type="number"
                    value={editingBill.gasFee}
                    onChange={(e) => setEditingBill({ ...editingBill, gasFee: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">停车费</label>
                  <input
                    type="number"
                    value={editingBill.parkingFee}
                    onChange={(e) => setEditingBill({ ...editingBill, parkingFee: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-on-surface-variant">其他费用</label>
                <input
                  type="number"
                  value={editingBill.otherFees}
                  onChange={(e) => setEditingBill({ ...editingBill, otherFees: parseFloat(e.target.value) || 0 })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">入住日期</label>
                  <input
                    type="date"
                    value={editingBill.checkInDate ? editingBill.checkInDate.split('T')[0] : ''}
                    onChange={(e) => {
                      const newCheckInDate = e.target.value ? e.target.value + 'T00:00:00' : '';
                      const updatedBill = { ...editingBill, checkInDate: newCheckInDate };
                      
                      // 实时计算费用
                      const fees = calculateRealTimeFees(updatedBill, newCheckInDate);
                      setEditingBill({
                        ...updatedBill,
                        waterFee: fees.waterFee,
                        electricityFee: fees.electricityFee,
                        gasFee: fees.gasFee,
                        parkingFee: fees.parkingFee,
                        otherFees: fees.otherFees,
                        propertyFee: fees.propertyFee,
                      });
                    }}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">创建时间</label>
                  <input
                    type="date"
                    value={editingBill.createdAt ? editingBill.createdAt.split('T')[0] : ''}
                    onChange={(e) => setEditingBill({ ...editingBill, createdAt: e.target.value ? e.target.value + 'T00:00:00' : '' })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-on-surface-variant">状态</label>
                <select
                    value={editingBill.status}
                    onChange={(e) => setEditingBill({ ...editingBill, status: e.target.value as 'PENDING' | 'PAID' | 'OVERDUE' })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  >
                    <option value="PENDING">待缴费</option>
                    <option value="PAID">已缴费</option>
                    <option value="OVERDUE">逾期</option>
                  </select>
              </div>
              <div className="pt-4 border-t border-surface-container">
                <label className="text-xs text-on-surface-variant">费用合计</label>
                <p className="text-2xl font-headline font-bold text-primary mt-1">
                  ¥ {(editingBill.propertyFee + (editingBill.waterFee || 0) + (editingBill.electricityFee || 0) + (editingBill.gasFee || 0) + (editingBill.parkingFee || 0) + (editingBill.otherFees || 0)).toFixed(2)}
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-surface-container flex gap-3">
              <button
                onClick={() => setEditingBill(null)}
                className="flex-1 py-3 rounded-xl border-2 border-surface-container-high text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSaveBill}
                disabled={savingBill}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-container transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingBill ? <Loader2 size={18} className="animate-spin" /> : null}
                保存修改
              </button>
            </div>
          </motion.div>
        </>
      )}

      {/* 创建账单弹窗 */}
      {showCreateModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setShowCreateModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden max-h-[85vh] flex flex-col"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <Plus size={20} /> 创建账单
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-full hover:bg-surface-container transition-colors"
              >
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              <div>
                <label className="text-xs text-on-surface-variant">业主姓名 <span className="text-error">*</span></label>
                <input
                  type="text"
                  value={newBill.ownerName}
                  onChange={(e) => setNewBill({ ...newBill, ownerName: e.target.value })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  placeholder="请输入业主姓名"
                />
              </div>
              <div>
                <label className="text-xs text-on-surface-variant">联系电话 <span className="text-error">*</span></label>
                <input
                  type="tel"
                  value={newBill.ownerPhone}
                  onChange={(e) => setNewBill({ ...newBill, ownerPhone: e.target.value })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  placeholder="请输入联系电话"
                />
              </div>
              <div>
                <label className="text-xs text-on-surface-variant">房屋地址 <span className="text-error">*</span></label>
                <input
                  type="text"
                  value={newBill.propertyAddress}
                  onChange={(e) => setNewBill({ ...newBill, propertyAddress: e.target.value })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  placeholder="例如：A座 1201"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">房屋面积 (m²)</label>
                  <input
                    type="number"
                    value={newBill.propertyArea || ''}
                    onChange={(e) => setNewBill({ ...newBill, propertyArea: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">单价 (元/m²·月)</label>
                  <input
                    type="number"
                    value={newBill.unitPrice || ''}
                    onChange={(e) => setNewBill({ ...newBill, unitPrice: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                    placeholder="0"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-on-surface-variant">账期</label>
                <input
                  type="text"
                  value={newBill.billingPeriod}
                  onChange={(e) => setNewBill({ ...newBill, billingPeriod: e.target.value })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">水费</label>
                  <input
                    type="number"
                    value={newBill.waterFee || ''}
                    onChange={(e) => setNewBill({ ...newBill, waterFee: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">电费</label>
                  <input
                    type="number"
                    value={newBill.electricityFee || ''}
                    onChange={(e) => setNewBill({ ...newBill, electricityFee: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                    placeholder="0"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">燃气费</label>
                  <input
                    type="number"
                    value={newBill.gasFee || ''}
                    onChange={(e) => setNewBill({ ...newBill, gasFee: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">停车费</label>
                  <input
                    type="number"
                    value={newBill.parkingFee || ''}
                    onChange={(e) => setNewBill({ ...newBill, parkingFee: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                    placeholder="0"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-on-surface-variant">其他费用</label>
                <input
                  type="number"
                  value={newBill.otherFees || ''}
                  onChange={(e) => setNewBill({ ...newBill, otherFees: parseFloat(e.target.value) || 0 })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface text-sm mt-1"
                  placeholder="0"
                />
              </div>
              <div className="pt-4 border-t border-surface-container">
                <label className="text-xs text-on-surface-variant">预计总额</label>
                <p className="text-2xl font-headline font-bold text-primary mt-1">
                  ¥ {((newBill.propertyArea * newBill.unitPrice) + newBill.waterFee + newBill.electricityFee + newBill.gasFee + newBill.parkingFee + newBill.otherFees).toFixed(2)}
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-surface-container flex gap-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-3 rounded-xl border-2 border-surface-container-high text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCreateBill}
                disabled={creatingBill}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-container transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creatingBill ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                创建账单
              </button>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}
