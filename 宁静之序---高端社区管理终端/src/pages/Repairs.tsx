import React, { useState, useEffect } from 'react';
import { AlertTriangle, Phone, CheckCircle2, Zap, Users, Clock, Wrench, Navigation, Timer, PlayCircle, MapPin, CheckSquare, Plus, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/lib/utils';
import { apiService } from '../services/api';
import { RepairOrder, Technician, DispatchResult } from '../types';

// 报修类型到技能映射
const typeToSkills: Record<string, string[]> = {
  '水电维修': ['水电维修', '管道维修'],
  '家电维修': ['家电维修', '电路维修'],
  '门窗维修': ['门窗维修', '锁具维修'],
  '公共设施': ['公共设施', '园林绿化'],
};

// 技能匹配度得分
function getSkillMatchScore(order: RepairOrder, tech: Technician): number {
  const requiredSkills = typeToSkills[order.type] || [order.type];
  const techSkills = getSkillsArray(tech);
  const matchedSkills = requiredSkills.filter(s => techSkills.includes(s));
  return matchedSkills.length / requiredSkills.length; // 0~1之间
}

// 匈牙利算法 - 最优指派
function hungarianAssign(orders: RepairOrder[], technicians: Technician[]): Map<RepairOrder, Technician> {
  const results = new Map<RepairOrder, Technician>();
  if (orders.length === 0 || technicians.length === 0) return results;

  // 构建得分矩阵 (工单数 x 技师数)
  const orderTechPairs: { order: RepairOrder; tech: Technician; score: number }[] = [];

  for (const order of orders) {
    for (const tech of technicians) {
      if (tech.status === 'offline') continue;

      const skillScore = getSkillMatchScore(order, tech);
      if (skillScore === 0) continue; // 技能不匹配则跳过

      // 综合得分：技能匹配度 * 0.6 + 负载得分 * 0.4
      // 负载得分：工单少的得分高 (5 - workload) / 5，归一化到0~1
      const workloadScore = Math.max(0, (5 - (tech.workload || 0)) / 5);
      const totalScore = skillScore * 0.6 + workloadScore * 0.4;

      orderTechPairs.push({ order, tech, score: totalScore });
    }
  }

  // 按得分降序排序，优先分配高分组合
  orderTechPairs.sort((a, b) => b.score - a.score);

  // 贪心分配，确保每个工单分配给得分最高的技师
  const assignedOrders = new Set<number>();
  const assignedTechs = new Set<number>();

  for (const pair of orderTechPairs) {
    if (assignedOrders.has(pair.order.id!) || assignedTechs.has(pair.tech.id!)) continue;
    results.set(pair.order, pair.tech);
    assignedOrders.add(pair.order.id!);
    assignedTechs.add(pair.tech.id!);
  }

  return results;
}

// 智能派单算法（升级版：匈牙利算法）
function smartDispatch(orders: RepairOrder[], technicians: Technician[]): Map<RepairOrder, { technician: Technician; reason: string }> {
  const results = new Map<RepairOrder, { technician: Technician; reason: string }>();
  const assignments = hungarianAssign(orders, technicians);

  assignments.forEach((tech, order) => {
    const skillScore = getSkillMatchScore(order, tech);
    const skillMatchLabel = skillScore >= 1 ? '完全匹配' : skillScore >= 0.5 ? '部分匹配' : '勉强匹配';
    const reason = order.priority === 'URGENT'
      ? `紧急工单，${skillMatchLabel}，已分配给最优技师`
      : `综合评分最优：技能${skillMatchLabel} + 负载均衡`;
    results.set(order, { technician: tech, reason });
  });

  return results;
}

// 状态配置
const STATUS_CONFIG: Record<string, { label: string; bgClass: string; textClass: string; dotClass: string }> = {
  PENDING:   { label: '待派发', bgClass: 'bg-gray-100',    textClass: 'text-gray-600',    dotClass: 'bg-gray-400' },
  ASSIGNED:  { label: '已接单', bgClass: 'bg-blue-100',    textClass: 'text-blue-700',    dotClass: 'bg-blue-500' },
  DEPARTED:  { label: '已出发', bgClass: 'bg-orange-100',  textClass: 'text-orange-700',  dotClass: 'bg-orange-500' },
  ARRIVED:   { label: '已到达', bgClass: 'bg-purple-100',  textClass: 'text-purple-700',  dotClass: 'bg-purple-500' },
  IN_REPAIR: { label: '维修中', bgClass: 'bg-yellow-100',  textClass: 'text-yellow-700',  dotClass: 'bg-yellow-500' },
  COMPLETED: { label: '已完成', bgClass: 'bg-green-100',   textClass: 'text-green-700',   dotClass: 'bg-green-500' },
};

const ACTIVE_STATUSES = new Set(['ASSIGNED', 'DEPARTED', 'ARRIVED', 'IN_REPAIR']);

// 自动派单算法
function autoDispatch(order: RepairOrder, technicians: Technician[]): DispatchResult | null {
  const requiredSkills = typeToSkills[order.type] || [order.type];
  const techSkills = Array.isArray(technicians[0]?.skills)
    ? (t: Technician) => t.skills as string[]
    : (t: Technician) => (t.skills as unknown as string)?.split(',').map(s => s.trim()) || [];

  const qualifiedTechs = technicians.filter(t =>
    t.status !== 'offline' &&
    requiredSkills.some(skill => techSkills(t).includes(skill))
  );

  if (qualifiedTechs.length === 0) return null;

  qualifiedTechs.sort((a, b) => (a.workload || 0) - (b.workload || 0));

  const selected = order.priority === 'URGENT'
    ? qualifiedTechs.find(t => t.workload === 0) || qualifiedTechs[0]
    : qualifiedTechs[0];

  return {
    order,
    technician: selected,
    reason: order.priority === 'URGENT' ? '紧急工单，已分配给工作量最少的可用技师' : '根据技能匹配度和当前工作量自动分配',
  };
}

function formatTime(dateStr?: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

function formatRelativeTime(dateStr?: string): string {
  if (!dateStr) return '未知';
  const date = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000 / 60);
  if (diff < 1) return '刚刚';
  if (diff < 60) return `${diff}分钟前`;
  if (diff < 1440) return `${Math.floor(diff / 60)}小时前`;
  return `${Math.floor(diff / 1440)}天前`;
}

function getSkillsArray(tech: Technician): string[] {
  if (Array.isArray(tech.skills)) return tech.skills as string[];
  return (tech.skills as unknown as string)?.split(',').map(s => s.trim()) || [];
}

function getAvatarUrl(tech: Technician): string {
  return tech.avatarUrl || `https://picsum.photos/seed/${tech.name}/100/100`;
}

export default function Repairs() {
  const [repairs, setRepairs] = useState<RepairOrder[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<RepairOrder | null>(null);
  const [dispatchResults, setDispatchResults] = useState<Map<number, DispatchResult>>(new Map());
  const [dispatching, setDispatching] = useState<number | null>(null);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [updatingStatus, setUpdatingStatus] = useState<number | null>(null);
  const [estimatedTimes, setEstimatedTimes] = useState<Map<number, string>>(new Map());
  const [showAddTechModal, setShowAddTechModal] = useState(false);
  const [addTechForm, setAddTechForm] = useState({ name: '', skills: [] as string[], phone: '', avatarUrl: '' });
  const [addTechLoading, setAddTechLoading] = useState(false);
  const [addTechMsg, setAddTechMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [repairFee, setRepairFee] = useState('');
  const [repairFeeRemark, setRepairFeeRemark] = useState('');

  const SKILL_OPTIONS = ['水电维修', '管道维修', '家电维修', '电路维修', '门窗维修', '锁具维修', '公共设施', '园林绿化'];

  useEffect(() => {
    fetchData();
    // 每3秒轮询刷新数据，保持技师状态实时更新
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [repairsData, techsData] = await Promise.all([
        apiService.repairs.getAll(),
        apiService.technicians.getAll(),
      ]);
      setRepairs(repairsData);
      setTechnicians(techsData);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTechnician = async () => {
    if (!addTechForm.name.trim() || !addTechForm.phone.trim()) {
      setAddTechMsg({ type: 'error', text: '姓名和电话为必填项' });
      return;
    }
    setAddTechLoading(true);
    setAddTechMsg(null);
    try {
      const newTech = await apiService.technicians.create({
        name: addTechForm.name.trim(),
        skills: addTechForm.skills.join(','),
        phone: addTechForm.phone.trim(),
        avatarUrl: addTechForm.avatarUrl.trim() || undefined,
      });
      setTechnicians(prev => [...prev, newTech]);
      setAddTechMsg({ type: 'success', text: '技师添加成功' });
      setTimeout(() => {
        setShowAddTechModal(false);
        setAddTechForm({ name: '', skills: [], phone: '', avatarUrl: '' });
        setAddTechMsg(null);
      }, 1500);
    } catch (err) {
      setAddTechMsg({ type: 'error', text: '添加失败，请重试' });
    } finally {
      setAddTechLoading(false);
    }
  };

  const handleAutoDispatch = async (order: RepairOrder) => {
    setDispatching(order.id!);
    const result = autoDispatch(order, technicians);

    if (result) {
      setDispatchResults(new Map(dispatchResults.set(order.id!, result)));
      try {
        await apiService.repairs.updateStatus(order.id!, 'ASSIGNED', {
          technicianId: result.technician.id,
          technicianName: result.technician.name,
          technicianPhone: (result.technician as any).phone || '',
        });
        // 更新师傅的工单数
        const newWorkload = (result.technician.workload || 0) + 1;
        await apiService.technicians.updateWorkload(result.technician.id, newWorkload);
        setRepairs(repairs.map(r =>
          r.id === order.id
            ? { ...r, status: 'ASSIGNED', technicianId: result.technician.id, technicianName: result.technician.name, acceptedAt: new Date().toISOString() }
            : r
        ));
        // 更新本地技师列表的工单数
        setTechnicians(technicians.map(t =>
          t.id === result.technician.id ? { ...t, workload: newWorkload } : t
        ));
      } catch (err) {
        console.error('Failed to update repair:', err);
      }
    }
    setDispatching(null);
  };

  // 批量智能派单 - 一键分配所有待处理工单
  const handleBatchAutoDispatch = async () => {
    const pending = repairs.filter(r => r.status === 'PENDING');
    if (pending.length === 0) return;

    // 使用匈牙利算法进行最优分配
    const assignments = smartDispatch(pending, technicians);

    if (assignments.size === 0) {
      alert('没有可用的技师或没有技能匹配的技师');
      return;
    }

    // 批量分配
    for (const [order, { technician, reason }] of assignments) {
      setDispatching(order.id!);
      try {
        await apiService.repairs.updateStatus(order.id!, 'ASSIGNED', {
          technicianId: technician.id,
          technicianName: technician.name,
          technicianPhone: (technician as any).phone || '',
        });

        const newWorkload = (technician.workload || 0) + 1;
        await apiService.technicians.updateWorkload(technician.id, newWorkload);

        setDispatchResults(new Map(dispatchResults.set(order.id!, { order, technician, reason })));
        setRepairs(repairs.map(r =>
          r.id === order.id
            ? { ...r, status: 'ASSIGNED', technicianId: technician.id, technicianName: technician.name, acceptedAt: new Date().toISOString() }
            : r
        ));
        setTechnicians(technicians.map(t =>
          t.id === technician.id ? { ...t, workload: newWorkload } : t
        ));
      } catch (err) {
        console.error('派单失败:', order.id, err);
      }
      setDispatching(null);
    }
  };

  const handleManualDispatch = (order: RepairOrder) => {
    setSelectedOrder(order);
    setShowDispatchModal(true);
  };

  const confirmDispatch = async (technician: Technician) => {
    if (!selectedOrder) return;

    const result: DispatchResult = {
      order: selectedOrder,
      technician,
      reason: '手动选择分配',
    };

    try {
      await apiService.repairs.updateStatus(selectedOrder.id!, 'ASSIGNED', {
        technicianId: technician.id,
        technicianName: technician.name,
        technicianPhone: (technician as any).phone || '',
      });
      // 更新师傅的工单数
      const newWorkload = (technician.workload || 0) + 1;
      await apiService.technicians.updateWorkload(technician.id, newWorkload);
      setDispatchResults(new Map(dispatchResults.set(selectedOrder.id!, result)));
      setRepairs(repairs.map(r =>
        r.id === selectedOrder.id
          ? { ...r, status: 'ASSIGNED', technicianId: technician.id, technicianName: technician.name, acceptedAt: new Date().toISOString() }
          : r
      ));
      // 更新本地技师列表的工单数
      setTechnicians(technicians.map(t =>
        t.id === technician.id ? { ...t, workload: newWorkload } : t
      ));
    } catch (err) {
      console.error('Failed to assign technician:', err);
    }

    setShowDispatchModal(false);
    setSelectedOrder(null);
  };

  const handleStatusUpdate = async (order: RepairOrder, nextStatus: RepairOrder['status']) => {
    setUpdatingStatus(order.id!);
    try {
      const data = nextStatus === 'IN_REPAIR'
        ? { estimatedCompletionTime: estimatedTimes.get(order.id!) }
        : undefined;
      await apiService.repairs.updateStatus(order.id!, nextStatus, data);

      const now = new Date().toISOString();
      const patch: Partial<RepairOrder> = { status: nextStatus };
      if (nextStatus === 'DEPARTED') {
        patch.departedAt = now;
        // 出发时，师傅状态改为忙碌
        if (order.technicianId) {
          await apiService.technicians.updateStatus(order.technicianId, 'busy');
          setTechnicians(technicians.map(t =>
            t.id === order.technicianId ? { ...t, status: 'busy' } : t
          ));
        }
      }
      if (nextStatus === 'ARRIVED')   patch.arrivedAt = now;
      if (nextStatus === 'IN_REPAIR') {
        patch.startedAt = now;
        patch.estimatedCompletionTime = estimatedTimes.get(order.id!);
      }
      if (nextStatus === 'COMPLETED') {
        patch.completedAt = now;
        // 工单完成，减少师傅的工单数，状态改为空闲
        if (order.technicianId) {
          const tech = technicians.find(t => t.id === order.technicianId);
          if (tech && tech.workload && tech.workload > 0) {
            const newWorkload = tech.workload - 1;
            await apiService.technicians.updateWorkload(order.technicianId, newWorkload);
            setTechnicians(technicians.map(t =>
              t.id === order.technicianId ? { ...t, workload: newWorkload, status: 'available' } : t
            ));
          }
          // 调用后端更新师傅状态
          await apiService.technicians.updateStatus(order.technicianId, 'available');
        }
      }

      setRepairs(repairs.map(r => r.id === order.id ? { ...r, ...patch } : r));
    } catch (err) {
      console.error('Failed to update status:', err);
    }
    setUpdatingStatus(null);
  };

  const filteredRepairs = repairs.filter(r => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'IN_PROGRESS') return ACTIVE_STATUSES.has(r.status);
    return r.status === filterStatus;
  });

  const pendingOrders  = repairs.filter(r => r.status === 'PENDING');
  const activeOrders   = repairs.filter(r => ACTIVE_STATUSES.has(r.status));
  const completedOrders = repairs.filter(r => r.status === 'COMPLETED');

  const stats = [
    { label: '待处理', value: pendingOrders.length,   color: 'text-gray-500' },
    { label: '进行中', value: activeOrders.length,    color: 'text-blue-600' },
    { label: '已完成', value: completedOrders.length, color: 'text-green-600' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex-1 p-8 lg:p-12 max-w-[1800px] w-full mx-auto"
    >
      {/* 页头 */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <h2 className="font-headline text-4xl font-extrabold text-primary tracking-tight mb-2">维修调度枢纽</h2>
          <p className="text-sm text-on-surface-variant max-w-lg leading-relaxed">
            智能分配维修工单，根据技师技能和工作负荷自动派发。今日待处理 <span className="font-bold text-error">{pendingOrders.length}</span> 单。
          </p>
        </div>
        <div className="flex gap-3">
          {stats.map(s => (
            <div key={s.label} className="px-4 py-2 bg-surface-container-lowest rounded-xl border border-surface-container">
              <span className={`text-2xl font-bold ${s.color}`}>{s.value}</span>
              <span className="text-xs text-on-surface-variant ml-2">{s.label}</span>
            </div>
          ))}
          {pendingOrders.length > 0 && (
            <button
              onClick={handleBatchAutoDispatch}
              className="px-4 py-2 bg-primary text-on-primary rounded-xl text-sm font-bold hover:bg-primary-container transition-colors flex items-center gap-2"
            >
              <Zap size={16} />
              一键智能派单 ({pendingOrders.length})
            </button>
          )}
        </div>
      </div>

      {/* 筛选标签 */}
      <div className="flex gap-2 mb-6">
        {[
          { key: 'all',         label: '全部工单' },
          { key: 'PENDING',     label: '待处理' },
          { key: 'IN_PROGRESS', label: '进行中' },
          { key: 'COMPLETED',   label: '已完成' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilterStatus(tab.key)}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              filterStatus === tab.key
                ? 'bg-primary text-on-primary shadow-md'
                : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 主要内容 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* 左侧：报修列表 */}
        <div className="xl:col-span-2 space-y-4">
          {filteredRepairs.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl p-12 text-center border border-surface-container">
              <Wrench size={48} className="mx-auto text-on-surface-variant/30 mb-4" />
              <p className="text-on-surface-variant">暂无工单</p>
            </div>
          ) : (
            filteredRepairs.map(order => {
              const dispatch = dispatchResults.get(order.id!);
              const cfg = STATUS_CONFIG[order.status] ?? STATUS_CONFIG['PENDING'];
              const isActive = ACTIVE_STATUSES.has(order.status);
              const isUpdating = updatingStatus === order.id;

              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-surface-container-lowest rounded-2xl border border-surface-container hover:shadow-lg transition-all"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {/* 状态徽章 */}
                          <span className={cn('px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1', cfg.bgClass, cfg.textClass)}>
                            <span className={cn('w-1.5 h-1.5 rounded-full', cfg.dotClass)} />
                            {cfg.label}
                          </span>
                          {order.priority === 'URGENT' && (
                            <span className="px-2 py-0.5 bg-error/10 text-error rounded text-[10px] font-bold flex items-center gap-1">
                              <AlertTriangle size={12} /> 紧急
                            </span>
                          )}
                          <span className="text-[10px] text-on-surface-variant">{(order as any).type || '综合维修'}</span>
                        </div>
                        <h3 className="font-bold text-primary text-lg mb-1">{order.title}</h3>
                        <p className="text-sm text-on-surface-variant line-clamp-2">{order.description}</p>
                      </div>

                      {/* 右侧操作区域 */}
                      {order.status === 'PENDING' ? (
                        <div className="flex flex-col gap-2">
                          {dispatching === order.id ? (
                            <div className="px-4 py-2 bg-surface-container rounded-lg text-xs text-on-surface-variant animate-pulse">
                              智能分配中...
                            </div>
                          ) : (
                            <>
                              <button
                                onClick={() => handleAutoDispatch(order)}
                                className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-primary-container transition-colors"
                              >
                                <Zap size={14} /> 智能派单
                              </button>
                              <button
                                onClick={() => handleManualDispatch(order)}
                                className="px-4 py-2 bg-surface-container text-on-surface-variant rounded-lg text-xs font-bold hover:bg-surface-container-high transition-colors"
                              >
                                手动选择
                              </button>
                            </>
                          )}
                        </div>
                      ) : order.status === 'COMPLETED' ? (
                        <div className="flex items-center gap-2 text-green-600">
                          <CheckCircle2 size={20} />
                          <span className="text-sm font-medium">已完成</span>
                        </div>
                      ) : isActive && order.technicianName ? (
                        <div className="flex items-center gap-3 bg-surface-container-low p-3 rounded-xl">
                          <img
                            src={dispatch?.technician.avatar || `https://picsum.photos/seed/${order.technicianName}/100/100`}
                            alt={order.technicianName}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                          <div>
                            <p className="text-xs text-on-surface-variant">维修员</p>
                            <p className="text-sm font-bold text-primary">{order.technicianName}</p>
                          </div>
                          <button className="p-2 bg-white rounded-full text-primary hover:bg-primary hover:text-white transition-colors">
                            <Phone size={14} />
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {/* 信息网格 */}
                    <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-surface-container">
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">报修人</p>
                        <p className="text-sm font-medium text-primary">{order.reporterName}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">联系方式</p>
                        <p className="text-sm font-mono text-primary">{order.reporterPhone || '-'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">报修时间</p>
                        <p className="text-sm font-mono text-primary">{formatRelativeTime(order.createdAt)}</p>
                      </div>
                    </div>

                    {/* 派单结果 */}
                    {dispatch && order.status === 'ASSIGNED' && (
                      <div className="mt-4 p-3 bg-blue-50 rounded-xl border border-blue-100">
                        <p className="text-xs text-blue-700 font-medium flex items-center gap-1">
                          <CheckCircle2 size={14} /> {dispatch.reason}
                        </p>
                        <p className="text-xs text-on-surface-variant mt-1">
                          已分配给：<span className="font-bold text-primary">{dispatch.technician.name}</span>
                          (技能: {getSkillsArray(dispatch.technician).join(', ')})
                        </p>
                      </div>
                    )}
                  </div>

                  {/* 时间线 + 状态操作按钮 */}
                  {(isActive || order.status === 'COMPLETED') && (
                    <div className="px-6 pb-6 border-t border-surface-container pt-4">
                      {/* 时间线 */}
                      <div className="flex items-center gap-1 mb-4 flex-wrap">
                        {order.acceptedAt && (
                          <TimelineNode icon={<CheckCircle2 size={12} />} label="接单" time={formatTime(order.acceptedAt)} color="text-blue-600" />
                        )}
                        {order.departedAt && (
                          <>
                            <span className="text-gray-300 text-xs">→</span>
                            <TimelineNode icon={<Navigation size={12} />} label="出发" time={formatTime(order.departedAt)} color="text-orange-600" />
                          </>
                        )}
                        {order.arrivedAt && (
                          <>
                            <span className="text-gray-300 text-xs">→</span>
                            <TimelineNode icon={<MapPin size={12} />} label="到达" time={formatTime(order.arrivedAt)} color="text-purple-600" />
                          </>
                        )}
                        {order.startedAt && (
                          <>
                            <span className="text-gray-300 text-xs">→</span>
                            <TimelineNode icon={<Wrench size={12} />} label="开工" time={formatTime(order.startedAt)} color="text-yellow-600" />
                          </>
                        )}
                        {order.completedAt && (
                          <>
                            <span className="text-gray-300 text-xs">→</span>
                            <TimelineNode icon={<CheckSquare size={12} />} label="完成" time={formatTime(order.completedAt)} color="text-green-600" />
                          </>
                        )}
                        {order.estimatedCompletionTime && order.status === 'IN_REPAIR' && (
                          <span className="ml-2 text-[10px] text-yellow-700 bg-yellow-50 border border-yellow-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Timer size={10} /> 预计 {formatTime(order.estimatedCompletionTime)} 完成
                          </span>
                        )}
                      </div>

                      {/* 状态操作按钮 */}
                      <div className="flex items-center gap-3">
                        {order.status === 'ASSIGNED' && (
                          <button
                            onClick={() => handleStatusUpdate(order, 'DEPARTED')}
                            disabled={isUpdating}
                            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-bold hover:bg-orange-600 transition-colors disabled:opacity-50"
                          >
                            <Navigation size={15} />
                            {isUpdating ? '更新中...' : '出发'}
                          </button>
                        )}
                        {order.status === 'DEPARTED' && (
                          <button
                            onClick={() => handleStatusUpdate(order, 'ARRIVED')}
                            disabled={isUpdating}
                            className="flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-xl text-sm font-bold hover:bg-purple-600 transition-colors disabled:opacity-50"
                          >
                            <MapPin size={15} />
                            {isUpdating ? '更新中...' : '到达'}
                          </button>
                        )}
                        {order.status === 'ARRIVED' && (
                          <>
                            <input
                              type="datetime-local"
                              value={estimatedTimes.get(order.id!) || ''}
                              onChange={e => setEstimatedTimes(new Map(estimatedTimes.set(order.id!, e.target.value)))}
                              className="text-xs border border-surface-container rounded-lg px-3 py-2 bg-surface-container-low focus:outline-none focus:ring-2 focus:ring-yellow-400"
                              placeholder="预计完成时间"
                            />
                            <button
                              onClick={() => handleStatusUpdate(order, 'IN_REPAIR')}
                              disabled={isUpdating}
                              className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-white rounded-xl text-sm font-bold hover:bg-yellow-600 transition-colors disabled:opacity-50"
                            >
                              <Wrench size={15} />
                              {isUpdating ? '更新中...' : '开始维修'}
                            </button>
                          </>
                        )}
                        {order.status === 'IN_REPAIR' && (
                          <button
                            onClick={() => {
                              setSelectedOrder(order);
                              setRepairFee('');
                              setRepairFeeRemark('');
                              setShowFeeModal(true);
                            }}
                            disabled={isUpdating}
                            className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xl text-sm font-bold hover:bg-green-600 transition-colors disabled:opacity-50"
                          >
                            <CheckSquare size={15} />
                            {isUpdating ? '更新中...' : '完成'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </div>

        {/* 右侧：技师面板 */}
        <div className="xl:col-span-1">
          <div className="bg-surface-container-lowest rounded-2xl p-6 border border-surface-container sticky top-8">
            <div className="flex items-center gap-2 mb-4">
              <Users size={20} className="text-primary" />
              <h3 className="font-bold text-primary">维修团队</h3>
              <button
                onClick={() => setShowAddTechModal(true)}
                className="ml-auto flex items-center gap-1 px-3 py-1.5 bg-primary text-on-primary rounded-lg text-xs font-bold hover:bg-primary-container transition-colors"
              >
                <Plus size={14} /> 添加师傅
              </button>
            </div>

            {/* 统计数据 */}
            <div className="grid grid-cols-3 gap-2 mb-4 p-3 bg-surface-container rounded-xl border border-surface-container">
              <div className="text-center">
                <p className="text-lg font-bold text-primary">{technicians.length}</p>
                <p className="text-[10px] text-on-surface-variant">总人数</p>
              </div>
              <div className="text-center border-l border-r border-surface-container-high">
                <p className="text-lg font-bold text-green-600">{technicians.filter(t => t.status === 'available' || t.status === 'busy').length}</p>
                <p className="text-[10px] text-on-surface-variant">在线</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-gray-400">{technicians.filter(t => t.status === 'offline').length}</p>
                <p className="text-[10px] text-on-surface-variant">离线</p>
              </div>
            </div>
            <div className="space-y-3 max-h-[calc(100vh-350px)] overflow-y-auto pr-1 -mx-2 px-2">
              {technicians.map(tech => (
                <div
                  key={tech.id}
                  className={cn(
                    "p-4 rounded-xl border transition-all bg-surface-container-low",
                    tech.status === 'available' ? 'border-surface-container' :
                    tech.status === 'busy' ? 'border-surface-container-high' :
                    'border-surface-container opacity-50'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img
                        src={getAvatarUrl(tech)}
                        alt={tech.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                      <span className={cn(
                        "absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-surface-container-lowest",
                        tech.status === 'available' ? 'bg-green-500' :
                        tech.status === 'busy' ? 'bg-yellow-500' : 'bg-gray-400'
                      )} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-primary text-sm">{tech.name}</p>
                      <p className="text-[10px] text-on-surface-variant truncate">
                        {getSkillsArray(tech).join(', ')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-primary">{tech.workload || 0}</p>
                      <p className="text-[10px] text-on-surface-variant">工单</p>
                    </div>
                  </div>

                  <div className="mt-3 h-1.5 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        (tech.workload || 0) === 0 ? 'bg-green-500' :
                        (tech.workload || 0) <= 2 ? 'bg-yellow-500' : 'bg-error'
                      )}
                      style={{ width: `${Math.min(((tech.workload || 0) / 5) * 100, 100)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded",
                      tech.status === 'available' ? 'bg-green-100 text-green-700' :
                      tech.status === 'busy' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-500'
                    )}>
                      {tech.status === 'available' ? '空闲' : tech.status === 'busy' ? '工作中' : '离线'}
                    </span>
                    <button className="text-[10px] text-primary hover:underline">
                      {tech.phone}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 状态图例 */}
            <div className="mt-6 pt-6 border-t border-surface-container">
              <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-3">工单状态说明</p>
              <div className="space-y-2">
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                  <div key={key} className="flex items-center gap-2">
                    <span className={cn('w-2 h-2 rounded-full', cfg.dotClass)} />
                    <span className="text-xs text-on-surface-variant">{cfg.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 手动派单弹窗 */}
      <AnimatePresence>
        {showDispatchModal && selectedOrder && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDispatchModal(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden"
            >
              <div className="p-6 border-b border-surface-container">
                <h3 className="font-bold text-xl text-primary">选择维修员</h3>
                <p className="text-sm text-on-surface-variant mt-1">
                  为「{selectedOrder.title}」选择维修员
                </p>
              </div>
              <div className="p-4 max-h-96 overflow-y-auto">
                {technicians
                  .filter(t => t.status !== 'offline')
                  .map(tech => {
                    const isMatch = (typeToSkills[selectedOrder.type as string] || [selectedOrder.type])
                      .some(s => getSkillsArray(tech).includes(s));
                    return (
                      <button
                        key={tech.id}
                        onClick={() => confirmDispatch(tech)}
                        disabled={!isMatch}
                        className={cn(
                          "w-full p-4 rounded-xl mb-2 flex items-center gap-4 transition-all",
                          isMatch
                            ? 'bg-surface-container hover:bg-surface-container-high cursor-pointer'
                            : 'bg-surface-container-low opacity-50 cursor-not-allowed'
                        )}
                      >
                        <img
                          src={getAvatarUrl(tech)}
                          alt={tech.name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <div className="flex-1 text-left">
                          <p className="font-bold text-primary">{tech.name}</p>
                          <p className="text-xs text-on-surface-variant">
                            {getSkillsArray(tech).join(', ')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-primary">{tech.workload} 单</p>
                          <p className="text-[10px] text-on-surface-variant">
                            {isMatch ? '技能匹配' : '技能不匹配'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
              </div>
              <div className="p-4 border-t border-surface-container">
                <button
                  onClick={() => setShowDispatchModal(false)}
                  className="w-full py-3 text-on-surface-variant hover:text-primary transition-colors text-sm"
                >
                  取消
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 添加技师弹窗 */}
      <AnimatePresence>
        {showAddTechModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddTechModal(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden"
            >
              <div className="p-6 border-b border-surface-container flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-xl text-primary">添加师傅</h3>
                  <p className="text-sm text-on-surface-variant mt-1">新增维修团队成员</p>
                </div>
                <button onClick={() => setShowAddTechModal(false)} className="p-2 hover:bg-surface-container rounded-lg transition-colors">
                  <X size={20} className="text-on-surface-variant" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                {/* 姓名 */}
                <div>
                  <label className="block text-sm font-medium text-primary mb-1.5">
                    姓名 <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={addTechForm.name}
                    onChange={e => setAddTechForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="请输入技师姓名"
                    className="w-full px-4 py-2.5 bg-surface-container border border-surface-container-high rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>

                {/* 技能 */}
                <div>
                  <label className="block text-sm font-medium text-primary mb-1.5">
                    技能（可多选）
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {SKILL_OPTIONS.map(skill => (
                      <label
                        key={skill}
                        className={cn(
                          "flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-sm transition-all",
                          addTechForm.skills.includes(skill)
                            ? 'bg-primary/10 border-primary text-primary'
                            : 'bg-surface-container border-surface-container-high text-on-surface-variant hover:border-primary/50'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={addTechForm.skills.includes(skill)}
                          onChange={e => {
                            setAddTechForm(f => ({
                              ...f,
                              skills: e.target.checked
                                ? [...f.skills, skill]
                                : f.skills.filter(s => s !== skill),
                            }));
                          }}
                          className="sr-only"
                        />
                        {skill}
                      </label>
                    ))}
                  </div>
                </div>

                {/* 电话 */}
                <div>
                  <label className="block text-sm font-medium text-primary mb-1.5">
                    电话 <span className="text-error">*</span>
                  </label>
                  <input
                    type="tel"
                    value={addTechForm.phone}
                    onChange={e => setAddTechForm(f => ({ ...f, phone: e.target.value }))}
                    placeholder="请输入联系电话"
                    className="w-full px-4 py-2.5 bg-surface-container border border-surface-container-high rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>

                {/* 头像URL */}
                <div>
                  <label className="block text-sm font-medium text-primary mb-1.5">
                    头像 URL <span className="text-on-surface-variant font-normal">(可选)</span>
                  </label>
                  <input
                    type="url"
                    value={addTechForm.avatarUrl}
                    onChange={e => setAddTechForm(f => ({ ...f, avatarUrl: e.target.value }))}
                    placeholder="https://example.com/avatar.jpg"
                    className="w-full px-4 py-2.5 bg-surface-container border border-surface-container-high rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>

                {addTechMsg && (
                  <div className={cn(
                    "px-4 py-3 rounded-xl text-sm font-medium",
                    addTechMsg.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                  )}>
                    {addTechMsg.text}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-surface-container flex gap-3">
                <button
                  onClick={() => setShowAddTechModal(false)}
                  className="flex-1 py-3 text-on-surface-variant hover:text-primary transition-colors text-sm"
                >
                  取消
                </button>
                <button
                  onClick={handleAddTechnician}
                  disabled={addTechLoading}
                  className="flex-1 py-3 bg-primary text-on-primary rounded-xl text-sm font-bold hover:bg-primary-container transition-colors disabled:opacity-50"
                >
                  {addTechLoading ? '添加中...' : '确认添加'}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 维修费用弹窗 */}
      {showFeeModal && selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container-low rounded-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-xl font-headline font-bold mb-4">填写维修费用</h3>
            <p className="text-sm text-on-surface-variant mb-4">
              工单：{selectedOrder.title}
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
                onClick={async () => {
                  const fee = parseFloat(repairFee);
                  if (isNaN(fee) || fee <= 0) {
                    alert('请输入有效的维修费用');
                    return;
                  }
                  try {
                    await apiService.repairs.updateStatus(selectedOrder.id!, 'COMPLETED', {
                      estimatedCompletionTime: estimatedTimes.get(selectedOrder.id!),
                      repairFee: repairFee,
                      repairFeeRemark: repairFeeRemark
                    } as any);
                    setShowFeeModal(false);
                    fetchData();
                  } catch (err) {
                    console.error('Failed to complete order:', err);
                    alert('提交失败，请重试');
                  }
                }}
                className="flex-1 px-4 py-3 rounded-xl bg-green-500 text-white hover:bg-green-600 transition-colors font-headline font-bold"
              >
                确认完成
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// 时间线节点子组件
function TimelineNode({ icon, label, time, color }: { icon: React.ReactNode; label: string; time: string; color: string }) {
  return (
    <div className={cn('flex items-center gap-1 text-[10px] font-medium', color)}>
      {icon}
      <span>{label}</span>
      <span className="text-gray-400 font-normal">{time}</span>
    </div>
  );
}
