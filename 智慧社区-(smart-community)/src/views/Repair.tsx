import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
  Phone,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  Zap,
  FileText,
  Search,
  Navigation,
  MapPin,
  Wrench,
  Square
} from 'lucide-react';
import { submitRepair, queryRepairsByPhone, RepairData, RepairOrder } from '../api/repair';

// 快捷报修常见问题 - 大型一键按钮
const quickIssues = [
  { label: '水龙头漏水', type: '水电维修', desc: '水龙头滴水/漏水' },
  { label: '灯泡坏了', type: '水电维修', desc: '灯泡不亮/闪烁' },
  { label: '门锁故障', type: '门窗维修', desc: '门锁打不开/卡住' },
  { label: '马桶堵塞', type: '公共设施', desc: '马桶下水不通' },
  { label: '家电故障', type: '家电维修', desc: '家电无法启动' },
  { label: '插座没电', type: '水电维修', desc: '插座不通电' },
  { label: '窗户关不上', type: '门窗维修', desc: '窗户无法关闭' },
  { label: '其他问题', type: '公共设施', desc: '其他报修需求' },
];

const types = ['水电维修', '家电维修', '门窗维修', '公共设施'];
const priorities = [
  { value: 'NORMAL', label: '普通', color: 'bg-blue-100 text-blue-700' },
  { value: 'URGENT', label: '紧急', color: 'bg-red-100 text-red-700' },
];

type RepairMode = 'quick' | 'full' | 'query';

