import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, 
  Clock, 
  CreditCard, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  ShoppingBag,
  ArrowRight,
  RefreshCw,
  Search,
  Check,
  X,
  ChevronRight,
  Smartphone
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  updateDoc, 
  doc, 
  serverTimestamp 
} from 'firebase/firestore';

// Firebase Configuration Setup
const firebaseConfigStr = typeof __firebase_config !== 'undefined' ? __firebase_config : '{}';
const firebaseConfig = JSON.parse(firebaseConfigStr);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'premium-payment-gateway-1';

// Initialize Firebase only if config is valid
let app, auth, db;
if (Object.keys(firebaseConfig).length > 0) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

// Global Constants
const MERCHANT_UPI_ID = "patiltanishq7127@okicici";
const MERCHANT_NAME = "Premium Store";
const TIMER_MINUTES = 5;

export default function App() {
  // State variables for authentication
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // State variables for routing/views
  const [currentView, setCurrentView] = useState('checkout'); // checkout, payment, success, admin
  
  // State variables for Order details
  const [orderAmount, setOrderAmount] = useState(1499.00); // Default example amount
  const [orderId, setOrderId] = useState(`ORD-${Math.floor(Math.random() * 1000000)}`);
  
  // State variables for Payment flow
  const [timeLeft, setTimeLeft] = useState(TIMER_MINUTES * 60);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  
  // Form State
  const [customerName, setCustomerName] = useState('John Doe'); // Pre-filled for demo
  const [mobileNumber, setMobileNumber] = useState('9876543210'); // Pre-filled for demo
  const [customerUpiId, setCustomerUpiId] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Admin State
  const [adminOrders, setAdminOrders] = useState([]);

  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };

    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Only fetch admin data if user is authenticated and DB is available
    if (!user || !db) return;

    // RULE 1: Strict Paths - Using public collection for this demo to allow admin view to work easily
    const ordersRef = collection(db, 'artifacts', appId, 'public', 'data', 'payment_verifications');
    
    // RULE 2: No Complex Queries - Fetching all and sorting in memory if needed
    const q = query(ordersRef);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = [];
      snapshot.forEach((doc) => {
        ordersData.push({ id: doc.id, ...doc.data() });
      });
      // Sort by time locally (descending)
      ordersData.sort((a, b) => b.submittedAt - a.submittedAt);
      setAdminOrders(ordersData);
    }, (error) => {
      console.error("Error fetching orders:", error);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    let interval = null;
    if (isTimerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prevTime) => prevTime - 1);
      }, 1000);
    } else if (timeLeft === 0 && isTimerActive) {
      setIsTimerActive(false);
      setIsExpired(true);
      setShowVerificationModal(false);
    }
    return () => clearInterval(interval);
  }, [isTimerActive, timeLeft]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const generateUpiUri = () => {
    // Standard UPI URI format
    const uri = `upi://pay?pa=${MERCHANT_UPI_ID}&pn=${encodeURIComponent(MERCHANT_NAME)}&tr=${orderId}&am=${orderAmount}&cu=INR&tn=Payment for ${orderId}`;
    return uri;
  };

  const startPaymentSession = () => {
    setOrderId(`ORD-${Math.floor(100000 + Math.random() * 900000)}`);
    setTimeLeft(TIMER_MINUTES * 60);
    setIsExpired(false);
    setIsTimerActive(true);
    setCurrentView('payment');
  };

  const handleCopyUpiId = () => {
    navigator.clipboard.writeText(MERCHANT_UPI_ID);
    // Custom toast could be added here
  };

  const validateUpiId = (upi) => {
    // Basic UPI ID validation regex (alphanumeric, dot, hyphen, underscore followed by @ and bank handle)
    const upiRegex = /^[a-zA-Z0-9.\-_]+@[a-zA-Z]+$/;
    return upiRegex.test(upi);
  };

  const handleVerificationSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!customerUpiId.trim()) {
      setFormError('Please enter your UPI ID');
      return;
    }

    if (!validateUpiId(customerUpiId)) {
      setFormError('Please enter a valid UPI ID (e.g., yourname@bank)');
      return;
    }

    if (!user || !db) {
       setFormError('System error: Database connection not available. Please try again later.');
       return;
    }

    setIsSubmitting(true);

    try {
      // RULE 1: Strict Paths - Saving to public collection so Admin panel can see it
      const ordersRef = collection(db, 'artifacts', appId, 'public', 'data', 'payment_verifications');
      
      await addDoc(ordersRef, {
        orderId,
        customerName,
        mobileNumber,
        amount: orderAmount,
        customerUpiId: customerUpiId,
        status: 'Pending Verification',
        submittedAt: Date.now(),
        userId: user.uid // Recording who submitted it
      });

      setIsSubmitting(false);
      setShowVerificationModal(false);
      setCurrentView('success');
      setIsTimerActive(false); // Stop timer on success
    } catch (error) {
      console.error("Error submitting verification:", error);
      setFormError('Failed to submit verification. Please try again.');
      setIsSubmitting(false);
    }
  };

  const updateOrderStatus = async (docId, newStatus) => {
    if (!user || !db) return;
    
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'payment_verifications', docId);
      await updateDoc(docRef, {
        status: newStatus,
        updatedAt: Date.now()
      });
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  // Prevent right click / screenshot attempts on QR code specifically
  const preventCopy = (e) => {
    e.preventDefault();
    return false;
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white font-sans">
        <div className="flex flex-col items-center">
          <RefreshCw className="w-8 h-8 animate-spin mb-4" />
          <p className="text-gray-400">Initializing Secure Gateway...</p>
        </div>
      </div>
    );
  }

  const renderCheckoutView = () => (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col font-sans selection:bg-white selection:text-black">
      <header className="border-b border-white/10 p-6 flex justify-between items-center bg-black/50 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-black" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">LUXE<span className="font-light">CART</span></h1>
        </div>
        <button 
          onClick={() => setCurrentView('admin')}
          className="text-xs text-white/40 hover:text-white transition-colors flex items-center gap-1"
        >
          <ShieldCheck className="w-3 h-3" /> Admin
        </button>
      </header>

      <main className="flex-grow flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-4xl grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-8 order-2 md:order-1">
            <div>
              <h2 className="text-4xl font-light tracking-tight mb-4">Complete your purchase.</h2>
              <p className="text-gray-400">Secure, seamless payment via UPI.</p>
            </div>

            <div className="space-y-4 bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-sm">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Order Reference</span>
                <span className="font-mono">{orderId}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Items</span>
                <span>Premium Collection x 1</span>
              </div>
              <div className="h-px bg-white/10 w-full my-4"></div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Total Amount</span>
                <span className="text-2xl font-medium">₹{orderAmount.toFixed(2)}</span>
              </div>
            </div>

            <button 
              onClick={startPaymentSession}
              className="w-full bg-white text-black py-4 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-gray-200 transition-all duration-300 transform active:scale-[0.98]"
            >
              Proceed to Pay <ArrowRight className="w-5 h-5" />
            </button>
            
            <div className="flex items-center justify-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1"><ShieldCheck className="w-4 h-4" /> 256-bit Secure</span>
              <span className="flex items-center gap-1"><Smartphone className="w-4 h-4" /> UPI Supported</span>
            </div>
          </div>

          <div className="order-1 md:order-2 flex justify-center">
            <div className="relative w-64 h-64 md:w-80 md:h-80 opacity-50 grayscale rotate-3 transition-transform duration-700 hover:rotate-0">
               {/* Decorative placeholder for checkout */}
               <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent rounded-3xl border border-white/20"></div>
               <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
                 <CreditCard className="w-16 h-16 mx-auto mb-4 text-white/50" />
                 <p className="text-sm text-white/50 font-medium tracking-widest uppercase">Secure Checkout</p>
               </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );

  const renderPaymentView = () => (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col font-sans relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-white/5 blur-[120px] rounded-full pointer-events-none"></div>

      <header className="p-6 flex justify-between items-center sticky top-0 z-10">
        <button 
          onClick={() => { setIsTimerActive(false); setCurrentView('checkout'); }}
          className="text-gray-400 hover:text-white flex items-center gap-2 transition-colors"
        >
          <ChevronRight className="w-5 h-5 rotate-180" /> Cancel
        </button>
        <div className="text-sm font-medium">Step 2 of 3</div>
      </header>

      <main className="flex-grow flex flex-col items-center justify-center p-4 z-10">
        <div className="w-full max-w-md">
          {/* Glassmorphism Payment Card */}
          <div className="bg-black/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
            {/* Top gradient bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white to-transparent opacity-30"></div>

            <div className="text-center mb-8">
              <p className="text-gray-400 text-sm mb-1 uppercase tracking-widest">Amount to Pay</p>
              <h2 className="text-4xl font-light tracking-tight">₹{orderAmount.toFixed(2)}</h2>
              <p className="text-xs text-gray-500 mt-2 font-mono">Ref: {orderId}</p>
            </div>

            {isExpired ? (
              <div className="bg-white/5 border border-red-500/30 rounded-2xl p-8 text-center animate-pulse">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-xl font-medium mb-2">Session Expired</h3>
                <p className="text-gray-400 text-sm mb-6">Your payment session has timed out.</p>
                <button 
                  onClick={startPaymentSession}
                  className="bg-white text-black px-6 py-3 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  Generate New QR
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* QR Code Section */}
                <div 
                  className="bg-white p-4 rounded-2xl w-fit mx-auto relative group"
                  onContextMenu={preventCopy}
                  onDragStart={preventCopy}
                >
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors rounded-2xl z-10"></div>
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(generateUpiUri())}&margin=0`}
                    alt="UPI Payment QR Code"
                    width={220}
                    height={220}
                    className="relative z-0 rounded-xl"
                  />
                  {/* Fake scanner line animation */}
                  <div className="absolute top-4 left-4 right-4 h-0.5 bg-green-500/50 blur-[1px] animate-[scan_2s_ease-in-out_infinite] z-20 pointer-events-none hidden md:block"></div>
                </div>

                {/* Timer & Info */}
                <div className="flex flex-col items-center gap-3">
                  <div className={`flex items-center gap-2 text-sm font-mono px-4 py-2 rounded-full border ${timeLeft < 60 ? 'border-red-500/50 text-red-400 bg-red-500/10' : 'border-white/10 bg-white/5 text-gray-300'}`}>
                    <Clock className="w-4 h-4" />
                    {formatTime(timeLeft)}
                  </div>
                  
                  <div className="text-center w-full mt-4">
                    <p className="text-xs text-gray-500 mb-1">Scan with any UPI App</p>
                    <div className="flex items-center justify-center gap-2 bg-white/5 p-3 rounded-xl border border-white/5 cursor-pointer hover:bg-white/10 transition-colors" onClick={handleCopyUpiId}>
                      <span className="text-sm font-medium truncate max-w-[200px]">{MERCHANT_UPI_ID}</span>
                      <Copy className="w-4 h-4 text-gray-400 hover:text-white" />
                    </div>
                  </div>
                </div>

                <div className="pt-6">
                  <button 
                    onClick={() => setShowVerificationModal(true)}
                    className="w-full bg-white text-black py-4 rounded-xl font-medium hover:bg-gray-200 transition-all duration-300 transform active:scale-[0.98]"
                  >
                    I have made the payment
                  </button>
                </div>
              </div>
            )}
            
            {/* Secure Badge */}
            <div className="mt-8 flex justify-center items-center gap-2 text-[10px] text-gray-600 uppercase tracking-widest">
              <ShieldCheck className="w-3 h-3" /> Secure Payment Gateway
            </div>
          </div>
        </div>
      </main>

      {/* Verification Modal overlay */}
      {showVerificationModal && !isExpired && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md p-6 sm:p-8 shadow-2xl relative translate-y-0 animate-in slide-in-from-bottom-8 duration-300">
            <button 
              onClick={() => setShowVerificationModal(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-medium mb-2">Verify Your Payment</h3>
              <p className="text-sm text-gray-400">Our team needs to verify your transaction. Please provide the UPI ID you used to make this payment.</p>
            </div>

            <form onSubmit={handleVerificationSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1 ml-1 uppercase tracking-wider">Your UPI ID</label>
                <input 
                  type="text" 
                  value={customerUpiId}
                  onChange={(e) => setCustomerUpiId(e.target.value)}
                  placeholder="e.g., username@okhdfc"
                  className="w-full bg-black border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-white transition-colors"
                  required
                />
                {formError && <p className="text-red-400 text-xs mt-2 ml-1">{formError}</p>}
              </div>

              <div className="pt-2">
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="w-full bg-white text-black py-3 rounded-xl font-medium hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  ) : (
                    'Submit Verification'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSS for Scan Animation */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scan {
          0% { transform: translateY(0); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translateY(180px); opacity: 0; }
        }
      `}} />
    </div>
  );

  const renderSuccessView = () => (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full text-center space-y-8 animate-in zoom-in duration-500">
        <div className="relative inline-flex items-center justify-center">
          {/* Animated rings */}
          <div className="absolute inset-0 bg-green-500/20 rounded-full animate-ping [animation-duration:3s]"></div>
          <div className="absolute inset-2 bg-green-500/20 rounded-full animate-ping [animation-duration:2s]"></div>
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center relative z-10 shadow-[0_0_40px_rgba(255,255,255,0.3)]">
            <Check className="w-12 h-12 text-black" />
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-3xl font-light tracking-tight">Request Submitted</h2>
          <p className="text-gray-400 text-sm leading-relaxed max-w-sm mx-auto">
            Your payment details have been received. Our team is verifying the transaction. You will receive a confirmation message shortly.
          </p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-left mt-8 space-y-3">
          <div className="flex justify-between border-b border-white/10 pb-3">
            <span className="text-gray-500 text-sm">Order ID</span>
            <span className="font-mono text-sm">{orderId}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-3">
            <span className="text-gray-500 text-sm">Amount Paid</span>
            <span className="font-medium text-sm">₹{orderAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500 text-sm">UPI ID Used</span>
            <span className="font-medium text-sm text-right truncate max-w-[150px]">{customerUpiId}</span>
          </div>
        </div>

        <button 
          onClick={() => {
            setCurrentView('checkout');
            setCustomerUpiId('');
          }}
          className="bg-transparent border border-white text-white px-8 py-3 rounded-full text-sm font-medium hover:bg-white hover:text-black transition-colors"
        >
          Continue Shopping
        </button>
      </div>
    </div>
  );

  const renderAdminView = () => (
    <div className="min-h-screen bg-[#050505] text-white font-sans">
      <header className="border-b border-white/10 bg-[#111] p-4 flex justify-between items-center sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-white" />
          <h1 className="font-medium tracking-wide">Admin Dashboard</h1>
        </div>
        <button 
          onClick={() => setCurrentView('checkout')}
          className="text-xs border border-white/20 px-3 py-1.5 rounded hover:bg-white/10 transition-colors"
        >
          Exit Admin
        </button>
      </header>

      <main className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-2xl font-light mb-1">Verification Requests</h2>
            <p className="text-gray-500 text-sm">Manage incoming UPI payments.</p>
          </div>
          
          <div className="bg-[#111] border border-white/10 rounded-lg px-3 py-2 flex items-center gap-2">
             <Search className="w-4 h-4 text-gray-500" />
             <input type="text" placeholder="Search orders..." className="bg-transparent border-none text-sm text-white focus:outline-none w-48" />
          </div>
        </div>

        <div className="bg-[#111] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-black/50 text-gray-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-6 py-4 font-medium">Order ID</th>
                  <th className="px-6 py-4 font-medium">Time</th>
                  <th className="px-6 py-4 font-medium">Customer Info</th>
                  <th className="px-6 py-4 font-medium">Amount</th>
                  <th className="px-6 py-4 font-medium">Provided UPI ID</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {adminOrders.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                      No verification requests found.
                    </td>
                  </tr>
                ) : (
                  adminOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="px-6 py-4 font-mono text-gray-300">{order.orderId}</td>
                      <td className="px-6 py-4 text-gray-500">
                        {new Date(order.submittedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-300">{order.customerName}</div>
                        <div className="text-xs text-gray-600">{order.mobileNumber}</div>
                      </td>
                      <td className="px-6 py-4 font-medium">₹{order.amount.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span className="bg-white/5 px-2 py-1 rounded text-xs border border-white/5 font-mono text-gray-300">
                          {order.customerUpiId}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          order.status === 'Verified' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 
                          order.status === 'Rejected' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                          'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        {order.status === 'Pending Verification' && (
                          <>
                            <button 
                              onClick={() => updateOrderStatus(order.id, 'Verified')}
                              className="bg-white text-black px-3 py-1.5 rounded text-xs font-medium hover:bg-gray-200 transition-colors"
                            >
                              Verify
                            </button>
                            <button 
                              onClick={() => updateOrderStatus(order.id, 'Rejected')}
                              className="bg-transparent text-gray-400 border border-gray-600 px-3 py-1.5 rounded text-xs font-medium hover:text-red-400 hover:border-red-400 transition-colors"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {order.status !== 'Pending Verification' && (
                          <span className="text-xs text-gray-600 italic">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );

  switch (currentView) {
    case 'checkout': return renderCheckoutView();
    case 'payment': return renderPaymentView();
    case 'success': return renderSuccessView();
    case 'admin': return renderAdminView();
    default: return renderCheckoutView();
  }
}