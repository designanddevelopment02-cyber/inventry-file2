import React, { useEffect, useState } from 'react';
import { 
  TrendingUp, 
  AlertTriangle, 
  ShoppingCart, 
  Truck, 
  Plus, 
  ArrowRightLeft, 
  Wrench,
  Package
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Item, WIPEntry, Dispatch } from '../types';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';

export const Dashboard: React.FC = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [wips, setWips] = useState<WIPEntry[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubItems = onSnapshot(collection(db, 'items'), (snap) => {
      setItems(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Item)));
      setLoading(false);
    });

    const unsubWip = onSnapshot(query(collection(db, 'wip'), where('status', '!=', 'Completed')), (snap) => {
      setWips(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WIPEntry)));
    });

    const unsubDispatch = onSnapshot(query(collection(db, 'dispatches'), where('status', '==', 'Pending')), (snap) => {
      setDispatches(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Dispatch)));
    });

    return () => {
      unsubItems();
      unsubWip();
      unsubDispatch();
    };
  }, []);

  const lowStockItems = items.filter(item => item.currentStock <= item.minStockLevel);
  const totalRawMaterials = items.filter(i => i.category === 'Raw Material').length;
  const totalFG = items.filter(i => i.category === 'Finished Goods').length;

  const stats = [
    { label: 'Total Inventory Items', value: items.length, icon: Package, bgColor: 'bg-blue-50', textColor: 'text-blue-600' },
    { label: 'Low Stock Alerts', value: lowStockItems.length, icon: AlertTriangle, bgColor: 'bg-orange-50', textColor: 'text-orange-600' },
    { label: 'Active WIP', value: wips.length, icon: Wrench, bgColor: 'bg-indigo-50', textColor: 'text-indigo-600' },
    { label: 'Pending Dispatches', value: dispatches.length, icon: Truck, bgColor: 'bg-green-50', textColor: 'text-green-600' },
  ];

  const quickActions = [
    { label: 'Add GRN', path: '/stock-in', color: 'blue' },
    { label: 'Issue to Production', path: '/production', color: 'indigo' },
    { label: 'Update WIP', path: '/production', color: 'purple' },
    { label: 'Convert to FG', path: '/production', color: 'green' },
    { label: 'Create Dispatch', path: '/stock-out', color: 'orange' },
  ];

  if (loading) {
    return <div className="animate-pulse flex flex-col gap-8">
      <div className="h-32 bg-gray-200 rounded-xl" />
      <div className="grid grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-gray-200 rounded-xl" />)}
      </div>
    </div>;
  }

  return (
    <div className="space-y-8 pb-10">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Daily Control Dashboard</h1>
        <p className="text-gray-500">Real-time overview of Vsmart operations</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-start gap-4 hover:shadow-xl hover:shadow-blue-100/20 transition-all group">
            <div className={cn("p-4 rounded-2xl transition-colors", stat.bgColor, stat.textColor)}>
              <stat.icon size={28} />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest font-black text-gray-400 mb-1">{stat.label}</p>
              <h3 className="text-3xl font-black text-gray-900 leading-none">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-black text-gray-900">Quick Operations</h2>
          <div className="h-1 w-20 bg-blue-600 rounded-full" />
        </div>
        <div className="flex flex-wrap gap-4">
          {quickActions.map((action) => (
            <button
              key={action.label}
              onClick={() => navigate(action.path)}
              className={cn(
                "flex items-center gap-3 px-8 py-4 rounded-2xl font-black text-sm transition-all shadow-lg active:scale-95",
                action.color === 'blue' && "bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700",
                action.color === 'orange' && "bg-orange-500 text-white shadow-orange-200 hover:bg-orange-600",
                action.color === 'indigo' && "bg-indigo-600 text-white shadow-indigo-200 hover:bg-indigo-700",
                action.color === 'purple' && "bg-purple-600 text-white shadow-purple-200 hover:bg-purple-700",
                action.color === 'green' && "bg-green-600 text-white shadow-green-200 hover:bg-green-700",
              )}
            >
              <Plus size={20} strokeWidth={3} />
              {action.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Low Stock Table */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
            <h2 className="text-lg font-black flex items-center gap-3">
              <AlertTriangle className="text-orange-500" size={24} />
              Low Stock Alerts
            </h2>
            <span className="text-[10px] font-black px-4 py-1.5 bg-red-100 text-red-600 rounded-full uppercase tracking-widest">
              {lowStockItems.length} Critical
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-white text-[10px] uppercase text-gray-400 font-black tracking-widest border-b border-gray-50">
                <tr>
                  <th className="px-8 py-4">Item Name</th>
                  <th className="px-8 py-4">Current</th>
                  <th className="px-8 py-4">Min Level</th>
                  <th className="px-8 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm">
                {lowStockItems.length > 0 ? (
                  lowStockItems.map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-8 py-5 font-bold text-gray-900">{item.name}</td>
                      <td className="px-8 py-5 text-red-600 font-black tracking-tighter text-lg">{item.currentStock} <span className="text-[10px] font-bold text-gray-400 uppercase">{item.unit}</span></td>
                      <td className="px-8 py-5 text-gray-400 font-medium">{item.minStockLevel} {item.unit}</td>
                      <td className="px-8 py-5">
                        <button 
                          onClick={() => navigate('/stock-in')}
                          className="text-[10px] uppercase tracking-widest font-black text-blue-600 hover:text-blue-800"
                        >
                          Reorder
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-8 py-12 text-center text-gray-400 font-medium italic">All stock levels are optimal.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Dispatches */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
            <h2 className="text-lg font-black flex items-center gap-3">
              <Truck className="text-blue-600" size={24} />
              Recent Pending Dispatches
            </h2>
            <button 
              onClick={() => navigate('/reports')}
              className="text-[10px] uppercase tracking-widest font-black text-blue-600 hover:text-blue-800"
            >
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-white text-[10px] uppercase text-gray-400 font-black tracking-widest border-b border-gray-50">
                <tr>
                  <th className="px-8 py-4">Customer</th>
                  <th className="px-8 py-4">Product</th>
                  <th className="px-8 py-4">Qty</th>
                  <th className="px-8 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm">
                {dispatches.length > 0 ? (
                  dispatches.slice(0, 5).map((d) => (
                    <tr key={d.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-8 py-5 font-bold text-gray-900">{d.customerName}</td>
                      <td className="px-8 py-5 text-gray-500 font-medium">{d.itemName}</td>
                      <td className="px-8 py-5 font-black text-gray-900 tracking-tighter text-lg">{d.quantity}</td>
                      <td className="px-8 py-5">
                         <span className="px-4 py-1 bg-yellow-50 text-yellow-700 rounded-full text-[10px] font-black uppercase tracking-widest border border-yellow-100">
                          {d.status}
                         </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-8 py-12 text-center text-gray-400 font-medium italic">No pending dispatches.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
