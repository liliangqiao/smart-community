import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Building,
  Check,
  ChevronRight,
  CreditCard,
  HelpCircle,
  Home,
  Loader2,
  LogOut,
  Phone,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { createOwner, getOwnerByUserId } from '../api/owner';
import { getMyBills } from '../api/bill';
import { getNotifications, markAsRead, Notification } from '../api/notification';

interface MeViewProps {
  onLogout: () => void;
}

interface OwnerInfo {
  id?: number;
  billId?: string;
  ownerName: string;
  ownerPhone: string;
  propertyAddress: string;
  propertyArea: number;
  unitPrice: number;
  status: string;
  billingPeriod: string;
}

const BUILDING_OPTIONS = ['A座', 'B座', 'C座', 'D座', 'E座', 'F座'];
const UNIT_OPTIONS = ['1单元', '2单元', '3单元', '4单元'];
const FLOOR_OPTIONS = Array.from({ length: 18 }, (_, index) => String(index + 1).padStart(2, '0'));
const ROOM_SUFFIX_OPTIONS = ['01', '02', '03', '04'];

const parsePropertyAddress = (address?: string) => {
  if (!address) {
    return { building: '', unit: '', roomNumber: '' };
  }

  const normalized = address.replace(/\s+/g, ' ').trim();
  const parts = normalized.split(' ').filter(Boolean);

  if (parts.length >= 3) {
    return {
      building: parts[0],
      unit: parts[1],
      roomNumber: parts[2],
    };
  }

  return {
    building: parts[0] || '',
    unit: parts.find((part) => part.includes('单元')) || '',
    roomNumber: parts[parts.length - 1] || '',
  };
};

