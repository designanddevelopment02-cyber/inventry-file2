export type Category = 'Raw Material' | 'WIP' | 'Finished Goods' | 'Consumable' | 'Machine';
export type WIPStatus = 'Not Started' | 'In Progress' | 'Hold' | 'Completed';
export type DispatchStatus = 'Pending' | 'Packed' | 'Dispatched';
export type DispatchType = 'Customer' | 'Sample' | 'Demo';
export type TransactionType = 'GRN' | 'Production Issue' | 'WIP Update' | 'FG Conversion' | 'Dispatch' | 'Stock Adjustment';
export type UserRole = 'Admin' | 'Stores' | 'Production' | 'Purchase';

export interface Item {
  id?: string;
  itemCode: string;
  name: string;
  category: Category;
  unit: string;
  minStockLevel: number;
  currentStock: number;
  location: string;
  status: 'Active' | 'Inactive';
  lastUpdated: any; // Firestore Timestamp
}

export interface Supplier {
  id?: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface StockTransaction {
  id?: string;
  type: TransactionType;
  date: any; // Firestore Timestamp
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  fromLocation?: string;
  toLocation?: string;
  reference?: string;
  performedBy: string;
  remarks?: string;
}

export interface WIPEntry {
  id?: string;
  wipNumber: string;
  productBeingMade: string;
  quantity: number;
  status: WIPStatus;
  rawMaterials: { itemId: string; name: string; quantity: number }[];
  remarks?: string;
  createdAt: any; // Firestore Timestamp
}

export interface Dispatch {
  id?: string;
  dispatchNumber: string;
  date: any; // Firestore Timestamp
  customerName: string;
  salesOrderRef?: string;
  itemId: string;
  itemName: string;
  quantity: number;
  type: DispatchType;
  status: DispatchStatus;
  remarks?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  name: string;
}
