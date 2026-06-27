import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  collection, 
  setDoc, 
  deleteDoc, 
  onSnapshot 
} from 'firebase/firestore';

const SEED_PRODUCTS = [
  {
    id: "prod-1",
    name: "Atelier Silk Slip Dress",
    images: ["https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=500&q=80", "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=500&q=80"],
    category: "Tops",
    subcategory: "Dresses",
    sku: "ATL-SLK-DRS-01",
    description: "A beautifully biased-cut premium Mulberry silk slip dress with delicate adjustable shoulder straps.",
    originalPrice: 295,
    salePrice: 245,
    costPrice: 65,
    profitMargin: 73.47,
    tags: ["silk", "minimal", "essential", "evening", "atelier"],
    saleType: "Season Sale", // Season Sale | Flash Sale | Clearance | None
    sizes: ["XS", "S", "M", "L"],
    colors: ["#0F0F0F", "#E6D8D2", "#D4AF37"],
    stockQuantity: 42,
    lowStockAlert: 10,
    status: "In Stock",
    featured: true,
    newArrival: true,
    bestSeller: false,
    viewCount: 1420,
    trending: "Yes",
    gender: "Female"
  },
  {
    id: "prod-2",
    name: "Minimalist Cashmere Crewneck",
    images: ["https://images.unsplash.com/photo-1574164904299-3a102b110380?w=500&q=80"],
    category: "Tops",
    subcategory: "Knitwear",
    sku: "MIN-CSH-CRW-02",
    description: "Woven from exceptional ultra-soft 100% Mongolian cashmere. Exceptional warmth and timeless layering.",
    originalPrice: 180,
    salePrice: 180,
    costPrice: 40,
    profitMargin: 77.78,
    tags: ["cashmere", "winter", "unisex", "cozy", "luxury"],
    saleType: "None",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["#4A4A4A", "#F3F4F6", "#D1C4E9"],
    stockQuantity: 8,
    lowStockAlert: 15,
    status: "Low Stock",
    featured: true,
    newArrival: false,
    bestSeller: true,
    viewCount: 2890,
    trending: "Yes",
    gender: "Unisex"
  },
  {
    id: "prod-3",
    name: "Classic Chelsea Leather Boot",
    images: ["https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=500&q=80"],
    category: "Collectables",
    subcategory: "Boots",
    sku: "CLS-CHL-BT-03",
    description: "Premium full-grain Italian leather boot with elasticated side panels and robust Goodyear welt construction.",
    originalPrice: 350,
    salePrice: 320,
    costPrice: 95,
    profitMargin: 70.31,
    tags: ["leather", "boot", "footwear", "handmade", "heritage"],
    saleType: "Flash Sale",
    sizes: ["M", "L", "XL"],
    colors: ["#000000", "#5C4033"],
    stockQuantity: 19,
    lowStockAlert: 5,
    status: "In Stock",
    featured: false,
    newArrival: false,
    bestSeller: true,
    viewCount: 3105,
    trending: "No",
    gender: "Male"
  },
  {
    id: "prod-4",
    name: "Oversized Tailored Blazer",
    images: ["https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500&q=80"],
    category: "Tops",
    subcategory: "Outerwear",
    sku: "OVS-TLR-BLZ-04",
    description: "Sharp shoulders and clean lines define this modern take on traditional menswear tailoring.",
    originalPrice: 240,
    salePrice: 240,
    costPrice: 55,
    profitMargin: 77.08,
    tags: ["blazer", "tailoring", "minimalist", "suits", "modern"],
    saleType: "None",
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: ["#111111", "#808080"],
    stockQuantity: 25,
    lowStockAlert: 8,
    status: "In Stock",
    featured: true,
    newArrival: true,
    bestSeller: false,
    viewCount: 1950,
    trending: "No",
    gender: "Unisex"
  }
];

const SEED_ORDERS = [
  {
    id: "ORD-9481",
    customerName: "Eleonora Vance",
    email: "eleonora.v@vogue.co",
    phone: "+1 (555) 321-4890",
    address: "742 Park Avenue, Apt 11B, New York, NY 10021",
    items: [
      { productId: "prod-1", name: "Atelier Silk Slip Dress", price: 245, quantity: 1, size: "S", color: "#E6D8D2" },
      { productId: "prod-4", name: "Oversized Tailored Blazer", price: 240, quantity: 1, size: "M", color: "#111111" }
    ],
    amount: 485,
    profit: 365,
    paymentStatus: "Paid",
    status: "Shipped",
    createdAt: "2026-06-22T14:32:00.000Z",
    loyaltyPointsEarned: 48
  },
  {
    id: "ORD-9482",
    customerName: "Jean-Paul Gaultier",
    email: "jp@hautecouture.fr",
    phone: "+33 6 1234 5678",
    address: "12 Rue du Faubourg Saint-Honoré, Paris 75008",
    items: [
      { productId: "prod-3", name: "Classic Chelsea Leather Boot", price: 320, quantity: 2, size: "L", color: "#000000" }
    ],
    amount: 640,
    profit: 450,
    paymentStatus: "Paid",
    status: "Delivered",
    createdAt: "2026-06-20T10:15:00.000Z",
    loyaltyPointsEarned: 64
  },
  {
    id: "ORD-9483",
    customerName: "Saskia de Brauw",
    email: "saskia@models.nl",
    phone: "+31 20 555 1234",
    address: "Prinsengracht 432, Amsterdam 1016 HL",
    items: [
      { productId: "prod-2", name: "Minimalist Cashmere Crewneck", price: 180, quantity: 1, size: "S", color: "#F3F4F6" }
    ],
    amount: 180,
    profit: 140,
    paymentStatus: "Pending",
    status: "Confirmed",
    createdAt: "2026-06-24T09:12:00.000Z",
    loyaltyPointsEarned: 18
  }
];

const SEED_CUSTOMERS = [
  {
    id: "cust-1",
    name: "Eleonora Vance",
    email: "eleonora.v@vogue.co",
    phone: "+1 (555) 321-4890",
    address: "742 Park Avenue, Apt 11B, New York, NY 10021",
    totalOrders: 14,
    totalSpend: 4210,
    lastPurchaseDate: "2026-06-22",
    loyaltyPoints: 420,
    status: "Active",
    notes: "Prefers gift wrapping in custom black silk ribbon."
  },
  {
    id: "cust-2",
    name: "Jean-Paul Gaultier",
    email: "jp@hautecouture.fr",
    phone: "+33 6 1234 5678",
    address: "12 Rue du Faubourg Saint-Honoré, Paris 75008",
    totalOrders: 8,
    totalSpend: 3120,
    lastPurchaseDate: "2026-06-20",
    loyaltyPoints: 312,
    status: "Active",
    notes: "Requires double-box shipping on luxury footwear."
  }
];

const SEED_COUPONS = [
  {
    id: "coup-1",
    code: "ATELIER10",
    type: "Percentage Discount",
    value: 10,
    minOrderAmount: 150,
    maxDiscount: 50,
    expiryDate: "2026-12-31",
    usageLimit: 500,
    usedCount: 142,
    active: true
  }
];

const AUDIT_LOGS = [
  { timestamp: "2026-06-24 11:24:12", user: "Super Admin", action: "Updated Product Status (Chelsea Leather Boot)", ip: "192.168.1.42" },
  { timestamp: "2026-06-24 09:12:00", user: "System", action: "Automatic Low Stock Alert Triggered: Minimalist Cashmere Crewneck", ip: "localhost" }
];

let auth, db, appId;

