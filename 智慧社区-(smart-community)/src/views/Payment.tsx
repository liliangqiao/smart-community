import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Loader2,
  MessageCircle,
  Receipt,
  ShieldCheck,
  WalletCards,
  X,
} from 'lucide-react';
import { Bill, PaymentSession, createPaymentSession, getMyBills, payBill } from '../api/bill';

const cn = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' ');

type TabType = 'all' | 'unpaid' | 'paid';
type PayMethod = '微信支付' | '支付宝' | '线下';

const formatMoney = (amount: number) => `¥${Number(amount || 0).toFixed(2)}`;

const formatDateTime = (value?: string) => {
  if (!value) return '-';
  return new Date(value).toLocaleString('zh-CN');
};

const getStatusLabel = (status: Bill['status']) => {
  if (status === 'PAID') return '已支付';
  if (status === 'OVERDUE') return '逾期';
  return '待支付';
};

export const PaymentView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('unpaid');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [payMethod, setPayMethod] = useState<PayMethod>('微信支付');
  const [showPaySuccess, setShowPaySuccess] = useState(false);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentSession, setPaymentSession] = useState<PaymentSession | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void loadBills();
  }, []);

  const loadBills = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMyBills();
      setBills(data);
      if (data.length > 0) {
        setSelectedMonth((current) => current || data[0].billingPeriod);
      }
    } catch (err: any) {
      console.error('加载账单失败', err);
      setError(err.response?.data?.message || err.message || '账单加载失败');
    } finally {
      setLoading(false);
    }
  };

  const filteredByMonth = useMemo(() => {
    if (!selectedMonth) {
      return bills;
    }
    return bills.filter((bill) => bill.billingPeriod === selectedMonth);
  }, [bills, selectedMonth]);

  const pendingBills = filteredByMonth.filter((bill) => bill.status === 'PENDING' || bill.status === 'OVERDUE');
  const paidBills = filteredByMonth.filter((bill) => bill.status === 'PAID');
  const monthList = Array.from(new Set(bills.map((bill) => bill.billingPeriod)));

  const visibleBills = (() => {
    if (activeTab === 'all') return filteredByMonth;
    if (activeTab === 'paid') return paidBills;
    return pendingBills;
  })();

  const tabs: { key: TabType; label: string; count: number }[] = [
    { key: 'all', label: '全部账单', count: filteredByMonth.length },
    { key: 'unpaid', label: '待支付', count: pendingBills.length },
    { key: 'paid', label: '已支付', count: paidBills.length },
  ];

  const openCheckout = async (bill: Bill) => {
    try {
      setPaying(true);
      const session = await createPaymentSession(bill.id, payMethod);
      setSelectedBill(bill);
      setPaymentSession(session);
      setShowCheckoutModal(true);
    } catch (err: any) {
      console.error('发起支付失败', err);
      alert(err.response?.data?.message || err.message || '发起支付失败');
    } finally {
      setPaying(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!selectedBill) {
      return;
    }

    try {
      setPaying(true);
      await payBill(selectedBill.id, payMethod);
      setShowCheckoutModal(false);
      setPaymentSession(null);
      setShowPaySuccess(true);
      setTimeout(() => setShowPaySuccess(false), 2500);
      await loadBills();
    } catch (err: any) {
      console.error('支付失败', err);
      alert(err.response?.data?.message || err.message || '支付失败，请稍后重试');
    } finally {
      setPaying(false);
    }
  };

  const renderBillCard = (bill: Bill, withAction: boolean) => (
    <div
      key={bill.id}
      className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
    >
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#11171e]">{bill.billingPeriod}</span>
            <span
              className={cn(
                'rounded-full px-2.5 py-1 text-[10px] font-semibold',
                bill.status === 'PAID'
                  ? 'bg-green-100 text-green-700'
                  : bill.status === 'OVERDUE'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-amber-100 text-amber-700',
              )}
            >
              {getStatusLabel(bill.status)}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">{bill.propertyAddress}</p>
          <p className="mt-1 text-xs text-gray-400">{bill.billId}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-black text-[#11171e]">{formatMoney(bill.totalAmount)}</p>
          <p className="mt-1 text-xs text-gray-400">应付总额</p>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-gray-50 p-3 text-sm">
        <div className="flex justify-between gap-2">
          <span className="text-gray-500">物业费</span>
          <span className="font-medium">{formatMoney(bill.propertyFee)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-gray-500">面积</span>
          <span className="font-medium">{bill.propertyArea} m²</span>
        </div>
        {!!bill.waterFee && <div className="flex justify-between gap-2"><span className="text-gray-500">水费</span><span className="font-medium">{formatMoney(bill.waterFee)}</span></div>}
        {!!bill.electricityFee && <div className="flex justify-between gap-2"><span className="text-gray-500">电费</span><span className="font-medium">{formatMoney(bill.electricityFee)}</span></div>}
        {!!bill.gasFee && <div className="flex justify-between gap-2"><span className="text-gray-500">燃气费</span><span className="font-medium">{formatMoney(bill.gasFee)}</span></div>}
        {!!bill.parkingFee && <div className="flex justify-between gap-2"><span className="text-gray-500">停车费</span><span className="font-medium">{formatMoney(bill.parkingFee)}</span></div>}
      </div>

      {bill.status === 'OVERDUE' && bill.overdueAt && (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3">
          <p className="text-sm font-semibold text-red-700">{bill.overdueRemark || '已停止服务'}</p>
          <p className="mt-1 text-xs text-red-500">逾期时间：{formatDateTime(bill.overdueAt)}</p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => {
            setSelectedBill(bill);
            setShowDetailModal(true);
          }}
          className="flex items-center gap-1 text-sm font-medium text-gray-500 transition-colors hover:text-[#11171e]"
        >
          查看详情
          <ChevronRight size={14} />
        </button>

        {withAction && (
          <button
            onClick={() => void openCheckout(bill)}
            disabled={paying}
            className="rounded-xl bg-[#11171e] px-4 py-2 text-sm font-semibold text-white transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {paying && selectedBill?.id === bill.id ? '支付中...' : '在线支付'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-5 pb-24">
      <div className="flex items-center justify-between pt-4">
        <h2 className="text-2xl font-bold text-[#11171e]">物业费账单</h2>
        <button
          onClick={() => setShowMonthPicker((prev) => !prev)}
          className="flex items-center gap-1.5 rounded-full bg-[#f0f2f5] px-3 py-1.5 text-sm font-medium text-[#11171e]"
        >
          {selectedMonth || '全部账期'}
          <ChevronDown size={14} className={showMonthPicker ? 'rotate-180' : ''} />
        </button>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-gray-400" />
          <div className="flex-1">
            <p className="text-sm text-gray-700">支付页只展示当前登录账号本人账单。</p>
            <p className="mt-1 text-xs text-gray-500">账单会同时校验登录用户姓名和手机号，无法查看或支付其他业主账单。</p>
          </div>
        </div>
        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
      </div>

      <AnimatePresence>
        {showMonthPicker && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-2xl bg-white p-4 shadow-lg"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setSelectedMonth('');
                  setShowMonthPicker(false);
                }}
                className={`rounded-xl py-2.5 text-sm font-medium transition-all ${selectedMonth === '' ? 'bg-[#11171e] text-white' : 'bg-[#f0f2f5] text-[#11171e]'}`}
              >
                全部账期
              </button>
              {monthList.map((month) => (
                <button
                  key={month}
                  onClick={() => {
                    setSelectedMonth(month);
                    setShowMonthPicker(false);
                  }}
                  className={`rounded-xl py-2.5 text-sm font-medium transition-all ${
                    selectedMonth === month ? 'bg-[#11171e] text-white' : 'bg-[#f0f2f5] text-[#11171e]'
                  }`}
                >
                  {month}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <p className="mb-3 text-sm font-semibold text-gray-500">在线支付方式</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: '微信支付', icon: MessageCircle, activeColor: 'border-[#07c160] bg-[#f0fdf4] text-[#07c160]' },
            { key: '支付宝', icon: CreditCard, activeColor: 'border-[#1677ff] bg-[#f0f7ff] text-[#1677ff]' },
            { key: '线下', icon: Banknote, activeColor: 'border-[#11171e] bg-gray-100 text-[#11171e]' },
          ].map((item) => {
            const Icon = item.icon;
            const active = payMethod === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setPayMethod(item.key as PayMethod)}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-xl border-2 py-4 transition-all',
                  active ? item.activeColor : 'border-gray-100 text-gray-400',
                )}
              >
                <Icon size={22} />
                <span className="text-xs font-medium">{item.key}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex gap-2 rounded-2xl bg-[#f0f2f5] p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-2.5 text-sm font-semibold transition-all ${
              activeTab === tab.key ? 'bg-white text-[#11171e] shadow-sm' : 'text-[#6b7280] hover:text-[#11171e]'
            }`}
          >
            {tab.label}
            {tab.count > 0 && <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] text-white">{tab.count}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      ) : visibleBills.length === 0 ? (
        <div className="py-16 text-center text-gray-400">
          <Receipt className="mx-auto mb-4 h-14 w-14 opacity-40" />
          <p className="text-lg font-medium">当前没有可展示的账单</p>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
          {visibleBills.map((bill) => renderBillCard(bill, activeTab !== 'paid' && bill.status !== 'PAID'))}
        </motion.div>
      )}

      <AnimatePresence>
        {showPaySuccess && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#11171e] px-6 py-3 text-white shadow-xl"
          >
            <CheckCircle2 size={20} className="text-[#22c55e]" />
            <span className="font-semibold">支付成功</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCheckoutModal && selectedBill && paymentSession && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={() => !paying && setShowCheckoutModal(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-gray-100 p-6">
                <h3 className="text-lg font-bold text-[#11171e]">在线支付确认</h3>
                <button onClick={() => !paying && setShowCheckoutModal(false)} className="rounded-full p-2 hover:bg-gray-100">
                  <X size={18} className="text-gray-400" />
                </button>
              </div>

              <div className="space-y-4 p-6">
                <div className="rounded-2xl bg-gray-50 p-4">
                  <div className="mb-3 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm">
                      <WalletCards className="h-5 w-5 text-[#11171e]" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#11171e]">{selectedBill.billingPeriod}</p>
                      <p className="text-sm text-gray-500">{selectedBill.propertyAddress}</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-gray-500">支付方式</span><span className="font-medium">{payMethod}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">支付单号</span><span className="font-medium">{paymentSession.sessionId}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">账单编号</span><span className="font-medium">{paymentSession.billNo}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500">支付有效期</span><span className="font-medium">{formatDateTime(paymentSession.expiresAt)}</span></div>
                  </div>
                </div>

                <div className="rounded-2xl border border-dashed border-gray-200 p-5 text-center">
                  <p className="text-sm text-gray-500">应付金额</p>
                  <p className="mt-2 text-4xl font-black text-[#11171e]">{formatMoney(selectedBill.totalAmount)}</p>
                  <p className="mt-2 text-xs text-gray-400">模拟在线支付通道已创建，可直接完成支付。</p>
                </div>

                <button
                  onClick={() => void handleConfirmPayment()}
                  disabled={paying}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#11171e] py-4 text-lg font-bold text-white disabled:opacity-50"
                >
                  {paying ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
                  确认支付
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDetailModal && selectedBill && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={() => setShowDetailModal(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="fixed left-1/2 top-1/2 z-50 flex max-h-[85vh] w-full max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-gray-100 p-6">
                <h3 className="text-lg font-bold text-[#11171e]">账单详情</h3>
                <button onClick={() => setShowDetailModal(false)} className="rounded-full p-2 transition-colors hover:bg-gray-100">
                  <X size={20} className="text-gray-400" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100">
                    <Receipt className="h-6 w-6 text-[#11171e]" />
                  </div>
                  <div>
                    <p className="font-bold text-[#11171e]">{selectedBill.billingPeriod}</p>
                    <p className="text-sm text-gray-500">{selectedBill.propertyAddress}</p>
                  </div>
                </div>

                <div className="border-y border-dashed border-gray-200 py-4 text-center">
                  <p className="mb-1 text-sm text-gray-500">账单金额</p>
                  <p className="text-4xl font-black tracking-tight text-[#11171e]">{formatMoney(selectedBill.totalAmount)}</p>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">物业费</span><span className="font-medium">{formatMoney(selectedBill.propertyFee)}</span></div>
                  {!!selectedBill.waterFee && <div className="flex justify-between"><span className="text-gray-500">水费</span><span className="font-medium">{formatMoney(selectedBill.waterFee)}</span></div>}
                  {!!selectedBill.electricityFee && <div className="flex justify-between"><span className="text-gray-500">电费</span><span className="font-medium">{formatMoney(selectedBill.electricityFee)}</span></div>}
                  {!!selectedBill.gasFee && <div className="flex justify-between"><span className="text-gray-500">燃气费</span><span className="font-medium">{formatMoney(selectedBill.gasFee)}</span></div>}
                  {!!selectedBill.parkingFee && <div className="flex justify-between"><span className="text-gray-500">停车费</span><span className="font-medium">{formatMoney(selectedBill.parkingFee)}</span></div>}
                  {!!selectedBill.otherFees && <div className="flex justify-between"><span className="text-gray-500">其他费用</span><span className="font-medium">{formatMoney(selectedBill.otherFees)}</span></div>}
                  <div className="flex justify-between border-t border-gray-100 pt-2"><span className="text-gray-500">状态</span><span className="font-medium">{getStatusLabel(selectedBill.status)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">截止日期</span><span className="font-medium">{formatDateTime(selectedBill.dueDate)}</span></div>
                  {selectedBill.paidAt && <div className="flex justify-between"><span className="text-gray-500">支付时间</span><span className="font-medium">{formatDateTime(selectedBill.paidAt)}</span></div>}
                  {selectedBill.paymentMethod && <div className="flex justify-between"><span className="text-gray-500">支付方式</span><span className="font-medium">{selectedBill.paymentMethod}</span></div>}
                </div>

                {selectedBill.status === 'OVERDUE' && selectedBill.overdueAt && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="mt-0.5 h-5 w-5 text-red-600" />
                      <div>
                        <p className="text-sm font-medium text-red-700">{selectedBill.overdueRemark || '已停止服务'}</p>
                        <p className="mt-1 text-xs text-red-400">逾期时间：{formatDateTime(selectedBill.overdueAt)}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
