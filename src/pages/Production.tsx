import React, { useState, useEffect } from 'react';
import { Factory, Plus, Wrench, Package, ArrowRight, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, increment, runTransaction, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Item, WIPEntry, WIPStatus } from '../types';
import { format } from 'date-fns';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/utils';

export const Production: React.FC = () => {
  const { profile } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [wips, setWips] = useState<WIPEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'wip' | 'issue'>('wip');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFGModalOpen, setIsFGModalOpen] = useState(false);
  const [selectedWIP, setSelectedWIP] = useState<WIPEntry | null>(null);

  const [formData, setFormData] = useState({
    itemId: '', // Raw material being issued
    productName: '', // Name of product being made
    quantity: 0,
    remarks: '',
  });

  const [fgData, setFGData] = useState({
    fgItemId: '', // The resulting Finished Good item
    quantity: 0,
    remarks: '',
  });

  useEffect(() => {
    const unsubItems = onSnapshot(collection(db, 'items'), (snap) => {
      setItems(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item)));
    });
    const unsubWip = onSnapshot(query(collection(db, 'wip'), orderBy('createdAt', 'desc')), (snap) => {
      setWips(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WIPEntry)));
    });

    return () => {
      unsubItems();
      unsubWip();
    };
  }, []);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = items.find(i => i.id === formData.itemId);
    if (!item) return;

    if (item.currentStock < formData.quantity) {
      alert("Insufficient Raw Material stock!");
      return;
    }

    try {
      await runTransaction(db, async (transaction) => {
        // 1. Create WIP Entry
        const wipRef = doc(collection(db, 'wip'));
        const wipData: WIPEntry = {
          wipNumber: `WIP-${Date.now().toString().slice(-6)}`,
          productBeingMade: formData.productName,
          quantity: formData.quantity,
          status: 'In Progress',
          rawMaterials: [{ itemId: item.id!, name: item.name, quantity: formData.quantity }],
          remarks: formData.remarks,
          createdAt: serverTimestamp(),
        };
        transaction.set(wipRef, wipData);

        // 2. Create Transaction record (Issue)
        const txRef = doc(collection(db, 'transactions'));
        transaction.set(txRef, {
          type: 'Production Issue',
          date: serverTimestamp(),
          itemId: item.id,
          itemName: item.name,
          quantity: Number(formData.quantity),
          unit: item.unit,
          reference: wipData.wipNumber,
          remarks: `Issued for: ${formData.productName}`,
          performedBy: profile?.name || 'Unknown',
        });

        // 3. Decrease RM Stock
        const itemRef = doc(db, 'items', item.id!);
        transaction.update(itemRef, {
          currentStock: increment(-Number(formData.quantity)),
          lastUpdated: serverTimestamp()
        });
      });

      setIsModalOpen(false);
      setFormData({ itemId: '', productName: '', quantity: 0, remarks: '' });
      setActiveTab('wip');
    } catch (err) {
      console.error(err);
      alert("Issue failed.");
    }
  };

  const handleFGConversion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWIP) return;
    const fgItem = items.find(i => i.id === fgData.fgItemId);
    if (!fgItem) return;

    try {
      await runTransaction(db, async (transaction) => {
        // 1. Update WIP Status to Completed
        const wipRef = doc(db, 'wip', selectedWIP.id!);
        transaction.update(wipRef, { status: 'Completed' });

        // 2. Create Transaction for FG Inward
        const txRef = doc(collection(db, 'transactions'));
        transaction.set(txRef, {
          type: 'FG Conversion',
          date: serverTimestamp(),
          itemId: fgItem.id,
          itemName: fgItem.name,
          quantity: Number(fgData.quantity),
          unit: fgItem.unit,
          reference: selectedWIP.wipNumber,
          remarks: `Converted from ${selectedWIP.productBeingMade}. ${fgData.remarks}`,
          performedBy: profile?.name || 'Unknown',
        });

        // 3. Increase FG Item Stock
        const itemRef = doc(db, 'items', fgItem.id!);
        transaction.update(itemRef, {
           currentStock: increment(Number(fgData.quantity)),
           lastUpdated: serverTimestamp()
        });
      });

      setIsFGModalOpen(false);
      setSelectedWIP(null);
      setFGData({ fgItemId: '', quantity: 0, remarks: '' });
    } catch (err) {
      console.error(err);
      alert("FG Conversion failed.");
    }
  };

  const rmItems = items.filter(i => i.category === 'Raw Material');
  const fgItems = items.filter(i => i.category === 'Finished Goods');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Factory className="text-indigo-600" />
            Production & WIP
          </h1>
          <p className="text-gray-500">Track material transformation from Raw Material to Finished Goods.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 font-bold"
        >
          <Plus size={20} />
          Issue Material to Production
        </button>
      </div>

      <div className="flex border-b border-gray-200">
        <button 
          onClick={() => setActiveTab('wip')}
          className={cn(
            "px-6 py-3 font-semibold text-sm transition-all border-b-2",
            activeTab === 'wip' ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-500 hover:text-gray-700"
          )}
        >
          Active WIP Tracking
        </button>
        <button 
          onClick={() => setActiveTab('issue')}
          className={cn(
            "px-6 py-3 font-semibold text-sm transition-all border-b-2",
            activeTab === 'issue' ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-500 hover:text-gray-700"
          )}
        >
          Issue History
        </button>
      </div>

      {activeTab === 'wip' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {wips.filter(w => w.status !== 'Completed').map((wip) => (
            <div key={wip.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-mono text-gray-400 font-bold uppercase">{wip.wipNumber}</p>
                  <h3 className="font-bold text-lg text-gray-900">{wip.productBeingMade}</h3>
                </div>
                <span className={cn(
                  "px-2 py-1 rounded-lg text-[10px] font-bold uppercase",
                  wip.status === 'In Progress' ? "bg-blue-100 text-blue-700" : "bg-yellow-100 text-yellow-700"
                )}>
                  {wip.status}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-gray-500 font-medium">Ingredients Issued:</p>
                {wip.rawMaterials.map(rm => (
                  <div key={rm.itemId} className="flex justify-between items-center text-sm p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium">{rm.name}</span>
                    <span className="font-bold">{rm.quantity} pcs</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t flex items-center justify-between">
                <div className="flex items-center gap-1 text-[10px] text-gray-400">
                  <Clock size={12} />
                  {wip.createdAt ? format(wip.createdAt.toDate(), 'dd MMM') : '...'}
                </div>
                <button 
                  onClick={() => {
                    setSelectedWIP(wip);
                    setIsFGModalOpen(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700 transition-colors"
                >
                  <CheckCircle size={14} />
                  Convert to FG
                </button>
              </div>
            </div>
          ))}
          {wips.filter(w => w.status !== 'Completed').length === 0 && (
            <div className="col-span-full py-12 bg-gray-50 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-gray-400">
              <Package size={48} className="mb-2 opacity-20" />
              <p>No active production jobs. Start by issuing material.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-left">
             <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-bold">
              <tr>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">WIP #</th>
                <th className="px-6 py-4">Product Being Made</th>
                <th className="px-6 py-4">Created At</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {wips.map(w => (
                <tr key={w.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded text-[10px] font-bold uppercase",
                      w.status === 'Completed' ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                    )}>
                      {w.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-gray-400">{w.wipNumber}</td>
                  <td className="px-6 py-4 font-bold">{w.productBeingMade}</td>
                  <td className="px-6 py-4 text-gray-400">
                    {w.createdAt ? format(w.createdAt.toDate(), 'dd MMM yyyy, HH:mm') : '...'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Issue RM Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-in flip-in-x duration-300">
            <div className="p-6 border-b flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Issue Material to Floor</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                <Plus className="rotate-45" size={24} />
              </button>
            </div>
            <form onSubmit={handleIssue} className="p-6 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Select Raw Material</label>
                  <select 
                    required
                    value={formData.itemId}
                    onChange={(e) => setFormData({...formData, itemId: e.target.value})}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-indigo-500 outline-none bg-white transition-colors"
                  >
                    <option value="">Select ingredient...</option>
                    {rmItems.map(item => (
                      <option key={item.id} value={item.id}>{item.name} (Stock: {item.currentStock})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">What are you making?</label>
                  <input 
                    required
                    value={formData.productName}
                    onChange={(e) => setFormData({...formData, productName: e.target.value})}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-indigo-500 outline-none transition-colors"
                    placeholder="e.g. TC Tip Assembly"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Quantity to Issue</label>
                  <input 
                    type="number"
                    required
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: Number(e.target.value)})}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-indigo-500 outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Remarks</label>
                  <textarea 
                    value={formData.remarks}
                    onChange={(e) => setFormData({...formData, remarks: e.target.value})}
                    rows={2}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-indigo-500 outline-none transition-colors resize-none"
                    placeholder="Batch info etc."
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all active:scale-95"
              >
                Create WIP Action
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Convert to FG Modal */}
      {isFGModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-in zoom-in duration-300">
            <div className="p-6 border-b flex items-center justify-between bg-green-50 rounded-t-2xl">
              <h2 className="text-xl font-bold text-green-800">Convert WIP to Finished Goods</h2>
              <button onClick={() => setIsFGModalOpen(false)} className="p-2 hover:bg-green-100 rounded-full text-green-800">
                <Plus className="rotate-45" size={24} />
              </button>
            </div>
            <form onSubmit={handleFGConversion} className="p-6 space-y-6">
              <div className="p-4 bg-gray-50 rounded-xl border-l-4 border-indigo-600 mb-4">
                <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Source WIP Action</p>
                <div className="flex items-center gap-2 mt-1">
                  <Wrench size={16} className="text-indigo-600" />
                  <span className="font-bold text-gray-900">{selectedWIP?.productBeingMade}</span>
                </div>
              </div>

              <div className="space-y-4">
                 <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Select Resulting FG Item</label>
                  <select 
                    required
                    value={fgData.fgItemId}
                    onChange={(e) => setFGData({...fgData, fgItemId: e.target.value})}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-green-500 outline-none bg-white font-medium"
                  >
                    <option value="">Select Target FG...</option>
                    {fgItems.map(item => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Final Quantity Produced</label>
                  <input 
                    type="number"
                    required
                    min="1"
                    value={fgData.quantity}
                    onChange={(e) => setFGData({...fgData, quantity: Number(e.target.value)})}
                    className="w-full border-2 border-gray-100 rounded-xl p-3 focus:border-green-500 outline-none"
                  />
                  <p className="text-[10px] text-gray-400 mt-1 italic">Note: Any difference from WIP qty will be factored as scrap/rejection.</p>
                </div>
              </div>

              <button 
                type="submit"
                className="w-full px-6 py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 shadow-lg shadow-green-100 transition-all active:scale-95"
              >
                Complete & Move to FG Store
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