const firebaseConfigString = typeof __firebase_config !== 'undefined' ? __firebase_config : null;
if (firebaseConfigString) {
  try {
    const firebaseConfig = JSON.parse(firebaseConfigString);
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (e) {
    console.error("Firebase config parsing failed, fallback used.", e);
  }
}
appId = typeof __app_id !== 'undefined' ? __app_id : 'fashion-luxe-dashboard';

export default function App() {
  const [user, setUser] = useState(null);
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [adminRole, setAdminRole] = useState('Super Admin'); // Super Admin | Manager | Staff
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [notificationCount, setNotificationCount] = useState(2);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showRoleSelect, setShowRoleSelect] = useState(false);
  
  const [notifications, setNotifications] = useState([
    { id: 1, type: "order", message: "New VIP Order received from Saskia de Brauw", time: "5m ago", read: false },
    { id: 2, type: "stock", message: "Low stock alert: Minimalist Cashmere Crewneck (8 left)", time: "2h ago", read: false }
  ]);

  const [products, setProducts] = useState(SEED_PRODUCTS);
  const [orders, setOrders] = useState(SEED_ORDERS);
  const [customers, setCustomers] = useState(SEED_CUSTOMERS);
  const [coupons, setCoupons] = useState(SEED_COUPONS);
  const [logs, setLogs] = useState(AUDIT_LOGS);

  // Stock Logistics Manual Adjustment Form State
  const [selectedStockProduct, setSelectedStockProduct] = useState('');
  const [stockAdjustmentType, setStockAdjustmentType] = useState('IN'); // IN (Stock In) or OUT (Stock Out)
  const [stockAdjustmentQty, setStockAdjustmentQty] = useState(1);
  const [stockAdjustmentNote, setStockAdjustmentNote] = useState('');

  // Modals state
  const [productModal, setProductModal] = useState({ open: false, mode: 'create', data: null });
  const [orderDetailModal, setOrderDetailModal] = useState({ open: false, data: null });
  const [couponModal, setCouponModal] = useState({ open: false, mode: 'create', data: null });
  const [customerModal, setCustomerModal] = useState({ open: false, data: null });

  const [toastMessage, setToastMessage] = useState(null);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    if (!auth || !db) return;

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Firebase auth flow error:", err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (usr) => {
      setUser(usr);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !db) return;

    const prodPath = collection(db, 'artifacts', appId, 'public', 'data', 'products');
    const orderPath = collection(db, 'artifacts', appId, 'public', 'data', 'orders');
    const custPath = collection(db, 'artifacts', appId, 'public', 'data', 'customers');
    const coupPath = collection(db, 'artifacts', appId, 'public', 'data', 'coupons');

    const unsubProds = onSnapshot(prodPath, (snapshot) => {
      if (!snapshot.empty) {
        const dataList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setProducts(dataList);
      } else {
        SEED_PRODUCTS.forEach(async (p) => {
          await setDoc(doc(prodPath, p.id), p);
        });
      }
    }, (err) => console.log("Silent Firestore error captured:", err));

    const unsubOrders = onSnapshot(orderPath, (snapshot) => {
      if (!snapshot.empty) {
        const dataList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setOrders(dataList);
      } else {
        SEED_ORDERS.forEach(async (o) => {
          await setDoc(doc(orderPath, o.id), o);
        });
      }
    }, (err) => console.log("Silent Firestore error captured:", err));

    const unsubCust = onSnapshot(custPath, (snapshot) => {
      if (!snapshot.empty) {
        const dataList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setCustomers(dataList);
      } else {
        SEED_CUSTOMERS.forEach(async (c) => {
          await setDoc(doc(custPath, c.id), c);
        });
      }
    }, (err) => console.log("Silent Firestore error captured:", err));

    const unsubCoup = onSnapshot(coupPath, (snapshot) => {
      if (!snapshot.empty) {
        const dataList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setCoupons(dataList);
      } else {
        SEED_COUPONS.forEach(async (co) => {
          await setDoc(doc(coupPath, co.id), co);
        });
      }
    }, (err) => console.log("Silent Firestore error captured:", err));

    return () => {
      unsubProds();
      unsubOrders();
      unsubCust();
      unsubCoup();
    };
  }, [user]);

  const addOrUpdateProduct = async (prodData) => {
    if (adminRole === 'Staff') {
      triggerToast("Permission Denied: Staff cannot compile garments.");
      return;
    }
    const targetId = prodData.id || "prod-" + Date.now();
    const cleanData = { ...prodData, id: targetId };

    if (db && user) {
      const pDoc = doc(db, 'artifacts', appId, 'public', 'data', 'products', targetId);
      await setDoc(pDoc, cleanData);
    } else {
      setProducts(prev => {
        const exists = prev.some(p => p.id === targetId);
        if (exists) return prev.map(p => p.id === targetId ? cleanData : p);
        return [...prev, cleanData];
      });
    }

    const newLog = {
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user: adminRole,
      action: `${prodData.id ? 'Updated' : 'Created'} Product: ${prodData.name}`,
      ip: "127.0.0.1"
    };
    setLogs(prev => [newLog, ...prev]);
    triggerToast(`Product successfully ${prodData.id ? 'updated' : 'added'}`);
    setProductModal({ open: false, mode: 'create', data: null });
  };

  const deleteProductItem = async (id, name) => {
    if (adminRole !== 'Super Admin') {
      triggerToast("Access Denied: Only Super Admins can delete inventory.");
      return;
    }
    if (db && user) {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'products', id));
    } else {
      setProducts(prev => prev.filter(p => p.id !== id));
    }
    triggerToast(`Deleted ${name}`);
    setLogs(prev => [{
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user: adminRole,
      action: `Deleted Product (ID: ${id})`,
      ip: "127.0.0.1"
    }, ...prev]);
  };

  const duplicateProductItem = (prod) => {
    const duplicated = {
      ...prod,
      id: "prod-dup-" + Date.now(),
      name: prod.name + " (Copy)",
      sku: prod.sku + "-COPY",
      stockQuantity: 0,
      status: "Draft"
    };
    addOrUpdateProduct(duplicated);
    triggerToast(`Duplicated ${prod.name}`);
  };

  const processStockAdjustment = async (e) => {
    e.preventDefault();
    if (!selectedStockProduct) {
      triggerToast("Please select a product for stock ledger logging.");
      return;
    }
    const qty = Number(stockAdjustmentQty);
    if (qty <= 0) {
      triggerToast("Quantity must be a positive number.");
      return;
    }

    const targetProduct = products.find(p => p.id === selectedStockProduct);
    if (!targetProduct) return;

    let updatedQty = targetProduct.stockQuantity;
    if (stockAdjustmentType === 'IN') {
      updatedQty += qty;
    } else {
      if (qty > targetProduct.stockQuantity) {
        triggerToast(`Outflow quantity exceeds current stock level (${targetProduct.stockQuantity}).`);
        return;
      }
      updatedQty -= qty;
    }

    const updatedProduct = {
      ...targetProduct,
      stockQuantity: updatedQty,
      status: updatedQty === 0 ? "Out of Stock" : updatedQty <= targetProduct.lowStockAlert ? "Low Stock" : "In Stock"
    };

    if (db && user) {
      const pDoc = doc(db, 'artifacts', appId, 'public', 'data', 'products', targetProduct.id);
      await setDoc(pDoc, updatedProduct);
    } else {
      setProducts(prev => prev.map(p => p.id === targetProduct.id ? updatedProduct : p));
    }

    // Capture in Audit logs
    const actionLabel = stockAdjustmentType === 'IN' ? 'Stock In (Restock/Receipt)' : 'Stock Out (Dispatch/Write-off)';
    const timestampStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setLogs(prev => [{
      timestamp: timestampStr,
      user: adminRole,
      action: `${actionLabel}: ${qty}x units of ${targetProduct.name}. Notes: ${stockAdjustmentNote || 'No notes provided.'}`,
      ip: "127.0.0.1"
    }, ...prev]);

    triggerToast(`Inventory adjustment posted: ${targetProduct.name} is now at ${updatedQty} units.`);
    
    // Clear out logistics inputs
    setSelectedStockProduct('');
    setStockAdjustmentQty(1);
    setStockAdjustmentNote('');
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    const orderObj = orders.find(o => o.id === orderId);
    if (!orderObj) return;
    const updated = { ...orderObj, status: newStatus };

    if (db && user) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', orderId), updated);
    } else {
      setOrders(prev => prev.map(o => o.id === orderId ? updated : o));
    }
    triggerToast(`Order ${orderId} marked as ${newStatus}`);
    setLogs(prev => [{
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user: adminRole,
      action: `Updated Order ${orderId} status to ${newStatus}`,
      ip: "127.0.0.1"
    }, ...prev]);
  };

  const processRefund = async (orderId) => {
    if (adminRole === 'Staff') {
      triggerToast("Permission Denied: Staff cannot issue refunds.");
      return;
    }
    const orderObj = orders.find(o => o.id === orderId);
    if (!orderObj) return;
    const updated = { ...orderObj, status: "Refunded", paymentStatus: "Refunded" };

    if (db && user) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', orderId), updated);
    } else {
      setOrders(prev => prev.map(o => o.id === orderId ? updated : o));
    }
    triggerToast(`Successfully processed refund for Order ${orderId}`);
    setLogs(prev => [{
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user: adminRole,
      action: `Processed refund for Order ${orderId}`,
      ip: "127.0.0.1"
    }, ...prev]);
  };

  const addOrUpdateCoupon = async (coupData) => {
    if (adminRole === 'Staff') {
      triggerToast("Permission Denied: Staff cannot edit coupons.");
      return;
    }
    const targetId = coupData.id || "coup-" + Date.now();
    const cleanData = { ...coupData, id: targetId };

    if (db && user) {
      const cDoc = doc(db, 'artifacts', appId, 'public', 'data', 'coupons', targetId);
      await setDoc(cDoc, cleanData);
    } else {
      setCoupons(prev => {
        const exists = prev.some(c => c.id === targetId);
        if (exists) return prev.map(c => c.id === targetId ? cleanData : c);
        return [...prev, cleanData];
      });
    }
    triggerToast(`Coupon campaign code successfully created.`);
    setCouponModal({ open: false, mode: 'create', data: null });
  };

  const toggleCouponStatus = async (id) => {
    const original = coupons.find(c => c.id === id);
    if (!original) return;
    const updated = { ...original, active: !original.active };

    if (db && user) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'coupons', id), updated);
    } else {
      setCoupons(prev => prev.map(c => c.id === id ? updated : c));
    }
    triggerToast(`Coupon campaign toggled.`);
  };

  // Memoized Search & Filter computations
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const term = globalSearchQuery.toLowerCase();
      return p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term) || p.category.toLowerCase().includes(term);
    });
  }, [products, globalSearchQuery]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const term = globalSearchQuery.toLowerCase();
      return o.id.toLowerCase().includes(term) || o.customerName.toLowerCase().includes(term) || o.email.toLowerCase().includes(term);
    });
  }, [orders, globalSearchQuery]);

  const dashboardStats = useMemo(() => {
    let totalRev = 0;
    let totalProfit = 0;
    let pendingOrders = 0;
    let lowStockCount = 0;

    orders.forEach(o => {
      if (o.status !== 'Cancelled' && o.status !== 'Refunded') {
        totalRev += o.amount;
        totalProfit += o.profit || (o.amount * 0.7);
      }
      if (o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing') {
        pendingOrders++;
      }
    });

    products.forEach(p => {
      if (p.stockQuantity <= p.lowStockAlert) {
        lowStockCount++;
      }
    });

    return {
      totalRev,
      totalProfit,
      pendingOrders,
      lowStockCount,
      totalOrdersCount: orders.length,
      avgOrderValue: orders.length > 0 ? (totalRev / orders.length).toFixed(2) : 0
    };
  }, [orders, products]);

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-all ${darkMode ? 'bg-[#0A0A0A] text-neutral-100' : 'bg-neutral-50 text-neutral-900'}`}>
      
      {/* Absolute floating notifications toast alerts */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-white text-black border border-neutral-300 font-extrabold uppercase text-[10px] tracking-widest px-5 py-3.5 shadow-2xl rounded animate-slide-up flex items-center gap-3">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span>
          <span>{toastMessage}</span>
        </div>
      )}

      {}
      <header className={`sticky top-0 z-30 flex items-center justify-between px-6 py-4 border-b ${darkMode ? 'bg-[#0F0F0F]/90 border-neutral-900' : 'bg-white/90 border-neutral-200'} backdrop-blur-md`}>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-md hover:bg-neutral-500/10 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
          </button>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-lg tracking-[0.2em] uppercase">ATELIER</span>
            <span className="text-xs uppercase bg-neutral-500/20 px-2 py-0.5 rounded-full text-neutral-400 font-semibold tracking-widest">HQ</span>
          </div>
        </div>

        {/* Global Search Bar */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-8 relative">
          <svg className="absolute left-3 w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <input 
            type="text" 
            placeholder="Search SKU, client, or category..." 
            value={globalSearchQuery}
            onChange={(e) => setGlobalSearchQuery(e.target.value)}
            className={`w-full text-xs pl-10 pr-4 py-2 rounded-full border focus:outline-none transition-all ${
              darkMode 
                ? 'bg-[#151515] border-neutral-800 text-white placeholder-neutral-500 focus:border-white' 
                : 'bg-neutral-100 border-neutral-300 text-neutral-900 placeholder-neutral-400 focus:border-black'
            }`}
          />
          {globalSearchQuery && (
            <button onClick={() => setGlobalSearchQuery('')} className="absolute right-3 text-xs text-neutral-500 hover:text-white">Clear</button>
          )}
        </div>

        {/* Profile & Settings Controls */}
        <div className="flex items-center gap-4">
          
          <div className="relative">
            <button 
              onClick={() => setShowRoleSelect(!showRoleSelect)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider bg-neutral-500/10 hover:bg-neutral-500/20 transition-all"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              {adminRole}
              <svg className="w-3.5 h-3.5 ml-1 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </button>
            {showRoleSelect && (
              <div className={`absolute right-0 mt-2 w-48 rounded-md shadow-lg border z-40 py-1 text-xs font-medium ${darkMode ? 'bg-[#121212] border-neutral-800' : 'bg-white border-neutral-200'}`}>
                {['Super Admin', 'Manager', 'Staff'].map((role) => (
                  <button
                    key={role}
                    onClick={() => {
                      setAdminRole(role);
                      setShowRoleSelect(false);
                      triggerToast(`Switched Role to ${role}`);
                    }}
                    className={`w-full text-left px-4 py-2.5 hover:bg-neutral-500/10 flex items-center justify-between ${adminRole === role ? 'font-bold text-white' : 'text-neutral-400'}`}
                  >
                    <span>{role}</span>
                    {adminRole === role && <span className="text-neutral-200">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-2.5 rounded-full hover:bg-neutral-500/10 transition-all text-neutral-400 hover:text-neutral-100"
          >
            {darkMode ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.364l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"></path></svg>
            ) : (
              <svg className="w-4 h-4 text-neutral-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>
            )}
          </button>

          <div className="relative">
            <button 
              onClick={() => {
                setShowNotifications(!showNotifications);
                setNotificationCount(0);
              }}
              className="relative p-2.5 rounded-full hover:bg-neutral-500/10 transition-all text-neutral-400 hover:text-neutral-100"
            >
              <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
              {notificationCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-white text-black text-[10px] font-extrabold rounded-full flex items-center justify-center border border-black animate-bounce">
                  {notificationCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className={`absolute right-0 mt-3 w-80 rounded-lg shadow-2xl border z-50 py-2 ${darkMode ? 'bg-[#0F0F0F] border-neutral-800' : 'bg-white border-neutral-200'}`}>
                <div className="px-4 py-2 border-b border-neutral-800 flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Activity Alerts</span>
                  <button onClick={() => setNotifications([])} className="text-[10px] text-neutral-500 hover:text-white uppercase">Clear all</button>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-neutral-500">No new updates</div>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="px-4 py-3 border-b border-neutral-800/50 hover:bg-neutral-500/10 flex flex-col gap-1 transition-colors">
                        <span className="text-xs text-neutral-200 font-medium">{n.message}</span>
                        <span className="text-[10px] text-neutral-500 uppercase">{n.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="w-8 h-8 rounded-full bg-neutral-900 text-white font-bold flex items-center justify-center text-xs border border-neutral-850">
            A
          </div>
        </div>
      </header>

      {}
      <div className="flex flex-1 relative">
        <aside className={`transition-all duration-350 ${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'} border-r flex flex-col ${darkMode ? 'bg-[#0B0B0B] border-neutral-900' : 'bg-white border-neutral-200'}`}>
          <div className="p-4 flex flex-col gap-1.5 flex-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-neutral-500 px-3 py-1">NAVIGATION</span>
            {[
              { id: 'dashboard', label: 'Overview', icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zM14 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z' },
              { id: 'analytics', label: 'Analytics Hub', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
              { id: 'products', label: 'Products Master', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
              { id: 'inventory', label: 'Stock Logistics', icon: 'M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z' },
              { id: 'orders', label: 'Client Orders', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01' },
              { id: 'customers', label: 'VIP Stylist Dossier', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z' },
              { id: 'coupons', label: 'Campaign Desk', icon: 'M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z' },
              { id: 'settings', label: 'Global Setup', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z' }
            ].map((tab) => {
              const active = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setCurrentTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-md text-xs font-semibold uppercase tracking-wider transition-all ${
                    active 
                      ? 'bg-neutral-200 text-black shadow-lg font-bold' 
                      : 'text-neutral-400 hover:text-neutral-100 hover:bg-neutral-500/10'
                  }`}
                >
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={tab.icon}></path></svg>
                  <span>{tab.label}</span>
                  {tab.id === 'inventory' && dashboardStats.lowStockCount > 0 && (
                    <span className="ml-auto bg-amber-500/20 text-amber-500 text-[10px] px-2 py-0.5 rounded-full font-bold">
                      {dashboardStats.lowStockCount} Alert
                    </span>
                  )}
                  {tab.id === 'orders' && dashboardStats.pendingOrders > 0 && (
                    <span className="ml-auto bg-blue-500/20 text-blue-400 text-[10px] px-2 py-0.5 rounded-full font-bold">
                      {dashboardStats.pendingOrders}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-4 border-t border-neutral-900 flex flex-col gap-2">
            <div className="bg-[#121212] p-3 rounded-md border border-neutral-900">
              <span className="block text-[10px] text-neutral-500 uppercase font-semibold">Store Integrity</span>
              <span className="block text-xs font-bold text-neutral-200 mt-1">Status: Normal Ops</span>
              <span className="block text-[9px] text-neutral-400 uppercase mt-2">DB Engine Connected</span>
            </div>
          </div>
        </aside>

        {/* Primary Page Canvas */}
        <main className="flex-1 p-6 overflow-y-auto max-w-full">
          
          {/* TABS: Overview / Dashboard */}
          {currentTab === 'dashboard' && (
            <div className="flex flex-col gap-6 animate-fade-in">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-900 pb-5">
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight uppercase">Atelier Hub Overview</h1>
                  <p className="text-sm text-neutral-500 mt-1">Real-time performance metrics, operational status, and high-fashion tracking.</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs uppercase tracking-widest text-neutral-400">Database Engine:</span>
                  <span className="text-xs uppercase bg-neutral-900 border border-neutral-850 px-3 py-1.5 rounded-md font-bold tracking-widest text-neutral-200 animate-pulse">
                    {db ? "Firestore Live" : "Local Engine State"}
                  </span>
                </div>
              </div>

              {/* Stat Grid with modern black-and-white card designs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Gross Revenue", value: `$${dashboardStats.totalRev.toLocaleString()}`, trend: "+12.4% vs last week", subtitle: "Accumulated boutique sales" },
                  { label: "Net Profit", value: `$${dashboardStats.totalProfit.toLocaleString()}`, trend: "74.8% Average Margin", subtitle: "Total gross margins less cost" },
                  { label: "Orders Dispatched", value: `${dashboardStats.totalOrdersCount}`, trend: `${dashboardStats.pendingOrders} awaiting fulfillment`, subtitle: "Active client parcels" },
                  { label: "Average Order Value", value: `$${dashboardStats.avgOrderValue}`, trend: "Luxe basket target: $200+", subtitle: "Client transaction average" }
                ].map((st, idx) => (
                  <div key={idx} className="bg-[#0F0F0F] border border-neutral-900 hover:border-neutral-700 transition-colors p-5 rounded-lg flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">{st.label}</span>
                        <span className="text-[10px] text-neutral-400 font-semibold bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded">{st.trend}</span>
                      </div>
                      <span className="text-3xl font-bold tracking-tight text-white">{st.value}</span>
                    </div>
                    <p className="text-[10px] text-neutral-500 uppercase mt-4 tracking-wider">{st.subtitle}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Sales Analytics Chart */}
                <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg lg:col-span-2">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">SALES ACCUMULATION</span>
                      <h3 className="text-lg font-bold uppercase tracking-wide mt-1">Revenue Trend Analysis</h3>
                    </div>
                    <span className="text-[10px] uppercase font-semibold bg-neutral-950 border border-neutral-800 text-white px-2.5 py-1 rounded">2026 Live Track</span>
                  </div>
                  
                  {/* SVG Line Graph */}
                  <div className="h-64 w-full relative">
                    <svg className="w-full h-full" viewBox="0 0 600 240" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="gradient-area" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.2"/>
                          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0"/>
                        </linearGradient>
                      </defs>
                      <line x1="0" y1="60" x2="600" y2="60" stroke="#1D1D1D" strokeDasharray="5,5" />
                      <line x1="0" y1="120" x2="600" y2="120" stroke="#1D1D1D" strokeDasharray="5,5" />
                      <line x1="0" y1="180" x2="600" y2="180" stroke="#1D1D1D" strokeDasharray="5,5" />
                      <path 
                        d="M0,240 L50,180 L150,200 L250,110 L350,140 L450,50 L550,80 L600,30 L600,240 Z" 
                        fill="url(#gradient-area)" 
                      />
                      <path 
                        d="M0,240 L50,180 L150,200 L250,110 L350,140 L450,50 L550,80 L600,30" 
                        fill="none" 
                        stroke="#FFFFFF" 
                        strokeWidth="3.5" 
                      />
                      <circle cx="250" cy="110" r="5" fill="#FFFFFF" />
                      <circle cx="450" cy="50" r="5" fill="#FFFFFF" />
                      <circle cx="600" cy="30" r="5" fill="#FFFFFF" />
                    </svg>
                    
                    <div className="absolute top-2 right-4 bg-[#121212] border border-neutral-800 text-[10px] p-2 rounded uppercase tracking-wider">
                      Peak Monthly Sales: <strong className="text-white">$32,450</strong>
                    </div>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-neutral-500 uppercase tracking-widest mt-4 px-2">
                    <span>JAN</span>
                    <span>FEB</span>
                    <span>MAR</span>
                    <span>APR</span>
                    <span>MAY</span>
                    <span>JUN</span>
                  </div>
                </div>

                {/* Category Sales Distribution */}
                <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">CATEGORY VALUE</span>
                    <h3 className="text-lg font-bold uppercase tracking-wide mt-1">Apparel Distribution</h3>
                  </div>

                  <div className="flex justify-center items-center my-6">
                    <div className="relative w-40 h-40 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="15.915" fill="none" stroke="#222" strokeWidth="2.5" />
                        <circle cx="18" cy="18" r="15.915" fill="none" stroke="#FFF" strokeWidth="3" strokeDasharray="65 35" strokeDashoffset="0" />
                        <circle cx="18" cy="18" r="15.915" fill="none" stroke="#888" strokeWidth="3" strokeDasharray="20 80" strokeDashoffset="-65" />
                        <circle cx="18" cy="18" r="15.915" fill="none" stroke="#444" strokeWidth="3" strokeDasharray="15 85" strokeDashoffset="-85" />
                      </svg>
                      <div className="absolute flex flex-col items-center">
                        <span className="text-2xl font-bold tracking-tight">65%</span>
                        <span className="text-[8px] text-neutral-400 uppercase tracking-widest">Tops & Knitwear</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-white"></span>
                        <span className="text-neutral-400 font-medium">Tops Core</span>
                      </div>
                      <span className="font-bold text-white">65%</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-neutral-400"></span>
                        <span className="text-neutral-400 font-medium">Pants & Collectables</span>
                      </div>
                      <span className="font-bold text-white">20%</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-neutral-850"></span>
                        <span className="text-neutral-400 font-medium">Fine Perfume</span>
                      </div>
                      <span className="font-bold text-white">15%</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Bottom Row - Audits & Top Performing Outfits */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Top Selling Items Table */}
                <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">CONVERSIONS</span>
                      <h3 className="text-sm font-bold uppercase tracking-wide mt-1">Top Performing Garments</h3>
                    </div>
                    <button onClick={() => setCurrentTab('products')} className="text-[10px] text-neutral-400 hover:text-white uppercase tracking-wider font-bold">Manage All →</button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-medium">
                      <thead>
                        <tr className="border-b border-neutral-800 text-neutral-500 uppercase tracking-widest text-[9px]">
                          <th className="py-2">Outfit Name</th>
                          <th className="py-2">Stock Level</th>
                          <th className="py-2">Price</th>
                          <th className="py-2 text-right">View Counts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-900">
                        {products.slice(0, 3).map((p) => (
                          <tr key={p.id} className="hover:bg-neutral-500/5 transition-colors">
                            <td className="py-3 flex items-center gap-2">
                              <img src={p.images[0]} alt={p.name} className="w-8 h-8 rounded object-cover" />
                              <span className="font-bold text-neutral-100">{p.name}</span>
                            </td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${p.stockQuantity <= p.lowStockAlert ? 'bg-amber-500/10 text-amber-500' : 'bg-neutral-900 text-neutral-400'}`}>
                                {p.stockQuantity} Left
                              </span>
                            </td>
                            <td className="py-3 font-bold">${p.salePrice}</td>
                            <td className="py-3 text-right text-neutral-400">{p.viewCount} views</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Live Real-Time Audit Feed */}
                <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">SECURITY AUDIT LOGS</span>
                      <h3 className="text-sm font-bold uppercase tracking-wide mt-1">System Operational Stream</h3>
                    </div>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {logs.slice(0, 5).map((log, idx) => (
                      <div key={idx} className="flex justify-between items-start border-b border-neutral-900 pb-2 text-xs">
                        <div>
                          <p className="font-bold text-neutral-300">{log.action}</p>
                          <span className="text-[10px] text-neutral-500 uppercase">Triggered by: {log.user} • IP: {log.ip}</span>
                        </div>
                        <span className="text-[10px] text-neutral-500 uppercase whitespace-nowrap">{log.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TABS: Analytics */}
          {currentTab === 'analytics' && (
            <div className="flex flex-col gap-6 animate-fade-in">
              <div className="border-b border-neutral-900 pb-5">
                <h1 className="text-3xl font-extrabold tracking-tight uppercase">Atelier Analytics Engine</h1>
                <p className="text-sm text-neutral-500 mt-1">Deep analysis into revenue, product performances, and campaigns conversions.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Conversion Rate</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold">3.42%</span>
                    <span className="text-xs text-emerald-500 font-bold">↑ 1.2%</span>
                  </div>
                  <div className="w-full bg-neutral-900 h-1.5 rounded-full mt-4">
                    <div className="bg-white h-1.5 rounded-full" style={{ width: '35.42%' }}></div>
                  </div>
                  <p className="text-[10px] text-neutral-500 uppercase mt-4">eCommerce luxury average: 2.1%</p>
                </div>
                
                <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Loyalty & Repeat Purchases</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold">48.6%</span>
                    <span className="text-xs text-emerald-500 font-bold">↑ 4.5%</span>
                  </div>
                  <div className="w-full bg-neutral-900 h-1.5 rounded-full mt-4">
                    <div className="bg-white h-1.5 rounded-full" style={{ width: '48.6%' }}></div>
                  </div>
                  <p className="text-[10px] text-neutral-500 uppercase mt-4">Percentage of recurring VIP clients</p>
                </div>

                <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Average Profit Margins</span>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold">74.6%</span>
                    <span className="text-xs text-neutral-400 font-bold">Stable</span>
                  </div>
                  <div className="w-full bg-neutral-900 h-1.5 rounded-full mt-4">
                    <div className="bg-white h-1.5 rounded-full" style={{ width: '74.6%' }}></div>
                  </div>
                  <p className="text-[10px] text-neutral-500 uppercase mt-4">Luxe target margin model: 70%+</p>
                </div>
              </div>

              {/* Bar charts for Monthly Performance */}
              <div className="bg-[#0F0F0F] border border-neutral-900 p-6 rounded-lg">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">PERFORMANCE INDEX</span>
                    <h3 className="text-lg font-bold uppercase tracking-wide mt-1">Monthly Volume & Profit Analysis</h3>
                  </div>
                </div>

                <div className="h-64 w-full flex items-end justify-between gap-2 md:gap-6 pt-10">
                  {[
                    { month: "JAN", sales: 120, profit: 80 },
                    { month: "FEB", sales: 150, profit: 110 },
                    { month: "MAR", sales: 180, profit: 135 },
                    { month: "APR", sales: 240, profit: 190 },
                    { month: "MAY", sales: 290, profit: 220 },
                    { month: "JUN", sales: 340, profit: 260 }
                  ].map((data, index) => (
                    <div key={index} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <div className="w-full flex justify-center gap-1 items-end h-full">
                        <div 
                          className="w-1/2 bg-white rounded-t transition-all hover:bg-neutral-300"
                          style={{ height: `${(data.sales / 350) * 100}%` }}
                          title={`Sales: $${data.sales}k`}
                        />
                        <div 
                          className="w-1/3 bg-neutral-600 rounded-t transition-all hover:bg-neutral-500"
                          style={{ height: `${(data.profit / 350) * 100}%` }}
                          title={`Net Profit: $${data.profit}k`}
                        />
                      </div>
                      <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">{data.month}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-center gap-6 mt-6 border-t border-neutral-900 pt-4">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-white rounded"></span>
                    <span className="text-xs text-neutral-400 uppercase tracking-wider font-semibold">Gross Sales Volume ($k)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-neutral-600 rounded"></span>
                    <span className="text-xs text-neutral-400 uppercase tracking-wider font-semibold">Net Profit ($k)</span>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TABS: Products Master */}
          {currentTab === 'products' && (
            <div className="flex flex-col gap-6 animate-fade-in">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-900 pb-5">
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight uppercase">Atelier Catalog</h1>
                  <p className="text-sm text-neutral-500 mt-1">Configure premium garments, adjust pricing strategy, and review metadata attributes.</p>
                </div>
                <button
                  onClick={() => setProductModal({ open: true, mode: 'create', data: null })}
                  className="bg-white text-black hover:bg-neutral-200 transition-all text-xs font-bold uppercase tracking-wider px-4 py-3 rounded-md shadow-lg"
                >
                  + Add Master Garment
                </button>
              </div>

              {/* Product Filtering Toolbar */}
              <div className="bg-[#0F0F0F] border border-neutral-900 p-4 rounded-lg flex flex-wrap gap-4 items-center justify-between">
                <div className="flex gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider bg-neutral-900 border border-neutral-800 text-neutral-300 px-3 py-2 rounded">
                    Total Listed: {filteredProducts.length}
                  </span>
                </div>
                <div className="text-xs text-neutral-500">
                  Filters operate via the global search bar. Use it to instantly lookup terms.
                </div>
              </div>

              {/* Products Table Layout */}
              <div className="bg-[#0F0F0F] border border-neutral-900 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-medium">
                    <thead>
                      <tr className="border-b border-neutral-800 bg-neutral-950 text-neutral-500 uppercase tracking-widest text-[9px]">
                        <th className="py-4 px-6">Product details</th>
                        <th className="py-4 px-4">SKU / Code</th>
                        <th className="py-4 px-4">Cost vs Sale</th>
                        <th className="py-4 px-4">Target Margin</th>
                        <th className="py-4 px-4">Campaign Badges</th>
                        <th className="py-4 px-4">Gender Audience</th>
                        <th className="py-4 px-4">Trending</th>
                        <th className="py-4 px-4">Stock level</th>
                        <th className="py-4 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-900">
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan="9" className="py-8 text-center text-xs text-neutral-500">No Atelier garments found matching parameters.</td>
                        </tr>
                      ) : (
                        filteredProducts.map((p) => (
                          <tr key={p.id} className="hover:bg-neutral-500/5 transition-colors">
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3">
                                <img src={p.images[0]} alt={p.name} className="w-12 h-12 rounded object-cover border border-neutral-800" />
                                <div>
                                  <span className="block text-sm font-bold text-neutral-100 hover:underline cursor-pointer" onClick={() => setProductModal({ open: true, mode: 'edit', data: p })}>
                                    {p.name}
                                  </span>
                                  <span className="block text-[10px] text-neutral-500 mt-1 uppercase tracking-wider">{p.category} &gt; {p.subcategory || "N/A"}</span>
                                  <div className="flex flex-wrap gap-1 mt-1.5">
                                    {p.tags && p.tags.map((tag, tIdx) => (
                                      <span key={tIdx} className="text-[8px] uppercase tracking-wider font-bold bg-[#141414] text-neutral-400 border border-neutral-800 px-1 py-0.5 rounded">
                                        #{tag}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <span className="font-mono text-neutral-400">{p.sku}</span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="block text-neutral-400 line-through text-[10px]">${p.originalPrice}</span>
                              <span className="block font-bold text-white">${p.salePrice}</span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="text-emerald-500 font-bold bg-emerald-500/10 px-2 py-0.5 rounded text-[10px]">
                                {p.profitMargin}% Profit
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex flex-col gap-1 items-start">
                                {p.saleType && p.saleType !== 'None' ? (
                                  <span className="bg-amber-500 text-black font-extrabold px-1.5 py-0.5 rounded text-[8px] uppercase tracking-wider">
                                    {p.saleType}
                                  </span>
                                ) : (
                                  <span className="text-neutral-500 text-[9px] uppercase tracking-wider">Regular Price</span>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 font-bold uppercase text-[10px] text-neutral-300">
                              {p.gender || "Unisex"}
                            </td>
                            <td className="py-4 px-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${p.trending === 'Yes' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-neutral-900 text-neutral-500'}`}>
                                {p.trending || "No"}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${p.stockQuantity <= p.lowStockAlert ? 'bg-amber-500/10 text-amber-500 border border-amber-500/25' : 'bg-neutral-900 text-neutral-400'}`}>
                                {p.stockQuantity} Items
                              </span>
                            </td>
                            <td className="py-4 px-4 text-right">
                              <div className="flex justify-end gap-2">
                                <button 
                                  onClick={() => duplicateProductItem(p)}
                                  className="p-1.5 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white"
                                  title="Duplicate"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2"></path></svg>
                                </button>
                                <button 
                                  onClick={() => setProductModal({ open: true, mode: 'edit', data: p })}
                                  className="p-1.5 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white"
                                  title="Edit Garment"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                                </button>
                                <button 
                                  onClick={() => deleteProductItem(p.id, p.name)}
                                  className="p-1.5 hover:bg-neutral-800 rounded text-red-400 hover:text-red-500"
                                  title="Delete"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {}
          {currentTab === 'inventory' && (
            <div className="flex flex-col gap-6 animate-fade-in">
              <div className="border-b border-neutral-900 pb-5">
                <h1 className="text-3xl font-extrabold tracking-tight uppercase">Stock Logistics</h1>
                <p className="text-sm text-neutral-500 mt-1">Real-time warnings on low stock volumes and system replenishment reports.</p>
              </div>

              {/* Top Row: Low Stock Alerts and Custom Manual Stock Adjustment Form */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Low Stock Watchlist */}
                <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg lg:col-span-2">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500 bg-amber-500/10 px-2 py-1 rounded">Attention Required</span>
                    <span className="text-xs text-neutral-400">Total flagged: {products.filter(p => p.stockQuantity <= p.lowStockAlert).length}</span>
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-wider mb-3">Replenishment Alert Desk</h3>
                  <div className="flex flex-col gap-3">
                    {products.filter(p => p.stockQuantity <= p.lowStockAlert).length === 0 ? (
                      <p className="text-xs text-neutral-500 italic py-4">All garments are sufficiently stocked at this moment.</p>
                    ) : (
                      products.filter(p => p.stockQuantity <= p.lowStockAlert).map((p) => (
                        <div key={p.id} className="flex justify-between items-center border-b border-neutral-900 pb-2">
                          <div className="flex items-center gap-2">
                            <img src={p.images[0]} className="w-8 h-8 rounded object-cover" alt="" />
                            <div>
                              <span className="block text-xs font-bold">{p.name}</span>
                              <span className="block text-[9px] text-neutral-500 uppercase">{p.sku}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="block text-xs font-bold text-red-400">{p.stockQuantity} remaining</span>
                            <span className="block text-[8px] text-neutral-500 uppercase">Alert limit: {p.lowStockAlert}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Stock Ledger Manual Entry Console */}
                <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white">LEDGER ACTION</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    </div>
                    <h3 className="text-sm font-bold uppercase tracking-wider mb-4">Post Stock IN / OUT</h3>
                    
                    <form onSubmit={processStockAdjustment} className="flex flex-col gap-3.5 text-xs text-neutral-300">
                      
                      {/* Product Selector */}
                      <div>
                        <label className="block text-[9px] uppercase text-neutral-400 mb-1">Select Garment *</label>
                        <select 
                          required 
                          value={selectedStockProduct}
                          onChange={(e) => setSelectedStockProduct(e.target.value)}
                          className="w-full bg-neutral-950 border border-neutral-800 p-2 rounded text-white font-bold"
                        >
                          <option value="">-- Choose Outfit --</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name} (Qty: {p.stockQuantity})</option>
                          ))}
                        </select>
                      </div>

                      {/* Direction Selection */}
                      <div>
                        <label className="block text-[9px] uppercase text-neutral-400 mb-1">Ledger Transaction Type *</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setStockAdjustmentType('IN')}
                            className={`py-2 px-3 text-xs uppercase tracking-wider rounded font-extrabold transition-all border ${
                              stockAdjustmentType === 'IN' 
                                ? 'bg-white text-black border-white' 
                                : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                            }`}
                          >
                            Stock IN (+)
                          </button>
                          <button
                            type="button"
                            onClick={() => setStockAdjustmentType('OUT')}
                            className={`py-2 px-3 text-xs uppercase tracking-wider rounded font-extrabold transition-all border ${
                              stockAdjustmentType === 'OUT' 
                                ? 'bg-white text-black border-white' 
                                : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                            }`}
                          >
                            Stock OUT (-)
                          </button>
                        </div>
                      </div>

                      {/* Adjustment Quantity */}
                      <div>
                        <label className="block text-[9px] uppercase text-neutral-400 mb-1">Adjust Quantity *</label>
                        <input 
                          type="number" 
                          required
                          min="1"
                          value={stockAdjustmentQty}
                          onChange={(e) => setStockAdjustmentQty(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-full bg-neutral-950 border border-neutral-800 p-2 rounded text-white text-center font-extrabold font-mono"
                        />
                      </div>

                      {/* Transaction Note */}
                      <div>
                        <label className="block text-[9px] uppercase text-neutral-400 mb-1">Transaction Note (Reason/Invoice Ref) *</label>
                        <textarea 
                          required
                          rows="2"
                          placeholder="e.g. Received Paris flagship shipment / Damage write-off"
                          value={stockAdjustmentNote}
                          onChange={(e) => setStockAdjustmentNote(e.target.value)}
                          className="w-full bg-neutral-950 border border-neutral-800 p-2 rounded text-white text-[11px]"
                        />
                      </div>

                      <button 
                        type="submit" 
                        className="w-full bg-white text-black hover:bg-neutral-200 py-2.5 font-extrabold uppercase tracking-widest text-[10px] rounded transition-all shadow-lg mt-1"
                      >
                        Publish Stock Adjustment
                      </button>

                    </form>
                  </div>
                </div>

              </div>

              {/* Stock Movement Adjustments Logs */}
              <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg">
                <h3 className="text-sm font-bold uppercase tracking-wider mb-4">Historical Warehouse Logs</h3>
                <div className="flex flex-col gap-3 text-xs">
                  {logs.slice(0, 10).map((log, index) => (
                    <div key={index} className="flex justify-between items-center border-b border-neutral-900 pb-2">
                      <div>
                        <strong className="block text-neutral-300">{log.action}</strong>
                        <span className="block text-[10px] text-neutral-500 uppercase">{log.timestamp} • Operator: {log.user}</span>
                      </div>
                      <div className="text-right whitespace-nowrap ml-4">
                        <span className="bg-neutral-900 border border-neutral-800 text-neutral-400 font-extrabold text-[8px] uppercase tracking-wider px-2 py-1 rounded">
                          Logged
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TABS: Client Orders */}
          {currentTab === 'orders' && (
            <div className="flex flex-col gap-6 animate-fade-in">
              <div className="border-b border-neutral-900 pb-5">
                <h1 className="text-3xl font-extrabold tracking-tight uppercase">Atelier Orders Center</h1>
                <p className="text-sm text-neutral-500 mt-1">Review live client invoices, dispatch schedules, and coordinate boutique refunds.</p>
              </div>

              {/* Orders Database Container */}
              <div className="bg-[#0F0F0F] border border-neutral-900 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-medium">
                    <thead>
                      <tr className="border-b border-neutral-800 bg-neutral-950 text-neutral-500 uppercase tracking-widest text-[9px]">
                        <th className="py-4 px-6">Order ID</th>
                        <th className="py-4 px-4">Client</th>
                        <th className="py-4 px-4">Date Placed</th>
                        <th className="py-4 px-4">Amount</th>
                        <th className="py-4 px-4">Payment</th>
                        <th className="py-4 px-4">Dispatch Status</th>
                        <th className="py-4 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-900">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="py-8 text-center text-xs text-neutral-500">No orders found matching parameters.</td>
                        </tr>
                      ) : (
                        filteredOrders.map((o) => (
                          <tr key={o.id} className="hover:bg-neutral-500/5 transition-colors">
                            <td className="py-4 px-6 font-mono font-bold text-white">
                              {o.id}
                            </td>
                            <td className="py-4 px-4">
                              <span className="block font-bold">{o.customerName}</span>
                              <span className="block text-[9px] text-neutral-500 mt-0.5">{o.email}</span>
                            </td>
                            <td className="py-4 px-4 text-neutral-400">
                              {new Date(o.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-4 px-4 font-bold text-white">
                              ${o.amount}
                            </td>
                            <td className="py-4 px-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${o.paymentStatus === 'Paid' ? 'bg-emerald-500/10 text-emerald-500 font-extrabold border border-emerald-500/25' : 'bg-amber-500/10 text-amber-500 border border-amber-500/25'}`}>
                                {o.paymentStatus}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <select 
                                value={o.status} 
                                onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                                className="bg-neutral-900 border border-neutral-800 text-[10px] rounded p-1 font-bold uppercase tracking-wider text-white"
                              >
                                {['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out For Delivery', 'Delivered', 'Cancelled', 'Returned', 'Refunded'].map(st => (
                                  <option key={st} value={st}>{st}</option>
                                ))}
                              </select>
                            </td>
                            <td className="py-4 px-4 text-right">
                              <div className="flex justify-end gap-2">
                                <button 
                                  onClick={() => setOrderDetailModal({ open: true, data: o })}
                                  className="px-2 py-1 bg-neutral-900 border border-neutral-800 hover:border-neutral-500 rounded text-[10px] font-bold uppercase text-neutral-300"
                                >
                                  Invoice
                                </button>
                                <button 
                                  onClick={() => processRefund(o.id)}
                                  className="px-2 py-1 bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-red-400 hover:text-red-500 rounded text-[10px] font-bold uppercase"
                                >
                                  Refund
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TABS: VIP Stylist Dossier */}
          {currentTab === 'customers' && (
            <div className="flex flex-col gap-6 animate-fade-in">
              <div className="border-b border-neutral-900 pb-5">
                <h1 className="text-3xl font-extrabold tracking-tight uppercase">VIP Client Relations</h1>
                <p className="text-sm text-neutral-500 mt-1">Review custom designer delivery requests, loyalty tier points, and checkout accounts.</p>
              </div>

              {/* Client Relations database */}
              <div className="bg-[#0F0F0F] border border-neutral-900 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-medium">
                    <thead>
                      <tr className="border-b border-neutral-800 bg-neutral-950 text-neutral-500 uppercase tracking-widest text-[9px]">
                        <th className="py-4 px-6">Client Profile</th>
                        <th className="py-4 px-4">Contact</th>
                        <th className="py-4 px-4 text-center">Total Spend</th>
                        <th className="py-4 px-4 text-center">Loyalty Tier</th>
                        <th className="py-4 px-4">Custom Notes</th>
                        <th className="py-4 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-900">
                      {customers.map((c) => (
                        <tr key={c.id} className="hover:bg-neutral-500/5 transition-colors">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#1A1A1A] text-white flex items-center justify-center font-bold">
                                {c.name.split(' ').map(n=>n[0]).join('')}
                              </div>
                              <div>
                                <strong className="block text-sm text-neutral-100">{c.name}</strong>
                                <span className="block text-[10px] text-neutral-500">Last purchase: {c.lastPurchaseDate}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-neutral-400">
                            <span className="block">{c.email}</span>
                            <span className="block text-[10px] text-neutral-500">{c.phone}</span>
                          </td>
                          <td className="py-4 px-4 text-center font-bold text-white">
                            ${c.totalSpend.toLocaleString()}
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className="bg-white text-black font-extrabold px-2.5 py-1 rounded text-[10px]">
                              {c.loyaltyPoints} PTS
                            </span>
                          </td>
                          <td className="py-4 px-4 text-neutral-400 max-w-xs truncate">
                            {c.notes}
                          </td>
                          <td className="py-4 px-4 text-right">
                            <button 
                              onClick={() => setCustomerModal({ open: true, data: c })}
                              className="px-3 py-1.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-500 rounded text-[10px] font-bold uppercase text-neutral-300"
                            >
                              Client Dossier
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TABS: Campaign Desk */}
          {currentTab === 'coupons' && (
            <div className="flex flex-col gap-6 animate-fade-in">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-900 pb-5">
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight uppercase">Campaign Coupons Desk</h1>
                  <p className="text-sm text-neutral-500 mt-1">Deploy campaign codes, percentage thresholds, and rewards structures.</p>
                </div>
                <button
                  onClick={() => setCouponModal({ open: true, mode: 'create', data: null })}
                  className="bg-white text-black hover:bg-neutral-200 transition-all text-xs font-bold uppercase tracking-wider px-4 py-3 rounded-md shadow-lg"
                >
                  Create Campaign Code
                </button>
              </div>

              {/* Coupon Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {coupons.map((coup) => (
                  <div key={coup.id} className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-xs uppercase bg-neutral-900 px-2 py-1 rounded border border-neutral-850 font-mono text-white font-bold tracking-widest">{coup.code}</span>
                        <button 
                          onClick={() => toggleCouponStatus(coup.id)}
                          className={`text-[9px] uppercase tracking-wider px-2 py-0.5 rounded font-extrabold ${coup.active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}
                        >
                          {coup.active ? "Active" : "Deactivated"}
                        </button>
                      </div>
                      <h4 className="text-lg font-bold text-white mb-2">
                        {coup.type === 'Percentage Discount' ? `${coup.value}% Off` : coup.type === 'Free Shipping' ? 'Free Shipping' : `$${coup.value} Flat Off`}
                      </h4>
                      <p className="text-xs text-neutral-400 mb-4">Minimum qualifying amount: <strong>${coup.minOrderAmount}</strong></p>
                    </div>
                    
                    <div className="border-t border-neutral-900 pt-4 flex justify-between items-center text-[10px] text-neutral-500 uppercase tracking-widest">
                      <span>Redeemed: {coup.usedCount} times</span>
                      <span>Expires: {coup.expiryDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TABS: Global Setup / Settings */}
          {currentTab === 'settings' && (
            <div className="flex flex-col gap-6 animate-fade-in max-w-2xl">
              <div className="border-b border-neutral-900 pb-5">
                <h1 className="text-3xl font-extrabold tracking-tight uppercase">Boutique Settings</h1>
                <p className="text-sm text-neutral-500 mt-1">Configure global details, tax values, and shipping rules.</p>
              </div>

              <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg flex flex-col gap-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">General Info</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-neutral-400 uppercase font-semibold mb-1">HQ Store Label</label>
                    <input type="text" defaultValue="Atelier New York Flagship" className="w-full bg-[#121212] border border-neutral-800 p-2.5 text-xs rounded text-white font-bold" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-neutral-400 uppercase font-semibold mb-1">Corporate Email</label>
                    <input type="email" defaultValue="office@ateliernyc.com" className="w-full bg-[#121212] border border-neutral-800 p-2.5 text-xs rounded text-white font-bold" />
                  </div>
                </div>
              </div>

              <div className="bg-[#0F0F0F] border border-neutral-900 p-5 rounded-lg flex flex-col gap-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">Tax and Customs Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-neutral-400 uppercase font-semibold mb-1">Import Duty Rate (%)</label>
                    <input type="number" defaultValue="15" className="w-full bg-[#121212] border border-neutral-800 p-2.5 text-xs rounded text-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-neutral-400 uppercase font-semibold mb-1">Local State Sales Tax (%)</label>
                    <input type="number" defaultValue="8.875" className="w-full bg-[#121212] border border-neutral-800 p-2.5 text-xs rounded text-white" />
                  </div>
                </div>
              </div>

              <button 
                onClick={() => triggerToast("Store settings saved successfully.")}
                className="bg-white text-black hover:bg-neutral-200 transition-all font-bold text-xs uppercase tracking-wider py-3 rounded-md"
              >
                Publish Store Updates
              </button>
            </div>
          )}
        </main>
      </div>

      {}
      {productModal.open && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-lg border p-6 max-h-[90vh] overflow-y-auto ${darkMode ? 'bg-[#0E0E0E] border-neutral-800' : 'bg-white border-neutral-200'}`}>
            <div className="flex justify-between items-center border-b border-neutral-900 pb-4 mb-4">
              <h2 className="text-xl font-bold uppercase tracking-widest text-white">
                {productModal.mode === 'create' ? "Compile New Master Garment" : `Modify: ${productModal.data?.name}`}
              </h2>
              <button onClick={() => setProductModal({ open: false, mode: 'create', data: null })} className="text-neutral-500 hover:text-white">✕</button>
            </div>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const op = Number(fd.get('originalPrice'));
              const sp = Number(fd.get('salePrice'));
              const cp = Number(fd.get('costPrice'));
              const margin = sp > 0 ? (((sp - cp) / sp) * 100).toFixed(2) : 0;

              // Collect the exact 5 custom tags
              const tagsList = [
                fd.get('tag1')?.toString().trim() || '',
                fd.get('tag2')?.toString().trim() || '',
                fd.get('tag3')?.toString().trim() || '',
                fd.get('tag4')?.toString().trim() || '',
                fd.get('tag5')?.toString().trim() || ''
              ].filter(tag => tag !== '');

              const payload = {
                id: productModal.data?.id || null,
                name: fd.get('name'),
                images: [fd.get('imageUrl') || "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=500&q=80"],
                category: fd.get('category'),
                subcategory: fd.get('subcategory'),
                sku: fd.get('sku'),
                originalPrice: op,
                salePrice: sp,
                costPrice: cp,
                profitMargin: margin,
                stockQuantity: Number(fd.get('stockQuantity')),
                lowStockAlert: Number(fd.get('lowStockAlert')),
                description: fd.get('description'),
                status: fd.get('status'),
                trending: fd.get('trending'),
                gender: fd.get('gender'),
                saleType: fd.get('saleType'), // Season Sale | Flash Sale | Clearance | None
                tags: tagsList,
                sizes: ["S", "M", "L"],
                colors: ["#000000"],
                viewCount: productModal.data?.viewCount || 100
              };
              addOrUpdateProduct(payload);
            }} className="flex flex-col gap-4 text-xs text-white">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Garment Name *</label>
                  <input required name="name" type="text" defaultValue={productModal.data?.name || ""} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">SKU identifier *</label>
                  <input required name="sku" type="text" defaultValue={productModal.data?.sku || ""} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Cost Price ($) *</label>
                  <input required name="costPrice" type="number" defaultValue={productModal.data?.costPrice || ""} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Original Price ($) *</label>
                  <input required name="originalPrice" type="number" defaultValue={productModal.data?.originalPrice || ""} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Sale Price ($) *</label>
                  <input required name="salePrice" type="number" defaultValue={productModal.data?.salePrice || ""} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Category Dropdown *</label>
                  <select required name="category" defaultValue={productModal.data?.category || "Tops"} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-bold uppercase tracking-wider text-[11px]">
                    <option value="Tops">Tops</option>
                    <option value="Pants">Pants</option>
                    <option value="Collectables">Collectables</option>
                    <option value="Perfume">Perfume</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Subcategory Line *</label>
                  <input required name="subcategory" type="text" defaultValue={productModal.data?.subcategory || ""} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Optional Sale Badge *</label>
                  <select required name="saleType" defaultValue={productModal.data?.saleType || "None"} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-bold uppercase tracking-wider text-[11px]">
                    <option value="None">None (Regular Price)</option>
                    <option value="Season Sale">Season Sale</option>
                    <option value="Flash Sale">Flash Sale</option>
                    <option value="Clearance">Clearance</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Trending Product *</label>
                  <select required name="trending" defaultValue={productModal.data?.trending || "No"} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white uppercase font-bold text-[11px]">
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Gender Segment *</label>
                  <select required name="gender" defaultValue={productModal.data?.gender || "Unisex"} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white uppercase font-bold text-[11px]">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Aura Status *</label>
                  <select name="status" defaultValue={productModal.data?.status || "In Stock"} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white uppercase font-bold text-[11px]">
                    <option value="In Stock">In Stock</option>
                    <option value="Low Stock">Low Stock</option>
                    <option value="Out of Stock">Out Of Stock</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
              </div>

              {/* Exact 5 custom tags setup */}
              <div>
                <label className="block text-[10px] uppercase text-neutral-400 mb-1">Five Custom Product Tags (Max 5)</label>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <input 
                      key={num}
                      name={`tag${num}`}
                      type="text"
                      placeholder={`Tag ${num}`}
                      defaultValue={productModal.data?.tags?.[num - 1] || ""}
                      className="bg-neutral-950 border border-neutral-800 p-2 rounded text-white text-center font-bold text-[11px]"
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Initial Stock *</label>
                  <input required name="stockQuantity" type="number" defaultValue={productModal.data?.stockQuantity ?? 10} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-mono text-center font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Low Stock Warning Limit *</label>
                  <input required name="lowStockAlert" type="number" defaultValue={productModal.data?.lowStockAlert ?? 5} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-mono text-center font-bold" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase text-neutral-400 mb-1">Garment Image URL Link</label>
                <input name="imageUrl" type="text" defaultValue={productModal.data?.images?.[0] || ""} placeholder="https://..." className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-mono text-[11px]" />
              </div>

              <div>
                <label className="block text-[10px] uppercase text-neutral-400 mb-1">Description Brief</label>
                <textarea name="description" rows="3" defaultValue={productModal.data?.description || ""} className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white text-[11px]" />
              </div>

              <div className="flex gap-2 justify-end mt-4">
                <button 
                  type="button" 
                  onClick={() => setProductModal({ open: false, mode: 'create', data: null })}
                  className="bg-neutral-900 border border-neutral-800 text-neutral-400 px-4 py-2.5 rounded font-bold uppercase tracking-wider text-[11px]"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="bg-white text-black font-extrabold px-6 py-2.5 rounded uppercase tracking-wider text-[11px] shadow-xl"
                >
                  Confirm Master Compile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALS: Invoice Details */}
      {orderDetailModal.open && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-lg border border-neutral-800 p-6 bg-[#0E0E0E] text-white">
            <div className="flex justify-between items-start border-b border-neutral-900 pb-4 mb-4">
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-widest font-mono">Invoice Receipt</span>
                <h2 className="text-xl font-bold uppercase tracking-widest text-white mt-1">Order Details #{orderDetailModal.data?.id}</h2>
              </div>
              <button onClick={() => setOrderDetailModal({ open: false, data: null })} className="text-neutral-500 hover:text-white">✕</button>
            </div>

            <div className="flex flex-col gap-4 text-xs">
              <div className="bg-neutral-950 p-4 rounded border border-neutral-900">
                <span className="block text-[10px] text-neutral-500 uppercase tracking-widest font-bold">Client Information</span>
                <span className="block text-sm font-extrabold text-neutral-200 mt-1">{orderDetailModal.data?.customerName}</span>
                <span className="block text-neutral-400 mt-1">{orderDetailModal.data?.email} • {orderDetailModal.data?.phone}</span>
                <span className="block text-neutral-400 mt-1 uppercase tracking-wider text-[10px]">Shipping Address: {orderDetailModal.data?.address}</span>
              </div>

              <div className="border-t border-b border-neutral-900 py-3">
                <span className="block text-[10px] text-neutral-500 uppercase tracking-widest font-bold mb-2">Selected Line Items</span>
                {orderDetailModal.data?.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between items-center py-2 border-b border-neutral-900/50 last:border-0">
                    <div>
                      <span className="font-bold text-neutral-200">{it.name}</span>
                      <span className="block text-[9px] text-neutral-500 uppercase">Size: {it.size} • Color code: {it.color}</span>
                    </div>
                    <span className="font-mono text-neutral-300">{it.quantity}x @ ${it.price}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center font-bold text-lg text-white">
                <span>Grand Total:</span>
                <span>${orderDetailModal.data?.amount}</span>
              </div>

              <div className="flex gap-2 justify-end mt-4">
                <button 
                  onClick={() => {
                    triggerToast("Invoice printed / downloaded!");
                    setOrderDetailModal({ open: false, data: null });
                  }}
                  className="bg-white text-black font-extrabold px-6 py-2.5 rounded uppercase tracking-widest text-[10px] flex items-center gap-2"
                >
                  Download Master PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODALS: VIP Dossier */}
      {customerModal.open && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-lg border border-neutral-800 p-6 bg-[#0E0E0E] text-white">
            <div className="flex justify-between items-start border-b border-neutral-900 pb-4 mb-4">
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-widest">VIP Profiles</span>
                <h2 className="text-xl font-bold uppercase tracking-widest text-white mt-1">Client Dossier</h2>
              </div>
              <button onClick={() => setCustomerModal({ open: false, data: null })} className="text-neutral-500 hover:text-white">✕</button>
            </div>

            <div className="flex flex-col gap-4 text-xs">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-white text-black font-extrabold flex items-center justify-center text-xl">
                  {customerModal.data?.name.split(' ').map(n=>n[0]).join('')}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{customerModal.data?.name}</h3>
                  <span className="text-xs text-neutral-400">{customerModal.data?.email}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-2">
                <div className="bg-neutral-950 p-3 rounded border border-neutral-900">
                  <span className="text-[10px] text-neutral-500 uppercase">Loyalty Tier Status</span>
                  <strong className="block text-white text-lg mt-1">{customerModal.data?.loyaltyPoints} points</strong>
                </div>
                <div className="bg-neutral-950 p-3 rounded border border-neutral-900">
                  <span className="text-[10px] text-neutral-500 uppercase">Total Spend</span>
                  <strong className="block text-white text-lg mt-1">${customerModal.data?.totalSpend.toLocaleString()}</strong>
                </div>
              </div>

              <div className="bg-neutral-950 p-3 rounded border border-neutral-900">
                <span className="text-[10px] text-neutral-500 uppercase">Stylist Notes</span>
                <p className="text-neutral-300 mt-1 italic">"{customerModal.data?.notes}"</p>
              </div>

              <button 
                onClick={() => {
                  triggerToast("VIP customer dossier updated.");
                  setCustomerModal({ open: false, data: null });
                }}
                className="bg-white text-black font-extrabold py-3 rounded text-xs uppercase tracking-widest"
              >
                Promote to Luxury Tier List
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALS: Coupons Campaign */}
      {couponModal.open && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg border border-neutral-800 p-6 bg-[#0E0E0E] text-white">
            <div className="flex justify-between items-center border-b border-neutral-900 pb-4 mb-4">
              <h2 className="text-lg font-bold uppercase tracking-widest text-white">Create Campaign coupon</h2>
              <button onClick={() => setCouponModal({ open: false, mode: 'create', data: null })} className="text-neutral-500 hover:text-white">✕</button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const payload = {
                code: fd.get('code').toUpperCase(),
                type: fd.get('type'),
                value: Number(fd.get('value')),
                minOrderAmount: Number(fd.get('minOrderAmount')),
                expiryDate: fd.get('expiryDate'),
                usageLimit: Number(fd.get('usageLimit')),
                usedCount: 0,
                active: true
              };
              addOrUpdateCoupon(payload);
            }} className="flex flex-col gap-4 text-xs">
              <div>
                <label className="block text-[10px] uppercase text-neutral-400 mb-1">Promo Code *</label>
                <input required name="code" type="text" placeholder="e.g. AUTUMN20" className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-mono text-[11px]" />
              </div>

              <div>
                <label className="block text-[10px] uppercase text-neutral-400 mb-1">Coupon Formula Type *</label>
                <select name="type" className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white uppercase font-bold text-[11px]">
                  <option value="Percentage Discount">Percentage Discount (%)</option>
                  <option value="Fixed Discount">Fixed Discount ($)</option>
                  <option value="Free Shipping">Free Shipping</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Value *</label>
                  <input required name="value" type="number" placeholder="20" className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Min qualifying order ($) *</label>
                  <input required name="minOrderAmount" type="number" placeholder="100" className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Expiry Date *</label>
                  <input required name="expiryDate" type="date" defaultValue="2026-12-31" className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white text-[11px]" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-neutral-400 mb-1">Usage Limit *</label>
                  <input required name="usageLimit" type="number" defaultValue="500" className="w-full bg-neutral-950 border border-neutral-800 p-2.5 rounded text-white font-bold text-center" />
                </div>
              </div>

              <button 
                type="submit" 
                className="bg-white text-black font-extrabold py-3 rounded text-[10px] uppercase tracking-widest mt-2 hover:bg-neutral-200 transition-all shadow-lg"
              >
                Compile Coupon Code
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}