export const MeView: React.FC<MeViewProps> = ({ onLogout }) => {
  const [userInfo, setUserInfo] = useState<{ id: number; username: string; fullName: string; phone: string } | null>(null);
  const [ownerInfo, setOwnerInfo] = useState<OwnerInfo | null>(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingOwner, setLoadingOwner] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [editForm, setEditForm] = useState({
    building: '',
    unit: '',
    roomNumber: '',
    area: 0,
    rate: 0,
  });

  const roomNumberOptions = useMemo(() => {
    if (!editForm.unit) {
      return [];
    }

    return FLOOR_OPTIONS.flatMap((floor) =>
      ROOM_SUFFIX_OPTIONS.map((suffix) => `${floor}${suffix}`),
    );
  }, [editForm.unit]);

  useEffect(() => {
    const userStr = localStorage.getItem('auth_user');
    if (!userStr) {
      return;
    }

    const user = JSON.parse(userStr);
    setUserInfo(user);
    fetchOwnerInfo(user.id);
  }, []);

  const syncEditForm = (address?: string, area?: number, rate?: number) => {
    const parsed = parsePropertyAddress(address);
    setEditForm({
      building: parsed.building,
      unit: parsed.unit,
      roomNumber: parsed.roomNumber,
      area: area || 0,
      rate: rate || 0,
    });
  };

  const fetchNotifications = async () => {
    if (!userInfo?.phone) {
      return;
    }

    setLoadingNotifications(true);
    try {
      const data = await getNotifications(userInfo.phone);
      setNotifications(data);
      setUnreadCount(data.filter((item) => !item.isRead).length);
    } catch (err) {
      console.error('获取通知失败', err);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleMarkAsRead = async (id: number) => {
    try {
      await markAsRead(id);
      setNotifications((current) =>
        current.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (err) {
      console.error('标记已读失败', err);
    }
  };

  const fetchOwnerInfo = async (userId: number) => {
    setLoadingOwner(true);
    try {
      const [owner, bills] = await Promise.all([
        getOwnerByUserId(userId).catch(() => null),
        getMyBills().catch(() => []),
      ]);

      if (owner) {
        setOwnerInfo(owner);
        syncEditForm(owner.propertyAddress, owner.propertyArea, owner.unitPrice);
        return;
      }

      if (bills.length > 0) {
        const firstBill = bills[0];
        setOwnerInfo({
          ownerName: firstBill.ownerName,
          ownerPhone: firstBill.ownerPhone,
          propertyAddress: firstBill.propertyAddress,
          propertyArea: firstBill.propertyArea,
          unitPrice: firstBill.unitPrice,
          status: firstBill.status,
          billingPeriod: firstBill.billingPeriod,
        });
        syncEditForm(firstBill.propertyAddress, firstBill.propertyArea, firstBill.unitPrice);
        return;
      }

      setOwnerInfo(null);
      syncEditForm('', 0, 0);
    } catch (err) {
      console.error('获取业主信息失败', err);
    } finally {
      setLoadingOwner(false);
    }
  };

  const handleSaveOwnerInfo = async () => {
    if (!userInfo) {
      return;
    }

    if (!editForm.building || !editForm.unit || !editForm.roomNumber) {
      alert('请选择完整的房产信息（楼栋、单元、房号）');
      return;
    }

    setSaving(true);
    try {
      await createOwner(userInfo.id, {
        building: editForm.building,
        unit: editForm.unit,
        roomNumber: editForm.roomNumber,
        area: editForm.area,
        rate: editForm.rate,
      });
      await fetchOwnerInfo(userInfo.id);
      setShowInfoModal(false);
    } catch (err) {
      console.error('保存业主信息失败', err);
      alert('保存失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  };

  const menuItems = [
    { label: '我的房产', icon: Building, onClick: () => setShowInfoModal(true) },
    {
      label: `缴费通知${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
      icon: Bell,
      onClick: () => {
        setShowNotificationsModal(true);
        fetchNotifications();
      },
    },
    { label: '支付设置', icon: CreditCard },
    { label: '安全中心', icon: ShieldCheck },
    { label: '帮助与反馈', icon: HelpCircle },
    { label: '系统设置', icon: Settings },
  ];

  const isOwnerInfoComplete = Boolean(ownerInfo?.propertyAddress);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.05 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col gap-8 pb-32"
    >
      <section
        className="flex flex-col items-center gap-4 rounded-[2rem] border border-gray-100 bg-white py-8 shadow-sm cursor-pointer"
        onClick={() => setShowInfoModal(true)}
      >
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-brand-muted p-1 shadow-md">
          <img
            src="https://picsum.photos/seed/user/200/200"
            alt="Avatar"
            className="h-full w-full rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="text-center">
          <h2 className="text-2xl font-headline font-bold">{userInfo?.fullName || '用户'}</h2>
          <p className="mt-1 text-sm text-gray-400">
            {userInfo?.phone ? userInfo.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : ''}
          </p>
        </div>
        {!isOwnerInfoComplete && (
          <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-medium text-orange-600">
            请完善房产信息
          </span>
        )}
      </section>

      <section className="flex flex-col overflow-hidden rounded-[2rem] border border-gray-100 bg-white shadow-sm divide-y divide-gray-50">
        {menuItems.map((item) => (
          <button
            key={item.label}
            onClick={item.onClick || (() => {})}
            className="flex items-center justify-between p-6 text-left transition-colors hover:bg-brand-surface"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-muted text-brand-primary">
                <item.icon className="h-5 w-5" />
              </div>
              <span className="font-semibold">{item.label}</span>
            </div>
            <ChevronRight className="h-5 w-5 text-gray-300" />
          </button>
        ))}
      </section>

      <button
        onClick={onLogout}
        className="flex items-center justify-center gap-2 rounded-[2rem] border border-red-50 bg-white p-6 font-bold text-red-500 shadow-sm transition-colors hover:bg-red-50"
      >
        <LogOut className="h-5 w-5" />
        退出登录
      </button>

      {showInfoModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowInfoModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 p-6">
              <h3 className="text-lg font-headline font-bold">我的房产</h3>
              <button
                onClick={() => setShowInfoModal(false)}
                className="rounded-full p-2 transition-colors hover:bg-gray-100"
              >
                <X size={20} className="text-gray-400" />
              </button>
            </div>

            {loadingOwner ? (
              <div className="flex items-center justify-center p-6">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : isOwnerInfoComplete ? (
              <div className="space-y-4 p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-muted">
                    <img
                      src="https://picsum.photos/seed/user/200/200"
                      alt="Avatar"
                      className="h-full w-full rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold">{ownerInfo?.ownerName || userInfo?.fullName}</h4>
                    <p className="text-sm text-gray-400">{ownerInfo?.status || '正常'}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                    <Phone size={18} className="text-gray-400" />
                    <span className="text-sm">{userInfo?.phone || '未绑定手机号'}</span>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                    <Home size={18} className="text-gray-400" />
                    <span className="text-sm">{ownerInfo?.propertyAddress || '未登记房产'}</span>
                  </div>
                  {ownerInfo && (
                    <>
                      <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                        <span className="text-sm text-gray-500">房屋面积</span>
                        <span className="text-sm font-medium">{ownerInfo.propertyArea} m²</span>
                      </div>
                      <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                        <span className="text-sm text-gray-500">物业费标准</span>
                        <span className="text-sm font-medium">{ownerInfo.unitPrice} 元/m²/月</span>
                      </div>
                    </>
                  )}
                </div>

                <button
                  onClick={() => setShowInfoModal(false)}
                  className="mt-4 w-full rounded-xl bg-[#11171e] py-3 font-bold text-white"
                >
                  关闭
                </button>
              </div>
            ) : (
              <div className="space-y-4 p-6">
                <p className="mb-4 text-sm text-gray-500">
                  请选择您的楼栋、单元和房号，保存后只会关联当前登录账号本人账单。
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">楼栋</label>
                    <select
                      value={editForm.building}
                      onChange={(e) =>
                        setEditForm((current) => ({
                          ...current,
                          building: e.target.value,
                        }))
                      }
                      className="h-12 w-full rounded-xl border border-gray-100 bg-gray-50 px-4 focus:border-[#11171e] focus:outline-none"
                    >
                      <option value="">请选择楼栋</option>
                      {BUILDING_OPTIONS.map((building) => (
                        <option key={building} value={building}>
                          {building}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-gray-500">单元</label>
                    <select
                      value={editForm.unit}
                      onChange={(e) =>
                        setEditForm((current) => ({
                          ...current,
                          unit: e.target.value,
                          roomNumber: '',
                        }))
                      }
                      className="h-12 w-full rounded-xl border border-gray-100 bg-gray-50 px-4 focus:border-[#11171e] focus:outline-none"
                    >
                      <option value="">请选择单元</option>
                      {UNIT_OPTIONS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-gray-500">房号</label>
                    <select
                      value={editForm.roomNumber}
                      onChange={(e) =>
                        setEditForm((current) => ({
                          ...current,
                          roomNumber: e.target.value,
                        }))
                      }
                      disabled={!editForm.unit}
                      className="h-12 w-full rounded-xl border border-gray-100 bg-gray-50 px-4 focus:border-[#11171e] focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100"
                    >
                      <option value="">{editForm.unit ? '请选择房号' : '请先选择单元'}</option>
                      {roomNumberOptions.map((roomNumber) => (
                        <option key={roomNumber} value={roomNumber}>
                          {roomNumber}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="mt-2 text-xs text-gray-400">房屋面积和物业费标准由管理员配置，用户端仅做房产绑定。</p>
                </div>

                <button
                  onClick={handleSaveOwnerInfo}
                  disabled={saving}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#11171e] py-3 font-bold text-white disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : '保存房产信息'}
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}

      {showNotificationsModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowNotificationsModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 p-6">
              <h3 className="text-lg font-headline font-bold">缴费通知</h3>
              <button
                onClick={() => setShowNotificationsModal(false)}
                className="rounded-full p-2 transition-colors hover:bg-gray-100"
              >
                <X size={20} className="text-gray-400" />
              </button>
            </div>

            {loadingNotifications ? (
              <div className="flex items-center justify-center p-6">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-400">
                <Bell className="mx-auto mb-2 h-12 w-12 opacity-50" />
                <p>暂无缴费通知</p>
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`border-b border-gray-50 p-4 ${notification.isRead ? 'bg-white' : 'bg-blue-50'}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-1">
                        <p className="text-sm font-medium">{notification.title}</p>
                        <p className="mt-1 text-xs text-gray-500">{notification.content}</p>
                        <p className="mt-2 text-xs text-gray-400">
                          {new Date(notification.createdAt).toLocaleString('zh-CN')}
                        </p>
                      </div>
                      {!notification.isRead && (
                        <button
                          onClick={() => handleMarkAsRead(notification.id)}
                          className="rounded-full p-1 text-blue-500 hover:bg-blue-100"
                          title="标记已读"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-gray-100 p-4">
              <button
                onClick={() => setShowNotificationsModal(false)}
                className="w-full rounded-xl bg-gray-100 py-2 font-medium text-gray-600 transition-colors hover:bg-gray-200"
              >
                关闭
              </button>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
};
