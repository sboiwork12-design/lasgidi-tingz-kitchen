import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, User, ShoppingBag, Calendar, MapPin, Settings, Plus, Minus,
  ChevronLeft, ChevronRight, CheckCircle2, Clock, Shield, Search, Filter, 
  ArrowUpDown, TrendingUp, Activity, DollarSign, LogOut, Loader2, Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

type SidebarTab = "user_dashboard" | "admin_dashboard";
type AdminSubTab = "overview" | "orders" | "analytics";

interface OrderItem {
  id: string;
  menu_name: string;
  quantity: number;
  price: number;
  subtotal: number;
}

interface Order {
  id: string;
  user_id: string | null;
  status: string;
  notes: string | null;
  payment_method: string;
  tax: number;
  subtotal: number;
  total: number;
  created_at: string;
  profiles?: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string | null;
  } | null;
  order_items?: OrderItem[];
}

export function SidebarPortal() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [session, setSession] = React.useState<any>(null);
  const [profile, setProfile] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);

  // Customer states
  const [customerOrders, setCustomerOrders] = React.useState<Order[]>([]);
  const [expandedOrders, setExpandedOrders] = React.useState<Record<string, boolean>>({});

  // Admin states
  const [allOrders, setAllOrders] = React.useState<Order[]>([]);
  const [adminSubTab, setAdminSubTab] = React.useState<AdminSubTab>("overview");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [menuItems, setMenuItems] = React.useState<any[]>([]);

  // 1. Listen for global toggle events and session state
  React.useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    const handleClose = () => setIsOpen(false);

    window.addEventListener("ltk-sidebar-open", handleOpen);
    window.addEventListener("ltk-sidebar-close", handleClose);

    // Initial session get
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        fetchUserProfile(session.user.id);
      }
    });

    // Listen to Auth State Changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (newSession?.user) {
        fetchUserProfile(newSession.user.id);
      } else {
        setProfile(null);
        setCustomerOrders([]);
        setAllOrders([]);
      }
    });

    // Keyboard ESC key closer
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("ltk-sidebar-open", handleOpen);
      window.removeEventListener("ltk-sidebar-close", handleClose);
      window.removeEventListener("keydown", handleKeyDown);
      subscription.unsubscribe();
    };
  }, []);

  // 2. Fetch User Profile role
  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      
      if (error && error.code !== "PGRST116") throw error;
      setProfile(data);
    } catch (e) {
      console.warn("[Sidebar] Profile fetch error:", e);
    }
  };

  // 3. Real-time changes subscription
  React.useEffect(() => {
    if (!session?.user?.id) return;

    // Fetch initial customer orders
    fetchCustomerOrders();

    // Subscribe to customer-specific changes
    const channel = supabase
      .channel(`realtime-customer-${session.user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `user_id=eq.${session.user.id}` },
        () => {
          fetchCustomerOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user?.id]);

  React.useEffect(() => {
    const isAdmin = profile && ["admin", "manager", "super_admin"].includes(profile.role);
    if (!isAdmin) return;

    // Fetch initial admin items
    fetchAdminOrders();
    fetchMenuItems();

    // Subscribe to all orders and items
    const channel = supabase
      .channel("realtime-admin-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        fetchAdminOrders();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => {
        fetchAdminOrders();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.role]);

  // 4. Loaders
  const fetchCustomerOrders = async () => {
    if (!session?.user?.id) return;
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setCustomerOrders(data || []);
    } catch (e) {
      console.error("[Sidebar] Fetch customer orders error:", e);
    }
  };

  const fetchAdminOrders = async () => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*, profiles(first_name, last_name, email, phone), order_items(*)")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAllOrders(data || []);
    } catch (e) {
      console.error("[Sidebar] Fetch admin orders error:", e);
    }
  };

  const fetchMenuItems = async () => {
    try {
      const { data, error } = await supabase.from("menu").select("*");
      if (error) throw error;
      setMenuItems(data || []);
    } catch (e) {
      console.error("[Sidebar] Fetch menu items error:", e);
    }
  };

  // 5. Status modifiers
  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      const { error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", orderId);
      if (error) throw error;
    } catch (e: any) {
      alert("Error updating order status: " + e.message);
    }
  };

  const toggleExpandOrder = (id: string) => {
    setExpandedOrders(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogout = async () => {
    try {
      setLoading(true);
      await supabase.auth.signOut();
      localStorage.removeItem("ltk-user");
      setIsOpen(false);
    } catch (e) {
      console.warn("Logout failed", e);
    } finally {
      setLoading(false);
    }
  };

  // 6. Analytics computation
  const stats = React.useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    const todayOrders = allOrders.filter(o => o.created_at.startsWith(todayStr));
    const paidOrders = allOrders.filter(o => o.status !== "cancelled");

    const todaySales = todayOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const totalRevenue = paidOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const averageOrderValue = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

    const pendingCount = allOrders.filter(o => o.status === "pending").length;
    const preparingCount = allOrders.filter(o => o.status === "preparing").length;
    const completedCount = allOrders.filter(o => o.status === "delivered").length;
    const cancelledCount = allOrders.filter(o => o.status === "cancelled").length;

    // Best customers
    const customerMap: Record<string, { name: string; email: string; total: number }> = {};
    allOrders.forEach(o => {
      if (!o.user_id) return;
      const name = o.profiles ? `${o.profiles.first_name} ${o.profiles.last_name}`.trim() : "Anonymous";
      const email = o.profiles?.email || "No Email";
      if (!customerMap[o.user_id]) {
        customerMap[o.user_id] = { name, email, total: 0 };
      }
      customerMap[o.user_id].total += Number(o.total || 0);
    });
    const bestCustomers = Object.values(customerMap)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    // Top products sold
    const productMap: Record<string, number> = {};
    allOrders.forEach(o => {
      o.order_items?.forEach(item => {
        productMap[item.menu_name] = (productMap[item.menu_name] || 0) + item.quantity;
      });
    });
    const topProducts = Object.entries(productMap)
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    return {
      todaySales,
      todayOrdersCount: todayOrders.length,
      totalRevenue,
      averageOrderValue,
      pendingCount,
      preparingCount,
      completedCount,
      cancelledCount,
      bestCustomers,
      topProducts,
      totalCustomers: Object.keys(customerMap).length
    };
  }, [allOrders]);

  // Filtered orders list for Admin
  const filteredOrders = React.useMemo(() => {
    return allOrders.filter(o => {
      const customerName = o.profiles ? `${o.profiles.first_name} ${o.profiles.last_name}`.toLowerCase() : "";
      const customerEmail = o.profiles?.email?.toLowerCase() || "";
      const matchesSearch = customerName.includes(searchQuery.toLowerCase()) || 
                            customerEmail.includes(searchQuery.toLowerCase()) ||
                            o.id.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === "all" || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [allOrders, searchQuery, statusFilter]);

  // Auth provider display helper
  const getProviderName = () => {
    if (!session?.user) return "Email";
    const identities = session.user.identities || [];
    if (identities.length > 0) {
      return identities[0].provider_name || identities[0].provider || "Email";
    }
    return "Email";
  };

  const isAdmin = profile && ["admin", "manager", "super_admin"].includes(profile.role);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop Overlay */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/85 backdrop-blur-[10px] z-[9998]"
          />

          {/* Sidebar Drawer Container */}
          <motion.div 
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 220 }}
            className="fixed top-0 right-0 h-screen w-full md:w-[480px] bg-[#090B09] border-l border-white/5 shadow-[0_0_80px_rgba(0,0,0,0.9)] z-[9999] flex flex-col font-mono text-[#E0E0E0] select-none"
            style={{
              backgroundImage: `
                linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)
              `,
              backgroundSize: "20px 20px"
            }}
          >
            {/* Header section */}
            <div className="p-8 border-b border-white/5 flex justify-between items-center bg-[#070907] backdrop-blur-md">
              <div>
                <span className="font-sans font-[900] text-[1.4rem] tracking-[-0.04em] text-white">
                  LTK<span className="text-[#D4A520]">_</span>{isAdmin ? "ADMIN" : "CONSOLE"}
                </span>
                <div className="text-[0.62rem] text-[#666] tracking-[0.15em] uppercase mt-1">
                  System.active // authenticated
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 border border-white/10 hover:border-white/20 rounded-lg text-[#888] hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable content block */}
            <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-thin">
              {loading ? (
                <div className="h-full flex flex-col items-center justify-center gap-4 py-20">
                  <Loader2 className="animate-spin text-[#D4A520]" size={32} />
                  <span className="text-xs uppercase tracking-widest text-[#666]">Decrypting logs...</span>
                </div>
              ) : !session ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 border border-dashed border-white/10 rounded-2xl py-20">
                  <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-[#D4A520] mb-4">
                    <Shield size={24} />
                  </div>
                  <h3 className="font-sans font-bold text-white uppercase text-base">Authentication Required</h3>
                  <p className="text-xs text-[#888] mt-2 max-w-[280px]">Please sign in to the platform to access your personal console dashboard.</p>
                  <button 
                    onClick={() => {
                      setIsOpen(false);
                      window.dispatchEvent(new CustomEvent("ltk-auth-open"));
                    }}
                    className="mt-6 px-6 py-3 bg-[#D4A520] text-black font-bold uppercase text-xs rounded-xl hover:bg-[#F5E060] transition-colors"
                  >
                    Authenticate Now
                  </button>
                </div>
              ) : isAdmin ? (
                /* ─── ADMIN DASHBOARD RENDER ────────────────────────────────── */
                <div className="space-y-6">
                  {/* Admin Subtabs */}
                  <div className="flex gap-2 border-b border-white/5 pb-4">
                    {[
                      { id: "overview", label: "Overview" },
                      { id: "orders", label: "Orders" },
                      { id: "analytics", label: "Analytics" }
                    ].map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setAdminSubTab(tab.id as AdminSubTab)}
                        className={cn(
                          "px-4 py-2 border text-[0.7rem] uppercase font-bold tracking-wider rounded-lg transition-colors",
                          adminSubTab === tab.id 
                            ? "bg-[#D4A520] text-black border-[#D4A520]" 
                            : "border-white/5 text-[#888] hover:border-white/20 hover:text-white"
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* SUBTAB: OVERVIEW */}
                  {adminSubTab === "overview" && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="border border-white/5 p-4 rounded-xl bg-white/[0.01]">
                          <div className="text-[0.62rem] text-[#666] uppercase font-bold tracking-wider">Today's Sales</div>
                          <div className="text-lg font-bold text-[#D4A520] mt-1">${stats.todaySales.toFixed(2)}</div>
                        </div>
                        <div className="border border-white/5 p-4 rounded-xl bg-white/[0.01]">
                          <div className="text-[0.62rem] text-[#666] uppercase font-bold tracking-wider">Today's Orders</div>
                          <div className="text-lg font-bold text-white mt-1">{stats.todayOrdersCount}</div>
                        </div>
                        <div className="border border-white/5 p-4 rounded-xl bg-white/[0.01]">
                          <div className="text-[0.62rem] text-[#666] uppercase font-bold tracking-wider">Total Revenue</div>
                          <div className="text-lg font-bold text-[#D4A520] mt-1">${stats.totalRevenue.toFixed(2)}</div>
                        </div>
                        <div className="border border-white/5 p-4 rounded-xl bg-white/[0.01]">
                          <div className="text-[0.62rem] text-[#666] uppercase font-bold tracking-wider">AOV</div>
                          <div className="text-lg font-bold text-white mt-1">${stats.averageOrderValue.toFixed(2)}</div>
                        </div>
                      </div>

                      {/* Sparkline chart SVG */}
                      <div className="border border-white/5 p-4 rounded-xl bg-white/[0.01]">
                        <div className="text-[0.62rem] text-[#666] uppercase font-bold tracking-wider mb-4 flex justify-between items-center">
                          <span>Live Order Trend</span>
                          <span className="text-emerald-500 flex items-center gap-1"><TrendingUp size={10} /> Active</span>
                        </div>
                        <svg className="w-full h-16" viewBox="0 0 100 30" preserveAspectRatio="none">
                          <path 
                            d="M 0,25 Q 15,10 30,22 T 60,8 T 80,18 T 100,5" 
                            fill="none" 
                            stroke="#D4A520" 
                            strokeWidth="1.5"
                          />
                        </svg>
                      </div>

                      {/* Summary list */}
                      <div className="border border-white/5 p-4 rounded-xl bg-white/[0.01] space-y-3">
                        <div className="text-[0.62rem] text-[#666] uppercase font-bold tracking-wider border-b border-white/5 pb-2">Pipeline Telemetry</div>
                        <div className="flex justify-between text-xs">
                          <span className="text-amber-500">Pending Validation</span>
                          <span className="font-bold text-white">{stats.pendingCount}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-blue-400">In Preparation</span>
                          <span className="font-bold text-white">{stats.preparingCount}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-emerald-500">Dispatched/Completed</span>
                          <span className="font-bold text-white">{stats.completedCount}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUBTAB: ORDERS MANAGER */}
                  {adminSubTab === "orders" && (
                    <div className="space-y-4">
                      {/* Search / Filters */}
                      <div className="flex gap-2">
                        <div className="flex-1 relative">
                          <Search className="absolute left-3 top-3 text-[#555]" size={14} />
                          <input 
                            type="text" 
                            placeholder="Search by customer, email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full h-10 border border-white/5 bg-white/[0.01] rounded-lg pl-9 pr-3 text-xs outline-none focus:border-[#D4A520] transition-colors"
                          />
                        </div>
                        <select
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                          className="h-10 border border-white/5 bg-white/[0.02] text-[#888] text-xs px-3 rounded-lg outline-none"
                        >
                          <option value="all">All Status</option>
                          <option value="pending">Pending</option>
                          <option value="preparing">Preparing</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>

                      {/* Orders List */}
                      <div className="space-y-3">
                        {filteredOrders.length === 0 ? (
                          <div className="text-center py-10 text-xs text-[#555] uppercase tracking-wider">No matching logs found</div>
                        ) : (
                          filteredOrders.map(o => {
                            const name = o.profiles ? `${o.profiles.first_name} ${o.profiles.last_name}`.trim() : "Guest Customer";
                            const isExpanded = !!expandedOrders[o.id];
                            return (
                              <div key={o.id} className="border border-white/5 rounded-xl bg-white/[0.01] overflow-hidden">
                                <div 
                                  onClick={() => toggleExpandOrder(o.id)}
                                  className="p-4 cursor-pointer hover:bg-white/[0.01] flex justify-between items-start"
                                >
                                  <div>
                                    <div className="font-bold text-xs text-white uppercase">{name}</div>
                                    <div className="text-[0.62rem] text-[#666] mt-1">ID: {o.id.substring(0, 8)}... · {new Date(o.created_at).toLocaleDateString()}</div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-xs font-bold text-[#D4A520]">${Number(o.total).toFixed(2)}</div>
                                    <span className={cn(
                                      "inline-block text-[0.55rem] uppercase font-extrabold px-2 py-0.5 rounded mt-1.5",
                                      o.status === "delivered" && "bg-emerald-950 text-emerald-400",
                                      o.status === "preparing" && "bg-blue-950 text-blue-400",
                                      o.status === "pending" && "bg-amber-950 text-amber-400",
                                      o.status === "cancelled" && "bg-rose-950 text-rose-400"
                                    )}>
                                      {o.status}
                                    </span>
                                  </div>
                                </div>

                                {isExpanded && (
                                  <div className="px-4 pb-4 pt-2 border-t border-white/5 bg-black/20 space-y-3">
                                    <div className="space-y-1.5">
                                      {(o.order_items || []).map((item, idx) => (
                                        <div key={idx} className="flex justify-between text-xs text-[#aaa]">
                                          <span>{item.menu_name} x{item.quantity}</span>
                                          <span>${Number(item.price * item.quantity).toFixed(2)}</span>
                                        </div>
                                      ))}
                                    </div>
                                    <div className="flex gap-2 pt-2">
                                      {o.status === "pending" && (
                                        <button 
                                          onClick={() => handleUpdateStatus(o.id, "preparing")}
                                          className="flex-1 py-2 bg-blue-900/40 border border-blue-800 text-blue-300 text-[0.62rem] uppercase font-bold rounded-lg hover:bg-blue-800 hover:text-white transition-colors"
                                        >
                                          Prepare
                                        </button>
                                      )}
                                      {(o.status === "pending" || o.status === "preparing") && (
                                        <button 
                                          onClick={() => handleUpdateStatus(o.id, "delivered")}
                                          className="flex-1 py-2 bg-emerald-900/40 border border-emerald-800 text-emerald-300 text-[0.62rem] uppercase font-bold rounded-lg hover:bg-emerald-800 hover:text-white transition-colors"
                                        >
                                          Complete
                                        </button>
                                      )}
                                      {o.status !== "cancelled" && o.status !== "delivered" && (
                                        <button 
                                          onClick={() => handleUpdateStatus(o.id, "cancelled")}
                                          className="px-3 py-2 bg-rose-900/20 border border-rose-900 text-rose-400 text-[0.62rem] uppercase font-bold rounded-lg hover:bg-rose-900 hover:text-white transition-colors"
                                        >
                                          Cancel
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {/* SUBTAB: ANALYTICS */}
                  {adminSubTab === "analytics" && (
                    <div className="space-y-6">
                      {/* Top Products */}
                      <div className="border border-white/5 p-4 rounded-xl bg-white/[0.01] space-y-3">
                        <div className="text-[0.62rem] text-[#666] uppercase font-bold tracking-wider border-b border-white/5 pb-2">Top Selling Products</div>
                        {stats.topProducts.map((p, idx) => (
                          <div key={idx} className="flex justify-between text-xs">
                            <span className="text-white">{p.name}</span>
                            <span className="text-[#888] font-bold">x{p.quantity} sold</span>
                          </div>
                        ))}
                      </div>

                      {/* Best Customers */}
                      <div className="border border-white/5 p-4 rounded-xl bg-white/[0.01] space-y-3">
                        <div className="text-[0.62rem] text-[#666] uppercase font-bold tracking-wider border-b border-white/5 pb-2">Top Valued Customers</div>
                        {stats.bestCustomers.map((c, idx) => (
                          <div key={idx} className="flex justify-between text-xs">
                            <div>
                              <div className="text-white font-bold">{c.name}</div>
                              <div className="text-[0.62rem] text-[#555]">{c.email}</div>
                            </div>
                            <span className="text-[#D4A520] font-bold">${c.total.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* ─── CUSTOMER DASHBOARD RENDER ──────────────────────────────── */
                <div className="space-y-8">
                  {/* Profile Metadata */}
                  <div className="flex items-center gap-4 border border-white/5 p-5 rounded-2xl bg-white/[0.01]">
                    <div className="w-12 h-12 rounded-xl bg-[#D4A520]/12 color-[#D4A520] border border-[#D4A520]/30 flex items-center justify-center text-lg font-bold text-[#D4A520]">
                      {(profile?.first_name || session.user.email).charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-white text-base">
                        {profile?.first_name ? `${profile.first_name} ${profile.last_name || ""}`.trim() : session.user.email.split("@")[0]}
                      </div>
                      <div className="text-[0.65rem] text-[#666] mt-1">{session.user.email}</div>
                      <div className="text-[0.55rem] text-[#444] uppercase font-bold mt-2">Provider: {getProviderName()}</div>
                    </div>
                  </div>

                  {/* Customer Orders */}
                  <div className="space-y-4">
                    <h3 className="font-sans font-[900] text-sm uppercase tracking-wider text-white border-b border-white/5 pb-2">
                      My Orders
                    </h3>

                    {customerOrders.length === 0 ? (
                      <div className="text-center py-10 border border-dashed border-white/5 rounded-2xl space-y-4">
                        <p className="text-xs text-[#555] uppercase tracking-wider">You haven't placed any orders yet.</p>
                        <button 
                          onClick={() => setIsOpen(false)}
                          className="px-4 py-2 border border-white/10 hover:border-white/20 text-[#888] hover:text-white rounded-lg text-[0.65rem] uppercase font-bold tracking-wider transition-colors"
                        >
                          Continue Shopping
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {customerOrders.map(o => {
                          const isExpanded = !!expandedOrders[o.id];
                          return (
                            <div key={o.id} className="border border-white/5 rounded-xl bg-white/[0.01] overflow-hidden">
                              <div 
                                onClick={() => toggleExpandOrder(o.id)}
                                className="p-4 cursor-pointer hover:bg-white/[0.01] flex justify-between items-start"
                              >
                                <div>
                                  <div className="text-xs font-bold text-white">Order #{o.id.substring(0, 8)}</div>
                                  <div className="text-[0.62rem] text-[#666] mt-1">{new Date(o.created_at).toLocaleDateString()}</div>
                                </div>
                                <div className="text-right">
                                  <div className="text-xs font-bold text-[#D4A520]">${Number(o.total).toFixed(2)}</div>
                                  <span className={cn(
                                    "inline-block text-[0.52rem] uppercase font-extrabold px-1.5 py-0.5 rounded mt-1.5",
                                    o.status === "delivered" && "bg-emerald-950 text-emerald-400",
                                    o.status === "preparing" && "bg-blue-950 text-blue-400",
                                    o.status === "pending" && "bg-amber-950 text-amber-400",
                                    o.status === "cancelled" && "bg-rose-950 text-rose-400"
                                  )}>
                                    {o.status}
                                  </span>
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="px-4 pb-4 pt-2 border-t border-white/5 bg-black/20 space-y-2">
                                  <div className="text-[0.62rem] text-[#666] uppercase tracking-wider mb-2">Items Ordered:</div>
                                  {(o.order_items || []).map((item, idx) => (
                                    <div key={idx} className="flex justify-between text-xs text-[#aaa]">
                                      <span>{item.menu_name} x{item.quantity}</span>
                                      <span>${Number(item.price * item.quantity).toFixed(2)}</span>
                                    </div>
                                  ))}
                                  {o.notes && (
                                    <div className="mt-3 pt-2 border-t border-white/5 text-[0.65rem] text-[#666]">
                                      <span className="font-bold uppercase text-[#888]">Notes:</span> {o.notes}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Logout panel footer */}
            {session && (
              <div className="p-8 border-t border-white/5 bg-[#070907]/90 flex gap-4">
                <button 
                  onClick={handleLogout}
                  className="w-full h-12 border border-rose-900/30 hover:border-rose-900 bg-rose-950/10 text-rose-400 font-bold uppercase text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-none"
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
