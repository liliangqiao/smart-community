import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2, Search, Plus, Edit2, Trash2,
  X, ChevronLeft, ChevronRight, Phone, User
} from 'lucide-react';

interface Owner {
  id?: number;
  userId?: number;
  name: string;
  phone: string;
  building: string;
  unit: string;
  roomNumber: string;
  area?: number;
  rate?: number;
  status: string;
  checkInDate?: string;
  owedFee?: number;
  createdAt?: string;
}

const PAGE_SIZE = 20;

export default function Owners() {
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [formData, setFormData] = useState<Partial<Owner>>({
    name: '',
    phone: '',
    building: '',
    unit: '',
    roomNumber: '',
    area: 0,
    rate: 0,
    status: '正常'
  });

  useEffect(() => {
    fetchOwners();
  }, [page, search]);

  const fetchOwners = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        size: String(PAGE_SIZE),
        ...(search && { search })
      });
      const res = await fetch(`/api/owners?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
      });
      const data = await res.json();
      setOwners(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      console.error('获取业主列表失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchOwners();
  };

  const openModal = (owner?: Owner) => {
    if (owner) {
      setEditingOwner(owner);
      setFormData(owner);
    } else {
      setEditingOwner(null);
      setFormData({ name: '', phone: '', building: '', unit: '', roomNumber: '', area: 0, rate: 0, status: '正常' });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingOwner(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingOwner ? 'PUT' : 'POST';
      const url = editingOwner ? `/api/owners/${editingOwner.id}` : '/api/owners';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        closeModal();
        fetchOwners();
      }
    } catch (err) {
      console.error('保存失败', err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除该业主信息？')) return;
    try {
      await fetch(`/api/owners/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
      });
      fetchOwners();
    } catch (err) {
      console.error('删除失败', err);
    }
  };

  const statusColors: Record<string, string> = {
    '正常': 'bg-green-100 text-green-700',
    '欠费': 'bg-red-100 text-red-700',
    '逾期': 'bg-orange-100 text-orange-700',
    '未激活': 'bg-gray-100 text-gray-500',
    '已迁出': 'bg-gray-200 text-gray-400'
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Building2 className="w-7 h-7 text-blue-600" />
          业主管理
        </h1>
        <button
          onClick={() => openModal()}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          新增业主
        </button>
      </div>

      <form onSubmit={handleSearch} className="mb-6 flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索业主姓名、电话、楼栋、房号..."
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          搜索
        </button>
      </form>

      {loading ? (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">姓名</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">电话</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">房号</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">面积(m²)</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">状态</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {owners.map((owner) => (
                  <tr key={owner.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 flex items-center gap-2">
                      <User className="w-5 h-5 text-gray-400" />
                      {owner.name}
                    </td>
                    <td className="px-4 py-3 flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-400" />
                      {owner.phone}
                    </td>
                    <td className="px-4 py-3">{owner.building}栋 {owner.unit}单元 {owner.roomNumber}室</td>
                    <td className="px-4 py-3 text-right">{owner.area?.toFixed(2) || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs ${statusColors[owner.status] || ''}`}>
                        {owner.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center gap-2">
                        <button onClick={() => openModal(owner)} className="p-1 text-blue-600 hover:bg-blue-50 rounded">
                          <Edit2 className="w-5 h-5" />
                        </button>
                        <button onClick={() => owner.id && handleDelete(owner.id)} className="p-1 text-red-600 hover:bg-red-50 rounded">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalElements > 0 && (
            <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
              <span>共 {totalElements} 条记录</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="p-2 rounded hover:bg-gray-100 disabled:opacity-50"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="px-3 py-1">{page + 1} / {totalPages}</span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="p-2 rounded hover:bg-gray-100 disabled:opacity-50"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            onClick={closeModal}
          >
            <motion.div
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-xl p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">{editingOwner ? '编辑业主' : '新增业主'}</h2>
                <button onClick={closeModal}><X className="w-6 h-6" /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">姓名</label>
                  <input required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full p-2 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">电话</label>
                  <input required value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full p-2 border rounded-lg" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">楼栋</label>
                    <input required value={formData.building} onChange={(e) => setFormData({...formData, building: e.target.value})}
                      className="w-full p-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">单元</label>
                    <input value={formData.unit} onChange={(e) => setFormData({...formData, unit: e.target.value})}
                      className="w-full p-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">房号</label>
                    <input required value={formData.roomNumber} onChange={(e) => setFormData({...formData, roomNumber: e.target.value})}
                      className="w-full p-2 border rounded-lg" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">面积(m²)</label>
                    <input type="number" step="0.01" value={formData.area} onChange={(e) => setFormData({...formData, area: Number(e.target.value)})}
                      className="w-full p-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">单价(元/m²)</label>
                    <input type="number" step="0.01" value={formData.rate} onChange={(e) => setFormData({...formData, rate: Number(e.target.value)})}
                      className="w-full p-2 border rounded-lg" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">状态</label>
                  <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="w-full p-2 border rounded-lg">
                    <option value="正常">正常</option>
                    <option value="欠费">欠费</option>
                    <option value="逾期">逾期</option>
                    <option value="未激活">未激活</option>
                    <option value="已迁出">已迁出</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={closeModal}
                    className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50">取消</button>
                  <button type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">保存</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
