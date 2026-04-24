import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Edit2, Trash2, Check, X, RefreshCw } from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Item, Category } from '../types';
import { cn } from '../lib/utils';

const CATEGORIES: Category[] = ["Raw Material", "WIP", "Finished Goods", "Consumable", "Machine"];

export const Inventory: React.FC = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<Category | 'All'>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [formData, setFormData] = useState<Partial<Item>>({
    itemCode: '',
    name: '',
    category: 'Raw Material',
    unit: 'pcs',
    minStockLevel: 0,
    currentStock: 0,
    location: '',
    status: 'Active'
  });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'items'), (snap) => {
      setItems(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item)));
    });
    return unsub;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        minStockLevel: Number(formData.minStockLevel),
        currentStock: Number(formData.currentStock),
        lastUpdated: serverTimestamp()
      };

      if (editingItem) {
        await updateDoc(doc(db, 'items', editingItem.id!), data);
      } else {
        await addDoc(collection(db, 'items'), data);
      }
      closeModal();
    } catch (err: any) {
      console.error(err);
      alert(`Error: ${err.message}`);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setFormData({
      itemCode: '',
      name: '',
      category: 'Raw Material',
      unit: 'pcs',
      minStockLevel: 0,
      currentStock: 0,
      location: '',
      status: 'Active'
    });
  };

  const deleteItem = async (id: string) => {
    if (confirm('Are you sure you want to delete this item?')) {
      await deleteDoc(doc(db, 'items', id));
    }
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      item.itemCode.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'All' || item.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const seedSampleData = async () => {
    const sampleItems = [
      { itemCode: 'TC-01', name: 'Thermocouple Tip 600mm', category: 'Raw Material', unit: 'pcs', minStockLevel: 100, currentStock: 50, location: 'RM Store A', status: 'Active' },
      { itemCode: 'PT-120', name: 'Paper Tube 1200mm', category: 'Raw Material', unit: 'pcs', minStockLevel: 500, currentStock: 450, location: 'RM Store B', status: 'Active' },
      { itemCode: 'CC-GEN', name: 'Carbon Cup Regular', category: 'Raw Material', unit: 'pcs', minStockLevel: 200, currentStock: 180, location: 'RM Store A', status: 'Active' },
      { itemCode: 'SP-3000', name: 'SmartPort Pyrometer', category: 'Machine', unit: 'unit', minStockLevel: 5, currentStock: 2, location: 'FG Store', status: 'Active' },
      { itemCode: 'SL-CE', name: 'SmartLab CE Meter', category: 'Machine', unit: 'unit', minStockLevel: 3, currentStock: 8, location: 'FG Store', status: 'Active' },
      { itemCode: 'WIP-TC-ASSY', name: 'Thermocouple Assembly', category: 'WIP', unit: 'pcs', minStockLevel: 50, currentStock: 20, location: 'Production Floor', status: 'Active' },
    ];

    const batch = writeBatch(db);
    sampleItems.forEach(item => {
      const newDoc = doc(collection(db, 'items'));
      batch.set(newDoc, { ...item, lastUpdated: serverTimestamp() });
    });
    await batch.commit();
    alert('Sample items added!');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-gray-900 leading-tight">Inventory Store</h1>
          <p className="text-gray-500 font-medium text-sm">Centralized asset and stock management</p>
        </div>
        <div className="flex gap-3">
           <button 
            onClick={seedSampleData}
            className="flex items-center gap-2 px-6 py-3 bg-white text-gray-600 rounded-2xl hover:bg-gray-50 transition-all font-bold text-xs border border-gray-100 shadow-sm"
          >
            <RefreshCw size={16} />
            Seed Data
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 font-black text-xs uppercase tracking-widest"
          >
            <Plus size={18} strokeWidth={3} />
            Add New Item
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={20} />
          <input 
            type="text" 
            placeholder="Search assets by name or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-6 py-4 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-bold text-sm"
          />
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="bg-gray-50 p-4 rounded-2xl flex items-center gap-3 w-full md:w-64">
            <Filter className="text-gray-400" size={20} />
            <select 
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as any)}
              className="flex-1 bg-transparent focus:outline-none font-bold text-sm appearance-none cursor-pointer"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50/50 text-[10px] uppercase text-gray-400 font-black tracking-widest border-b border-gray-50">
              <tr>
                <th className="px-8 py-5">Item Code</th>
                <th className="px-8 py-5">Details</th>
                <th className="px-8 py-5">Category</th>
                <th className="px-8 py-5">Availability</th>
                <th className="px-8 py-5">Location</th>
                <th className="px-8 py-5">Status</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-blue-50/30 transition-colors group">
                  <td className="px-8 py-6 font-mono text-[10px] font-black text-gray-400">{item.itemCode}</td>
                  <td className="px-8 py-6">
                    <div className="font-black text-gray-900 text-base">{item.name}</div>
                    <div className="text-[10px] text-gray-400 font-bold uppercase mt-1">Safety: {item.minStockLevel} {item.unit}</div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border",
                      item.category === 'Raw Material' && "bg-blue-50 text-blue-700 border-blue-100",
                      item.category === 'WIP' && "bg-purple-50 text-purple-700 border-purple-100",
                      item.category === 'Finished Goods' && "bg-green-50 text-green-700 border-green-100",
                      item.category === 'Machine' && "bg-orange-50 text-orange-700 border-orange-100",
                      item.category === 'Consumable' && "bg-gray-50 text-gray-700 border-gray-200",
                    )}>
                      {item.category}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <div className={cn(
                      "font-black text-xl tracking-tighter",
                      item.currentStock <= item.minStockLevel ? "text-red-600" : "text-gray-900"
                    )}>
                      {item.currentStock} <span className="text-[10px] uppercase text-gray-400">{item.unit}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-gray-500 font-bold text-xs">{item.location}</td>
                  <td className="px-8 py-6">
                    <span className={cn(
                       "flex items-center gap-2 text-[10px] font-black uppercase tracking-widest",
                       item.status === 'Active' ? "text-green-600" : "text-gray-400"
                    )}>
                      <div className={cn("w-2 h-2 rounded-full animate-pulse", item.status === 'Active' ? "bg-green-500 shadow-lg shadow-green-200" : "bg-gray-300")} />
                      {item.status}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => {
                          setEditingItem(item);
                          setFormData(item);
                          setIsModalOpen(true);
                        }}
                        className="p-3 text-blue-600 hover:bg-white bg-blue-50 rounded-2xl transition-all shadow-sm border border-blue-100"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => deleteItem(item.id!)}
                        className="p-3 text-red-600 hover:bg-white bg-red-50 rounded-2xl transition-all shadow-sm border border-red-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl animate-in fade-in zoom-in duration-300 overflow-hidden border border-white/20">
            <div className="p-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
              <div>
                <h2 className="text-2xl font-black text-gray-900">{editingItem ? 'Update Asset' : 'New Asset Entry'}</h2>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Item Master Definition</p>
              </div>
              <button onClick={closeModal} className="p-3 hover:bg-red-50 hover:text-red-600 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-10 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Item Code</label>
                  <input 
                    required
                    value={formData.itemCode}
                    onChange={(e) => setFormData({...formData, itemCode: e.target.value})}
                    className="w-full bg-gray-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
                    placeholder="e.g. TC-01"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Item Name</label>
                  <input 
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full bg-gray-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
                    placeholder="Full product name"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Category</label>
                  <select 
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value as any})}
                    className="w-full bg-gray-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm appearance-none cursor-pointer"
                  >
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Unit</label>
                    <input 
                      required
                      value={formData.unit}
                      onChange={(e) => setFormData({...formData, unit: e.target.value})}
                      className="w-full bg-gray-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
                      placeholder="pcs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Min Level</label>
                    <input 
                      type="number"
                      required
                      value={formData.minStockLevel}
                      onChange={(e) => setFormData({...formData, minStockLevel: Number(e.target.value)})}
                      className="w-full bg-gray-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Operation Status</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value as any})}
                    className="w-full bg-gray-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm appearance-none cursor-pointer"
                  >
                    <option value="Active">Operational (Active)</option>
                    <option value="Inactive">Decommissioned (Inactive)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Initial Stock</label>
                  <input 
                    type="number"
                    disabled={!!editingItem}
                    value={formData.currentStock}
                    onChange={(e) => setFormData({...formData, currentStock: Number(e.target.value)})}
                    className="w-full bg-gray-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm disabled:opacity-50"
                    placeholder="0"
                  />
                  {!editingItem && <p className="text-[10px] text-gray-400 mt-2 font-bold uppercase tracking-tighter">Set opening balance</p>}
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Storage Location</label>
                  <input 
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    className="w-full bg-gray-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-sm"
                    placeholder="e.g. RM Store A"
                  />
                </div>
              </div>

              <div className="col-span-2 flex justify-end gap-4 mt-6">
                <button 
                  type="button" 
                  onClick={closeModal}
                  className="px-8 py-4 text-gray-500 font-bold text-xs uppercase tracking-widest hover:bg-gray-50 rounded-2xl transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-10 py-4 bg-blue-600 text-white font-black text-xs uppercase tracking-widest rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-200"
                >
                  {editingItem ? 'Update Asset' : 'Confirm Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
