import React, { useState, useEffect, useMemo } from 'react';
import { 
  Leaf, 
  ShoppingCart, 
  User, 
  Trash2, 
  Plus, 
  Search,
  ChevronRight,
  TrendingUp,
  Package,
  Calendar,
  History,
  LayoutDashboard,
  X,
  Check,
  Printer
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Crop, BillItem, FarmerBill, DEFAULT_CROPS } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'billing' | 'inventory' | 'history'>('dashboard');
  const [crops, setCrops] = useState<Crop[]>(() => {
    const saved = localStorage.getItem('agribill_crops');
    return saved ? JSON.parse(saved) : DEFAULT_CROPS;
  });
  const [bills, setBills] = useState<FarmerBill[]>(() => {
    const saved = localStorage.getItem('agribill_bills');
    return saved ? JSON.parse(saved) : [];
  });

  // Billing State
  const [farmerName, setFarmerName] = useState('');
  const [selectedCropId, setSelectedCropId] = useState('');
  const [quantity, setQuantity] = useState<number>(0);
  const [currentBillItems, setCurrentBillItems] = useState<BillItem[]>([]);
  const [historySearch, setHistorySearch] = useState('');

  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null);
  const [newCropData, setNewCropData] = useState({ name: '', price: 0, unit: 'kg' });

  // LocalStorage Sync
  useEffect(() => {
    localStorage.setItem('agribill_crops', JSON.stringify(crops));
  }, [crops]);

  useEffect(() => {
    localStorage.setItem('agribill_bills', JSON.stringify(bills));
  }, [bills]);

  const openCropModal = (crop?: Crop) => {
    if (crop) {
      setEditingCrop(crop);
      setNewCropData({ name: crop.name, price: crop.pricePerUnit, unit: crop.unit });
    } else {
      setEditingCrop(null);
      setNewCropData({ name: '', price: 0, unit: 'kg' });
    }
    setIsCropModalOpen(true);
  };

  const handleSaveCrop = () => {
    if (!newCropData.name || newCropData.price <= 0) return;

    if (editingCrop) {
      setCrops(crops.map(c => c.id === editingCrop.id ? { ...c, name: newCropData.name, pricePerUnit: newCropData.price, unit: newCropData.unit } : c));
    } else {
      setCrops([...crops, { id: crypto.randomUUID(), name: newCropData.name, pricePerUnit: newCropData.price, unit: newCropData.unit }]);
    }
    setIsCropModalOpen(false);
  };

  const addToBill = () => {
    if (!selectedCropId || quantity <= 0) return;
    const crop = crops.find(c => c.id === selectedCropId);
    if (!crop) return;

    const newItem: BillItem = {
      id: crypto.randomUUID(),
      cropId: crop.id,
      cropName: crop.name,
      quantity,
      pricePerUnit: crop.pricePerUnit,
      total: quantity * crop.pricePerUnit
    };

    setCurrentBillItems([...currentBillItems, newItem]);
    setSelectedCropId('');
    setQuantity(0);
  };

  const removeFromBill = (id: string) => {
    setCurrentBillItems(currentBillItems.filter(item => item.id !== id));
  };

  const finalizeBill = () => {
    if (!farmerName || currentBillItems.length === 0) return;

    const newBill: FarmerBill = {
      id: `INV-${Date.now()}`,
      farmerName,
      date: new Date().toLocaleDateString(),
      items: currentBillItems,
      grandTotal: currentBillItems.reduce((sum, item) => sum + item.total, 0),
      status: 'completed'
    };

    setBills([newBill, ...bills]);
    setCurrentBillItems([]);
    setFarmerName('');
    setActiveTab('history');
  };

  const stats = useMemo(() => {
    const totalRevenue = bills.reduce((sum, b) => sum + b.grandTotal, 0);
    const totalTransactions = bills.length;
    const uniqueCrops = new Set(bills.flatMap(b => b.items.map(i => i.cropId))).size;
    return { totalRevenue, totalTransactions, uniqueCrops };
  }, [bills]);

  const generatePDF = (bill: FarmerBill) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(77, 124, 15); // Sag Green
    doc.text('AgriBill Invoice', 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Invoice ID: ${bill.id}`, 14, 30);
    doc.text(`Date: ${bill.date}`, 14, 35);
    
    // Farmer Info
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text('Bill To:', 14, 45);
    doc.setFontSize(14);
    doc.text(bill.farmerName, 14, 52);
    
    // Table
    autoTable(doc, {
      startY: 60,
      head: [['Crop Name', 'Quantity', 'Price/Unit', 'Subtotal']],
      body: bill.items.map(item => [
        item.cropName,
        item.quantity.toString(),
        `INR ${item.pricePerUnit.toLocaleString()}`,
        `INR ${item.total.toLocaleString()}`
      ]),
      headStyles: { fillColor: [77, 124, 15] },
      theme: 'striped',
    });
    
    // Total
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`Grand Total: INR ${bill.grandTotal.toLocaleString()}`, 140, finalY);
    
    // Footer
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(150);
    doc.text('Generated by AgriBill System', 14, doc.internal.pageSize.height - 10);
    
    doc.save(`${bill.farmerName}_Bill_${bill.id}.pdf`);
  };

  return (
    <div className="min-h-screen bg-[#FDFCF9] text-[#2D2D2D] font-sans pb-20 md:pb-0">
      {/* Navigation Rail */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#E5E7EB] px-6 py-3 flex justify-around items-center z-50 md:top-0 md:bottom-auto md:flex-col md:w-20 md:h-full md:border-t-0 md:border-r">
        <div className="hidden md:flex mb-8 mt-4 text-[#4d7c0f]">
          <Leaf size={32} fill="currentColor" strokeWidth={1.5} />
        </div>
        
        <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard size={24} />} label="Home" />
        <NavButton active={activeTab === 'billing'} onClick={() => setActiveTab('billing')} icon={<ShoppingCart size={24} />} label="Bill" />
        <NavButton active={activeTab === 'inventory'} onClick={() => setActiveTab('inventory')} icon={<Package size={24} />} label="Crops" />
        <NavButton active={activeTab === 'history'} onClick={() => setActiveTab('history')} icon={<History size={24} />} label="History" />
      </nav>

      {/* Main Content */}
      <main className="md:ml-20 p-4 md:p-8 max-w-6xl mx-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-[#1A2E05]">AgriBill</h1>
            <p className="text-sm text-[#6B7280]">Streamlined Farmer Accounting</p>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-sm bg-[#ECF3E9] px-3 py-1.5 rounded-full text-[#3F6212] font-medium border border-[#D9E3D4]">
            <Calendar size={14} />
            {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Total Market Value" value={`₹${stats.totalRevenue.toLocaleString()}`} icon={<TrendingUp className="text-green-600" />} />
                <StatCard title="Total Bills" value={stats.totalTransactions.toString()} icon={<ShoppingCart className="text-blue-600" />} />
                <StatCard title="Active Crops" value={stats.uniqueCrops.toString()} icon={<Package className="text-orange-600" />} />
              </div>

              {/* Recent Actions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#F3F4F6]">
                  <h2 className="text-xl font-serif font-bold mb-4 flex items-center gap-2">
                    <Plus size={20} className="text-[#4d7c0f]" /> 
                    Quick Actions
                  </h2>
                  <div className="space-y-4">
                    <motion.button 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab('billing')}
                      className="w-full flex items-center justify-between p-4 bg-[#F9FAFB] hover:bg-[#F3F4F6] rounded-2xl group transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="bg-[#ECF3E9] p-2 rounded-xl text-[#3F6212]"><ShoppingCart size={20} /></div>
                        <span className="font-medium">Create New Bill</span>
                      </div>
                      <ChevronRight size={18} className="text-[#9CA3AF] group-hover:translate-x-1 transition-transform" />
                    </motion.button>
                    <motion.button 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab('inventory')}
                      className="w-full flex items-center justify-between p-4 bg-[#F9FAFB] hover:bg-[#F3F4F6] rounded-2xl group transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="bg-[#FEF3C7] p-2 rounded-xl text-[#B45309]"><Package size={20} /></div>
                        <span className="font-medium">Update Crop Prices</span>
                      </div>
                      <ChevronRight size={18} className="text-[#9CA3AF] group-hover:translate-x-1 transition-transform" />
                    </motion.button>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#F3F4F6]">
                  <h2 className="text-xl font-serif font-bold mb-4">Latest Transactions</h2>
                  <div className="space-y-3">
                    {bills.slice(0, 3).map(bill => (
                      <div key={bill.id} className="flex justify-between items-center p-3 border-b border-[#F3F4F6]">
                        <div>
                          <p className="font-medium text-sm">{bill.farmerName}</p>
                          <p className="text-xs text-[#9CA3AF]">{bill.date}</p>
                        </div>
                        <p className="font-bold text-[#3F6212]">₹{bill.grandTotal.toLocaleString()}</p>
                      </div>
                    ))}
                    {bills.length === 0 && <p className="text-center text-[#9CA3AF] py-6 text-sm">No transactions yet.</p>}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'billing' && (
            <motion.div 
              key="billing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-8"
            >
              {/* Add Item Section */}
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#F3F4F6]">
                  <h2 className="text-xl font-serif font-bold mb-6">Create Invoice</h2>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider block mb-2 text-left">Farmer Name</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" size={18} />
                        <input 
                          type="text" 
                          value={farmerName}
                          onChange={(e) => setFarmerName(e.target.value)}
                          placeholder="Enter name"
                          className="w-full pl-10 pr-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl focus:ring-2 focus:ring-[#4d7c0f] focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider block mb-2 text-left">Select Crop</label>
                        <select 
                          value={selectedCropId}
                          onChange={(e) => setSelectedCropId(e.target.value)}
                          className="w-full px-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl outline-none focus:ring-2 focus:ring-[#4d7c0f]"
                        >
                          <option value="">Choose...</option>
                          {crops.map(crop => (
                            <option key={crop.id} value={crop.id}>{crop.name} (₹{crop.pricePerUnit}/{crop.unit})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider block mb-2 text-left">Quantity</label>
                        <input 
                          type="number" 
                          value={quantity || ''}
                          onChange={(e) => setQuantity(Number(e.target.value))}
                          placeholder="0"
                          className="w-full px-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl outline-none focus:ring-2 focus:ring-[#4d7c0f]"
                        />
                      </div>
                    </div>

                    <motion.button 
                      whileHover={{ scale: 1.02, backgroundColor: '#3F6212' }}
                      whileTap={{ scale: 0.98 }}
                      onClick={addToBill}
                      disabled={!selectedCropId || quantity <= 0}
                      className="w-full py-3 bg-[#4d7c0f] text-white rounded-2xl font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 mt-4"
                    >
                      <Plus size={20} />
                      Add to Bill
                    </motion.button>
                  </div>
                </div>
              </div>

              {/* Bill Summary Section */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#F3F4F6] flex flex-col h-full min-h-[500px]">
                <h2 className="text-xl font-serif font-bold mb-6 flex justify-between items-center text-left">
                  Live Bill
                  <span className="text-xs font-sans bg-[#F3F4F6] px-2 py-1 rounded">Draft</span>
                </h2>

                <div className="flex-grow overflow-y-auto space-y-3 mb-6 pr-2">
                  {currentBillItems.map(item => (
                    <motion.div 
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      key={item.id} 
                      className="flex justify-between items-center p-3 bg-[#F9FAFB] rounded-2xl group"
                    >
                      <div className="text-left">
                        <p className="font-bold text-sm">{item.cropName}</p>
                        <p className="text-xs text-[#6B7280]">{item.quantity} units @ ₹{item.pricePerUnit}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="font-bold text-[#4d7c0f]">₹{item.total.toLocaleString()}</p>
                        <motion.button 
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => removeFromBill(item.id)}
                          className="p-1.5 text-[#EF4444] hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <X size={16} />
                        </motion.button>
                      </div>
                    </motion.div>
                  ))}
                  {currentBillItems.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-[#9CA3AF] py-12">
                      <ShoppingCart size={48} strokeWidth={1} className="mb-4 text-[#D1D5DB]" />
                      <p>Your bill is empty</p>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#F3F4F6] pt-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[#6B7280]">Grand Total</span>
                    <span className="text-2xl font-serif font-bold text-[#1A2E05]">
                      ₹{currentBillItems.reduce((s, i) => s + i.total, 0).toLocaleString()}
                    </span>
                  </div>
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={finalizeBill}
                    disabled={!farmerName || currentBillItems.length === 0}
                    className="w-full py-4 bg-[#1A2E05] text-white rounded-2xl font-bold hover:bg-black disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-lg shadow-[#1a2e0520]"
                  >
                    Finish & Save Bill
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'inventory' && (
            <motion.div 
              key="inventory"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-white p-4 md:p-6 rounded-3xl shadow-sm border border-[#F3F4F6]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                  <h2 className="text-2xl font-serif font-bold text-left">Crop Directory</h2>
                  <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => openCropModal()}
                    className="flex items-center gap-2 px-4 py-2 bg-[#4d7c0f] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#3F6212] transition-colors"
                  >
                    <Plus size={18} /> Add Crop
                  </motion.button>
                </div>

                <div className="overflow-x-auto -mx-4 md:mx-0">
                  <table className="w-full text-left">
                    <thead className="bg-[#F9FAFB] text-[#6B7280] text-[10px] uppercase tracking-widest font-bold">
                      <tr>
                        <th className="px-6 py-4 rounded-tl-xl">Crop Name</th>
                        <th className="px-6 py-4 text-center">Unit</th>
                        <th className="px-6 py-4 text-right">Price per Unit</th>
                        <th className="px-6 py-4 rounded-tr-xl text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {crops.map(crop => (
                        <tr key={crop.id} className="hover:bg-[#FCFDFB] transition-colors group">
                          <td className="px-6 py-4 font-bold">{crop.name}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="bg-[#F3F4F6] px-2 py-1 rounded text-[10px] font-bold text-[#4B5563]">
                              {crop.unit.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right font-serif font-medium">₹{crop.pricePerUnit.toLocaleString()}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-3">
                              <button 
                                onClick={() => openCropModal(crop)}
                                className="text-[#4d7c0f] hover:underline text-[10px] font-bold"
                              >
                                EDIT
                              </button>
                              <button 
                                onClick={() => {
                                  if(confirm(`Remove ${crop.name}?`)) setCrops(crops.filter(c => c.id !== crop.id));
                                }}
                                className="text-[#EF4444] opacity-0 group-hover:opacity-100 transition-opacity"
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
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div 
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                <h2 className="text-2xl font-serif font-bold text-left">Transaction History</h2>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" size={16} />
                  <input 
                    type="text" 
                    placeholder="Search farmer..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-white border border-[#E5E7EB] rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#4d7c0f]"
                  />
                </div>
              </div>

              {bills.filter(b => b.farmerName.toLowerCase().includes(historySearch.toLowerCase())).map(bill => (
                <div key={bill.id} className="bg-white p-6 rounded-3xl shadow-sm border border-[#F3F4F6] relative overflow-hidden text-left">
                  <div className="absolute top-0 right-0 p-4">
                    <span className="bg-[#ECF3E9] text-[#3F6212] flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border border-[#D9E3D4]">
                      <Check size={12} /> {bill.status.toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="flex flex-col md:flex-row justify-between mb-6">
                    <div>
                      <p className="text-[10px] uppercase font-bold tracking-widest text-[#9CA3AF] mb-1">Invoice {bill.id}</p>
                      <h3 className="text-xl font-bold">{bill.farmerName}</h3>
                      <p className="text-sm text-[#6B7280]">{bill.date}</p>
                    </div>
                    <div className="mt-4 md:mt-0 text-left md:text-right">
                      <p className="text-[10px] uppercase font-bold tracking-widest text-[#9CA3AF]">Total Value</p>
                      <p className="text-2xl font-serif font-bold text-[#1A2E05]">₹{bill.grandTotal.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="bg-[#F9FAFB] rounded-2xl p-4 space-y-2">
                    {bill.items.map(item => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span className="text-[#4B5563]">{item.cropName} ({item.quantity} units)</span>
                        <span className="font-medium">₹{item.total.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 flex justify-end gap-3">
                    <motion.button 
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setBills(bills.filter(b => b.id !== bill.id))}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-xl"
                    >
                      <Trash2 size={16} />
                    </motion.button>
                    <motion.button 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => generatePDF(bill)}
                      className="flex items-center gap-2 text-xs font-bold bg-[#F3F4F6] hover:bg-[#E5E7EB] px-4 py-2 rounded-xl transition-all"
                    >
                      <Printer size={16} /> Save as PDF
                    </motion.button>
                  </div>
                </div>
              ))}
              {bills.length === 0 && (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-[#D1D5DB] text-[#9CA3AF]">
                  <History size={48} className="mx-auto mb-4 opacity-50" />
                  <p>No transactions recorded yet.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Action Button (Mobile Only) */}
      {activeTab !== 'billing' && (
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setActiveTab('billing')}
          className="md:hidden fixed bottom-24 right-6 w-14 h-14 bg-[#4d7c0f] text-white rounded-full shadow-lg flex items-center justify-center z-40"
        >
          <Plus size={28} />
        </motion.button>
      )}

      {/* Crop Management Modal */}
      <AnimatePresence>
        {isCropModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCropModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 overflow-hidden"
            >
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-serif font-bold">{editingCrop ? 'Edit Crop' : 'Add New Crop'}</h3>
                  <motion.button 
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setIsCropModalOpen(false)} 
                    className="p-2 hover:bg-[#F3F4F6] rounded-full transition-colors"
                  >
                    <X size={20} />
                  </motion.button>
                </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-[#6B7280] uppercase tracking-widest block mb-2">Crop Name</label>
                  <input 
                    type="text" 
                    value={newCropData.name}
                    onChange={(e) => setNewCropData({ ...newCropData, name: e.target.value })}
                    className="w-full px-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl outline-none focus:ring-2 focus:ring-[#4d7c0f]"
                    placeholder="e.g. Wheat"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-[#6B7280] uppercase tracking-widest block mb-2">Price (₹)</label>
                    <input 
                      type="number" 
                      value={newCropData.price || ''}
                      onChange={(e) => setNewCropData({ ...newCropData, price: Number(e.target.value) })}
                      className="w-full px-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl outline-none focus:ring-2 focus:ring-[#4d7c0f]"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#6B7280] uppercase tracking-widest block mb-2">Unit</label>
                    <select 
                      value={newCropData.unit}
                      onChange={(e) => setNewCropData({ ...newCropData, unit: e.target.value })}
                      className="w-full px-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl outline-none focus:ring-2 focus:ring-[#4d7c0f]"
                    >
                      <option value="kg">KG</option>
                      <option value="quintal">QUINTAL</option>
                      <option value="ton">TON</option>
                    </select>
                  </div>
                </div>

                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSaveCrop}
                  className="w-full py-4 bg-[#4d7c0f] text-white rounded-2xl font-bold shadow-lg shadow-[#4d7c0f20] mt-4"
                >
                  {editingCrop ? 'Update Crop' : 'Create Crop'}
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <motion.button 
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`flex flex-col items-center gap-1 p-2 rounded-2xl transition-all duration-300 md:w-14 md:h-14 md:justify-center ${
        active 
          ? 'text-[#4d7c0f] bg-[#ECF3E9] md:scale-110 shadow-sm' 
          : 'text-[#9CA3AF] hover:text-[#4d7c0f] hover:bg-[#F9FAFB]'
      }`}
    >
      {icon}
      <span className="text-[10px] font-bold md:hidden">{label.toUpperCase()}</span>
    </motion.button>
  );
}

function StatCard({ title, value, icon }: { title: string, value: string, icon: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#F3F4F6] flex items-center justify-between">
      <div className="text-left">
        <p className="text-[10px] font-bold text-[#6B7280] uppercase tracking-widest mb-1">{title}</p>
        <p className="text-2xl font-serif font-black text-[#1A2E05]">{value}</p>
      </div>
      <div className="bg-[#F9FAFB] p-3 rounded-2xl">
        {icon}
      </div>
    </div>
  );
}
