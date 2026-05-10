import { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, X, Save, Loader2, Home, Phone, MapPin, FileText } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';

interface Owner {
  id?: number;
  fullName?: string;     // 后端字段
  name?: string;         // 兼容前端
  username?: string;
  phone: string;
  building?: string;
  unit?: string;
  roomNumber?: string;
  area?: number;
  rate?: number;
  status?: '正常' | '欠费' | '逾期' | '未激活' | '已迁出';
  checkInDate?: string;
  createdAt?: string;
  role?: string;
}

export default function Owners() {
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [saving, setSaving] = useState(false);
  const [newOwner, setNewOwner] = useState({
    name: '',
    phone: '',
    building: '',
    unit: '',
    roomNumber: '',
    area: 0,
    rate: 0,
    status: '正常' as Owner['status'],
  });

  useEffect(() => {
    fetchOwners();
  }, []);

  const fetchOwners = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/owners', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const result = await response.json();
      if (result.success) {
        setOwners(result.data || []);
      }
    } catch (error) {
      console.error('获取业主列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOwner = async () => {
    if (!newOwner.name || !newOwner.phone) {
      alert('请填写姓名和电话');
      return;
    }
    setSaving(true);
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/owners', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: newOwner.name,
          phone: newOwner.phone,
          building: newOwner.building,
          unit: newOwner.unit,
          roomNumber: newOwner.roomNumber,
          area: newOwner.area,
          rate: newOwner.rate,
          status: newOwner.status,
          role: 'USER',
        }),
      });
      const result = await response.json();
      if (result.success) {
        setShowCreateModal(false);
        setNewOwner({ name: '', phone: '', building: '', unit: '', roomNumber: '', area: 0, rate: 0, status: '正常' });
        fetchOwners();
      } else {
        alert(result.message || '创建失败');
      }
    } catch (error) {
      console.error('创建失败:', error);
      alert('创建失败');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateOwner = async () => {
    if (!editingOwner) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/owners/${editingOwner.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: editingOwner.fullName || editingOwner.name,
          phone: editingOwner.phone,
          building: editingOwner.building,
          unit: editingOwner.unit,
          roomNumber: editingOwner.roomNumber,
          area: editingOwner.area,
          rate: editingOwner.rate,
          status: editingOwner.status,
        }),
      });
      const result = await response.json();
      if (result.success) {
        setEditingOwner(null);
        fetchOwners();
      } else {
        alert(result.message || '更新失败');
      }
    } catch (error) {
      console.error('更新失败:', error);
      alert('更新失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOwner = async (id?: number) => {
    if (!id || !confirm('确定要删除该业主吗？')) return;
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/owners/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const result = await response.json();
      if (result.success) {
        fetchOwners();
      } else {
        alert(result.message || '删除失败');
      }
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleGenerateBill = async (owner: Owner) => {
    try {
      const token = localStorage.getItem('auth_token');

      // 1. 先更新业主状态为欠费
      await fetch(`/api/owners/${owner.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status: '欠费' }),
      });

      // 2. 再生成账单
      const response = await fetch(`/api/bills/owner/${owner.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const result = await response.json();
      if (result.success) {
        alert('状态已改为欠费，账单生成成功！');
        fetchOwners(); // 刷新列表
      } else {
        alert(result.message || '生成失败');
      }
    } catch (error) {
      console.error('生成账单失败:', error);
      alert('生成失败');
    }
  };

  // 批量生成账单（只处理正常状态的业主）
  const handleBatchGenerateBills = async () => {
    const normalOwners = owners.filter(o => o.status === '正常');
    if (normalOwners.length === 0) {
      alert('没有正常状态的业主可以生成账单');
      return;
    }
    if (!confirm(`确定要为 ${normalOwners.length} 位正常状态的业主生成账单吗？`)) {
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('auth_token');
      let successCount = 0;
      let failCount = 0;

      for (const owner of normalOwners) {
        // 1. 更新状态为欠费
        await fetch(`/api/owners/${owner.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ status: '欠费' }),
        });

        // 2. 生成账单
        const response = await fetch(`/api/bills/owner/${owner.id}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        });
        const result = await response.json();
        if (result.success) {
          successCount++;
        } else {
          failCount++;
        }
      }

      alert(`完成！成功生成 ${successCount} 条账单${failCount > 0 ? `，失败 ${failCount} 条` : ''}`);
      fetchOwners();
    } catch (error) {
      console.error('批量生成账单失败:', error);
      alert('批量生成失败');
    } finally {
      setLoading(false);
    }
  };

  const filteredOwners = owners.filter(owner => {
    const name = owner.fullName || owner.name || '';
    const building = owner.building || '';
    const roomNumber = owner.roomNumber || '';
    return (
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (owner.phone || '').includes(searchQuery) ||
      building.toLowerCase().includes(searchQuery.toLowerCase()) ||
      roomNumber.includes(searchQuery)
    );
  });

  const getStatusColor = (status: Owner['status']) => {
    switch (status) {
      case '正常': return 'bg-green-100 text-green-700';
      case '欠费': return 'bg-orange-100 text-orange-700';
      case '逾期': return 'bg-red-100 text-red-700';
      case '未激活': return 'bg-gray-100 text-gray-600';
      case '已迁出': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-8 lg:p-12 max-w-7xl mx-auto w-full flex-1"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div className="flex items-center gap-6">
          <div>
            <h2 className="text-3xl font-headline font-bold text-on-surface mb-2">业主管理</h2>
            <p className="text-sm text-on-surface-variant">管理小区业主信息、房屋面积及物业费单价</p>
          </div>
          <div className="flex gap-4">
            <div className="bg-surface-container-lowest px-4 py-2 rounded-xl border border-surface-container">
              <span className="text-xs text-on-surface-variant">总计</span>
              <p className="text-lg font-bold text-primary">{owners.length} 户</p>
            </div>
            <div className="bg-surface-container-lowest px-4 py-2 rounded-xl border border-surface-container">
              <span className="text-xs text-on-surface-variant">正常</span>
              <p className="text-lg font-bold text-green-600">{owners.filter(o => o.status === '正常').length}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleBatchGenerateBills}
            disabled={loading}
            className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-green-700 transition-all flex items-center gap-2 shadow-md active:scale-95 disabled:opacity-50"
          >
            <FileText size={18} /> 批量生成账单
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-primary text-on-primary px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-primary-container transition-all flex items-center gap-2 shadow-md active:scale-95"
          >
            <Plus size={18} /> 添加业主
          </button>
        </div>
      </div>

      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="text"
            placeholder="搜索姓名、电话、楼栋、房号..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-10 pr-4 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm"
          />
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-surface-container overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-surface-container border-b border-surface-container-high">
              <tr>
                <th className="text-left py-3 px-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">业主信息</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">房屋地址</th>
                <th className="text-center py-3 px-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">面积 (m²)</th>
                <th className="text-center py-3 px-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">单价 (元/m²)</th>
                <th className="text-center py-3 px-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">状态</th>
                <th className="text-center py-3 px-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Loader2 size={24} className="animate-spin text-primary mx-auto" />
                  </td>
                </tr>
              ) : filteredOwners.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant">
                    <Home size={40} className="mx-auto mb-2 opacity-30" />
                    <p>暂无业主数据</p>
                  </td>
                </tr>
              ) : (
                filteredOwners.map((owner) => (
                  <tr key={owner.id} className="hover:bg-surface-container/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm">
                          {(owner.fullName || owner.name || '?').charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-sm text-on-surface">{owner.fullName || owner.name}</p>
                          <div className="flex items-center gap-1 text-xs text-on-surface-variant">
                            <Phone size={12} />
                            {owner.phone}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-sm text-on-surface">
                        <MapPin size={14} className="text-on-surface-variant" />
                        {owner.building || ''} {owner.unit || ''} {owner.roomNumber || ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center text-sm text-on-surface">{owner.area || '-'}</td>
                    <td className="py-3 px-4 text-center text-sm text-on-surface">{owner.rate ? `¥${owner.rate}` : '-'}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={cn("px-2 py-1 rounded-full text-xs font-medium", getStatusColor(owner.status))}>
                        {owner.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleGenerateBill(owner)}
                          disabled={owner.status !== '正常'}
                          className={cn(
                            "p-1.5 rounded-lg transition-colors",
                            owner.status === '正常'
                              ? "text-green-600 hover:text-green-700 hover:bg-green-50 cursor-pointer"
                              : "text-gray-300 cursor-not-allowed"
                          )}
                          title={owner.status === '正常' ? '生成账单' : '只有正常状态可以生成账单'}
                        >
                          <FileText size={16} />
                        </button>
                        <button
                          onClick={() => setEditingOwner({ ...owner })}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteOwner(owner.id)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setShowCreateModal(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <Plus size={20} /> 添加业主
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="p-2 rounded-full hover:bg-surface-container transition-colors">
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">姓名 *</label>
                  <input
                    type="text"
                    value={newOwner.name}
                    onChange={(e) => setNewOwner({ ...newOwner, name: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                    placeholder="业主姓名"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">电话 *</label>
                  <input
                    type="tel"
                    value={newOwner.phone}
                    onChange={(e) => setNewOwner({ ...newOwner, phone: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                    placeholder="联系电话"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-on-surface-variant">楼栋</label>
                  <input
                    type="text"
                    value={newOwner.building}
                    onChange={(e) => setNewOwner({ ...newOwner, building: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                    placeholder="A座"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">单元</label>
                  <input
                    type="text"
                    value={newOwner.unit}
                    onChange={(e) => setNewOwner({ ...newOwner, unit: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                    placeholder="1单元"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">房号</label>
                  <input
                    type="text"
                    value={newOwner.roomNumber}
                    onChange={(e) => setNewOwner({ ...newOwner, roomNumber: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                    placeholder="1201"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">面积 (m²)</label>
                  <input
                    type="number"
                    value={newOwner.area || ''}
                    onChange={(e) => setNewOwner({ ...newOwner, area: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">单价 (元/m²·月)</label>
                  <input
                    type="number"
                    value={newOwner.rate || ''}
                    onChange={(e) => setNewOwner({ ...newOwner, rate: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                    placeholder="0"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-on-surface-variant">状态</label>
                <select
                  value={newOwner.status}
                  onChange={(e) => setNewOwner({ ...newOwner, status: e.target.value as Owner['status'] })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                >
                  <option value="正常">正常</option>
                  <option value="欠费">欠费</option>
                  <option value="逾期">逾期</option>
                  <option value="未激活">未激活</option>
                  <option value="已迁出">已迁出</option>
                </select>
              </div>
            </div>
            <div className="p-6 border-t border-surface-container flex gap-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-3 rounded-xl border-2 border-surface-container-high text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCreateOwner}
                disabled={saving}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-container transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                保存
              </button>
            </div>
          </motion.div>
        </>
      )}

      {editingOwner && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={() => setEditingOwner(null)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-6 border-b border-surface-container flex items-center justify-between">
              <h3 className="text-lg font-headline font-bold text-on-surface flex items-center gap-2">
                <Edit size={20} /> 编辑业主
              </h3>
              <button onClick={() => setEditingOwner(null)} className="p-2 rounded-full hover:bg-surface-container transition-colors">
                <X size={20} className="text-on-surface-variant" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">姓名</label>
                  <input
                    type="text"
                    value={editingOwner.name}
                    onChange={(e) => setEditingOwner({ ...editingOwner, name: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">电话</label>
                  <input
                    type="tel"
                    value={editingOwner.phone}
                    onChange={(e) => setEditingOwner({ ...editingOwner, phone: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-on-surface-variant">楼栋</label>
                  <input
                    type="text"
                    value={editingOwner.building}
                    onChange={(e) => setEditingOwner({ ...editingOwner, building: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">单元</label>
                  <input
                    type="text"
                    value={editingOwner.unit}
                    onChange={(e) => setEditingOwner({ ...editingOwner, unit: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">房号</label>
                  <input
                    type="text"
                    value={editingOwner.roomNumber}
                    onChange={(e) => setEditingOwner({ ...editingOwner, roomNumber: e.target.value })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-on-surface-variant">面积 (m²)</label>
                  <input
                    type="number"
                    value={editingOwner.area || ''}
                    onChange={(e) => setEditingOwner({ ...editingOwner, area: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-on-surface-variant">单价 (元/m²·月)</label>
                  <input
                    type="number"
                    value={editingOwner.rate || ''}
                    onChange={(e) => setEditingOwner({ ...editingOwner, rate: parseFloat(e.target.value) || 0 })}
                    className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-on-surface-variant">状态</label>
                <select
                  value={editingOwner.status}
                  onChange={(e) => setEditingOwner({ ...editingOwner, status: e.target.value as Owner['status'] })}
                  className="w-full h-10 px-3 bg-surface-container rounded-xl border border-surface-container-high focus:border-primary focus:outline-none text-sm mt-1"
                >
                  <option value="正常">正常</option>
                  <option value="欠费">欠费</option>
                  <option value="逾期">逾期</option>
                  <option value="未激活">未激活</option>
                  <option value="已迁出">已迁出</option>
                </select>
              </div>
            </div>
            <div className="p-6 border-t border-surface-container flex gap-3">
              <button
                onClick={() => setEditingOwner(null)}
                className="flex-1 py-3 rounded-xl border-2 border-surface-container-high text-on-surface-variant font-semibold hover:bg-surface-container transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleUpdateOwner}
                disabled={saving}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-container transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                保存修改
              </button>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}
