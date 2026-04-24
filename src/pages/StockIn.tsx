import React, { useState, useEffect } from 'react';
import { Plus, Search, Calendar, User, ShoppingBag, ArrowDownCircle } from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, increment, runTransaction } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Item, StockTransaction, Supplier } from '../types';
import { format } from 'date-fns';
import { useAuth } from '../hooks/useAuth';

export const StockIn: React.FC = () => {
  const { profile } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    itemId: '',
    supplierName: '',
    quantity: 0,
    reference: '',
    remarks: '',
  });

  useEffect(() => {
    const unsubItems = onSnapshot(collection(db, 'items'), (snap) => {
      setItems(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item)));
    });
    const unsubSuppliers = onSnapshot(collection(db, 'suppliers'), (snap) => {
      setSuppliers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier)));
    });
    const unsubTx = onSnapshot(collection(db, 'transactions'), (snap) => {
      const all = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as StockTransaction));
      setTransactions(all.filter(t => t.type === 'GRN').sort((a,b) => b.date?.seconds - a.date?.seconds));
    });

    return () => {
      unsubItems();
      unsubSuppliers();
      unsubTx();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = items.find(i => i.id === formData.itemId);
    if (!item) return;

    try {
      await runTransaction(db, async (transaction) => {
        // 1. Add Transaction record
        const txRef = doc(collection(db, 'transactions'));
        transaction.set(txRef, {
          type: 'GRN',
          date: serverTimestamp(),
          itemId: item.id,
          itemName: item.name,
          quantity: Number(formData.quantity),
          unit: item.unit,
          reference: formData.reference,
          remarks: `Supplier: ${formData.supplierName}. ${formData.remarks}`,
          performedBy: profile?.name || 'Unknown',
        });

        // 2. Update Item Stock
        const itemRef = doc(db, 'items', item.id!);
        transaction.update(itemRef, {
          currentStock: increment(Number(formData.quantity)),
          lastUpdated: serverTimestamp()
        });
      });

      setIsModalOpen(false);
      setFormData({ itemId: '', supplierName: '', quantity: 0, reference: '', remarks: '' });
    } catch (err) {
      console.error("Transction failed: ", err);
      alert("Failed to process GRN.");
    }
  };

  return (
    <div className="space-y-6 text-gray-800">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ArrowDownCircle className="text-blue-600" />
            Stock Inward (GRN)
          </h1>
          <p className="text-gray-500">Record incoming material from suppliers.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 font-bold"
        >
          <Plus size={20} />
          Record New Inward
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b">
          <h2 className="font-bold text-gray-900">Recent Inward History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-bold">
              <tr>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Item</th>
                <th className="px-6 py-4">Quantity</th>
                <th className="px-6 py-4">Ref/PO #</th>
                <th className="px-6 py-4">Operator</th>
                <th className="px-6 py-4">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {transactions.length > 0 ? (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-500">
                      {tx.date ? format(tx.date.toDate(), 'dd MMM yyyy, HH:mm') : 'Pending...'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-blue-700">{tx.itemName}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-green-600">+{tx.quantity}</span> {tx.unit}
                    </td>
                    <td className="px-6 py-4 text-xs font-mono">{tx.reference || '-'}</td>
                    <td className="px-6 py-4 text-gray-500">{tx.performedBy}</td>
                    <td className="px-6 py-4 text-gray-400 max-w-xs truncate">{tx.remarks}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400">No inward records found.</td>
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
              <h2 className="text-xl font-bold text-gray-900">Record Inward Stock</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                <Plus className="rotate-45" size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-4">
                 <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Select Item</label>
                  <select 
                    required
                    value={formData.itemId}
                    onChange={(e) => setFormData({...formData, itemId: e.target.value})}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-blue-500 outline-none bg-white transition-colors"
                  >
                    <option value="">Select an item...</option>
                    {items.map(item => (
                      <option key={item.id} value={item.id}>{item.name} ({item.itemCode})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Supplier Name</label>
                  <input 
                    required
                    value={formData.supplierName}
                    onChange={(e) => setFormData({...formData, supplierName: e.target.value})}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-blue-500 outline-none transition-colors"
                    placeholder="Enter supplier name"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Quantity Received</label>
                    <input 
                      type="number"
                      required
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => setFormData({...formData, quantity: Number(e.target.value)})}
                      className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-blue-500 outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Reference (PO/Invoice)</label>
                    <input 
                      value={formData.reference}
                      onChange={(e) => setFormData({...formData, reference: e.target.value})}
                      className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-blue-500 outline-none transition-colors"
                      placeholder="PO #123"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Remarks</label>
                  <textarea 
                    value={formData.remarks}
                    onChange={(e) => setFormData({...formData, remarks: e.target.value})}
                    rows={3}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-blue-500 outline-none transition-colors resize-none"
                    placeholder="Any additional notes..."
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
                  className="flex-1 px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all active:scale-95"
                >
                  Confirm Inward
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
