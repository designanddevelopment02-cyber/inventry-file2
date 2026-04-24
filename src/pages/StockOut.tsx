import React, { useState, useEffect } from 'react';
import { Plus, Search, Truck, ArrowUpCircle, CheckCircle2, Clock } from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, increment, runTransaction, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Item, Dispatch, DispatchType } from '../types';
import { format } from 'date-fns';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/utils';

export const StockOut: React.FC = () => {
  const { profile } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    itemId: '',
    customerName: '',
    quantity: 0,
    salesOrderRef: '',
    type: 'Customer' as DispatchType,
    remarks: '',
  });

  useEffect(() => {
    const unsubItems = onSnapshot(collection(db, 'items'), (snap) => {
      setItems(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item)).filter(i => i.category !== 'Raw Material'));
    });
    const unsubDispatch = onSnapshot(query(collection(db, 'dispatches'), orderBy('date', 'desc')), (snap) => {
      setDispatches(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Dispatch)));
    });

    return () => {
      unsubItems();
      unsubDispatch();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = items.find(i => i.id === formData.itemId);
    if (!item) return;

    if (item.currentStock < formData.quantity && profile?.role !== 'Admin') {
      alert("Insufficient stock! Please contact Admin for override.");
      return;
    }

    try {
      await runTransaction(db, async (transaction) => {
        // 1. Add Dispatch record
        const dispatchRef = doc(collection(db, 'dispatches'));
        const dispatchData = {
          dispatchNumber: `DS-${Date.now().toString().slice(-6)}`,
          date: serverTimestamp(),
          itemId: item.id,
          itemName: item.name,
          quantity: Number(formData.quantity),
          customerName: formData.customerName,
          salesOrderRef: formData.salesOrderRef,
          type: formData.type,
          status: 'Pending',
          remarks: formData.remarks,
        };
        transaction.set(dispatchRef, dispatchData);

        // 2. Add Transaction record for history
        const txRef = doc(collection(db, 'transactions'));
        transaction.set(txRef, {
          type: 'Dispatch',
          date: serverTimestamp(),
          itemId: item.id,
          itemName: item.name,
          quantity: Number(formData.quantity),
          unit: item.unit,
          reference: dispatchData.dispatchNumber,
          remarks: `Dispatch to: ${formData.customerName}`,
          performedBy: profile?.name || 'Unknown',
        });

        // 3. Update Item Stock
        const itemRef = doc(db, 'items', item.id!);
        transaction.update(itemRef, {
          currentStock: increment(-Number(formData.quantity)),
          lastUpdated: serverTimestamp()
        });
      });

      setIsModalOpen(false);
      setFormData({ itemId: '', customerName: '', quantity: 0, salesOrderRef: '', type: 'Customer', remarks: '' });
    } catch (err) {
      console.error(err);
      alert("Failed to process dispatch.");
    }
  };

  const updateStatus = async (id: string, status: Dispatch['status']) => {
    await updateDoc(doc(db, 'dispatches', id), { status });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ArrowUpCircle className="text-orange-500" />
            Stock Outward (Dispatch)
          </h1>
          <p className="text-gray-500">Track shipments to customers and samples.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-all shadow-lg shadow-orange-100 font-bold"
        >
          <Plus size={20} />
          Create New Dispatch
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b flex items-center justify-between">
          <h2 className="font-bold text-gray-900">Dispatch Log</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-bold">
              <tr>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Product</th>
                <th className="px-6 py-4">Qty</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {dispatches.length > 0 ? (
                dispatches.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                       <span className={cn(
                        "px-2 py-1 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1 w-fit",
                        d.status === 'Pending' && "bg-yellow-100 text-yellow-700",
                        d.status === 'Packed' && "bg-blue-100 text-blue-700",
                        d.status === 'Dispatched' && "bg-green-100 text-green-700",
                      )}>
                        {d.status === 'Pending' && <Clock size={12} />}
                        {d.status === 'Dispatched' && <CheckCircle2 size={12} />}
                        {d.status}
                       </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">
                      {d.date ? format(d.date.toDate(), 'dd MMM yyyy') : '...'}
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-900">{d.customerName}</td>
                    <td className="px-6 py-4 text-gray-700">{d.itemName}</td>
                    <td className="px-6 py-4 font-bold">{d.quantity}</td>
                    <td className="px-6 py-4 text-right space-x-2">
                      {d.status === 'Pending' && (
                        <button 
                          onClick={() => updateStatus(d.id!, 'Packed')}
                          className="text-blue-600 hover:bg-blue-50 px-2 py-1 rounded font-medium text-xs border border-blue-200"
                        >
                          Mark Packed
                        </button>
                      )}
                      {d.status === 'Packed' && (
                        <button 
                          onClick={() => updateStatus(d.id!, 'Dispatched')}
                          className="text-green-600 hover:bg-green-50 px-2 py-1 rounded font-medium text-xs border border-green-200"
                        >
                          Mark Dispatched
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400">No dispatch records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="p-6 border-b flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">New Dispatch Entry</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                <Plus className="rotate-45" size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-4">
                 <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Select Finished Product</label>
                  <select 
                    required
                    value={formData.itemId}
                    onChange={(e) => setFormData({...formData, itemId: e.target.value})}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-orange-500 outline-none bg-white transition-colors text-sm"
                  >
                    <option value="">Select a product...</option>
                    {items.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.name} - Stock: {item.currentStock} {item.unit}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Customer / Party Name</label>
                  <input 
                    required
                    value={formData.customerName}
                    onChange={(e) => setFormData({...formData, customerName: e.target.value})}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-orange-500 outline-none transition-colors"
                    placeholder="Enter customer name"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Dispatch Type</label>
                    <select 
                      value={formData.type}
                      onChange={(e) => setFormData({...formData, type: e.target.value as DispatchType})}
                      className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-orange-500 outline-none bg-white transition-colors"
                    >
                      <option value="Customer">Customer Order</option>
                      <option value="Sample">Sample Dispatch</option>
                      <option value="Demo">Demo Purpose</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Sales Order Ref</label>
                    <input 
                      value={formData.salesOrderRef}
                      onChange={(e) => setFormData({...formData, salesOrderRef: e.target.value})}
                      className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-orange-500 outline-none transition-colors"
                      placeholder="e.g. SO/2024/001"
                    />
                  </div>
                </div>

                 <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Quantity to Dispatch</label>
                    <input 
                      type="number"
                      required
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => setFormData({...formData, quantity: Number(e.target.value)})}
                      className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-orange-500 outline-none transition-colors"
                    />
                  </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Remarks</label>
                  <textarea 
                    value={formData.remarks}
                    onChange={(e) => setFormData({...formData, remarks: e.target.value})}
                    rows={2}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-orange-500 outline-none transition-colors resize-none"
                    placeholder="Courier details, instructions etc."
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-6 py-3 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-6 py-3 bg-orange-500 text-white font-bold rounded-xl hover:bg-orange-600 shadow-lg shadow-orange-100 transition-all active:scale-95"
                >
                  Confirm Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
