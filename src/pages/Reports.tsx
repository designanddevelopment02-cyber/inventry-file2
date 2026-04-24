import React, { useState, useEffect } from 'react';
import { FileText, Download, ArrowRightLeft, Package, Truck } from 'lucide-react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Item, StockTransaction, Dispatch } from '../types';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

export const Reports: React.FC = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [activeTab, setActiveTab] = useState<'stock' | 'movement' | 'dispatch'>('stock');

  useEffect(() => {
    onSnapshot(collection(db, 'items'), (snap) => setItems(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item))));
    onSnapshot(query(collection(db, 'transactions'), orderBy('date', 'desc')), (snap) => setTransactions(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as StockTransaction))));
    onSnapshot(query(collection(db, 'dispatches'), orderBy('date', 'desc')), (snap) => setDispatches(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Dispatch))));
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-gray-900 leading-tight">Operational Insights</h1>
          <p className="text-gray-500 font-medium text-sm">Deep dive into stock cycles and performance</p>
        </div>
        <button className="flex items-center gap-2 px-8 py-4 bg-white border border-gray-100 rounded-2xl text-xs font-black text-gray-600 hover:bg-gray-50 transition-all shadow-sm uppercase tracking-widest">
          <Download size={16} strokeWidth={3} />
          Export to CSV
        </button>
      </div>

      <div className="flex bg-gray-100 p-1.5 rounded-[2rem] w-fit border border-gray-200">
        {[
          { id: 'stock', label: 'Current Inventory', icon: Package },
          { id: 'movement', label: 'Movement Logs', icon: ArrowRightLeft },
          { id: 'dispatch', label: 'Dispatch Track', icon: Truck },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-3 px-6 py-3 rounded-[1.5rem] text-[10px] uppercase tracking-widest font-black transition-all",
              activeTab === tab.id ? "bg-white text-blue-600 shadow-xl shadow-blue-100/50" : "text-gray-400 hover:text-gray-600"
            )}
          >
            <tab.icon size={16} strokeWidth={3} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === 'stock' && (
            <table className="w-full text-left">
              <thead className="bg-gray-50/50 text-[10px] uppercase text-gray-400 font-black tracking-widest border-b border-gray-50">
                <tr>
                  <th className="px-8 py-5">Code</th>
                  <th className="px-8 py-5">Asset Name</th>
                  <th className="px-8 py-5">Category</th>
                  <th className="px-8 py-5 text-right">Physical Stock</th>
                  <th className="px-8 py-5">Critical Level</th>
                  <th className="px-8 py-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm">
                {items.map(item => (
                  <tr key={item.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-8 py-6 font-mono text-[10px] font-black text-gray-400">{item.itemCode}</td>
                    <td className="px-8 py-6 font-black text-gray-900">{item.name}</td>
                    <td className="px-8 py-6 text-gray-500 font-bold text-xs uppercase tracking-tighter">{item.category}</td>
                    <td className={cn(
                      "px-8 py-6 text-right font-black text-xl tracking-tighter",
                      item.currentStock <= item.minStockLevel ? "text-red-600" : "text-gray-900"
                    )}>
                      {item.currentStock} <span className="text-[10px] text-gray-400 uppercase font-black">{item.unit}</span>
                    </td>
                    <td className="px-8 py-6 text-gray-400 font-black text-xs">{item.minStockLevel}</td>
                    <td className="px-8 py-6">
                      <span className={cn(
                        "px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                        item.currentStock <= item.minStockLevel ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"
                      )}>
                        {item.currentStock <= item.minStockLevel ? 'Restock Required' : 'Operational'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'movement' && (
            <table className="w-full text-left">
              <thead className="bg-gray-50/50 text-[10px] uppercase text-gray-400 font-black tracking-widest border-b border-gray-50">
                <tr>
                  <th className="px-8 py-5">Type</th>
                  <th className="px-8 py-5">Time</th>
                  <th className="px-8 py-5">Involved Item</th>
                  <th className="px-8 py-5">Quantity</th>
                  <th className="px-8 py-5">Operator</th>
                  <th className="px-8 py-5">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm">
                {transactions.map(tx => (
                  <tr key={tx.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-8 py-6">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                        tx.type === 'GRN' ? 'bg-green-50 text-green-700 border-green-100' : 
                        tx.type === 'Dispatch' ? 'bg-orange-50 text-orange-700 border-orange-100' : 'bg-blue-50 text-blue-700 border-blue-100'
                      )}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-gray-400 font-black text-[10px] tracking-widest uppercase">
                      {tx.date ? format(tx.date.toDate(), 'dd MMM • HH:mm') : 'PENDING'}
                    </td>
                    <td className="px-8 py-6 font-black text-gray-900">{tx.itemName}</td>
                    <td className={cn(
                      "px-8 py-6 font-black text-xl tracking-tighter",
                      ['GRN', 'FG Conversion'].includes(tx.type) ? "text-green-600" : "text-red-600"
                    )}>
                      {['GRN', 'FG Conversion'].includes(tx.type) ? '+' : '-'}{tx.quantity}
                    </td>
                    <td className="px-8 py-6 text-gray-500 font-bold text-xs">{tx.performedBy}</td>
                    <td className="px-8 py-6 font-mono text-[10px] text-gray-400 font-black uppercase">{tx.reference || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'dispatch' && (
            <table className="w-full text-left">
              <thead className="bg-gray-50/50 text-[10px] uppercase text-gray-400 font-black tracking-widest border-b border-gray-50">
                <tr>
                  <th className="px-8 py-5">Ref #</th>
                  <th className="px-8 py-5">Customer Entity</th>
                  <th className="px-8 py-5">Product Involved</th>
                  <th className="px-8 py-5">Volume</th>
                  <th className="px-8 py-5">Lifecycle</th>
                  <th className="px-8 py-5">Log Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm">
                {dispatches.map(d => (
                  <tr key={d.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-8 py-6 font-mono text-[10px] font-black text-blue-600 tracking-wider">#{d.dispatchNumber}</td>
                    <td className="px-8 py-6 font-black text-gray-900">{d.customerName}</td>
                    <td className="px-8 py-6 text-gray-500 font-bold text-xs">{d.itemName}</td>
                    <td className="px-8 py-6 font-black text-xl tracking-tighter text-gray-900">{d.quantity}</td>
                    <td className="px-8 py-6">
                      <span className={cn(
                        "px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                        d.status === 'Dispatched' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-yellow-50 text-yellow-700 border-yellow-100'
                      )}>
                        {d.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-gray-400 font-black text-[10px] tracking-widest uppercase">
                      {d.date ? format(d.date.toDate(), 'dd MMM yyyy') : '...'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
