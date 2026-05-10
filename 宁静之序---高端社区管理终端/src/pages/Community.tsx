import { ScrollText, Megaphone, Pin, ArrowRight, Eye, BarChart, Clock, X, ThumbsUp, ThumbsDown, User, Trash2, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';
import { apiService, Survey, SurveyDetail } from '@/src/services/api';
import { Notice } from '@/src/types';
import { useState, useEffect } from 'react';
import { buildNoticeViewPayload, getStoredUserInfo, unwrapNoticeViewResponse } from '../utils/session';

export default function Community() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showSurveyModal, setShowSurveyModal] = useState(false);
  const [showSurveyDetailModal, setShowSurveyDetailModal] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [surveyDetail, setSurveyDetail] = useState<SurveyDetail | null>(null);
  const [loadingSurveyDetail, setLoadingSurveyDetail] = useState(false);
  const [surveyPage, setSurveyPage] = useState(0);
  const [surveyTotalPages, setSurveyTotalPages] = useState(0);
  const [editNoticeForm, setEditNoticeForm] = useState({ title: '', content: '', isPinned: false });
  const [publishForm, setPublishForm] = useState({ title: '', content: '', isPinned: false });
  const [publishing, setPublishing] = useState(false);
  const [savingNotice, setSavingNotice] = useState(false);
  const [deletingNotice, setDeletingNotice] = useState(false);
  const [surveyForm, setSurveyForm] = useState({ title: '', description: '', targetParticipants: 100, deadline: '' });
  const [creatingSurvey, setCreatingSurvey] = useState(false);
  const [noticePage, setNoticePage] = useState(0);
  const [noticeTotalPages, setNoticeTotalPages] = useState(0);
  const [endedSurveys, setEndedSurveys] = useState<Survey[]>([]);
  const [showEndedSurveys, setShowEndedSurveys] = useState(false);
  const [deletingSurvey, setDeletingSurvey] = useState(false);
  const [editingSurveyDeadline, setEditingSurveyDeadline] = useState<Survey | null>(null);
  const [newDeadline, setNewDeadline] = useState('');
  const [endedSurveyPage, setEndedSurveyPage] = useState(0);
  const [endedSurveyTotalPages, setEndedSurveyTotalPages] = useState(0);
  const [loadingEndedSurveys, setLoadingEndedSurveys] = useState(false);

  useEffect(() => {
    loadNotices(0);
    loadSurveys(0);
  }, []);

  const loadNotices = (page: number) => {
    apiService.notices.getAll(page, 3).then((res) => {
      setNotices(res.content);
      setNoticeTotalPages(res.totalPages);
      setNoticePage(page);
    }).catch(console.error);
  };

  const loadSurveys = (page: number) => {
    apiService.surveys.getAll(page, 2, '进行中').then((res) => {
      setSurveys(res.content);
      setSurveyTotalPages(res.totalPages);
      setSurveyPage(page);
    }).catch(console.error);
  };

  const handlePublish = async () => {
    if (!publishForm.title.trim() || !publishForm.content.trim()) {
      alert('请填写标题和内容');
      return;
    }
    setPublishing(true);
    try {
      const user = getStoredUserInfo();
      await apiService.notices.create({
        title: publishForm.title,
        content: publishForm.content,
        author: user.fullName || '物业管理员',
        isPinned: publishForm.isPinned,
      });
      const updated = await apiService.notices.getAll(0, 4);
      setNotices(updated.content);
      setShowPublishModal(false);
      setPublishForm({ title: '', content: '', isPinned: false });
    } catch (err) {
      console.error('发布失败', err);
      alert('发布失败，请稍后重试');
    } finally {
      setPublishing(false);
    }
  };

  const handleCreateSurvey = async () => {
    if (!surveyForm.title.trim() || !surveyForm.description.trim()) {
      alert('请填写标题和描述');
      return;
    }
    setCreatingSurvey(true);
    try {
      const user = getStoredUserInfo();
      await apiService.surveys.create({
        title: surveyForm.title,
        description: surveyForm.description,
        author: user.fullName || '物业管理员',
        targetParticipants: surveyForm.targetParticipants,
        deadline: surveyForm.deadline || undefined,
      });
      const updated = await apiService.surveys.getAll(0, 3, '进行中');
      setSurveys(updated.content);
      setShowSurveyModal(false);
      setSurveyForm({ title: '', description: '', targetParticipants: 100, deadline: '' });
    } catch (err) {
      console.error('创建调查失败', err);
      alert('创建失败，请稍后重试');
    } finally {
      setCreatingSurvey(false);
    }
  };

  const openSurveyDetail = async (survey: Survey) => {
    setSelectedSurvey(survey);
    setShowSurveyDetailModal(true);
    setLoadingSurveyDetail(true);
    try {
      const detail = await apiService.surveys.getResponses(survey.id);
      setSurveyDetail(detail);
    } catch (err) {
      console.error('获取调查详情失败', err);
    } finally {
      setLoadingSurveyDetail(false);
    }
  };

  const openNoticeDetail = async (notice: Notice) => {
    setSelectedNotice(notice);
    setEditNoticeForm({ title: notice.title, content: notice.content, isPinned: notice.isPinned });
    setShowNoticeModal(true);
    // 增加浏览次数
    try {
      const payload = buildNoticeViewPayload(getStoredUserInfo());
      if (!payload) return;
      const updated = unwrapNoticeViewResponse(await apiService.notices.view(notice.id, payload));
      setSelectedNotice(updated);
      setNotices(notices.map(n => n.id === updated.id ? updated : n));
    } catch (err) {
      console.error('更新浏览数失败', err);
    }
  };

  const handleUpdateNotice = async () => {
    if (!selectedNotice) return;
    if (!editNoticeForm.title.trim() || !editNoticeForm.content.trim()) {
      alert('请填写标题和内容');
      return;
    }
    setSavingNotice(true);
    try {
      await apiService.notices.update(selectedNotice.id, {
        title: editNoticeForm.title,
        content: editNoticeForm.content,
        author: selectedNotice.author,
        isPinned: editNoticeForm.isPinned,
      });
      const updated = await apiService.notices.getAll(0, 4);
      setNotices(updated.content);
      setShowNoticeModal(false);
    } catch (err) {
      console.error('更新失败', err);
      alert('更新失败，请稍后重试');
    } finally {
      setSavingNotice(false);
    }
  };

  const handleDeleteNotice = async () => {
    if (!selectedNotice) return;
    if (!confirm('确定要删除该公告吗？')) return;
    setDeletingNotice(true);
    try {
      await apiService.notices.delete(selectedNotice.id);
      const updated = await apiService.notices.getAll(0, 4);
      setNotices(updated.content);
      setShowNoticeModal(false);
    } catch (err) {
      console.error('删除失败', err);
      alert('删除失败，请稍后重试');
    } finally {
      setDeletingNotice(false);
    }
  };

  const handleDeleteSurvey = async (survey: Survey) => {
    if (!confirm(`确定要删除调查"${survey.title}"吗？`)) return;
    setDeletingSurvey(true);
    try {
      await apiService.surveys.delete(survey.id);
      const updated = await apiService.surveys.getAll(0, 3, '进行中');
      setSurveys(updated.content);
      if (showEndedSurveys) {
        const ended = await apiService.surveys.getAll(0, 10, '已结束');
        setEndedSurveys(ended.content);
      }
    } catch (err) {
      console.error('删除失败', err);
      alert('删除失败，请稍后重试');
    } finally {
      setDeletingSurvey(false);
    }
  };

  const handleUpdateSurveyDeadline = async () => {
    if (!editingSurveyDeadline || !newDeadline) return;
    try {
      await apiService.surveys.update(editingSurveyDeadline.id, { deadline: newDeadline });
      const updated = await apiService.surveys.getAll(0, 3, '进行中');
      setSurveys(updated.content);
      if (showEndedSurveys) {
        const ended = await apiService.surveys.getAll(0, 10, '已结束');
        setEndedSurveys(ended.content);
      }
      setEditingSurveyDeadline(null);
      setNewDeadline('');
    } catch (err) {
      console.error('更新截止日期失败', err);
      alert('更新失败，请稍后重试');
    }
  };

  const toggleShowEndedSurveys = async () => {
    if (!showEndedSurveys) {
      setLoadingEndedSurveys(true);
      try {
        const ended = await apiService.surveys.getAll(0, 10, '已结束');
        setEndedSurveys(ended.content);
        setEndedSurveyTotalPages(ended.totalPages);
        setEndedSurveyPage(0);
      } catch (err) {
        console.error('加载已结束调查失败', err);
      } finally {
        setLoadingEndedSurveys(false);
      }
    }
    setShowEndedSurveys(!showEndedSurveys);
  };

  const loadEndedSurveys = async (page: number) => {
    setLoadingEndedSurveys(true);
    try {
      const ended = await apiService.surveys.getAll(page, 10, '已结束');
      setEndedSurveys(ended.content);
      setEndedSurveyTotalPages(ended.totalPages);
      setEndedSurveyPage(page);
    } catch (err) {
      console.error('加载已结束调查失败', err);
    } finally {
      setLoadingEndedSurveys(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 p-10 lg:p-14 max-w-7xl mx-auto w-full"
    >
      {/* 页面头部 */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
        <div>
          <h2 className="text-4xl font-headline font-extrabold text-primary tracking-tight mb-2">社区治理中枢</h2>
          <p className="text-on-surface-variant text-base max-w-2xl leading-relaxed">
            管理并发布社区内的重要通告与民意调查，构建透明、互动的数字居住环境。
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <button
            onClick={() => setShowSurveyModal(true)}
            className="bg-surface-container-high text-on-surface hover:bg-surface-container-highest px-6 py-3 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 border border-surface-container active:scale-95 duration-150"
          >
            <ScrollText size={20} /> 发起调查
          </button>
          <button
            onClick={() => setShowPublishModal(true)}
            className="bg-primary text-on-primary hover:bg-primary-container px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-md flex items-center gap-2 active:scale-95 duration-150"
          >
            <Megaphone size={20} /> 发布新公告
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* 公告列 */}
        <div className="xl:col-span-2 space-y-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-headline font-bold text-on-surface">已发布公告</h3>
            <a href="#" className="text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 group">
              查看全部 <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </a>
          </div>

          <div className="space-y-4">
            {/* 置顶公告 - 精选 */}
            {notices.filter(n => n.isPinned).map((notice) => (
              <div
                key={notice.id}
                onClick={() => openNoticeDetail(notice)}
                className="bg-surface-container-lowest rounded-2xl p-6 relative overflow-hidden group border border-surface-container transition-all hover:shadow-lg hover:-translate-y-1 cursor-pointer border-l-4 border-l-secondary-container"
              >
                <div className="flex justify-between items-start">
                  <span className="px-3 py-1 bg-secondary-container/50 text-on-secondary-container text-[10px] font-bold rounded-full flex items-center gap-1">
                    <Pin size={12} fill="currentColor" /> 置顶
                  </span>
                  <div className="flex items-center gap-2 text-on-surface-variant text-sm font-medium">
                    <Clock size={14} />
                    {notice.publishDate}
                  </div>
                </div>

                <h4 className="font-headline font-bold text-on-surface text-2xl mb-3 group-hover:text-primary transition-colors">
                  {notice.title}
                </h4>

                {notice.content && (
                  <p className="text-on-surface-variant leading-relaxed mb-4 text-sm">
                    {notice.content}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center text-sm text-on-surface-variant/70 gap-4">
                    <div className="flex items-center gap-1.5">
                      <ThumbsUp size={14} /> {notice.likes || 0}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ThumbsDown size={14} /> {notice.dislikes || 0}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Eye size={14} /> {notice.views || 0}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* 普通公告 */}
            {notices.filter(n => !n.isPinned).map((notice) => (
              <div
                key={notice.id}
                onClick={() => openNoticeDetail(notice)}
                className="bg-surface-container-lowest rounded-2xl p-6 relative overflow-hidden group border border-surface-container transition-all hover:shadow-lg hover:-translate-y-1 cursor-pointer"
              >
                <div className="flex justify-between items-start mb-3">
                  <div />
                  <div className="flex items-center gap-2 text-on-surface-variant text-sm font-medium">
                    <Clock size={14} />
                    {notice.publishDate}
                  </div>
                </div>

                <h4 className="font-headline font-bold text-on-surface text-lg mb-2 group-hover:text-primary transition-colors">
                  {notice.title}
                </h4>

                {notice.content && (
                  <p className="text-on-surface-variant line-clamp-2 leading-relaxed text-sm">
                    {notice.content}
                  </p>
                )}

                <div className="flex items-center gap-4 mt-3 text-sm text-on-surface-variant/70">
                  <div className="flex items-center gap-1.5">
                    <ThumbsUp size={14} /> {notice.likes || 0}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ThumbsDown size={14} /> {notice.dislikes || 0}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Eye size={14} /> {notice.views || 0}
                  </div>
                </div>
              </div>
            ))}

            {noticeTotalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-6">
                <button
                  onClick={() => loadNotices(noticePage - 1)}
                  disabled={noticePage === 0}
                  className="px-4 py-2 rounded-xl bg-surface-container text-on-surface text-sm disabled:opacity-40"
                >
                  上一页
                </button>
                <span className="text-sm text-on-surface-variant">{noticePage + 1} / {noticeTotalPages}</span>
                <button
                  onClick={() => loadNotices(noticePage + 1)}
                  disabled={noticePage >= noticeTotalPages - 1}
                  className="px-4 py-2 rounded-xl bg-surface-container text-on-surface text-sm disabled:opacity-40"
                >
                  下一页
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 调查列 */}
        <div className="space-y-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-headline font-bold text-on-surface">进行中的调查</h3>
          </div>

          <div className="bg-surface-container-low rounded-[2rem] p-6 shadow-inset border border-surface-container">
            <div className="space-y-4">
              {surveys.map((survey) => {
                const statusColor = survey.status === '进行中' ? 'bg-primary' : 'bg-error';
                const progress = survey.targetParticipants > 0 ? (survey.participants / survey.targetParticipants) * 100 : 0;
                return (
                  <div
                  key={survey.id}
                  onClick={() => openSurveyDetail(survey)}
                  className="bg-surface-container-lowest rounded-2xl p-6 border border-surface-container group hover:shadow-md transition-all cursor-pointer"
                >
                    <div className="flex justify-between items-start mb-4">
                      <div className={cn("w-2 h-2 rounded-full mt-1.5", statusColor)} />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingSurveyDeadline(survey);
                            setNewDeadline(survey.deadline || '');
                          }}
                          className="p-1.5 rounded-lg hover:bg-surface-container-high transition-colors"
                          title="修改截止日期"
                        >
                          <Clock size={14} className="text-on-surface-variant" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSurvey(survey);
                          }}
                          className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                          title="删除调查"
                        >
                          <Trash2 size={14} className="text-red-400" />
                        </button>
                      </div>
                    </div>
                    <h4 className="text-base font-headline font-bold text-on-surface mb-2 pl-4 group-hover:text-primary transition-colors">
                      {survey.title}
                    </h4>
                    <p className="text-xs text-on-surface-variant pl-4 mb-6 leading-relaxed">
                      {survey.description}
                    </p>

                    <div className="pl-4 space-y-3">
                      <div className="flex justify-between text-[11px] text-on-surface-variant">
                        <span className="flex items-center gap-1"><BarChart size={14} /> 参与人数: {survey.participants}/{survey.targetParticipants}</span>
                        <span className="font-bold text-on-surface-variant">截止: {survey.deadline ? (new Date(survey.deadline) < new Date(new Date().toDateString()) ? '已截止' : new Date(survey.deadline).toLocaleDateString('zh-CN')) : '无截止'}</span>
                      </div>
                      <div className="w-full bg-surface-container-high rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-primary h-full rounded-full transition-all duration-1000"
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {surveyTotalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-6">
                <button
                  onClick={() => loadSurveys(surveyPage - 1)}
                  disabled={surveyPage === 0}
                  className="px-4 py-2 rounded-xl bg-surface-container text-on-surface text-sm disabled:opacity-40"
                >
                  上一页
                </button>
                <span className="text-sm text-on-surface-variant">{surveyPage + 1} / {surveyTotalPages}</span>
                <button
                  onClick={() => loadSurveys(surveyPage + 1)}
                  disabled={surveyPage >= surveyTotalPages - 1}
                  className="px-4 py-2 rounded-xl bg-surface-container text-on-surface text-sm disabled:opacity-40"
                >
                  下一页
                </button>
              </div>
            )}

            <button
              onClick={toggleShowEndedSurveys}
              className={cn(
                "w-full mt-6 py-4 rounded-2xl border-2 text-sm font-medium transition-colors",
                showEndedSurveys
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-dashed border-surface-container-highest text-on-surface-variant hover:bg-surface-container-high"
              )}
            >
              {showEndedSurveys ? "收起已结束调查" : "查看已结束调查"}
            </button>

            {showEndedSurveys && (
              <div className="mt-4 pt-4 border-t border-surface-container">
                <h4 className="text-sm font-semibold text-on-surface mb-3 flex items-center gap-2">
                  <CheckCircle size={16} className="text-green-500" /> 已结束的调查
                </h4>
                {loadingEndedSurveys ? (
                  <div className="flex items-center justify-center py-4">
                    <span className="animate-spin">⟳</span>
                  </div>
                ) : endedSurveys.length > 0 ? (
                  <>
                    <div className="space-y-3">
                      {endedSurveys.map((survey) => (
                        <div
                          key={survey.id}
                          onClick={() => openSurveyDetail(survey)}
                          className="bg-surface-container-lowest rounded-xl p-4 border border-surface-container cursor-pointer hover:bg-surface-container transition-colors"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h5 className="text-sm font-semibold text-on-surface">{survey.title}</h5>
                              <p className="text-xs text-on-surface-variant mt-1">
                                {survey.participants}/{survey.targetParticipants} 人参与 · {survey.deadline ? (new Date(survey.deadline) < new Date(new Date().toDateString()) ? '已截止' : '截止 ' + new Date(survey.deadline).toLocaleDateString('zh-CN')) : '无截止'}
                              </p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSurvey(survey);
                              }}
                              className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                              title="删除"
                            >
                              <Trash2 size={14} className="text-red-400" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {endedSurveyTotalPages > 1 && (
                      <div className="flex items-center justify-center gap-4 mt-4">
                        <button
                          onClick={() => loadEndedSurveys(endedSurveyPage - 1)}
                          disabled={endedSurveyPage === 0}
                          className="px-3 py-1.5 rounded-xl bg-surface-container text-on-surface text-xs disabled:opacity-40"
                        >
                          上一页
                        </button>
                        <span className="text-xs text-on-surface-variant">{endedSurveyPage + 1} / {endedSurveyTotalPages}</span>
                        <button
                          onClick={() => loadEndedSurveys(endedSurveyPage + 1)}
                          disabled={endedSurveyPage >= endedSurveyTotalPages - 1}
                          className="px-3 py-1.5 rounded-xl bg-surface-container text-on-surface text-xs disabled:opacity-40"
                        >
                          下一页
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-on-surface-variant text-center py-4">暂无已结束的调查</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 发布公告弹窗 */}
      {showPublishModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setShowPublishModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <Megaphone size={20} /> 发布公告
              </h3>
              <button
                onClick={() => setShowPublishModal(false)}
                className="p-2 rounded-full hover:bg-surface-container transition-colors"
              >
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold text-on-surface mb-2 block">公告标题</label>
                <input
                  type="text"
                  placeholder="请输入公告标题"
                  value={publishForm.title}
                  onChange={(e) => setPublishForm({ ...publishForm, title: e.target.value })}
                  className="w-full h-12 px-4 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-on-surface mb-2 block">公告内容</label>
                <textarea
                  placeholder="请输入公告内容"
                  rows={5}
                  value={publishForm.content}
                  onChange={(e) => setPublishForm({ ...publishForm, content: e.target.value })}
                  className="w-full px-4 py-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface resize-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setPublishForm({ ...publishForm, isPinned: !publishForm.isPinned })}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-sm font-semibold transition-all",
                    publishForm.isPinned
                      ? "border-secondary-container bg-secondary-container/50 text-on-secondary-container"
                      : "border-surface-container-high text-on-surface-variant hover:border-surface-container-highest"
                  )}
                >
                  <Pin size={16} /> 置顶公告
                </button>
              </div>
            </div>

            <div className="p-6 border-t border-surface-container flex gap-3">
              <button
                onClick={() => setShowPublishModal(false)}
                className="flex-1 py-3 rounded-xl border-2 border-surface-container-high text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
              >
                取消
              </button>
              <button
                onClick={handlePublish}
                disabled={publishing}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-container transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {publishing ? (
                  <span className="animate-spin">⟳</span>
                ) : (
                  <>
                    <Megaphone size={16} /> 发布公告
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}

      {/* 创建调查弹窗 */}
      {showSurveyModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setShowSurveyModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <ScrollText size={20} /> 发起调查
              </h3>
              <button
                onClick={() => setShowSurveyModal(false)}
                className="p-2 rounded-full hover:bg-surface-container transition-colors"
              >
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold text-on-surface mb-2 block">调查标题</label>
                <input
                  type="text"
                  placeholder="请输入调查标题"
                  value={surveyForm.title}
                  onChange={(e) => setSurveyForm({ ...surveyForm, title: e.target.value })}
                  className="w-full h-12 px-4 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-on-surface mb-2 block">调查描述</label>
                <textarea
                  placeholder="请输入调查描述"
                  rows={4}
                  value={surveyForm.description}
                  onChange={(e) => setSurveyForm({ ...surveyForm, description: e.target.value })}
                  className="w-full px-4 py-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-on-surface mb-2 block">目标参与人数</label>
                  <input
                    type="number"
                    placeholder="如：500"
                    value={surveyForm.targetParticipants}
                    onChange={(e) => setSurveyForm({ ...surveyForm, targetParticipants: parseInt(e.target.value) || 0 })}
                    className="w-full h-12 px-4 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-on-surface mb-2 block">截止日期</label>
                  <input
                    type="date"
                    value={surveyForm.deadline}
                    onChange={(e) => setSurveyForm({ ...surveyForm, deadline: e.target.value })}
                    className="w-full h-12 px-4 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface"
                  />
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-surface-container flex gap-3">
              <button
                onClick={() => setShowSurveyModal(false)}
                className="flex-1 py-3 rounded-xl border-2 border-surface-container-high text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCreateSurvey}
                disabled={creatingSurvey}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-container transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creatingSurvey ? (
                  <span className="animate-spin">⟳</span>
                ) : (
                  <>
                    <ScrollText size={16} /> 创建调查
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}

      {/* 公告详情/编辑弹窗 */}
      {showNoticeModal && selectedNotice && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setShowNoticeModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <Megaphone size={20} /> 公告详情
              </h3>
              <button
                onClick={() => setShowNoticeModal(false)}
                className="p-2 rounded-full hover:bg-surface-container transition-colors"
              >
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold text-on-surface mb-2 block">公告标题</label>
                <input
                  type="text"
                  value={editNoticeForm.title}
                  onChange={(e) => setEditNoticeForm({ ...editNoticeForm, title: e.target.value })}
                  className="w-full h-12 px-4 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-on-surface mb-2 block">公告内容</label>
                <textarea
                  rows={6}
                  value={editNoticeForm.content}
                  onChange={(e) => setEditNoticeForm({ ...editNoticeForm, content: e.target.value })}
                  className="w-full px-4 py-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface resize-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setEditNoticeForm({ ...editNoticeForm, isPinned: !editNoticeForm.isPinned })}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-sm font-semibold transition-all",
                    editNoticeForm.isPinned
                      ? "border-secondary-container bg-secondary-container/50 text-on-secondary-container"
                      : "border-surface-container-high text-on-surface-variant hover:border-surface-container-highest"
                  )}
                >
                  <Pin size={16} /> 置顶公告
                </button>
              </div>

              <div className="flex items-center gap-2 text-sm text-on-surface-variant pt-2">
                <Clock size={14} />
                <span>发布于 {selectedNotice.publishDate}</span>
                <span className="mx-2">·</span>
                <span>作者：{selectedNotice.author}</span>
              </div>

              <div className="flex items-center gap-4 pt-2">
                <div className="flex items-center gap-1.5 text-on-surface-variant">
                  <ThumbsUp size={16} /> 点赞 {selectedNotice.likes || 0}
                </div>
                <div className="flex items-center gap-1.5 text-on-surface-variant">
                  <ThumbsDown size={16} /> 差评 {selectedNotice.dislikes || 0}
                </div>
                <div className="flex items-center gap-1.5 text-on-surface-variant">
                  <Eye size={16} /> 浏览 {selectedNotice.views || 0}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-surface-container flex gap-3">
              <button
                onClick={handleDeleteNotice}
                disabled={deletingNotice}
                className="px-6 py-3 rounded-xl border-2 border-red-200 text-red-500 font-semibold hover:bg-red-50 transition-colors disabled:opacity-50"
              >
                {deletingNotice ? '删除中...' : '删除'}
              </button>
              <button
                onClick={() => setShowNoticeModal(false)}
                className="flex-1 py-3 rounded-xl border-2 border-surface-container-high text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleUpdateNotice}
                disabled={savingNotice}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-container transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingNotice ? (
                  <span className="animate-spin">⟳</span>
                ) : (
                  <>保存修改</>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}

      {/* 调查详情弹窗 */}
      {showSurveyDetailModal && selectedSurvey && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setShowSurveyDetailModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden max-h-[80vh] flex flex-col"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <BarChart size={20} /> 调查详情
              </h3>
              <button
                onClick={() => setShowSurveyDetailModal(false)}
                className="p-2 rounded-full hover:bg-surface-container transition-colors"
              >
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {/* 调查信息 */}
              <div className="mb-6">
                <h4 className="text-xl font-headline font-bold text-on-surface mb-2">
                  {selectedSurvey.title}
                </h4>
                <p className="text-sm text-on-surface-variant mb-3">
                  {selectedSurvey.description}
                </p>
                <div className="flex items-center gap-4 text-xs text-on-surface-variant">
                  <span>发起人：{selectedSurvey.author}</span>
                  <span>·</span>
                  <span>截止：{selectedSurvey.deadline ? (new Date(selectedSurvey.deadline) < new Date(new Date().toDateString()) ? '已截止' : new Date(selectedSurvey.deadline).toLocaleDateString('zh-CN')) : '无截止'}</span>
                </div>
              </div>

              {/* 参与统计 */}
              <div className="bg-surface-container rounded-2xl p-4 mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-on-surface">参与进度</span>
                  <span className="text-sm font-bold text-primary">
                    {surveyDetail?.participants || 0} / {selectedSurvey.targetParticipants}
                  </span>
                </div>
                <div className="w-full bg-surface-container-high rounded-full h-2">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{
                      width: `${Math.min(((surveyDetail?.participants || 0) / selectedSurvey.targetParticipants) * 100, 100)}%`
                    }}
                  />
                </div>
              </div>

              {/* 参与用户列表 */}
              <div>
                <h5 className="text-sm font-semibold text-on-surface mb-3 flex items-center gap-2">
                  <User size={16} /> 参与用户列表
                </h5>
                {loadingSurveyDetail ? (
                  <div className="flex items-center justify-center py-8">
                    <span className="animate-spin">⟳</span>
                  </div>
                ) : surveyDetail?.responses && surveyDetail.responses.length > 0 ? (
                  <div className="space-y-3">
                    {surveyDetail.responses.map((response) => (
                      <div key={response.id} className="bg-surface-container rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-semibold text-on-surface">{response.userName}</span>
                          <span className="text-xs text-on-surface-variant">
                            {response.respondedAt ? new Date(response.respondedAt).toLocaleString('zh-CN') : ''}
                          </span>
                        </div>
                        {response.content && (
                          <p className="text-sm text-on-surface-variant">{response.content}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-on-surface-variant text-sm">
                    暂无参与用户
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-surface-container">
              <button
                onClick={() => setShowSurveyDetailModal(false)}
                className="w-full py-3 bg-surface-container text-on-surface font-semibold rounded-xl hover:bg-surface-container-high transition-colors"
              >
                关闭
              </button>
            </div>
          </motion.div>
        </>
      )}

      {/* 编辑调查截止日期弹窗 */}
      {editingSurveyDeadline && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setEditingSurveyDeadline(null)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <Clock size={20} /> 修改截止日期
              </h3>
              <button
                onClick={() => setEditingSurveyDeadline(null)}
                className="p-2 rounded-full hover:bg-surface-container transition-colors"
              >
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm text-on-surface-variant mb-4">
                为调查 <strong className="text-on-surface">{editingSurveyDeadline.title}</strong> 设置新的截止日期
              </p>
              <input
                type="date"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                className="w-full h-12 px-4 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-on-surface"
              />
            </div>

            <div className="p-6 border-t border-surface-container flex gap-3">
              <button
                onClick={() => setEditingSurveyDeadline(null)}
                className="flex-1 py-3 rounded-xl border-2 border-surface-container-high text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleUpdateSurveyDeadline}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-container transition-colors"
              >
                保存
              </button>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}