export const RepairView: React.FC = () => {
  const [mode, setMode] = useState<RepairMode>('full');
  const [selectedType, setSelectedType] = useState(types[0]);
  const [selectedPriority, setSelectedPriority] = useState<'NORMAL' | 'URGENT'>('NORMAL');
  const [description, setDescription] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [repairTime, setRepairTime] = useState('');
  const [location, setLocation] = useState('');
  const [selectedIssue, setSelectedIssue] = useState<typeof quickIssues[0] | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [queryPhone, setQueryPhone] = useState('');
  const [queryResults, setQueryResults] = useState<RepairOrder[]>([]);
  const [queryLoading, setQueryLoading] = useState(false);
  const [queryError, setQueryError] = useState('');

  // 从localStorage自动填充联系人信息
  useEffect(() => {
    const userStr = localStorage.getItem('auth_user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.fullName) setContactName(user.fullName);
        if (user.phone) setContactPhone(user.phone);
      } catch (e) {}
    }
  }, []);

  const handleQuickSubmit = async () => {
    if (!selectedIssue) {
      setError('请选择一个问题类型');
      return;
    }
    if (!contactPhone.trim()) {
      setError('请输入联系电话');
      return;
    }

    setLoading(true);
    try {
      const data: RepairData = {
        title: `${selectedIssue.label}`,
        description: selectedIssue.desc,
        type: selectedIssue.type,
        priority: 'NORMAL',
        reporterName: contactName || '业主',
        reporterPhone: contactPhone,
      };
      await submitRepair(data);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setSelectedIssue(null);
      }, 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || '提交失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleFullSubmit = async () => {
    setError('');

    if (!description.trim()) {
      setError('请描述您的问题');
      return;
    }
    if (!contactPhone.trim()) {
      setError('请输入联系电话');
      return;
    }
    if (!contactName.trim()) {
      setError('请输入联系人姓名');
      return;
    }

    setLoading(true);
    try {
      const data: RepairData = {
        title: `${selectedType} - ${description.substring(0, 20)}...`,
        description,
        type: selectedType,
        priority: selectedPriority,
        reporterName: contactName,
        reporterPhone: contactPhone,
        location: location || undefined,
      };
      await submitRepair(data);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setDescription('');
        setContactName('');
        setContactPhone('');
        setRepairTime('');
        setLocation('');
        setSelectedPriority('NORMAL');
      }, 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || '提交失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleQuery = async () => {
    if (!queryPhone.trim()) {
      setQueryError('请输入报修时填写的手机号');
      return;
    }
    setQueryLoading(true);
    setQueryError('');
    try {
      const results = await queryRepairsByPhone(queryPhone);
      setQueryResults(results);
    } catch (err: any) {
      setQueryError('查询失败，请稍后重试');
      setQueryResults([]);
    } finally {
      setQueryLoading(false);
    }
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'PENDING': return { label: '待派单', color: 'bg-gray-100 text-gray-600', icon: Clock };
      case 'ASSIGNED': return { label: '已接单', color: 'bg-blue-100 text-blue-600', icon: CheckCircle2 };
      case 'DEPARTED': return { label: '已出发', color: 'bg-orange-100 text-orange-600', icon: Navigation };
      case 'ARRIVED': return { label: '已到达', color: 'bg-purple-100 text-purple-600', icon: MapPin };
      case 'IN_REPAIR': return { label: '维修中', color: 'bg-yellow-100 text-yellow-700', icon: Wrench };
      case 'COMPLETED': return { label: '已完成', color: 'bg-green-100 text-green-600', icon: CheckCircle2 };
      default: return { label: status, color: 'bg-gray-100 text-gray-600', icon: Clock };
    }
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '-';
    const d = new Date(isoString);
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  // 成功状态
  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center py-20 gap-6"
      >
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
          <CheckCircle2 className="w-10 h-10 text-green-600" />
        </div>
        <div className="text-center">
          <h3 className="font-headline text-2xl font-bold text-gray-900 mb-2">提交成功</h3>
          <p className="text-gray-500">我们将尽快安排维修人员联系您</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="flex flex-col gap-6 pb-32"
    >
      {/* 页头 */}
      <div>
        <h2 className="font-headline text-3xl font-extrabold tracking-tight mb-2">报修服务</h2>
        <p className="text-gray-500 leading-relaxed">选择快捷报修或详细描述您的问题</p>
      </div>

      {/* 模式切换 */}
      <div className="flex bg-gray-100 p-1 rounded-xl">
        <button
          onClick={() => setMode('quick')}
          className={`flex-1 py-3 px-4 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            mode === 'quick'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Zap className="w-4 h-4" />
          快捷报修
        </button>
        <button
          onClick={() => setMode('full')}
          className={`flex-1 py-3 px-4 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            mode === 'full'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <FileText className="w-4 h-4" />
          在线报修
        </button>
        <button
          onClick={() => setMode('query')}
          className={`flex-1 py-3 px-4 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            mode === 'query'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Search className="w-4 h-4" />
          报修查询
        </button>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'quick' ? (
          <motion.div
            key="quick"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col gap-6"
          >
            {/* 错误提示 */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            {/* 快捷问题选择 - 大网格 */}
            <div className="bg-gray-50 p-5 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-4">选择问题（点击即可）</label>
              <div className="grid grid-cols-2 gap-3">
                {quickIssues.map((issue) => (
                  <button
                    key={issue.label}
                    onClick={() => setSelectedIssue(issue)}
                    className={`p-4 rounded-xl text-left transition-all ${
                      selectedIssue?.label === issue.label
                        ? 'bg-gray-900 text-white shadow-lg'
                        : 'bg-white text-gray-700 border border-gray-200 hover:border-gray-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="font-semibold text-sm">{issue.label}</div>
                    <div className={`text-xs mt-1 ${selectedIssue?.label === issue.label ? 'text-gray-300' : 'text-gray-400'}`}>
                      {issue.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 联系方式 - 预填 */}
            <div className="bg-gray-50 p-5 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-4">联系电话</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400">
                  <Phone className="w-5 h-5" />
                </div>
                <input
                  type="tel"
                  placeholder="请输入联系电话"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full py-4 pl-12 pr-4 bg-white border-0 rounded-xl text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-gray-900/10 transition-all"
                />
              </div>
            </div>

            <button
              onClick={handleQuickSubmit}
              disabled={loading || !selectedIssue}
              className="w-full py-5 bg-gray-900 text-white font-headline text-lg font-bold rounded-2xl shadow-xl shadow-gray-900/10 active:scale-[0.98] transition-all hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  提交中...
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  快速提交报修
                </>
              )}
            </button>
          </motion.div>
        ) : mode === 'full' ? (
          <motion.div
            key="full"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col gap-6"
          >
            {/* 错误提示 */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            {/* 类型选择 */}
            <section className="bg-gray-50 p-6 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-4">报修类型</label>
              <div className="grid grid-cols-2 gap-3">
                {types.map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className={`py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                      selectedType === type
                        ? 'bg-gray-900 text-white shadow-md'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </section>

            {/* 紧急程度 */}
            <section className="bg-gray-50 p-6 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-4">紧急程度</label>
              <div className="flex gap-3">
                {priorities.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setSelectedPriority(p.value as 'NORMAL' | 'URGENT')}
                    className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      selectedPriority === p.value
                        ? `${p.color} shadow-md`
                        : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {p.value === 'URGENT' && <AlertCircle className="w-4 h-4" />}
                    {p.label}
                  </button>
                ))}
              </div>
            </section>

            {/* 问题描述 */}
            <section className="bg-gray-50 p-6 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-4">问题描述</label>
              <textarea
                placeholder="请详细描述需要维修的物品及具体问题..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full h-32 p-4 bg-white border-0 rounded-xl text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-gray-900/10 transition-all resize-none"
              />
            </section>

            {/* 期望维修时间 */}
            <section className="bg-gray-50 p-6 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-4">期望上门时间</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400">
                  <Clock className="w-5 h-5" />
                </div>
                <input
                  type="datetime-local"
                  value={repairTime}
                  onChange={(e) => setRepairTime(e.target.value)}
                  className="w-full py-4 pl-12 pr-4 bg-white border-0 rounded-xl text-gray-900 focus:ring-2 focus:ring-gray-900/10 transition-all"
                />
              </div>
            </section>

            {/* 位置 */}
            <section className="bg-gray-50 p-6 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-4">
                维修地址 <span className="text-sm font-normal text-gray-400 ml-2">(选填)</span>
              </label>
              <input
                type="text"
                placeholder="如：XX栋XX单元XX室"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full py-4 px-4 bg-white border-0 rounded-xl text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-gray-900/10 transition-all"
              />
            </section>

            {/* 图片上传 */}
            <section className="bg-gray-50 p-6 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-2">
                上传照片 <span className="text-sm font-normal text-gray-400 ml-2">(选填，最多3张)</span>
              </label>
              <div className="flex gap-4">
                <button className="w-24 h-24 flex flex-col items-center justify-center gap-2 bg-white rounded-xl text-gray-400 hover:bg-gray-100 transition-colors border-2 border-dashed border-gray-200">
                  <Camera className="w-6 h-6" />
                  <span className="text-xs">添加图片</span>
                </button>
              </div>
            </section>

            {/* 联系人信息 */}
            <section className="bg-gray-50 p-6 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-4">联系人信息</label>
              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="请输入您的姓名"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full py-4 px-4 bg-white border-0 rounded-xl text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-gray-900/10 transition-all"
                />
                <div className="relative">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400">
                    <Phone className="w-5 h-5" />
                  </div>
                  <input
                    type="tel"
                    placeholder="请输入联系电话"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full py-4 pl-12 pr-4 bg-white border-0 rounded-xl text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-gray-900/10 transition-all"
                  />
                </div>
              </div>
            </section>

            <button
              onClick={handleFullSubmit}
              disabled={loading}
              className="w-full py-5 bg-gray-900 text-white font-headline text-lg font-bold rounded-2xl shadow-xl shadow-gray-900/10 active:scale-[0.98] transition-all hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  提交中...
                </>
              ) : (
                '提交报修'
              )}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="query"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col gap-6"
          >
            {/* 查询输入 */}
            <div className="bg-gray-50 p-6 rounded-2xl">
              <label className="block font-headline font-bold text-lg mb-4">输入手机号查询报修记录</label>
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400">
                    <Phone className="w-5 h-5" />
                  </div>
                  <input
                    type="tel"
                    placeholder="请输入报修时填写的手机号"
                    value={queryPhone}
                    onChange={(e) => setQueryPhone(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleQuery()}
                    className="w-full py-4 pl-12 pr-4 bg-white border-0 rounded-xl text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-gray-900/10 transition-all"
                  />
                </div>
                <button
                  onClick={handleQuery}
                  disabled={queryLoading}
                  className="py-4 px-6 bg-gray-900 text-white font-semibold rounded-xl hover:bg-black transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {queryLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                  查询
                </button>
              </div>
              {queryError && (
                <p className="text-red-500 text-sm mt-2">{queryError}</p>
              )}
            </div>

            {/* 查询结果 */}
            {queryResults.length > 0 ? (
              <div className="flex flex-col gap-4">
                <p className="text-gray-500 text-sm">共找到 {queryResults.length} 条报修记录</p>
                {queryResults.map((order) => {
                  const statusInfo = getStatusInfo(order.status);
                  const StatusIcon = statusInfo.icon;
                  return (
                    <div key={order.id} className="bg-gray-50 p-5 rounded-2xl border border-gray-100">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold text-gray-900">{order.title}</h4>
                          <p className="text-sm text-gray-500 mt-1">{order.description}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${statusInfo.color}`}>
                          <StatusIcon className="w-3 h-3" />
                          {statusInfo.label}
                        </span>
                      </div>

                      {/* 时间线 */}
                      <div className="flex items-center gap-2 text-xs text-gray-400 flex-wrap">
                        {order.acceptedAt && (
                          <>
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-blue-500" />
                              接单 {formatTime(order.acceptedAt)}
                            </span>
                            <span className="mx-1">→</span>
                          </>
                        )}
                        {order.departedAt && (
                          <>
                            <span className="flex items-center gap-1">
                              <Navigation className="w-3 h-3 text-orange-500" />
                              出发 {formatTime(order.departedAt)}
                            </span>
                            <span className="mx-1">→</span>
                          </>
                        )}
                        {order.arrivedAt && (
                          <>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-purple-500" />
                              到达 {formatTime(order.arrivedAt)}
                            </span>
                            <span className="mx-1">→</span>
                          </>
                        )}
                        {order.startedAt && (
                          <>
                            <span className="flex items-center gap-1">
                              <Wrench className="w-3 h-3 text-yellow-500" />
                              开工 {formatTime(order.startedAt)}
                            </span>
                            <span className="mx-1">→</span>
                          </>
                        )}
                        {order.completedAt && (
                          <span className="flex items-center gap-1">
                            <Square className="w-3 h-3 text-green-500" />
                            完成 {formatTime(order.completedAt)}
                          </span>
                        )}
                        {!order.acceptedAt && !order.departedAt && !order.arrivedAt && !order.startedAt && !order.completedAt && (
                          <span className="text-gray-400">暂无进度更新</span>
                        )}
                      </div>

                      {order.technicianName && (
                        <div className="mt-3 pt-3 border-t border-gray-200 flex items-center gap-2">
                          <span className="text-xs text-gray-500">维修师傅：</span>
                          <span className="text-sm font-semibold text-gray-900">{order.technicianName}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : queryResults.length === 0 && queryPhone && !queryLoading ? (
              <div className="text-center py-12 text-gray-400">
                <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>未找到相关报修记录</p>
                <p className="text-sm mt-1">请确认手机号输入正确</p>
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};