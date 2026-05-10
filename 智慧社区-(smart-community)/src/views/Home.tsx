import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home as HomeIcon,
  Wrench,
  DoorOpen,
  Car,
  Headset,
  Loader2,
  Pin,
  X,
  ThumbsUp,
  ThumbsDown,
  Eye,
  BarChart3,
  Clock,
  CheckCircle2,
  MessageSquare,
  ClipboardList
} from 'lucide-react';
import { getAllNotices, viewNotice, getVoteStatus, voteNotice, Notice, VoteStatus } from '../api/notice';
import { getAllSurveys, getSurveyVoteStatus, voteSurvey, Survey, SurveyVoteStatus } from '../api/survey';

interface HomeViewProps {
  onNavigate: (tab: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate }) => {
  const quickActions = [
    { label: '快捷报修', icon: Wrench, color: 'bg-gray-100 text-gray-600' },
    { label: '访客通行', icon: DoorOpen, color: 'bg-gray-100 text-gray-600' },
    { label: '我的车位', icon: Car, color: 'bg-gray-100 text-gray-600' },
    { label: '联系管家', icon: Headset, color: 'bg-gray-100 text-gray-600' },
  ];

  const [notices, setNotices] = useState<Notice[]>([]);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loadingNotices, setLoadingNotices] = useState(true);
  const [loadingSurveys, setLoadingSurveys] = useState(true);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [voteStatus, setVoteStatus] = useState<VoteStatus | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [voting, setVoting] = useState(false);

  // 调查问卷弹窗
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [showSurveyModal, setShowSurveyModal] = useState(false);
  const [surveyVoteStatus, setSurveyVoteStatus] = useState<SurveyVoteStatus | null>(null);
  const [surveyVoting, setSurveyVoting] = useState(false);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('auth_user') || '{}');
    if (user.id) setUserId(user.id);
    if (user.fullName) setUserName(user.fullName);

    getAllNotices().then(setNotices).catch(console.error).finally(() => setLoadingNotices(false));
    getAllSurveys().then(setSurveys).catch(console.error).finally(() => setLoadingSurveys(false));
  }, []);

  const pinnedNotice = notices.find(n => n.isPinned);
  const normalNotices = notices.filter(n => !n.isPinned);

  // 问卷分类
  const urgentSurveys = surveys.filter(s => s.status === '进行中');
  const completedSurveys = surveys.filter(s => s.status === '已结束');
  const activeSurveys = surveys.filter(s => s.status === '进行中');

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } catch {
      return dateStr;
    }
  };

  const formatDateTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch {
      return dateStr;
    }
  };

  const getDaysLeft = (deadlineStr: string) => {
    try {
      const deadline = new Date(deadlineStr);
      const now = new Date();
      const diff = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return diff > 0 ? diff : 0;
    } catch {
      return 0;
    }
  };

  const openNoticeDetail = async (notice: Notice) => {
    setSelectedNotice(notice);
    setVoteStatus(null);
    setShowNoticeModal(true);

    if (userId) {
      try {
        const viewResult = await viewNotice(notice.id, userId);
        setNotices(notices.map(n => n.id === notice.id ? { ...n, views: viewResult.viewCount } : n));
      } catch (err) {
        console.error('浏览记录失败', err);
      }
    }

    if (userId) {
      try {
        const status = await getVoteStatus(notice.id, userId);
        setVoteStatus(status);
      } catch (err) {
        console.error('获取投票状态失败', err);
      }
    }
  };

  const openSurveyDetail = async (survey: Survey) => {
    setSelectedSurvey(survey);
    setShowSurveyModal(true);

    if (userId) {
      try {
        const status = await getSurveyVoteStatus(survey.id, userId);
        setSurveyVoteStatus(status);
      } catch (err) {
        console.error('获取投票状态失败', err);
      }
    }
  };

  const handleVote = async (voteType: 'LIKE' | 'DISLIKE') => {
    if (!selectedNotice || !userId || voting) return;
    setVoting(true);
    try {
      const result = await voteNotice(selectedNotice.id, userId, voteType);
      setVoteStatus(result);
      setNotices(notices.map(n => {
        if (n.id === selectedNotice.id) {
          return { ...n, likes: result.likes, dislikes: result.dislikes };
        }
        return n;
      }));
      setSelectedNotice(prev => prev ? { ...prev, likes: result.likes, dislikes: result.dislikes } : null);
    } catch (err) {
      console.error('投票失败', err);
    } finally {
      setVoting(false);
    }
  };

  const handleSurveyVote = async () => {
    if (!selectedSurvey || !userId || surveyVoting) return;
    setSurveyVoting(true);
    try {
      const result = await voteSurvey(selectedSurvey.id, userId, userName);
      setSurveyVoteStatus(result);
      setSurveys(surveys.map(s => {
        if (s.id === selectedSurvey.id) {
          return { ...s, participants: result.participants };
        }
        return s;
      }));
      setSelectedSurvey(prev => prev ? { ...prev, participants: result.participants } : null);
    } catch (err) {
      console.error('参与失败', err);
    } finally {
      setSurveyVoting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-8 pb-32"
    >
      {/* 房产卡片 */}
      <section className="relative overflow-hidden p-8 bg-brand-muted rounded-3xl">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2 text-gray-500">
            <HomeIcon className="w-4 h-4" />
            <span className="text-sm font-medium">当前居所</span>
          </div>
          <h2 className="font-headline text-4xl font-extrabold mb-1">A座 1204</h2>
          <p className="text-gray-500 text-sm mt-4">宁静之苑</p>
        </div>
        <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-black/5 rounded-full blur-3xl" />
      </section>

      {/* 缴费摘要 */}
      <section className="bg-white border border-gray-100 p-8 rounded-3xl shadow-sm">
        <div className="flex justify-between items-start mb-6">
          <div>
            <span className="inline-flex px-3 py-1 bg-red-50 text-red-500 text-xs font-semibold rounded-full mb-3">
              待缴费
            </span>
            <h3 className="font-headline text-lg font-bold">本月物业费</h3>
            <p className="text-gray-400 text-sm mt-1">请于15日前完成缴纳</p>
          </div>
        </div>
        <div className="flex items-end justify-between">
          <span className="font-headline text-3xl font-extrabold">¥ 385.00</span>
          <button className="px-6 py-3 bg-brand-primary text-white text-sm font-bold rounded-xl hover:bg-black/90 transition-colors">
            立即缴纳
          </button>
        </div>
      </section>

      {/* 快捷操作网格 */}
      <section className="grid grid-cols-2 gap-4">
        {quickActions.map((action, i) => (
          <button
            key={i}
            onClick={() => action.label === '快捷报修' && onNavigate('repair')}
            className="flex flex-col items-center justify-center gap-3 p-6 bg-white border border-gray-100 rounded-3xl shadow-sm hover:bg-brand-surface transition-colors group"
          >
            <div className={`w-12 h-12 flex items-center justify-center rounded-full ${action.color}`}>
              <action.icon className="w-6 h-6" />
            </div>
            <span className="text-sm font-semibold">{action.label}</span>
          </button>
        ))}
      </section>

      {/* 社区公告 */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-headline text-xl font-bold">社区公告</h3>
          <button className="text-sm text-gray-400 font-medium hover:text-brand-primary transition-colors">
            查看全部
          </button>
        </div>

        {/* 精选新闻 - 置顶公告 */}
        {loadingNotices ? (
          <div className="h-40 rounded-3xl bg-gray-100 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
          </div>
        ) : pinnedNotice ? (
          <button
            onClick={() => openNoticeDetail(pinnedNotice)}
            className="relative rounded-3xl mb-4 overflow-hidden bg-white border border-gray-200 group w-full text-left shadow-sm"
          >
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <HomeIcon size={80} />
            </div>
            <div className="relative p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-black text-white rounded-full text-[10px] font-bold">
                  <Pin size={10} fill="currentColor" /> 置顶公告
                </span>
              </div>
              <h4 className="text-gray-900 font-bold text-lg mb-2 leading-snug group-hover:text-gray-700 transition-colors">
                {pinnedNotice.title}
              </h4>
              <p className="text-gray-500 text-sm line-clamp-2 leading-relaxed">
                {pinnedNotice.content}
              </p>
              <div className="flex items-center justify-between mt-3 text-gray-400 text-xs">
                <span>{pinnedNotice.author}</span>
              </div>
              <div className="flex items-center justify-end gap-1 text-gray-400 text-xs mt-1">
                <ThumbsUp size={12} /> {pinnedNotice.likes || 0}
                <span className="mx-1">·</span>
                <Eye size={12} /> {pinnedNotice.views || 0}
                <span className="mx-2">•</span>
                <span>{formatDate(pinnedNotice.publishDate)}</span>
              </div>
            </div>
          </button>
        ) : null}

        <div className="flex flex-col gap-4">
          {loadingNotices ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : normalNotices.length === 0 && !pinnedNotice ? (
            <div className="text-center py-8 text-gray-400">
              <p className="text-sm">暂无公告</p>
            </div>
          ) : (
            normalNotices.map((news) => (
              <button
                key={news.id}
                onClick={() => openNoticeDetail(news)}
                className="flex flex-col gap-2 p-5 bg-white border border-gray-100 rounded-2xl shadow-sm text-left hover:bg-brand-surface transition-colors group"
              >
                <div className="flex justify-between items-start">
                  <h4 className="font-headline font-bold text-brand-primary group-hover:text-blue-600 transition-colors">
                    {news.title}
                  </h4>
                  <span className="text-xs text-gray-400 font-medium">{formatDate(news.publishDate)}</span>
                </div>
                <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed">
                  {news.content}
                </p>
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Eye size={12} /> {news.views || 0}</span>
                  <span className="flex items-center gap-1"><ThumbsUp size={12} /> {news.likes || 0}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      {/* 社区调查 - 新布局 */}
      <section className="pb-10">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-headline text-xl font-bold">共治问卷</h3>
          <span className="text-xs font-medium text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
            {activeSurveys.length} 项进行中
          </span>
        </div>

        {loadingSurveys ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
          </div>
        ) : surveys.length === 0 ? (
          <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-3xl">
            <p className="text-sm">暂无问卷</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 大框 - 重要问卷 */}
            {urgentSurveys.length > 0 && (
              <div className="mb-4">
                {urgentSurveys.slice(0, 1).map((survey) => {
                  const daysLeft = getDaysLeft(survey.deadline);
                  return (
                    <button
                      key={survey.id}
                      onClick={() => openSurveyDetail(survey)}
                      className="relative overflow-hidden p-6 bg-white border border-gray-200 rounded-3xl text-left group w-full shadow-sm"
                    >
                      <div className="relative">
                        <div className="flex items-center gap-2 mb-3">
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-black text-white text-xs font-bold rounded-full">
                            进行中
                          </span>
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-full">
                            <Clock size={10} /> {daysLeft} 天后截止
                          </span>
                        </div>
                        <h4 className="text-xl font-semibold text-gray-900 mb-2 leading-tight">{survey.title}</h4>
                        <p className="text-sm text-gray-600 mb-4">{survey.description}</p>
                        <div className="flex items-end justify-between">
                          <div className="flex items-center gap-4 text-xs text-gray-400">
                            <span className="flex items-center gap-1"><BarChart3 size={12} /> {survey.participants}人已参与</span>
                          </div>
                          <div className="px-5 py-2.5 bg-black text-white text-sm font-bold rounded-xl shadow-sm">
                            立即表态
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 两个小框 - 其他问卷 */}
            <div className="grid grid-cols-2 gap-4">
              {/* 左小框 - 进行中的问卷 */}
              <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                    <BarChart3 size={12} className="text-gray-500" />
                  </div>
                  <span className="text-sm font-bold text-gray-700">进行中的问卷</span>
                </div>
                {urgentSurveys.length > 1 ? (
                  <div className="space-y-3">
                    {urgentSurveys.slice(1, 3).map((survey) => {
                      const progress = survey.targetParticipants > 0
                        ? Math.round((survey.participants / survey.targetParticipants) * 100)
                        : 0;
                      return (
                        <button
                          key={survey.id}
                          onClick={() => openSurveyDetail(survey)}
                          className="w-full text-left p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                        >
                          <h5 className="text-sm font-semibold text-gray-800 mb-1 line-clamp-1">{survey.title}</h5>
                          <div className="flex items-center justify-between text-[10px] text-gray-400 mb-2">
                            <span>{survey.participants}人参与</span>
                            <span className="flex items-center gap-1"><Clock size={8} /> {getDaysLeft(survey.deadline)}天</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-1">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-4">暂无其他问卷</p>
                )}
              </div>

              {/* 右小框 - 历史记录 */}
              <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                    <Clock size={12} className="text-gray-500" />
                  </div>
                  <span className="text-sm font-bold text-gray-700">历史记录</span>
                </div>
                {completedSurveys.length > 0 ? (
                  <div className="space-y-3">
                    {completedSurveys.slice(0, 2).map((survey) => (
                      <button
                        key={survey.id}
                        className="w-full text-left p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <h5 className="text-sm font-semibold text-gray-800 line-clamp-1">{survey.title}</h5>
                          <CheckCircle2 size={12} className="text-green-500 flex-shrink-0" />
                        </div>
                        <p className="text-[10px] text-gray-400 flex items-center gap-1">
                          <span>{survey.participants}人已参与</span>
                          <span className="mx-1">•</span>
                          <span>已结束</span>
                        </p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-4">暂无历史记录</p>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 公告详情弹窗 */}
      <AnimatePresence>
        {showNoticeModal && selectedNotice && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={() => setShowNoticeModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-3xl shadow-2xl z-50 overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {selectedNotice.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-[10px] font-bold">
                      <Pin size={10} fill="currentColor" /> 置顶
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setShowNoticeModal(false)}
                  className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <X size={20} className="text-gray-400" />
                </button>
              </div>

              <div className="p-6">
                <h3 className="font-headline text-xl font-bold text-gray-900 mb-4">
                  {selectedNotice.title}
                </h3>
                <p className="text-gray-600 leading-relaxed mb-4 whitespace-pre-wrap">
                  {selectedNotice.content}
                </p>
                <div className="flex items-center justify-between text-sm text-gray-400 mb-4">
                  <span>{selectedNotice.author}</span>
                  <span className="flex items-center gap-1"><Eye size={14} /> {selectedNotice.views || 0} 人次</span>
                </div>

                {/* 点赞/差评按钮 */}
                <div className="flex items-center justify-center gap-6">
                  <button
                    onClick={() => handleVote('LIKE')}
                    disabled={voting}
                    className={`flex flex-col items-center gap-1 px-6 py-4 rounded-2xl transition-colors disabled:opacity-50 ${
                      voteStatus?.userVote === 'LIKE'
                        ? 'bg-green-50 border-2 border-green-500'
                        : 'bg-gray-50 hover:bg-green-50 border-2 border-transparent'
                    }`}
                  >
                    <ThumbsUp size={24} className={voteStatus?.userVote === 'LIKE' ? 'text-green-500' : 'text-gray-400'} />
                    <span className={`text-sm font-semibold ${voteStatus?.userVote === 'LIKE' ? 'text-green-500' : 'text-gray-500'}`}>
                      {selectedNotice.likes || 0}
                    </span>
                  </button>
                  <button
                    onClick={() => handleVote('DISLIKE')}
                    disabled={voting}
                    className={`flex flex-col items-center gap-1 px-6 py-4 rounded-2xl transition-colors disabled:opacity-50 ${
                      voteStatus?.userVote === 'DISLIKE'
                        ? 'bg-red-50 border-2 border-red-500'
                        : 'bg-gray-50 hover:bg-red-50 border-2 border-transparent'
                    }`}
                  >
                    <ThumbsDown size={24} className={voteStatus?.userVote === 'DISLIKE' ? 'text-red-500' : 'text-gray-400'} />
                    <span className={`text-sm font-semibold ${voteStatus?.userVote === 'DISLIKE' ? 'text-red-500' : 'text-gray-500'}`}>
                      {selectedNotice.dislikes || 0}
                    </span>
                  </button>
                </div>
              </div>

              <div className="p-4 border-t border-gray-100">
                <button
                  onClick={() => setShowNoticeModal(false)}
                  className="w-full py-3 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  关闭
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 调查详情弹窗 */}
      <AnimatePresence>
        {showSurveyModal && selectedSurvey && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={() => setShowSurveyModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-3xl shadow-2xl z-50 overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                    selectedSurvey.status === '进行中'
                      ? 'bg-green-100 text-green-600'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {selectedSurvey.status}
                  </span>
                </div>
                <button
                  onClick={() => setShowSurveyModal(false)}
                  className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <X size={20} className="text-gray-400" />
                </button>
              </div>

              <div className="p-6">
                <h3 className="font-headline text-xl font-bold text-gray-900 mb-4">
                  {selectedSurvey.title}
                </h3>
                <p className="text-gray-600 leading-relaxed mb-4 whitespace-pre-wrap">
                  {selectedSurvey.description}
                </p>

                <div className="flex items-center justify-between text-sm text-gray-400 mb-4">
                  <span>发起人：{selectedSurvey.author}</span>
                  <span>截止：{formatDate(selectedSurvey.deadline)}</span>
                </div>

                {/* 参与信息 */}
                <div className="bg-gray-50 rounded-2xl p-4 mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-500">参与进度</span>
                    <span className="text-sm font-semibold text-gray-700">
                      {selectedSurvey.participants} / {selectedSurvey.targetParticipants}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{
                        width: `${Math.min((selectedSurvey.participants / selectedSurvey.targetParticipants) * 100, 100)}%`
                      }}
                    />
                  </div>
                </div>

                {/* 投票按钮 */}
                {surveyVoteStatus?.hasVoted ? (
                  <div className="flex items-center justify-center gap-2 py-4 bg-green-50 text-green-600 rounded-2xl">
                    <CheckCircle2 size={20} />
                    <span className="font-semibold">您已参与过此问卷</span>
                  </div>
                ) : selectedSurvey.status === '进行中' ? (
                  <button
                    onClick={handleSurveyVote}
                    disabled={surveyVoting}
                    className="w-full py-4 bg-brand-primary text-white font-bold rounded-2xl hover:bg-black/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {surveyVoting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        提交中...
                      </>
                    ) : (
                      '确认参与'
                    )}
                  </button>
                ) : (
                  <div className="flex items-center justify-center py-4 bg-gray-100 text-gray-400 rounded-2xl">
                    <span className="font-semibold">已结束</span>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-gray-100">
                <button
                  onClick={() => setShowSurveyModal(false)}
                  className="w-full py-3 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  关闭
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
};