import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2,
  ChevronDown,
  ArrowRight,
  Lock,
  ShieldCheck,
  UserPlus,
  Loader2
} from 'lucide-react';
import { login, register } from '../api/auth';

interface LoginProps {
  onLogin: () => void;
}

type AuthMode = 'login' | 'register';

export const LoginView: React.FC<LoginProps> = ({ onLogin }) => {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 表单字段
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setFullName('');
    setPhone('');
    setError('');
  };

  const handleModeSwitch = (mode: AuthMode) => {
    resetForm();
    setAuthMode(mode);
  };

  const handleSubmit = async () => {
    setError('');

    if (!username.trim()) {
      setError('请输入用户名');
      return;
    }
    if (!password) {
      setError('请输入密码');
      return;
    }

    if (authMode === 'register') {
      if (!fullName.trim()) {
        setError('请输入姓名');
        return;
      }
      if (!phone.trim()) {
        setError('请输入手机号');
        return;
      }
      if (password !== confirmPassword) {
        setError('两次密码输入不一致');
        return;
      }
      if (password.length < 6) {
        setError('密码长度至少6位');
        return;
      }
      if (!agreed) {
        setError('请同意服务协议和隐私政策');
        return;
      }

      setLoading(true);
      try {
        await register({ username, password, fullName, phone });
        setAuthMode('login');
        setConfirmPassword('');
        setFullName('');
        setPhone('');
        setError('注册成功，请登录');
      } catch (err: any) {
        setError(err.response?.data?.message || '注册失败，请稍后重试');
      } finally {
        setLoading(false);
      }
    } else {
      if (!agreed) {
        setError('请同意服务协议和隐私政策');
        return;
      }

      setLoading(true);
      try {
        const res = await login({ username, password });
        localStorage.setItem('auth_token', res.token);
        localStorage.setItem('auth_user', JSON.stringify(res.user));
        onLogin();
      } catch (err: any) {
        setError(err.response?.data?.message || '登录失败，请检查用户名和密码');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-[#191c1e] font-sans flex flex-col items-center justify-between p-8 relative overflow-hidden">
      {/* 装饰性环境背景元素 */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-gray-200/40 blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] rounded-full bg-gray-300/30 blur-3xl -z-10 pointer-events-none" />

      {/* 头部区域 */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm mt-12 space-y-6"
      >
        <div className="w-14 h-14 bg-[#11171e] rounded-2xl flex items-center justify-center shadow-xl shadow-black/10">
          <Building2 className="text-white w-7 h-7" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#11171e] font-headline">宁静之序</h1>
          <p className="text-sm font-medium text-gray-500 mt-2 tracking-wide">
            {authMode === 'login' ? '欢迎来到智慧社区' : '加入我们的智慧生活'}
          </p>
        </div>
      </motion.div>

      {/* 表单区域 */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm flex-grow flex flex-col justify-center space-y-8"
      >
        <div className="flex items-center space-x-8 border-b border-gray-200 pb-px relative">
          <div className="text-base font-bold pb-3 text-[#11171e] relative">
            {authMode === 'login' ? '账号登录' : '账号注册'}
            <motion.span layoutId="activeTab" className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-[#11171e] rounded-full" />
          </div>
        </div>

        <div className="space-y-5">
          {/* 错误消息 */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* 用户名输入 */}
          <div className="group">
            <div className="flex items-center bg-white rounded-xl h-14 px-4 border border-gray-100 shadow-sm focus-within:ring-4 focus-within:ring-black/[0.03] focus-within:border-[#11171e] transition-all">
              <input
                type="text"
                placeholder="请输入用户名"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="flex-grow bg-transparent border-none p-0 focus:ring-0 text-base placeholder-gray-300"
                disabled={loading}
              />
            </div>
          </div>

          {/* 密码输入 */}
          <div className="flex items-center bg-white rounded-xl h-14 px-4 border border-gray-100 shadow-sm focus-within:ring-4 focus-within:ring-black/[0.03] focus-within:border-[#11171e] transition-all">
            <input
              type="password"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="flex-grow bg-transparent border-none p-0 focus:ring-0 text-base placeholder-gray-300"
              disabled={loading}
            />
            <Lock className="w-4 h-4 text-gray-300" />
          </div>

          {/* 注册特定字段 */}
          <AnimatePresence>
            {authMode === 'register' && (
              <motion.div
                key="register-fields"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-5"
              >
                {/* 姓名输入 */}
                <div className="flex items-center bg-white rounded-xl h-14 px-4 border border-gray-100 shadow-sm focus-within:ring-4 focus-within:ring-black/[0.03] focus-within:border-[#11171e] transition-all">
                  <input
                    type="text"
                    placeholder="请输入姓名"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="flex-grow bg-transparent border-none p-0 focus:ring-0 text-base placeholder-gray-300"
                    disabled={loading}
                  />
                </div>

                {/* 手机号输入 */}
                <div className="flex items-center bg-white rounded-xl h-14 px-4 border border-gray-100 shadow-sm focus-within:ring-4 focus-within:ring-black/[0.03] focus-within:border-[#11171e] transition-all">
                  <div className="flex items-center gap-1 pr-3 border-r border-gray-100 mr-3">
                    <span className="text-sm font-bold text-[#11171e]">+86</span>
                    <ChevronDown className="w-3 h-3 text-gray-400" />
                  </div>
                  <input
                    type="tel"
                    placeholder="请输入手机号码"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="flex-grow bg-transparent border-none p-0 focus:ring-0 text-base placeholder-gray-300"
                    disabled={loading}
                  />
                </div>

                {/* 确认密码输入 */}
                <div className="flex items-center bg-white rounded-xl h-14 px-4 border border-gray-100 shadow-sm focus-within:ring-4 focus-within:ring-black/[0.03] focus-within:border-[#11171e] transition-all">
                  <input
                    type="password"
                    placeholder="确认密码"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="flex-grow bg-transparent border-none p-0 focus:ring-0 text-base placeholder-gray-300"
                    disabled={loading}
                  />
                  <ShieldCheck className="w-4 h-4 text-gray-300" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 提交按钮 */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full h-14 bg-[#11171e] text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-black/10 active:scale-[0.98] transition-all hover:bg-black/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <span>{authMode === 'login' ? '进入社区' : '立即注册'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="flex items-center justify-between mt-4">
            <label className="flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-[#11171e] focus:ring-[#11171e]"
                disabled={loading}
              />
              <span className="text-[11px] text-gray-500 font-medium">
                我已阅读并同意 <span className="text-[#11171e] font-bold">服务协议</span> 与 <span className="text-[#11171e] font-bold">隐私政策</span>
              </span>
            </label>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            onClick={() => handleModeSwitch(authMode === 'login' ? 'register' : 'login')}
            className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-[#11171e] transition-colors disabled:opacity-50"
            disabled={loading}
          >
            {authMode === 'login' ? (
              <>
                <UserPlus className="w-4 h-4" />
                <span>没有账号？去注册</span>
              </>
            ) : (
              <span>返回登录</span>
            )}
          </button>
        </div>
      </motion.div>

      {/* 页脚区域 */}
      <div className="w-full max-w-sm space-y-8 mb-4">
        <div className="flex items-center gap-4">
          <div className="h-px flex-grow bg-gray-200" />
          <span className="text-[10px] uppercase font-bold tracking-[2px] text-gray-400">其他登录方式</span>
          <div className="h-px flex-grow bg-gray-200" />
        </div>
        <div className="flex justify-center gap-6">
          <button className="w-14 h-14 rounded-full bg-white border border-gray-100 flex items-center justify-center shadow-sm hover:shadow-md transition-all active:scale-95" disabled>
            <span className="text-lg">微</span>
          </button>
          <button className="w-14 h-14 rounded-full bg-white border border-gray-100 flex items-center justify-center shadow-sm hover:shadow-md transition-all active:scale-95" disabled>
            <span className="text-lg">苹</span>
          </button>
        </div>
      </div>
    </div>
  );
};