import React from 'react';
import { HelpCircle, Globe, User, Lock, EyeOff, Check, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';
import { apiService } from '../services/api';
import { normalizeTechnicianSessionUser } from '../utils/session';

export default function Login() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = React.useState<'account' | 'quick' | 'technician'>('account');
  const [isRegister, setIsRegister] = React.useState(false);
  const [formData, setFormData] = React.useState({ username: '', password: '', fullName: '', phone: '' });
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await apiService.auth.register({
          username: formData.username,
          password: formData.password,
          fullName: formData.fullName,
          role: 'ADMIN'
        });
        setError('');
        setIsRegister(false);
        setFormData({ ...formData, password: '' });
      } else if (activeTab === 'technician') {
        // 师傅登录
        const res = await apiService.technician.login(formData.phone, formData.password);
        localStorage.setItem('auth_token', res.token);
        localStorage.setItem('user_info', JSON.stringify(normalizeTechnicianSessionUser(res.technician)));
        navigate('/technician');
      } else {
        const res = await apiService.auth.login({
          username: formData.username,
          password: formData.password
        });
        localStorage.setItem('auth_token', res.token);
        localStorage.setItem('user_info', JSON.stringify(res.user));
        localStorage.setItem('auth_user', JSON.stringify(res.user));
        // 根据角色跳转
        if (res.user.role === 'TECHNICIAN') {
          navigate('/technician');
        } else {
          navigate('/');
        }
      }
    } catch (err: any) {
      setError(err.message || '操作失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface overflow-hidden selection:bg-primary-container selection:text-on-primary-container relative">
      {/* 抽象背景元素 */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <img
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCSiae6kPAVEswMWdxFS_DKooG34tzu93RFat7AN_GQWjC2GJeRcD2g9WYfAoV0tOv0rbQQwv5A5YLbEQ13aMHInvECL9WJw0_O0lrBkpMtxf-ibZIN8CaTyhK-_yVrnNnYBhB_sHx1ulhzCRHjzTfop_yAWkamf3D4jXHIp5J7oxy3WTDi_g38tFqooF7JMTsFsLpYMj0t3WjB2l0qvi4rrf8yaZryumQU0Uv7Bar2L3aCl2xWj-PlgScMe9lBFz247Svk_sVkcA"
          alt="Background"
          className="w-full h-full object-cover mix-blend-multiply"
          referrerPolicy="no-referrer"
        />
      </div>

      {/* 页头 */}
      <header className="absolute top-0 w-full z-50 px-8 py-6 max-w-[1440px] mx-auto left-0 right-0 flex justify-between items-center">
        <div className="text-xl font-bold tracking-tighter text-primary font-headline">
          宁静之序智慧物业
        </div>
        <div className="flex items-center gap-6">
          <button className="text-on-surface-variant hover:text-primary transition-colors">
            <HelpCircle size={22} className="opacity-50 hover:opacity-100" />
          </button>
          <button className="text-on-surface-variant hover:text-primary transition-colors">
            <Globe size={22} className="opacity-50 hover:opacity-100" />
          </button>
        </div>
      </header>

      {/* 主要内容 */}
      <main className="flex-1 flex items-center justify-center pt-32 pb-24 px-6 md:px-12 w-full relative z-10">
        <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-16 lg:gap-24 items-center">
          {/* 左侧品牌区域 */}
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="hidden md:flex flex-col justify-center space-y-8 pr-12"
          >
            <h1 className="text-5xl lg:text-7xl font-headline font-extrabold text-primary leading-tight tracking-tighter">
              {isRegister ? '加入智慧\n管理团队\n共创未来。' : '开启智慧\n社区管理\n新篇章。'}
            </h1>
            <p className="text-xl text-on-surface-variant leading-relaxed max-w-md font-light">
              {isRegister 
                ? '在这里，每一份专业都能被看见。完成注册，开始您的智慧管理之旅。'
                : '于无声处见繁华。重新定义物业管理体验，以极简致敬专业，以秩序构建宁静。'}
            </p>
          </motion.div>

          {/* 右侧表单区域 */}
          <motion.div 
            key={isRegister ? 'register' : 'login'}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md mx-auto md:ml-auto"
          >
            <div className="bg-surface-container-lowest/80 backdrop-blur-3xl p-10 md:p-12 rounded-[2rem] shadow-[0_24px_48px_-12px_rgba(17,23,30,0.08)] border border-surface-container/50">
              <div className="mb-10 text-center md:text-left">
                <h2 className="text-3xl font-headline font-bold text-primary mb-2">
                  {isRegister ? '立即注册' : '欢迎回来'}
                </h2>
                <p className="text-sm text-on-surface-variant">
                  {isRegister ? '请填写信息以创建您的职员账号' : '请登录以继续管理宁静之序社区'}
                </p>
              </div>

              {/* 标签页（仅登录时显示） */}
              {!isRegister && (
                <div className="flex space-x-6 mb-8 border-b border-surface-container pb-4 relative">
                  <button 
                    onClick={() => setActiveTab('account')}
                    className={cn(
                      "text-sm tracking-wide transition-all duration-300 pb-4 relative",
                      activeTab === 'account' ? "text-primary font-bold" : "text-on-surface-variant font-medium hover:text-primary"
                    )}
                  >
                    账号登录
                    {activeTab === 'account' && (
                      <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab('quick')}
                    className={cn(
                      "text-sm tracking-wide transition-all duration-300 pb-4 relative",
                      activeTab === 'quick' ? "text-primary font-bold" : "text-on-surface-variant font-medium hover:text-primary"
                    )}
                  >
                    快捷登录
                    {activeTab === 'quick' && (
                      <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab('technician')}
                    className={cn(
                      "text-sm tracking-wide transition-all duration-300 pb-4 relative",
                      activeTab === 'technician' ? "text-primary font-bold" : "text-on-surface-variant font-medium hover:text-primary"
                    )}
                  >
                    师傅登录
                    {activeTab === 'technician' && (
                      <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                    )}
                  </button>
                </div>
              )}

              {/* 表单 */}
              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="flex items-center gap-3 p-4 bg-error/10 text-error rounded-xl text-sm">
                    <AlertCircle size={18} />
                    {error}
                  </div>
                )}
                <div className="space-y-6">
                  {isRegister && (
                    <div className="group">
                      <label className="block text-[10px] font-bold text-on-surface-variant mb-2 uppercase tracking-widest">
                        全名
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="请输入您的真实姓名"
                          value={formData.fullName}
                          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                          className="w-full bg-surface-container-low border-none rounded-xl px-4 py-4 text-on-surface placeholder:text-on-surface-variant/40 focus:ring-2 focus:ring-primary/5 transition-all"
                          required
                        />
                      </div>
                    </div>
                  )}

                  {activeTab === 'technician' ? (
                    <div className="group">
                      <label className="block text-[10px] font-bold text-on-surface-variant mb-2 uppercase tracking-widest transition-colors group-focus-within:text-primary">
                        手机号
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="请输入您的手机号"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full bg-surface-container-low border-none rounded-xl px-4 py-4 text-on-surface placeholder:text-on-surface-variant/40 focus:ring-2 focus:ring-primary/5 transition-all"
                          required
                        />
                        <User size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant/40" />
                      </div>
                    </div>
                  ) : (
                    <div className="group">
                      <label className="block text-[10px] font-bold text-on-surface-variant mb-2 uppercase tracking-widest transition-colors group-focus-within:text-primary">
                        账号 / 手机号
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="请输入您的账号"
                          value={formData.username}
                          onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                          className="w-full bg-surface-container-low border-none rounded-xl px-4 py-4 text-on-surface placeholder:text-on-surface-variant/40 focus:ring-2 focus:ring-primary/5 transition-all"
                          required
                        />
                        <User size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant/40" />
                      </div>
                    </div>
                  )}

                  {/* 密码 */}
                  <div className="group">
                    <label className="block text-[10px] font-bold text-on-surface-variant mb-2 uppercase tracking-widest transition-colors group-focus-within:text-primary">
                      密码
                    </label>
                    <div className="relative">
                      <input
                        type="password"
                        placeholder={activeTab === 'technician' ? '默认密码: 123456' : '请输入密码'}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full bg-surface-container-low border-none rounded-xl px-4 py-4 text-on-surface placeholder:text-on-surface-variant/40 focus:ring-2 focus:ring-primary/5 transition-all"
                        required
                      />
                      <EyeOff size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant/40 cursor-pointer hover:text-primary" />
                    </div>
                  </div>
                </div>

                {!isRegister && (
                  <div className="flex items-center justify-between pt-2">
                    <label className="flex items-center space-x-2 cursor-pointer group">
                      <div className="relative flex items-center justify-center">
                        <input type="checkbox" className="peer appearance-none w-4 h-4 rounded border-none bg-surface-container-high checked:bg-primary transition-all cursor-pointer" />
                        <Check size={12} className="absolute text-white scale-0 peer-checked:scale-100 transition-transform pointer-events-none" />
                      </div>
                      <span className="text-sm text-on-surface-variant group-hover:text-primary transition-colors">记住我</span>
                    </label>
                    <a href="#" className="text-sm text-on-surface-variant hover:text-primary font-medium transition-colors">忘记密码？</a>
                  </div>
                )}

                <div className="flex flex-col gap-4 mt-8">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary hover:bg-primary-container text-on-primary font-headline font-bold text-base py-4 rounded-xl shadow-[0_20px_40px_-15px_rgba(17,23,30,0.2)] transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    {loading ? '处理中...' : (isRegister ? '完 成 注 册' : '登 录')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRegister(!isRegister)}
                    className="w-full bg-surface-container text-primary font-headline font-bold text-base py-4 rounded-xl transition-all hover:bg-surface-container-high active:scale-[0.98] border border-surface-container-highest/20"
                  >
                    {isRegister ? '返回登录' : '立即注册'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      </main>

      {/* 页脚 */}
      <footer className="fixed bottom-0 w-full px-12 py-8 flex flex-col md:flex-row justify-between items-center z-40 bg-transparent text-[10px] tracking-widest uppercase opacity-40 font-medium">
        <div className="mb-4 md:mb-0">
          © 2024 THE SERENE ORDER. ALL RIGHTS RESERVED.
        </div>
        <div className="flex gap-8">
          <a href="#" className="hover:opacity-100 transition-opacity">隐私政策</a>
          <a href="#" className="hover:opacity-100 transition-opacity">服务条款</a>
          <a href="#" className="hover:opacity-100 transition-opacity">联系我们</a>
        </div>
      </footer>
    </div>
  );
}
