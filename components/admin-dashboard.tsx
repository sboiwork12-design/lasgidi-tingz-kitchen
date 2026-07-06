import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, ShoppingBag, Calendar, MessageSquare, PlusCircle, Trash2, 
  Shield, Check, X, Search, Filter, ArrowUpDown, ChevronLeft, ChevronRight,
  TrendingUp, Activity, DollarSign, LogOut, CheckCircle, Clock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

type Tab = "telemetry" | "users" | "orders" | "reservations" | "messages" | "menu";

interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  role: string;
  disabled: number;
  created_at: string;
  orders_count: number;
}

interface OrderItem {
  id: string;
  menu_id: string;
  menu_name: string;
  quantity: number;
  unit_price: number;
  price_at_sale: number; // alias for backward compat
}

interface Order {
  id: string;
  user_id: string;
  order_number: string;
  order_status: string;
  status: string; // computed alias
  total: number;
  total_amount: number; // alias for backward compat
  notes: string | null;
  created_at: string;
  items?: OrderItem[];
}

interface Reservation {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  reservation_time: string;
  guest_count: number;
  special_requests: string | null;
  status: string;
  created_at: string;
}

interface Message {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  subject?: string | null;
  message: string;
  status: string;
  created_at: string;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  is_available: number;
}

export function AdminDashboard() {
  const [activeTab, setActiveTab] = React.useState<Tab>("telemetry");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // States for DB data
  const [users, setUsers] = React.useState<User[]>([]);
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [reservations, setReservations] = React.useState<Reservation[]>([]);
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 8;

  // New Menu Item state
  const [newItem, setNewItem] = React.useState({
    name: "",
    price: "",
    category: "starters",
    description: "",
    is_available: 1
  });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch Profiles & Orders to count orders per user
      const { data: profilesData, error: profilesErr } = await supabase.from("profiles").select("*");
      if (profilesErr) throw profilesErr;

      const { data: allOrdersData, error: ordersErr } = await supabase.from("orders").select("*, order_items(*)");
      if (ordersErr) throw ordersErr;

      const usersList: User[] = (profilesData || []).map(p => {
        const userOrders = (allOrdersData || []).filter(o => o.user_id === p.id);
        return {
          id: p.id,
          email: p.email,
          first_name: p.first_name || "",
          last_name: p.last_name || "",
          avatar_url: p.avatar_url || null,
          role: p.role || "customer",
          disabled: p.status === "disabled" ? 1 : 0,
          created_at: p.created_at,
          orders_count: userOrders.length
        };
      });
      setUsers(usersList);

      // 2. Map Orders
      const mappedOrders: Order[] = (allOrdersData || []).map(o => ({
        id: o.id,
        user_id: o.user_id || "",
        order_number: o.order_number || `ORD-${o.id.substring(0, 8).toUpperCase()}`,
        order_status: o.order_status || o.status || "pending",
        status: o.order_status || o.status || "pending",
        total: Number(o.total || 0),
        total_amount: Number(o.total || 0),
        notes: o.notes || null,
        created_at: o.created_at,
        items: (o.order_items || []).map((oi: any) => ({
          id: oi.id,
          menu_id: oi.product_id || oi.id,
          menu_name: oi.menu_name || "",
          quantity: Number(oi.quantity || 1),
          unit_price: Number(oi.unit_price || oi.price || 0),
          price_at_sale: Number(oi.unit_price || oi.price || 0)
        }))
      }));
      setOrders(mappedOrders);

      // 3. Fetch Reservations
      const { data: resData, error: resErr } = await supabase.from("reservations").select("*").order("created_at", { ascending: false });
      if (resErr) throw resErr;
      setReservations(resData || []);

      // 4. Fetch Messages
      const { data: msgData, error: msgErr } = await supabase.from("messages").select("*").order("created_at", { ascending: false });
      if (msgErr) throw msgErr;
      setMessages(msgData || []);

      // 5. Fetch Menu Items
      const { data: menuData, error: menuErr } = await supabase.from("menu").select("*").order("created_at", { ascending: true });
      if (menuErr) throw menuErr;
      setMenuItems((menuData || []).map(m => ({
        id: m.id,
        name: m.name,
        price: Number(m.price),
        category: m.category,
        description: m.description || "",
        is_available: m.is_available ? 1 : 0
      })));

    } catch (err: any) {
      setError(err.message || "Failed to communicate with Supabase. Check credentials.");
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, []);

  // Action: Change User Role
  const handleChangeRole = async (userId: string, newRole: string) => {
    try {
      const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", userId);
      if (error) throw error;
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err: any) {
      alert("Error updating role: " + err.message);
    }
  };

  // Action: Disable/Enable Account
  const handleToggleUserStatus = async (userId: string, currentDisabled: number) => {
    const newDisabled = currentDisabled === 1 ? 0 : 1;
    const newStatus = newDisabled === 1 ? "disabled" : "active";
    try {
      const { error } = await supabase.from("profiles").update({ status: newStatus }).eq("id", userId);
      if (error) throw error;
      setUsers(users.map(u => u.id === userId ? { ...u, disabled: newDisabled } : u));
    } catch (err: any) {
      alert("Error updating user status: " + err.message);
    }
  };

  // Action: Delete User Profile row
  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user profile? This is irreversible.")) return;
    try {
      const { error } = await supabase.from("profiles").delete().eq("id", userId);
      if (error) throw error;
      setUsers(users.filter(u => u.id !== userId));
    } catch (err: any) {
      alert("Error deleting user: " + err.message);
    }
  };

  // Action: Update Order Status
  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const { error } = await supabase.from("orders").update({ order_status: newStatus }).eq("id", orderId);
      if (error) throw error;
      setOrders(orders.map(o => o.id === orderId ? { ...o, order_status: newStatus, status: newStatus } : o));
    } catch (err: any) {
      alert("Error updating order status: " + err.message);
    }
  };

  // Action: Update Reservation Status
  const handleUpdateReservationStatus = async (resId: string, newStatus: string) => {
    try {
      const { error } = await supabase.from("reservations").update({ status: newStatus }).eq("id", resId);
      if (error) throw error;
      setReservations(reservations.map(r => r.id === resId ? { ...r, status: newStatus } : r));
    } catch (err: any) {
      alert("Error updating reservation status: " + err.message);
    }
  };

  // Action: Update Message Status
  const handleUpdateMessageStatus = async (msgId: string, newStatus: string) => {
    try {
      const { error } = await supabase.from("messages").update({ status: newStatus }).eq("id", msgId);
      if (error) throw error;
      setMessages(messages.map(m => m.id === msgId ? { ...m, status: newStatus } : m));
    } catch (err: any) {
      alert("Error updating message status: " + err.message);
    }
  };

  // Action: Add Menu Item
  const handleAddMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name || !newItem.price) {
      alert("Please fill name and price.");
      return;
    }
    const priceVal = parseFloat(newItem.price);
    if (isNaN(priceVal) || priceVal <= 0) {
      alert("Price must be a positive number.");
      return;
    }

    try {
      const { data, error } = await supabase.from("menu").insert({
        name: newItem.name,
        price: priceVal,
        category: newItem.category,
        description: newItem.description,
        is_available: true
      }).select().single();
      
      if (error) throw error;

      const created: MenuItem = {
        id: data.id,
        name: data.name,
        price: Number(data.price),
        category: data.category,
        description: data.description || "",
        is_available: data.is_available ? 1 : 0
      };

      setMenuItems([...menuItems, created]);
      setNewItem({ name: "", price: "", category: "starters", description: "", is_available: 1 });
    } catch (err: any) {
      alert("Error injecting menu item: " + err.message);
    }
  };

  // Action: Delete Menu Item
  const handleDeleteMenuItem = async (menuId: string) => {
    if (!confirm("Are you sure you want to delete this menu item?")) return;
    try {
      const { error } = await supabase.from("menu").delete().eq("id", menuId);
      if (error) throw error;
      setMenuItems(menuItems.filter(m => m.id !== menuId));
    } catch (err: any) {
      alert("Error deleting menu item: " + err.message);
    }
  };

  // Stats Calculations
  const totalUsers = users.length;
  const disabledUsers = users.filter(u => u.disabled === 1).length;
  const activeUsersCount = totalUsers - disabledUsers;
  
  const totalOrdersCount = orders.length;
  const pendingOrders = orders.filter(o => o.order_status === "pending" || o.order_status === "preparing" || o.status === "pending" || o.status === "preparing").length;
  const completedOrders = orders.filter(o => o.order_status === "completed" || o.order_status === "delivered" || o.status === "completed" || o.status === "delivered").length;
  
  const totalReservations = reservations.length;
  const totalRevenue = orders
    .filter(o => ["completed", "delivered", "ready"].includes(o.order_status || o.status))
    .reduce((sum, o) => sum + (o.total || o.total_amount || 0), 0);

  // Filters / Search application
  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      (u.first_name + " " + u.last_name).toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "active" && u.disabled === 0) || 
      (statusFilter === "disabled" && u.disabled === 1);
    
    return matchesSearch && matchesRole && matchesStatus;
  });

  const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage) || 1;

  return (
    <div className="flex min-h-screen text-[#E0E0E0] bg-[#0A0A0A] font-mono select-none" style={{
      backgroundImage: `
        linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px)
      `,
      backgroundSize: "20px 20px"
    }}>
      {/* SIDEBAR */}
      <aside className="w-[280px] border-r border-[#333] p-8 flex flex-col justify-between bg-[rgba(10,10,10,0.8)] backdrop-blur-md sticky top-0 h-screen">
        <div className="flex flex-col">
          <div className="font-sans font-[900] text-[1.5rem] tracking-[-0.04em] mb-16 text-white">
            LTK<span className="text-[#FF3300]">_</span>ADMIN
          </div>
          <nav className="flex flex-col gap-2">
            {[
              { id: "telemetry", label: "01 // Telemetry" },
              { id: "users", label: "02 // User Registry" },
              { id: "orders", label: "03 // Order Manifest" },
              { id: "reservations", label: "04 // Reservations" },
              { id: "messages", label: "05 // Inbox Messages" },
              { id: "menu", label: "06 // Menu Override" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as Tab);
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                className={cn(
                  "text-left py-4 text-xs font-bold uppercase tracking-wider border-b border-[#333] transition-all hover:text-white hover:pl-2",
                  activeTab === tab.id ? "text-white pl-2 border-[#FF3300]" : "text-[#888]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <button 
          onClick={() => {
            // Handle simple logout redirection
            document.cookie = "ltk_access=; Max-Age=0; path=/;";
            document.cookie = "ltk_refresh=; Max-Age=0; path=/;";
            window.location.href = "index.html";
          }}
          className="text-left text-[#555] uppercase text-[0.8rem] font-bold flex items-center gap-2 hover:text-[#FF3300] transition-colors"
        >
          <LogOut size={16} /> Exit Terminal
        </button>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="flex-1 p-16 overflow-y-auto">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-[60vh] text-center"
            >
              <div className="w-12 h-12 border-2 border-t-[#FF3300] border-r-transparent border-l-transparent border-b-transparent rounded-full animate-spin mb-4" />
              <div className="uppercase tracking-widest text-[#666]">Acquiring telemetry payload...</div>
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="border border-[#FF3300] p-8 text-center bg-[rgba(255,51,0,0.05)]"
            >
              <div className="text-[#FF3300] uppercase font-bold tracking-widest mb-4">Connection Fault</div>
              <p className="text-xs">{error}</p>
              <button 
                onClick={fetchData} 
                className="mt-6 px-4 py-2 border border-[#FF3300] text-[#FF3300] text-xs uppercase hover:bg-[#FF3300] hover:text-[#0A0A0A] transition-colors"
              >
                Retry Telemetry Fetch
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10, skewX: 2 }}
              animate={{ opacity: 1, y: 0, skewX: 0 }}
              exit={{ opacity: 0, y: -10, skewX: -2 }}
              transition={{ duration: 0.25 }}
              className="w-full"
            >
              {/* TELEMETRY OVERVIEW TAB */}
              {activeTab === "telemetry" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#333] pb-4">
                    SYS_TELEMETRY
                  </h1>
                  
                  {/* Bento Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-[#333] border border-[#333] mb-12">
                    <div className="bg-[#0A0A0A] p-8 flex flex-col h-48 justify-between">
                      <div className="text-[0.75rem] uppercase text-[#666] flex items-center justify-between">
                        Total Users <Users size={14} className="text-[#666]" />
                      </div>
                      <div className="font-sans font-[900] text-5xl text-white">{totalUsers}</div>
                    </div>
                    <div className="bg-[#0A0A0A] p-8 flex flex-col h-48 justify-between">
                      <div className="text-[0.75rem] uppercase text-[#666] flex items-center justify-between">
                        Active Logins <Activity size={14} className="text-[#50e3c2]" />
                      </div>
                      <div className="font-sans font-[900] text-5xl text-[#50e3c2]">{activeUsersCount}</div>
                    </div>
                    <div className="bg-[#0A0A0A] p-8 flex flex-col h-48 justify-between">
                      <div className="text-[0.75rem] uppercase text-[#666] flex items-center justify-between">
                        Active Orders <ShoppingBag size={14} className="text-[#FF3300]" />
                      </div>
                      <div className="font-sans font-[900] text-5xl text-[#FF3300]">{pendingOrders}</div>
                    </div>
                    <div className="bg-[#0A0A0A] p-8 flex flex-col h-48 justify-between">
                      <div className="text-[0.75rem] uppercase text-[#666] flex items-center justify-between">
                        Gross Receipts <DollarSign size={14} className="text-white" />
                      </div>
                      <div className="font-sans font-[900] text-5xl text-white">${totalRevenue.toFixed(2)}</div>
                    </div>
                  </div>

                  {/* Second row telemetry info */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Recent Activity */}
                    <div className="border border-[#333] p-8 col-span-2">
                      <h2 className="font-sans font-[900] text-xl uppercase tracking-wider mb-6 text-[#FF3300] flex items-center gap-2">
                        <Activity size={18} /> Real-Time Telemetry Feed
                      </h2>
                      <div className="flex flex-col gap-4 max-h-[350px] overflow-y-auto pr-2">
                        {orders.length === 0 ? (
                          <div className="text-[#666] text-xs py-8 text-center uppercase">No active pipeline logs.</div>
                        ) : (
                          orders.slice(0, 5).map(o => (
                            <div key={o.id} className="text-xs flex justify-between items-start border-b border-[#222] pb-3 last:border-b-0">
                              <div className="flex flex-col gap-1">
                                <span className="font-bold text-white">PIPELINE // ORDER_PLACE // {o.id.substring(0, 8).toUpperCase()}</span>
                                <span className="text-[#666]">{new Date(o.created_at).toLocaleString()}</span>
                              </div>
                              <span className={cn(
                                "border px-2 py-0.5 text-[0.6rem] font-bold uppercase",
                                o.status === "completed" || o.status === "delivered" 
                                  ? "border-[#50e3c2] text-[#50e3c2]" 
                                  : "border-[#f5a623] text-[#f5a623]"
                              )}>
                                {o.status}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Quick Stats Summary */}
                    <div className="border border-[#333] p-8 flex flex-col justify-between">
                      <div>
                        <h2 className="font-sans font-[900] text-xl uppercase tracking-wider mb-6 text-white flex items-center gap-2">
                          <CheckCircle size={18} /> Pipe Check
                        </h2>
                        <div className="flex flex-col gap-3 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#666]">COMPLETED ORDERS:</span>
                            <span className="text-white font-bold">{completedOrders}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#666]">PENDING RESERVATIONS:</span>
                            <span className="text-white font-bold">{reservations.filter(r => r.status === "upcoming").length}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#666]">CUSTOMER INQUIRIES:</span>
                            <span className="text-white font-bold">{messages.filter(m => m.status === "pending").length}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#666]">TOTAL MENU DISHES:</span>
                            <span className="text-white font-bold">{menuItems.length}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-[0.65rem] text-[#555] uppercase mt-8 border-t border-[#222] pt-4">
                        LTK NODE TELEMETRY SOURCE // 127.0.0.1
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* USER REGISTRY TAB */}
              {activeTab === "users" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#333] pb-4">
                    USER_REGISTRY
                  </h1>

                  {/* Search and Filters */}
                  <div className="flex flex-col md:flex-row justify-between gap-4 mb-8">
                    <div className="relative flex-1">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#555]" size={16} />
                      <input 
                        type="text" 
                        placeholder="SEARCH BY NAME, EMAIL, OR ID..." 
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                        className="w-full bg-transparent border border-[#333] text-white text-xs pl-12 pr-4 py-3 outline-none focus:border-[#FF3300]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <select 
                        value={roleFilter}
                        onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
                        className="bg-[#0A0A0A] border border-[#333] text-[#888] text-xs px-4 py-3 outline-none focus:border-[#FF3300] cursor-pointer"
                      >
                        <option value="all">ALL ROLES</option>
                        <option value="customer">CUSTOMER</option>
                        <option value="staff">STAFF</option>
                        <option value="manager">MANAGER</option>
                        <option value="admin">ADMIN</option>
                        <option value="super_admin">SUPER_ADMIN</option>
                      </select>

                      <select 
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                        className="bg-[#0A0A0A] border border-[#333] text-[#888] text-xs px-4 py-3 outline-none focus:border-[#FF3300] cursor-pointer"
                      >
                        <option value="all">ALL STATUSES</option>
                        <option value="active">ACTIVE</option>
                        <option value="disabled">DISABLED</option>
                      </select>
                    </div>
                  </div>

                  {/* Table Container */}
                  <div className="border border-[#333] overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#333] text-[0.7rem] uppercase text-[#666]">
                          <th className="p-4 font-normal">Avatar</th>
                          <th className="p-4 font-normal">Details</th>
                          <th className="p-4 font-normal">Access Role</th>
                          <th className="p-4 font-normal">State</th>
                          <th className="p-4 font-normal">Date Joined</th>
                          <th className="p-4 font-normal text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {paginatedUsers.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-[#666] uppercase">No matching users in telemetry database.</td>
                          </tr>
                        ) : (
                          paginatedUsers.map(u => (
                            <tr key={u.id} className="border-b border-[#222] hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                              <td className="p-4">
                                <div className="w-10 h-10 rounded border border-[#333] flex items-center justify-center overflow-hidden bg-[#111]">
                                  {u.avatar_url ? (
                                    <img src={u.avatar_url} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <span className="font-bold text-[#666] text-xs uppercase">{u.first_name[0] || u.email[0]}</span>
                                  )}
                                </div>
                              </td>
                              <td className="p-4">
                                <div className="font-bold text-white uppercase">{u.first_name || "Unset"} {u.last_name || "Profile"}</div>
                                <div className="text-[0.7rem] text-[#666] mt-0.5">{u.email}</div>
                                <div className="text-[0.65rem] text-[#444] mt-0.5">{u.id}</div>
                              </td>
                              <td className="p-4 font-bold text-white">
                                <select 
                                  value={u.role}
                                  onChange={(e) => handleChangeRole(u.id, e.target.value)}
                                  className="bg-transparent border border-transparent hover:border-[#333] text-white font-mono text-xs outline-none cursor-pointer p-1"
                                >
                                  <option value="customer" className="bg-[#0A0A0A]">customer</option>
                                  <option value="staff" className="bg-[#0A0A0A]">staff</option>
                                  <option value="manager" className="bg-[#0A0A0A]">manager</option>
                                  <option value="admin" className="bg-[#0A0A0A]">admin</option>
                                  <option value="super_admin" className="bg-[#0A0A0A]">super_admin</option>
                                </select>
                              </td>
                              <td className="p-4">
                                <span className={cn(
                                  "border px-2 py-0.5 text-[0.65rem] font-bold uppercase",
                                  u.disabled === 1 ? "border-[#FF3300] text-[#FF3300]" : "border-[#50e3c2] text-[#50e3c2]"
                                )}>
                                  {u.disabled === 1 ? "Disabled" : "Active"}
                                </span>
                              </td>
                              <td className="p-4 text-[#888]">
                                {new Date(u.created_at).toLocaleDateString()}
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex justify-end gap-2">
                                  <button 
                                    onClick={() => handleToggleUserStatus(u.id, u.disabled)}
                                    className={cn(
                                      "px-3 py-1 border text-[0.65rem] font-bold uppercase transition-colors",
                                      u.disabled === 1 
                                        ? "border-[#50e3c2] text-[#50e3c2] hover:bg-[#50e3c2] hover:text-[#0A0A0A]" 
                                        : "border-[#FF3300] text-[#FF3300] hover:bg-[#FF3300] hover:text-[#0A0A0A]"
                                    )}
                                  >
                                    {u.disabled === 1 ? "Enable" : "Disable"}
                                  </button>
                                  <button 
                                    onClick={() => handleDeleteUser(u.id)}
                                    className="px-2 py-1 border border-[#666] text-[#666] hover:border-[#FF3300] hover:text-[#FF3300] transition-colors"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  <div className="flex justify-between items-center mt-6 text-xs text-[#666]">
                    <div>
                      Showing {filteredUsers.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredUsers.length)} of {filteredUsers.length} telemetry units
                    </div>
                    <div className="flex gap-2">
                      <button 
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(currentPage - 1)}
                        className="p-2 border border-[#333] hover:border-white disabled:opacity-20 disabled:hover:border-[#333] transition-colors text-white"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button 
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(currentPage + 1)}
                        className="p-2 border border-[#333] hover:border-white disabled:opacity-20 disabled:hover:border-[#333] transition-colors text-white"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ORDER MANIFEST TAB */}
              {activeTab === "orders" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#333] pb-4">
                    ORDER_MANIFEST
                  </h1>

                  <div className="border border-[#333] overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#333] text-[0.7rem] uppercase text-[#666]">
                          <th className="p-4 font-normal">Order ID</th>
                          <th className="p-4 font-normal">Customer</th>
                          <th className="p-4 font-normal">Receipt Price</th>
                          <th className="p-4 font-normal">Date Created</th>
                          <th className="p-4 font-normal">Pipeline Status</th>
                          <th className="p-4 font-normal text-right">Progress Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {orders.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-[#666] uppercase">No orders registered in system.</td>
                          </tr>
                        ) : (
                          orders.map(o => (
                            <tr key={o.id} className="border-b border-[#222] hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                              <td className="p-4 font-bold text-white">
                                {o.order_number || o.id.substring(0, 8).toUpperCase()}
                                {o.notes && (
                                  <div className="text-[0.65rem] text-[#f5a623] font-normal mt-1 lowercase">
                                    note: "{o.notes}"
                                  </div>
                                )}
                              </td>
                              <td className="p-4 text-[#888]">
                                {o.user_id.substring(0, 12)}...
                              </td>
                              <td className="p-4 font-bold text-white">
                                ₦{(o.total || o.total_amount || 0).toLocaleString()}
                              </td>
                              <td className="p-4 text-[#666]">
                                {new Date(o.created_at).toLocaleString()}
                              </td>
                              <td className="p-4">
                                <span className={cn(
                                  "border px-2 py-0.5 text-[0.65rem] font-bold uppercase",
                                  (o.order_status || o.status) === "completed" || (o.order_status || o.status) === "delivered"
                                    ? "border-[#50e3c2] text-[#50e3c2]"
                                    : (o.order_status || o.status) === "cancelled"
                                    ? "border-[#FF3300] text-[#FF3300]"
                                    : "border-[#f5a623] text-[#f5a623]"
                                )}>
                                  {o.order_status || o.status}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex justify-end gap-1">
                                  {(o.order_status || o.status) === "pending" && (
                                    <button 
                                      onClick={() => handleUpdateOrderStatus(o.id, "preparing")}
                                      className="px-3 py-1 border border-[#f5a623] text-[#f5a623] hover:bg-[#f5a623] hover:text-[#0A0A0A] text-[0.65rem] font-bold uppercase transition-all"
                                    >
                                      Prepare
                                    </button>
                                  )}
                                  {(o.order_status || o.status) === "preparing" && (
                                    <button 
                                      onClick={() => handleUpdateOrderStatus(o.id, "ready")}
                                      className="px-3 py-1 border border-[#50e3c2] text-[#50e3c2] hover:bg-[#50e3c2] hover:text-[#0A0A0A] text-[0.65rem] font-bold uppercase transition-all"
                                    >
                                      Ready
                                    </button>
                                  )}
                                  {(o.order_status || o.status) === "ready" && (
                                    <button 
                                      onClick={() => handleUpdateOrderStatus(o.id, "delivered")}
                                      className="px-3 py-1 border border-[#50e3c2] text-[#50e3c2] hover:bg-[#50e3c2] hover:text-[#0A0A0A] text-[0.65rem] font-bold uppercase transition-all"
                                    >
                                      Complete
                                    </button>
                                  )}
                                  {(o.order_status || o.status) !== "delivered" && (o.order_status || o.status) !== "cancelled" && (
                                    <button 
                                      onClick={() => handleUpdateOrderStatus(o.id, "cancelled")}
                                      className="px-2 py-1 border border-[#666] text-[#666] hover:border-[#FF3300] hover:text-[#FF3300] text-[0.65rem] transition-colors"
                                    >
                                      Cancel
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* RESERVATIONS TAB */}
              {activeTab === "reservations" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#333] pb-4">
                    RESERVATIONS
                  </h1>

                  <div className="border border-[#333] overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#333] text-[0.7rem] uppercase text-[#666]">
                          <th className="p-4 font-normal">Client</th>
                          <th className="p-4 font-normal">Contact</th>
                          <th className="p-4 font-normal">Covers</th>
                          <th className="p-4 font-normal">Schedule Time</th>
                          <th className="p-4 font-normal">Status</th>
                          <th className="p-4 font-normal text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {reservations.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-[#666] uppercase">No reservations requested.</td>
                          </tr>
                        ) : (
                          reservations.map(r => (
                            <tr key={r.id} className="border-b border-[#222] hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                              <td className="p-4 font-bold text-white uppercase">
                                {r.name}
                                {r.special_requests && (
                                  <div className="text-[0.65rem] text-[#f5a623] font-normal mt-1 lowercase">
                                    requests: "{r.special_requests}"
                                  </div>
                                )}
                              </td>
                              <td className="p-4 text-[#888]">
                                <div>{r.email}</div>
                                <div className="text-[0.7rem] text-[#555] mt-0.5">{r.phone || "No phone"}</div>
                              </td>
                              <td className="p-4 font-bold text-white">
                                {r.guest_count} covers
                              </td>
                              <td className="p-4 text-[#666]">
                                {new Date(r.reservation_time).toLocaleString()}
                              </td>
                              <td className="p-4">
                                <span className={cn(
                                  "border px-2 py-0.5 text-[0.65rem] font-bold uppercase",
                                  r.status === "completed"
                                    ? "border-[#50e3c2] text-[#50e3c2]"
                                    : r.status === "cancelled"
                                    ? "border-[#FF3300] text-[#FF3300]"
                                    : "border-[#f5a623] text-[#f5a623]"
                                )}>
                                  {r.status}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex justify-end gap-1">
                                  {r.status === "upcoming" && (
                                    <>
                                      <button 
                                        onClick={() => handleUpdateReservationStatus(r.id, "completed")}
                                        className="px-3 py-1 border border-[#50e3c2] text-[#50e3c2] hover:bg-[#50e3c2] hover:text-[#0A0A0A] text-[0.65rem] font-bold uppercase transition-all"
                                      >
                                        Complete
                                      </button>
                                      <button 
                                        onClick={() => handleUpdateReservationStatus(r.id, "cancelled")}
                                        className="px-2 py-1 border border-[#666] text-[#666] hover:border-[#FF3300] hover:text-[#FF3300] text-[0.65rem] transition-colors"
                                      >
                                        Cancel
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* INBOX MESSAGES TAB */}
              {activeTab === "messages" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#333] pb-4">
                    INBOX_MESSAGES
                  </h1>

                  <div className="border border-[#333] overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#333] text-[0.7rem] uppercase text-[#666]">
                          <th className="p-4 font-normal">From</th>
                          <th className="p-4 font-normal">Contact</th>
                          <th className="p-4 font-normal">Inquiry Description</th>
                          <th className="p-4 font-normal">Status</th>
                          <th className="p-4 font-normal text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {messages.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-[#666] uppercase">No inbox submissions.</td>
                          </tr>
                        ) : (
                          messages.map(m => (
                            <tr key={m.id} className="border-b border-[#222] hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                              <td className="p-4 font-bold text-white uppercase">
                                {m.name}
                              </td>
                              <td className="p-4 text-[#888]">
                                {m.email}
                              </td>
                              <td className="p-4 text-[#E0E0E0] max-w-[300px] break-words whitespace-pre-wrap font-mono">
                                "{m.message}"
                              </td>
                              <td className="p-4">
                                <span className={cn(
                                  "border px-2 py-0.5 text-[0.65rem] font-bold uppercase",
                                  m.status === "read"
                                    ? "border-[#888] text-[#888]"
                                    : m.status === "replied"
                                    ? "border-[#50e3c2] text-[#50e3c2]"
                                    : "border-[#FF3300] text-[#FF3300]"
                                )}>
                                  {m.status}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex justify-end gap-1">
                                  {m.status === "pending" && (
                                    <button 
                                      onClick={() => handleUpdateMessageStatus(m.id, "read")}
                                      className="px-3 py-1 border border-white text-white hover:bg-white hover:text-[#0A0A0A] text-[0.65rem] font-bold uppercase transition-all"
                                    >
                                      Mark Read
                                    </button>
                                  )}
                                  {m.status !== "replied" && (
                                    <button 
                                      onClick={() => handleUpdateMessageStatus(m.id, "replied")}
                                      className="px-3 py-1 border border-[#50e3c2] text-[#50e3c2] hover:bg-[#50e3c2] hover:text-[#0A0A0A] text-[0.65rem] font-bold uppercase transition-all"
                                    >
                                      Replied
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* MENU OVERRIDE TAB */}
              {activeTab === "menu" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#333] pb-4">
                    MENU_OVERRIDE
                  </h1>

                  {/* Add New Item Form */}
                  <div className="border border-[#333] p-8 mb-12">
                    <h2 className="font-sans font-[900] text-xl uppercase tracking-wider mb-6 text-[#FF3300]">
                      Add New Item
                    </h2>
                    <form onSubmit={handleAddMenuItem} className="flex flex-col gap-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Item Name</label>
                          <input 
                            type="text" 
                            placeholder="e.g. Suya Tacos"
                            value={newItem.name}
                            onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                            className="bg-transparent border-b border-[#333] text-white text-xs py-2 outline-none focus:border-[#FF3300]"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Price ($)</label>
                          <input 
                            type="text" 
                            placeholder="e.g. 24"
                            value={newItem.price}
                            onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                            className="bg-transparent border-b border-[#333] text-white text-xs py-2 outline-none focus:border-[#FF3300]"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Category</label>
                          <select 
                            value={newItem.category}
                            onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                            className="bg-[#0A0A0A] border-b border-[#333] text-[#888] text-xs py-2 outline-none focus:border-[#FF3300] cursor-pointer"
                          >
                            <option value="starters">Starters</option>
                            <option value="mains">Mains</option>
                            <option value="desserts">Desserts</option>
                            <option value="drinks">Drinks</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="text-[0.65rem] text-[#666] uppercase font-bold">Description</label>
                        <input 
                          type="text" 
                          placeholder="Brief dish description..."
                          value={newItem.description}
                          onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                          className="bg-transparent border-b border-[#333] text-white text-xs py-2 outline-none focus:border-[#FF3300]"
                        />
                      </div>

                      <button 
                        type="submit"
                        className="align-self-start px-6 py-3 border border-[#FF3300] text-[#FF3300] hover:bg-[#FF3300] hover:text-[#0A0A0A] text-xs font-bold uppercase transition-all flex items-center gap-2"
                      >
                        <PlusCircle size={14} /> Inject into DB
                      </button>
                    </form>
                  </div>

                  {/* Menu Table */}
                  <div className="border border-[#333] overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#333] text-[0.7rem] uppercase text-[#666]">
                          <th className="p-4 font-normal">ID</th>
                          <th className="p-4 font-normal">Name</th>
                          <th className="p-4 font-normal">Category</th>
                          <th className="p-4 font-normal">Price</th>
                          <th className="p-4 font-normal text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {menuItems.map(m => (
                          <tr key={m.id} className="border-b border-[#222] hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                            <td className="p-4 text-[#666] font-mono">
                              {m.id.substring(0, 8).toUpperCase()}
                            </td>
                            <td className="p-4">
                              <div className="font-bold text-white uppercase">{m.name}</div>
                              <div className="text-[0.7rem] text-[#666] mt-0.5">{m.description || "No description provided."}</div>
                            </td>
                            <td className="p-4 font-mono text-[#888] uppercase">
                              {m.category}
                            </td>
                            <td className="p-4 font-bold text-white">
                              ${m.price.toFixed(2)}
                            </td>
                            <td className="p-4 text-right">
                              <button 
                                onClick={() => handleDeleteMenuItem(m.id)}
                                className="px-2 py-1 border border-[#666] text-[#666] hover:border-[#FF3300] hover:text-[#FF3300] transition-colors"
                              >
                                <Trash2 size={12} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
