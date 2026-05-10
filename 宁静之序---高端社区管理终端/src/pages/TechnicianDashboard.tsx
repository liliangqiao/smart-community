import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { User, Circle, CheckCircle2, MapPin, Wrench, LogOut } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { apiService } from '../services/api';
import { RepairOrder } from '../types';
import { getSessionTechnicianId, getStoredUserInfo } from '../utils/session';

type TechStatus = 'available' | 'busy' | 'offline';

export default function TechnicianDashboard() {
  const navigate = useNavigate();
  const [technician, setTechnician] = React.useState<{id: number; name: string; phone: string; role: string} | null>(null);
  const [orders, setOrders] = React.useState<RepairOrder[]>([]);
  const [estimatedTime, setEstimatedTime] = React.useState<Record<number, string>>({});
  const [showFeeModal, setShowFeeModal] = React.useState(false);
  const [selectedOrder, setSelectedOrder] = React.useState<RepairOrder | null>(null);
  const [repairFee, setRepairFee] = React.useState('');
  const [repairFeeRemark, setRepairFeeRemark] = React.useState('');

  React.useEffect(() => {
    const user = getStoredUserInfo();
    const technicianId = getSessionTechnicianId(user);
    if (user) {
      if (user.role === 'TECHNICIAN' && technicianId) {
        setTechnician(user as {id: number; name: string; phone: string; role: string});
        fetchOrders(technicianId);
      }
    }
  }, []);

  const fetchOrders = async (techId: number) => {
    try {
      const data = await apiService.technician.getOrders(techId);
      setOrders(data);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_info');
    localStorage.removeItem('auth_user');
    navigate('/login');
  };

  const handleSendBill = async (order: RepairOrder) => {
    if (!order.repairBillId) return;
    try {
      await apiService.notifications.pushBills([order.repairBillId]);
      alert('账单已发送给业主');
    } catch (err) {
      console.error('Failed to send bill:', err);
      alert('发送失败，请重试');
    }
  };

    const [showBillModal, setShowBillModal] = React.useState(false);
  const [selectedBill, setSelectedBill] = React.useState<any>(null);

  const handleViewBill = async (order: RepairOrder) => {
    if (!order.repairBillId) return;
    try {
      const bills = await apiService.bills.getAll(0, 100);
      const bill = bills.content?.find((b: any) => b.id === order.repairBillId);
      if (bill) {
        setSelectedBill(bill);
        setShowBillModal(true);
      } else {
        alert('未找到账单信息');
      }
    } catch (err) {
      console.error('Failed to fetch bill:', err);
      alert('获取账单失败');
    }
  };

  const handleFeeSubmit = async () => {
    if (!selectedOrder || !technician) return;
    const technicianId = getSessionTechnicianId(technician);
    if (!technicianId) {
      alert('当前技师登录信息异常，请重新登录后重试');
      return;
    }

    const fee = parseFloat(repairFee);
    if (isNaN(fee) || fee <= 0) {
      alert('请输入有效的维修费用');
      return;
    }

    try {
      const data = {
        estimatedCompletionTime: estimatedTime[selectedOrder.id!],
        repairFee: repairFee,
        repairFeeRemark: repairFeeRemark
      };
      await apiService.technician.updateOrderStatus(technicianId, selectedOrder.id!, 'COMPLETED', data);
      setShowFeeModal(false);
      fetchOrders(technicianId);
    } catch (err) {
      console.error('Failed to complete order:', err);
      alert('提交失败，请重试');
    }
  };

  const handleStatusChange = async (newStatus: TechStatus) => {
    if (!technician) return;
    const technicianId = getSessionTechnicianId(technician);
    if (!technicianId) return;
    try {
      await apiService.technician.updateStatus(technicianId, newStatus);
      const userInfo = getStoredUserInfo() || {};
      userInfo.status = newStatus;
      localStorage.setItem('user_info', JSON.stringify(userInfo));
      setTechnician({ ...technician, status: newStatus });
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleOrderStatusChange = async (orderId: number, newStatus: string) => {
    if (!technician) return;
    const technicianId = getSessionTechnicianId(technician);
    if (!technicianId) return;
    try {
      const data = newStatus === 'IN_REPAIR' && estimatedTime[orderId]
        ? { estimatedCompletionTime: estimatedTime[orderId] }
        : undefined;
      await apiService.technician.updateOrderStatus(technicianId, orderId, newStatus, data);
      fetchOrders(technicianId);
    } catch (err) {
      console.error('Failed to update order status:', err);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ASSIGNED': return 'text-orange-400 bg-orange-400/10';
      case 'DEPARTED': return 'text-purple-400 bg-purple-400/10';
      case 'ARRIVED': return 'text-yellow-400 bg-yellow-400/10';
      case 'IN_REPAIR': return 'text-blue-400 bg-blue-400/10';
      case 'COMPLETED': return 'text-green-400 bg-green-400/10';
      default: return 'text-on-surface-variant bg-surface-container';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PENDING': return '待派单';
      case 'ASSIGNED': return '已接单';
      case 'DEPARTED': return '已出发';
      case 'ARRIVED': return '已到达';
      case 'IN_REPAIR': return '维修中';
      case 'COMPLETED': return '已完成';
      default: return status;
    }
  };

  const getNextAction = (order: RepairOrder) => {
    switch (order.status) {
      case 'ASSIGNED':
        return { label: '出发', color: 'bg-orange-500 hover:bg-orange-600', icon: MapPin, status: 'DEPARTED' };
      case 'DEPARTED':
        return { label: '到达', color: 'bg-purple-500 hover:bg-purple-600', icon: CheckCircle2, status: 'ARRIVED' };
      case 'ARRIVED':
        return { label: '开始维修', color: 'bg-yellow-500 hover:bg-yellow-600', icon: Wrench, status: 'IN_REPAIR' };
      case 'IN_REPAIR':
        return { label: '完成', color: 'bg-green-500 hover:bg-green-600', icon: CheckCircle2, status: 'COMPLETED', requiresFee: true };
      default:
        return null;
    }
  };

  const handleActionClick = (order: RepairOrder, action: ReturnType<typeof getNextAction>) => {
    if (!action) return;
    if (action.requiresFee) {
      setSelectedOrder(order);
      setRepairFee('');
      setRepairFeeRemark('');
      setShowFeeModal(true);
    } else {
      handleOrderStatusChange(order.id!, action.status);
    }
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '-';
    const d = new Date(isoString);
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  if (!technician) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {/* 页头 */}
      <header className="bg-surface border-b border-surface-container px-8 py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
              <User size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-headline font-bold text-primary">{technician.name}</h1>
              <p className="text-sm text-on-surface-variant">{technician.phone}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-on-surface-variant mr-2">在线状态</span>
              <div className="flex bg-surface-container rounded-xl p-1">
                {(['available', 'busy', 'offline'] as TechStatus[]).map((status) => (
                  <button
                    key={status}
                    onClick={() => handleStatusChange(status)}
                    className={cn(
                      "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                      (technician as any).status === status
                        ? status === 'available' ? 'bg-green-500/20 text-green-400'
                          : status === 'busy' ? 'bg-orange-500/20 text-orange-400'
                            : 'bg-surface-container-high text-on-surface-variant'
                        : 'text-on-surface-variant hover:text-on-surface'
                    )}
                  >
                    <Circle
                      size={8}
                      className={cn(
                        status === 'available' ? 'fill-green-400 text-green-400'
                          : status === 'busy' ? 'fill-orange-400 text-orange-400'
                            : 'fill-on-surface-variant text-on-surface-variant'
                      )}
                    />
                    {status === 'available' ? '空闲' : status === 'busy' ? '忙碌' : '离线'}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-surface-container rounded-xl text-on-surface-variant hover:text-error transition-colors"
            >
              <LogOut size={18} />
              退出
            </button>
          </div>
        </div>
      </header>

      {/* 主要内容 */}
      <main className="max-w-7xl mx-auto px-8 py-8">
        <h2 className="text-2xl font-headline font-bold mb-6 flex items-center gap-3">
          <Wrench size={24} className="text-primary" />
          我的工单
          <span className="text-sm font-normal text-on-surface-variant ml-4">
            共 {orders.length} 个工单
          </span>
        </h2>

        {orders.length === 0 ? (
          <div className="bg-surface-container-low rounded-2xl p-12 text-center">
            <Wrench size={48} className="mx-auto mb-4 text-on-surface-variant/40" />
            <p className="text-on-surface-variant">暂无工单</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const action = getNextAction(order);
              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-surface-container-low rounded-2xl p-6 border border-surface-container/50"
                >
                  {/* 工单头部 */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-headline font-bold">{order.title}</h3>
                        <span className={cn(
                          "px-3 py-1 rounded-full text-xs font-medium",
                          order.priority === 'URGENT' ? 'bg-red-500/20 text-red-400' : 'bg-surface-container text-on-surface-variant'
                        )}>
                          {order.priority === 'URGENT' ? '紧急' : '普通'}
                        </span>
                        <span className={cn("px-3 py-1 rounded-full text-xs font-medium", getStatusColor(order.status))}>
                          {getStatusText(order.status)}
                        </span>
                      </div>
                      <p className="text-on-surface-variant text-sm mb-2">{order.description}</p>
                      <div className="flex items-center gap-4 text-xs text-on-surface-variant">
                        <span className="flex items-center gap-1">
                          <MapPin size={14} />
                          {order.location || '未知位置'}
                        </span>
                        <span className="flex items-center gap-1">
                          <User size={14} />
                          {order.reporterName}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 时间线 */}
                  <div className="bg-surface-container/30 rounded-xl p-4 mb-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">接单时间</p>
                        <p className="text-sm font-medium">{formatTime(order.acceptedAt)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">出发时间</p>
                        <p className="text-sm font-medium">{formatTime(order.departedAt)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">到达时间</p>
                        <p className="text-sm font-medium">{formatTime(order.arrivedAt)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">完成时间</p>
                        <p className="text-sm font-medium">{formatTime(order.completedAt)}</p>
                      </div>
                    </div>
                  </div>

                  {/* 已到达状态时预计完成时间输入 */}
                  {order.status === 'ARRIVED' && (
                    <div className="mb-4">
                      <label className="block text-[10px] font-bold text-on-surface-variant mb-2 uppercase tracking-widest">
                        预计完成时间
                      </label>
                      <input
                        type="datetime-local"
                        value={estimatedTime[order.id!] || ''}
                        onChange={(e) => setEstimatedTime({ ...estimatedTime, [order.id!]: e.target.value })}
                        className="bg-surface-container border-none rounded-xl px-4 py-3 text-on-surface focus:ring-2 focus:ring-primary/5 transition-all w-full md:w-auto"
                      />
                    </div>
                  )}

                  {/* 操作按钮 */}
                  {action && (
                    <button
                      onClick={() => handleActionClick(order, action)}
                      className={cn("text-white font-headline font-bold text-sm px-6 py-3 rounded-xl transition-all flex items-center gap-2", action.color)}
                    >
                      <action.icon size={18} />
                      {action.label}
                    </button>
                  )}

                  {/* 发送账单按钮 - 仅对有维修账单的已完成工单显示 */}
                  {order.status === 'COMPLETED' && order.repairBillId && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleViewBill(order)}
                        className="bg-surface-container hover:bg-surface-container-high font-headline font-bold text-sm px-6 py-3 rounded-xl transition-all flex items-center gap-2 text-on-surface"
                      >
                        <Wrench size={18} />
                        查看账单
                      </button>
                      <button
                        onClick={() => handleSendBill(order)}
                        className="bg-surface-container-high hover:bg-surface-container-low font-headline font-bold text-sm px-6 py-3 rounded-xl transition-all flex items-center gap-2 text-on-surface-variant"
                      >
                        <CheckCircle2 size={18} />
                        发送账单
                      </button>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      {/* 账单详情弹窗 */}
      {showBillModal && selectedBill && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container-low rounded-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-xl font-headline font-bold mb-4">维修账单详情</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">账单编号</span>
                <span className="font-medium">{selectedBill.billId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">业主姓名</span>
                <span className="font-medium">{selectedBill.ownerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">联系电话</span>
                <span className="font-medium">{selectedBill.ownerPhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">账单周期</span>
                <span className="font-medium">{selectedBill.billingPeriod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">物业地址</span>
                <span className="font-medium">{selectedBill.propertyAddress}</span>
              </div>
              <div className="h-px bg-surface-container my-2" />
              <div className="flex justify-between">
                <span className="text-on-surface-variant">维修费用</span>
                <span className="font-medium text-green-400">¥{selectedBill.otherFees}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">总金额</span>
                <span className="font-bold text-lg">¥{selectedBill.totalAmount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">状态</span>
                <span className={cn(
                  "font-medium",
                  selectedBill.status === 'PAID' ? 'text-green-400' : selectedBill.status === 'OVERDUE' ? 'text-red-400' : 'text-orange-400'
                )}>
                  {selectedBill.status === 'PAID' ? '已支付' : selectedBill.status === 'OVERDUE' ? '已逾期' : '待支付'}
                </span>
              </div>
              {selectedBill.overdueRemark && (
                <div className="mt-2 p-2 bg-surface-container rounded-lg">
                  <span className="text-on-surface-variant text-xs">备注：</span>
                  <span className="text-xs">{selectedBill.overdueRemark}</span>
                </div>
              )}
            </div>
            <button
              onClick={() => setShowBillModal(false)}
              className="w-full mt-6 px-4 py-3 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-colors font-headline font-bold"
            >
              关闭
            </button>
          </div>
        </div>
      )}

      {/* 维修费用弹窗 */}
      {showFeeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container-low rounded-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-xl font-headline font-bold mb-4">填写维修费用</h3>
            <p className="text-sm text-on-surface-variant mb-4">
              工单：{selectedOrder?.title}
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">维修费用 (元)</label>
                <input
                  type="number"
                  value={repairFee}
                  onChange={(e) => setRepairFee(e.target.value)}
                  placeholder="请输入维修费用"
                  className="w-full bg-surface-container border-none rounded-xl px-4 py-3 text-on-surface focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">备注 (选填)</label>
                <textarea
                  value={repairFeeRemark}
                  onChange={(e) => setRepairFeeRemark(e.target.value)}
                  placeholder="请输入备注信息"
                  rows={3}
                  className="w-full bg-surface-container border-none rounded-xl px-4 py-3 text-on-surface focus:ring-2 focus:ring-primary/20 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowFeeModal(false)}
                className="flex-1 px-4 py-3 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleFeeSubmit}
                className="flex-1 px-4 py-3 rounded-xl bg-green-500 text-white hover:bg-green-600 transition-colors font-headline font-bold"
              >
                确认完成
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
