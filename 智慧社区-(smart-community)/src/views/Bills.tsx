import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Receipt, Search, Clock, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { getMyBills, Bill } from '../api/bill';

export const BillsView: React.FC = () => {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  const loadBills = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMyBills();
      setBills(data);
      setLoaded(true);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || '账单加载失败');
      setLoaded(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBills();
  }, []);

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'PAID':
        return { label: '已支付', color: 'bg-green-100 text-green-700', icon: CheckCircle2 };
      case 'OVERDUE':
        return { label: '逾期', color: 'bg-red-100 text-red-700', icon: AlertCircle };
      default:
        return { label: '待支付', color: 'bg-yellow-100 text-yellow-700', icon: Clock };
    }
  };

  const formatDate = (date?: string) => {
    if (!date) return '';
    return new Date(date).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatMoney = (amount: number) => `¥${Number(amount).toFixed(2)}`;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center gap-3">
          <Receipt className="h-7 w-7 text-gray-700" />
          <h1 className="text-2xl font-headline font-bold text-gray-900">物业账单</h1>
        </div>

        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm">
          <label className="mb-4 block text-lg font-headline font-bold">当前登录账号账单</label>
          <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-gray-400" />
            <div className="flex-1">
              <p className="text-sm text-gray-700">这里只显示与当前登录凭证匹配的账单。</p>
              <p className="mt-1 text-xs text-gray-500">账单必须和登录用户的姓名、电话同时匹配，不能查看其他业主的账单。</p>
            </div>
            <button
              onClick={loadBills}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-black disabled:opacity-50"
            >
              {loading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Search className="h-4 w-4" />}
              刷新
            </button>
          </div>
          {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
        </div>

        <AnimatePresence mode="wait">
          {loaded && bills.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-16 text-center text-gray-400"
            >
              <Receipt className="mx-auto mb-4 h-14 w-14 opacity-40" />
              <p className="text-lg font-medium">当前账号暂无可查看账单</p>
              <p className="mt-1 text-sm">请确认登录账号已绑定正确的姓名和手机号</p>
            </motion.div>
          ) : bills.length > 0 ? (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col gap-4">
              <p className="text-sm font-medium text-gray-500">共 {bills.length} 条账单记录</p>
              {bills.map((bill) => {
                const statusInfo = getStatusInfo(bill.status);
                const StatusIcon = statusInfo.icon;

                return (
                  <div key={bill.id} className="rounded-2xl bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-start justify-between">
                      <div>
                        <div className="mb-1 flex items-center gap-2">
                          <span className="font-mono text-xs text-gray-400">{bill.billId}</span>
                          <span className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusInfo.color}`}>
                            <StatusIcon className="h-3 w-3" />
                            {statusInfo.label}
                          </span>
                        </div>
                        <h3 className="font-semibold text-gray-900">{bill.billingPeriod} 物业费账单</h3>
                        <p className="mt-1 text-sm text-gray-500">{bill.propertyAddress}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-gray-900">{formatMoney(bill.totalAmount)}</p>
                        <p className="mt-1 text-xs text-gray-400">总额</p>
                      </div>
                    </div>

                    <div className="mb-4 rounded-xl bg-gray-50 p-4">
                      <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                        <div className="flex justify-between"><span className="text-gray-500">房屋面积</span><span className="font-medium">{bill.propertyArea} m²</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">单价</span><span className="font-medium">{formatMoney(bill.unitPrice)}/m²</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">物业费</span><span className="font-medium">{formatMoney(bill.propertyFee)}</span></div>
                        {bill.waterFee ? <div className="flex justify-between"><span className="text-gray-500">水费</span><span className="font-medium">{formatMoney(bill.waterFee)}</span></div> : null}
                        {bill.electricityFee ? <div className="flex justify-between"><span className="text-gray-500">电费</span><span className="font-medium">{formatMoney(bill.electricityFee)}</span></div> : null}
                        {bill.gasFee ? <div className="flex justify-between"><span className="text-gray-500">燃气费</span><span className="font-medium">{formatMoney(bill.gasFee)}</span></div> : null}
                        {bill.parkingFee ? <div className="flex justify-between"><span className="text-gray-500">停车费</span><span className="font-medium">{formatMoney(bill.parkingFee)}</span></div> : null}
                        {bill.otherFees ? <div className="flex justify-between"><span className="text-gray-500">其他费用</span><span className="font-medium">{formatMoney(bill.otherFees)}</span></div> : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>截止日期：{formatDate(bill.dueDate)}</span>
                      {bill.paidAt && <span>支付时间：{formatDate(bill.paidAt)}</span>}
                    </div>

                    {bill.status === 'OVERDUE' && bill.overdueAt && (
                      <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-center">
                        <p className="text-sm font-medium text-red-600">{bill.overdueRemark || '已停止服务'}</p>
                        <p className="mt-1 text-xs text-red-400">逾期时间：{formatDate(bill.overdueAt)}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
