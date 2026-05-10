import { useEffect, useMemo, useState } from 'react';
import { Wrench, TrendingUp, MoreHorizontal, Wrench as Plumbing, CreditCard, Megaphone } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';
import { apiService, Survey } from '../services/api';
import { Bill, Notice, RepairOrder } from '../types';

type ActivityItem = {
  icon: typeof Plumbing;
  title: string;
  desc: string;
  time: string;
  sortTime: number;
};

type DashboardData = {
  pendingRepairs: number;
  pendingRepairsTrend: string;
  monthlyPaidAmount: number;
  monthlyExpectedAmount: number;
  collectionRate: number;
  communityActivity: number;
  communityActivityLabel: string;
  activityBars: number[];
  notices: Notice[];
  activities: ActivityItem[];
};

const emptyDashboardData: DashboardData = {
  pendingRepairs: 0,
  pendingRepairsTrend: '暂无待处理报修',
  monthlyPaidAmount: 0,
  monthlyExpectedAmount: 0,
  collectionRate: 0,
  communityActivity: 0,
  communityActivityLabel: '暂无可用社区活跃数据',
  activityBars: [2, 2, 2, 2, 2, 2],
  notices: [],
  activities: [],
};

function isCurrentMonth(dateString?: string) {
  if (!dateString) return false;
  const date = new Date(dateString);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

function formatRelativeTime(dateString?: string) {
  if (!dateString) return '刚刚';
  const date = new Date(dateString);
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 1000 / 60));

  if (diffMinutes < 1) return '刚刚';
  if (diffMinutes < 60) return `${diffMinutes}分钟前`;
  if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}小时前`;
  return `${Math.floor(diffMinutes / 1440)}天前`;
}

function formatCompactAmount(amount: number) {
  if (amount >= 1000000) {
    return { value: (amount / 1000000).toFixed(2), unit: 'M' };
  }
  if (amount >= 10000) {
    return { value: (amount / 10000).toFixed(1), unit: '万' };
  }
  return { value: amount.toFixed(0), unit: '元' };
}

function buildRecentActivities(repairs: RepairOrder[], bills: Bill[], notices: Notice[]) {
  const repairActivities: ActivityItem[] = repairs
    .filter((repair) => repair.updatedAt || repair.createdAt)
    .slice()
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || '').getTime() - new Date(a.updatedAt || a.createdAt || '').getTime())
    .slice(0, 4)
    .map((repair) => {
      const repairTime = repair.updatedAt || repair.createdAt || new Date().toISOString();
      const actionLabel =
        repair.status === 'COMPLETED'
          ? '已完成'
          : repair.status === 'IN_REPAIR'
            ? '维修中'
            : repair.status === 'ASSIGNED'
              ? '已派单'
              : '待处理';

      return {
        icon: Plumbing,
        title: `报修工单 ${actionLabel}`,
        desc: `${repair.title} · ${repair.location || repair.reporterName || '未提供位置'}`,
        time: formatRelativeTime(repairTime),
        sortTime: new Date(repairTime).getTime(),
      };
    });

  const billActivities: ActivityItem[] = bills
    .filter((bill) => bill.paidAt || bill.createdAt)
    .slice()
    .sort((a, b) => {
      const timeA = new Date((a.paidAt || a.createdAt) as string).getTime();
      const timeB = new Date((b.paidAt || b.createdAt) as string).getTime();
      return timeB - timeA;
    })
    .slice(0, 4)
    .map((bill) => {
      const billTime = bill.paidAt || bill.createdAt;
      const statusLabel = bill.status === 'PAID' ? '已缴费' : bill.status === 'OVERDUE' ? '已逾期' : '待缴费';

      return {
        icon: CreditCard,
        title: `账单状态更新为${statusLabel}`,
        desc: `${bill.ownerName} · ${bill.propertyAddress || '未登记房产'} · ¥${Number(bill.totalAmount || 0).toFixed(2)}`,
        time: formatRelativeTime(billTime),
        sortTime: new Date(billTime).getTime(),
      };
    });

  const noticeActivities: ActivityItem[] = notices.slice(0, 3).map((notice) => ({
    icon: Megaphone,
    title: notice.isPinned ? '发布了置顶公告' : '发布了社区公告',
    desc: notice.title,
    time: formatRelativeTime(notice.publishDate),
    sortTime: new Date(notice.publishDate).getTime(),
  }));

  return [...repairActivities, ...billActivities, ...noticeActivities]
    .sort((a, b) => b.sortTime - a.sortTime)
    .slice(0, 4);
}

function buildActivityBars(repairs: RepairOrder[], bills: Bill[]) {
  const bars = Array.from({ length: 6 }, (_, offset) => {
    const target = new Date();
    target.setDate(target.getDate() - (5 - offset));
    const key = target.toISOString().slice(0, 10);

    const repairCount = repairs.filter((repair) => (repair.createdAt || '').slice(0, 10) === key).length;
    const paidCount = bills.filter((bill) => (bill.paidAt || '').slice(0, 10) === key).length;
    return repairCount + paidCount;
  });

  return bars.every((count) => count === 0) ? [2, 2, 2, 2, 2, 2] : bars.map((count) => Math.max(count, 2));
}

function buildDashboardData(repairs: RepairOrder[], bills: Bill[], notices: Notice[], surveys: Survey[]): DashboardData {
  const pendingRepairs = repairs.filter((repair) => repair.status === 'PENDING').length;
  const urgentPendingRepairs = repairs.filter((repair) => repair.status === 'PENDING' && repair.priority === 'URGENT').length;

  const monthlyBills = bills.filter((bill) => isCurrentMonth(bill.createdAt));
  const monthlyPaidBills = monthlyBills.filter((bill) => bill.status === 'PAID');
  const monthlyPaidAmount = monthlyPaidBills.reduce((sum, bill) => sum + Number(bill.totalAmount || 0), 0);
  const monthlyExpectedAmount = monthlyBills.reduce((sum, bill) => sum + Number(bill.totalAmount || 0), 0);
  const collectionRate = monthlyExpectedAmount > 0 ? Math.round((monthlyPaidAmount / monthlyExpectedAmount) * 100) : 0;

  const activeSurveys = surveys.filter((survey) => survey.status === '进行中');
  const surveyParticipants = activeSurveys.reduce((sum, survey) => sum + (survey.participants || 0), 0);
  const surveyTargets = activeSurveys.reduce((sum, survey) => sum + (survey.targetParticipants || 0), 0);
  const paidBillsCount = bills.filter((bill) => bill.status === 'PAID').length;
  const payableBillsCount = bills.length || 1;

  const communityActivity = surveyTargets > 0
    ? Math.round((surveyParticipants / surveyTargets) * 100)
    : Math.round((paidBillsCount / payableBillsCount) * 100);

  const communityActivityLabel = surveyTargets > 0
    ? `基于${activeSurveys.length}个进行中调查的参与进度`
    : '基于业主账单缴费完成度';

  return {
    pendingRepairs,
    pendingRepairsTrend:
      pendingRepairs === 0
        ? '当前没有待处理报修'
        : `其中紧急工单 ${urgentPendingRepairs} 单`,
    monthlyPaidAmount,
    monthlyExpectedAmount,
    collectionRate,
    communityActivity,
    communityActivityLabel,
    activityBars: buildActivityBars(repairs, bills),
    notices,
    activities: buildRecentActivities(repairs, bills, notices),
  };
}

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardData>(emptyDashboardData);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [repairs, billsResult, noticesResult, surveysResult] = await Promise.all([
          apiService.repairs.getAll(),
          apiService.bills.getAll(0, 1000),
          apiService.notices.getAll(0, 3),
          apiService.surveys.getAll(0, 10),
        ]);

        setDashboardData(
          buildDashboardData(
            repairs,
            billsResult.content,
            noticesResult.content,
            surveysResult.content,
          ),
        );
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        setDashboardData(emptyDashboardData);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const nowText = useMemo(
    () =>
      new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
      }).format(new Date()),
    [],
  );

  const paidAmountDisplay = formatCompactAmount(dashboardData.monthlyPaidAmount);
  const stats = [
    {
      title: '待处理报修',
      value: String(dashboardData.pendingRepairs),
      unit: '单',
      trend: dashboardData.pendingRepairsTrend,
      icon: Wrench,
      tag: dashboardData.pendingRepairs > 0 ? '需关注' : '稳定',
      tagColor:
        dashboardData.pendingRepairs > 0
          ? 'bg-error-container text-on-error-container'
          : 'bg-secondary-container text-on-secondary-container',
      dotColor: dashboardData.pendingRepairs > 0 ? 'bg-error' : 'bg-secondary',
    },
    {
      title: '本月已收账单',
      value: paidAmountDisplay.value,
      unit: paidAmountDisplay.unit,
      trend:
        dashboardData.monthlyExpectedAmount > 0
          ? `预计总收 ¥${dashboardData.monthlyExpectedAmount.toFixed(2)}`
          : '本月暂未生成账单',
      icon: CreditCard,
      tag: `进度 ${dashboardData.collectionRate}%`,
      tagColor: 'bg-secondary-container text-on-secondary-container',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex-1 p-8 lg:p-12 max-w-7xl mx-auto w-full flex flex-col gap-8"
    >
      <div className="flex justify-between items-end mb-4">
        <div>
          <p className="text-on-surface-variant text-sm mb-1 tracking-wide">{nowText}</p>
          <h2 className="text-3xl font-headline font-light text-primary tracking-tight">运营概览</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary"></span>
          </span>
          <span className="text-xs text-on-surface-variant tracking-wider uppercase font-headline">
            {loading ? '加载中' : '系统正常'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="bg-surface-container-lowest rounded-2xl p-6 flex flex-col justify-between h-48 relative overflow-hidden group hover:bg-surface-container-low transition-colors duration-500 shadow-sm"
          >
            <div className="flex justify-between items-start z-10">
              <span className="text-sm font-medium text-on-surface-variant">{stat.title}</span>
              <div className={cn('px-2.5 py-1 rounded-full text-[10px] font-semibold tracking-wider flex items-center gap-1', stat.tagColor)}>
                {stat.dotColor && <span className={cn('w-1.5 h-1.5 rounded-full', stat.dotColor)} />}
                {stat.tag}
              </div>
            </div>
            <div className="z-10">
              <div className="flex items-baseline gap-2">
                <span className="text-6xl font-headline font-light text-primary">{loading ? '--' : stat.value}</span>
                <span className="text-sm text-on-surface-variant">{stat.unit}</span>
              </div>
              <p className="text-xs text-on-surface-variant mt-2 opacity-70">{loading ? '正在同步数据...' : stat.trend}</p>
            </div>
            <div className="absolute -right-4 -bottom-4 text-surface-variant opacity-20 group-hover:scale-110 transition-transform duration-700">
              <stat.icon size={120} />
            </div>
          </div>
        ))}

        <div className="bg-primary rounded-2xl p-6 flex flex-col justify-between h-48 relative overflow-hidden text-on-primary shadow-sm hover:shadow-lg transition-shadow">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-container/50 to-primary opacity-50 z-0" />
          <div className="relative z-10 flex justify-between items-start">
            <span className="text-sm font-medium text-on-primary/80">社区活跃度</span>
            <TrendingUp size={24} className="text-on-primary/50" />
          </div>
          <div className="relative z-10">
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-headline font-light">{loading ? '--' : dashboardData.communityActivity}</span>
              <span className="text-sm text-on-primary/80">%</span>
            </div>
            <p className="text-xs text-on-primary/60 mt-2">
              {loading ? '正在同步社区活跃数据...' : dashboardData.communityActivityLabel}
            </p>
          </div>
          <div className="absolute bottom-0 left-0 w-full h-16 flex items-end px-6 gap-1 pb-4 opacity-40 z-0">
            {dashboardData.activityBars.map((h, i) => (
              <div key={i} className="w-1/6 bg-on-primary rounded-t-sm" style={{ height: `${h * 4}px` }} />
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-primary">最新公告</h3>
          <button className="text-on-surface-variant hover:text-primary transition-colors">
            <MoreHorizontal size={20} />
          </button>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl p-2 flex flex-col shadow-sm">
          {dashboardData.notices.length === 0 ? (
            <div className="p-6 text-sm text-on-surface-variant">暂无公告数据</div>
          ) : (
            dashboardData.notices.map((notice) => (
              <div
                key={notice.id}
                className="p-4 rounded-xl hover:bg-surface-container-low transition-colors cursor-pointer group flex flex-col gap-2"
              >
                <div className="flex justify-between items-start">
                  <span
                    className={cn(
                      'text-[10px] px-2 py-0.5 rounded uppercase tracking-wider font-semibold',
                      notice.isPinned
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-surface-container-highest text-on-surface-variant',
                    )}
                  >
                    {notice.isPinned ? '置顶' : '公告'}
                  </span>
                  <span className="text-xs text-on-surface-variant font-headline">
                    {notice.publishDate ? new Date(notice.publishDate).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }) : '--'}
                  </span>
                </div>
                <h4 className="text-sm font-medium text-primary group-hover:text-secondary transition-colors underline-offset-4 group-hover:underline decoration-secondary/30">
                  {notice.title}
                </h4>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <h3 className="text-lg font-medium text-primary">近期动态</h3>
        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm">
          <div className="flex flex-col gap-1">
            {dashboardData.activities.length === 0 ? (
              <div className="px-4 py-3 text-sm text-on-surface-variant">暂无动态数据</div>
            ) : (
              dashboardData.activities.map((activity, i) => (
                <div
                  key={`${activity.title}-${i}`}
                  className="flex items-center gap-6 py-3 px-4 hover:bg-surface-container-low rounded-xl transition-colors group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant group-hover:bg-primary group-hover:text-on-primary transition-colors shrink-0 shadow-sm border border-white/50">
                    <activity.icon size={20} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-primary font-medium">{activity.title}</p>
                    <p className="text-xs text-on-surface-variant mt-0.5">{activity.desc}</p>
                  </div>
                  <span className="text-xs text-on-surface-variant font-headline">{activity.time}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
