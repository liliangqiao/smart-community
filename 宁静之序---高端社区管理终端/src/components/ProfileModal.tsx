import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, Shield, MapPin, Phone, Mail, LogOut } from 'lucide-react';
import { getStoredUserInfo } from '../utils/session';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export default function ProfileModal({ isOpen, onClose, onLogout }: ProfileModalProps) {
  const userInfo = React.useMemo(() => getStoredUserInfo(), [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* 背景遮罩 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-primary/20 backdrop-blur-md z-[100]"
          />

          {/* 弹窗 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-[0_32px_64px_-16px_rgba(17,23,30,0.2)] z-[101] overflow-hidden border border-surface-container/50"
          >
            <div className="relative h-32 bg-gradient-to-r from-primary to-primary-container">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="px-8 pb-10">
              <div className="relative -mt-12 mb-6">
                <img
                  src={userInfo?.avatarUrl || `https://picsum.photos/seed/${userInfo?.username || 'admin'}/150/150`}
                  alt="Profile"
                  className="w-24 h-24 rounded-3xl object-cover border-4 border-surface-container-lowest shadow-lg"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute bottom-1 left-20 w-4 h-4 bg-secondary rounded-full border-2 border-surface-container-lowest" />
              </div>

              <div className="mb-8">
                <h3 className="text-2xl font-headline font-bold text-primary mb-1">
                  {userInfo?.fullName || userInfo?.username || '管理员'}
                </h3>
                <p className="text-on-surface-variant flex items-center gap-2 text-sm">
                  <Shield size={14} className="text-secondary" />
                  {userInfo?.role === 'ADMIN' ? '系统管理员' : userInfo?.role || '物业经理'}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-surface-container-low border border-surface-container/50">
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-secondary shadow-sm">
                    <User size={18} />
                  </div>
                  <div>
                    <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">用户名</p>
                    <p className="text-sm font-medium text-primary">{userInfo?.username || '-'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-surface-container-low border border-surface-container/50">
                    <div className="flex items-center gap-2 mb-1">
                      <Phone size={14} className="text-on-surface-variant" />
                      <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">联系电话</p>
                    </div>
                    <p className="text-sm font-medium text-primary">{userInfo?.phone || '-'}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-surface-container-low border border-surface-container/50">
                    <div className="flex items-center gap-2 mb-1">
                      <Mail size={14} className="text-on-surface-variant" />
                      <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">用户ID</p>
                    </div>
                    <p className="text-sm font-medium text-primary">#{userInfo?.id || '-'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 rounded-2xl bg-surface-container-low border border-surface-container/50">
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-secondary shadow-sm">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">所属区域</p>
                    <p className="text-sm font-medium text-primary">宁静之序社区 A-C 区</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-8">
                <button className="flex-1 py-4 bg-primary text-on-primary rounded-xl font-bold font-headline text-sm hover:bg-primary-container transition-all active:scale-[0.98] shadow-lg shadow-primary/10">
                  编辑个人信息
                </button>
                <button
                  onClick={onLogout}
                  className="py-4 px-6 bg-error/10 text-error rounded-xl font-bold font-headline text-sm hover:bg-error/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <LogOut size={18} />
                  退出
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
