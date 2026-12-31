import { Leaf, ShoppingCart, User, IndianRupee, Trash2, Plus, Search, ArrowRight, History, Settings, LayoutDashboard, X, Check, Printer } from 'lucide-react';

export type Crop = {
  id: string;
  name: string;
  unit: string; // e.g., "kg", "quintal", "ton"
  pricePerUnit: number;
};

export type BillItem = {
  id: string;
  cropId: string;
  cropName: string;
  quantity: number;
  pricePerUnit: number;
  total: number;
};

export type FarmerBill = {
  id: string;
  farmerName: string;
  date: string;
  items: BillItem[];
  grandTotal: number;
  status: 'draft' | 'completed' | 'paid';
};

export const DEFAULT_CROPS: Crop[] = [
  { id: '1', name: 'Wheat', unit: 'quintal', pricePerUnit: 2125 },
  { id: '2', name: 'Rice (Basmati)', unit: 'kg', pricePerUnit: 85 },
  { id: '3', name: 'Corn', unit: 'quintal', pricePerUnit: 1960 },
  { id: '4', name: 'Sugarcane', unit: 'ton', pricePerUnit: 3150 },
  { id: '5', name: 'Cotton', unit: 'quintal', pricePerUnit: 6620 },
];
