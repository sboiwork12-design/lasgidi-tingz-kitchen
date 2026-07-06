import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, User, ShoppingBag, Calendar, MapPin, Settings, Plus, Minus,
  ChevronLeft, ChevronRight, CheckCircle2, Clock, Shield, Search, Filter, 
  ArrowUpDown, TrendingUp, Activity, DollarSign, LogOut, Loader2, Sparkles,
  Heart, Bell, HelpCircle, Mail, Map, Trash2, Check, ArrowRight, Globe
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

type CustomerTab = "overview" | "orders" | "wishlist" | "addresses" | "account" | "notifications" | "support";
type AdminSubTab = "overview" | "orders" | "analytics";

interface OrderItem {
  id: string;
  menu_name: string;
  quantity: number;
  unit_price: number;
  price: number;  // computed alias for unit_price
  subtotal: number;
}

interface Order {
  id: string;
  user_id: string | null;
  order_number: string;
  order_status: string;
  status: string;  // computed alias for order_status
  notes: string | null;
  payment_method: string;
  payment_status: string;
  tax: number;
  subtotal: number;
  shipping_fee: number;
  discount: number;
  total: number;
  created_at: string;
  updated_at: string;
  profiles?: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string | null;
  } | null;
  order_items?: OrderItem[];
}

interface WishlistItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
}

interface Address {
  id: string;
  full_name: string;
  phone: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
  landmark: string | null;
  is_default: boolean;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  category: string;
  status: string;
  priority: string;
  created_at: string;
}

interface LoyaltyData {
  points: number;
  total_earned: number;
  total_redeemed: number;
}

export function SidebarPortal() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [session, setSession] = React.useState<any>(null);
  const [profile, setProfile] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);

  // View state persistence
  const [activeTab, setActiveTab] = React.useState<CustomerTab>("overview");
  const [isAdminMode, setIsAdminMode] = React.useState<boolean>(false);

  // Customer states
  const [customerOrders, setCustomerOrders] = React.useState<Order[]>([]);
  const [purchasedProducts, setPurchasedProducts] = React.useState<any[]>([]);
  const [wishlist, setWishlist] = React.useState<WishlistItem[]>([]);
  const [addresses, setAddresses] = React.useState<Address[]>([]);
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [expandedOrders, setExpandedOrders] = React.useState<Record<string, boolean>>({});
  const [supportTickets, setSupportTickets] = React.useState<SupportTicket[]>([]);
  const [loyaltyData, setLoyaltyData] = React.useState<LoyaltyData>({ points: 0, total_earned: 0, total_redeemed: 0 });

  // Form states
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [supportSubject, setSupportSubject] = React.useState("");
  const [supportMessage, setSupportMessage] = React.useState("");
  const [supportSuccess, setSupportSuccess] = React.useState(false);

  // Address form states
  const [showAddressForm, setShowAddressForm] = React.useState(false);
  const [addrLine1, setAddrLine1] = React.useState("");
  const [addrLine2, setAddrLine2] = React.useState("");
  const [addrCity, setAddrCity] = React.useState("");
  const [addrState, setAddrState] = React.useState("");
  const [addrZip, setAddrZip] = React.useState("");
  const [addrCountry, setAddrCountry] = React.useState("Canada");
  const [addrDefault, setAddrDefault] = React.useState(false);

  // Admin states
  const [allOrders, setAllOrders] = React.useState<Order[]>([]);
  const [adminSubTab, setAdminSubTab] = React.useState<AdminSubTab>("overview");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [menuItems, setMenuItems] = React.useState<any[]>([]);

  // Initialize tabs from storage
  React.useEffect(() => {
    const savedTab = localStorage.getItem("ltk-active-tab") as CustomerTab;
    if (savedTab) {
      setActiveTab(savedTab);
    }
  }, []);

  const handleTabChange = (tab: CustomerTab) => {
    setActiveTab(tab);
    localStorage.setItem("ltk-active-tab", tab);
  };

  // Lock body scroll when sidebar is open
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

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
        fetchCustomerData(session.user.id);
      }
    });

    // Listen to Auth State Changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (newSession?.user) {
        fetchUserProfile(newSession.user.id);
        fetchCustomerData(newSession.user.id);
      } else {
        setProfile(null);
        setCustomerOrders([]);
        setPurchasedProducts([]);
        setWishlist([]);
        setAddresses([]);
        setNotifications([]);
        setAllOrders([]);
        localStorage.removeItem("ltk-active-tab");
        setActiveTab("overview");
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

  // 2. Fetch User Profile role & update form fields
  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      
      if (error && error.code !== "PGRST116") throw error;
      if (data) {
        setProfile(data);
        setFirstName(data.first_name || "");
        setLastName(data.last_name || "");
        setPhone(data.phone || "");
      }
    } catch (e) {
      console.warn("[Sidebar] Profile fetch error:", e);
    }
  };

  // 3. Real-time changes subscription
  React.useEffect(() => {
    if (!session?.user?.id) return;

    fetchCustomerData(session.user.id);

    // Subscribe to customer-specific changes
    const channel = supabase
      .channel(`realtime-customer-${session.user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `user_id=eq.${session.user.id}` },
        () => {
          fetchCustomerOrders(session.user.id);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "favourites", filter: `user_id=eq.${session.user.id}` },
        () => {
          fetchWishlist(session.user.id);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "addresses", filter: `user_id=eq.${session.user.id}` },
        () => {
          fetchAddresses(session.user.id);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${session.user.id}` },
        () => {
          fetchNotifications(session.user.id);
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

  // Load menu items on start for resolved wishlist details
  React.useEffect(() => {
    fetchMenuItems();
  }, []);

  const fetchCustomerData = (userId: string) => {
    fetchCustomerOrders(userId);
    fetchWishlist(userId);
    fetchAddresses(userId);
    fetchNotifications(userId);
    fetchSupportTickets(userId);
    fetchLoyaltyPoints(userId);
  };

  // 4. Loaders
  const fetchCustomerOrders = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setCustomerOrders(data || []);

      // Extract purchased products from non-cancelled orders
      const productsList: any[] = [];
      const nonCancelled = (data || []).filter(o => o.order_status !== "cancelled" && o.status !== "cancelled");
      nonCancelled.forEach(order => {
        order.order_items?.forEach((item: any) => {
          productsList.push({
            id: item.id,
            order_id: order.id,
            order_number: order.order_number,
            name: item.menu_name,
            price: item.unit_price || item.price,
            quantity: item.quantity,
            subtotal: item.subtotal || (item.unit_price || item.price) * item.quantity,
            purchaseDate: order.created_at,
            status: order.order_status || order.status
          });
        });
      });
      setPurchasedProducts(productsList);
    } catch (e) {
      console.error("[Sidebar] Fetch customer orders error:", e);
    }
  };

  const fetchSupportTickets = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      setSupportTickets(data || []);
    } catch (e) {
      console.error("[Sidebar] Fetch support tickets error:", e);
    }
  };

  const fetchLoyaltyPoints = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("loyalty_points")
        .select("*")
        .eq("user_id", userId)
        .single();
      if (error && error.code !== "PGRST116") throw error;
      if (data) {
        setLoyaltyData({ points: data.points || 0, total_earned: data.total_earned || 0, total_redeemed: data.total_redeemed || 0 });
      }
    } catch (e) {
      console.error("[Sidebar] Fetch loyalty points error:", e);
    }
  };

  const fetchWishlist = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("favourites")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Map dynamic items using menu data
      const items = (data || []).map((fav: any) => {
        const item = menuItems.find(m => m.name === fav.menu_name);
        return {
          id: fav.id,
          name: fav.menu_name,
          price: item ? item.price : 45.0,
          category: item ? item.category : "Delicacy",
          description: item ? item.description : "Premium Nigerian Specialty dish."
        };
      });
      setWishlist(items);
    } catch (e) {
      console.error("[Sidebar] Fetch wishlist error:", e);
    }
  };

  const fetchAddresses = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", userId)
        .order("is_default", { ascending: false });

      if (error) throw error;
      setAddresses(data || []);
    } catch (e) {
      console.error("[Sidebar] Fetch addresses error:", e);
    }
  };

  const fetchNotifications = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (e) {
      console.error("[Sidebar] Fetch notifications error:", e);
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

  // 5. Actions
  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      const { error } = await supabase
        .from("orders")
        .update({ order_status: status })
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
      localStorage.removeItem("ltk-active-tab");
      setIsOpen(false);
    } catch (e) {
      console.warn("Logout failed", e);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user?.id) return;
    try {
      setLoading(true);
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: firstName,
          last_name: lastName,
          phone: phone,
          updated_at: new Date().toISOString()
        })
        .eq("id", session.user.id);

      if (error) throw error;
      alert("Profile updated successfully!");
      fetchUserProfile(session.user.id);
    } catch (e: any) {
      alert("Profile update failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) return;
    try {
      setLoading(true);
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      alert("Password updated successfully!");
      setNewPassword("");
    } catch (e: any) {
      alert("Password update failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user?.id || !addrLine1 || !addrCity || !addrState || !addrZip) return;
    try {
      setLoading(true);
      
      if (addrDefault) {
        // Reset default for other addresses
        await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", session.user.id);
      }

      const { error } = await supabase
        .from("addresses")
        .insert({
          user_id: session.user.id,
          address_line1: addrLine1,
          address_line2: addrLine2 || null,
          city: addrCity,
          state_province: addrState,
          postal_code: addrZip,
          country: addrCountry,
          is_default: addrDefault
        });

      if (error) throw error;

      // Reset form
      setAddrLine1("");
      setAddrLine2("");
      setAddrCity("");
      setAddrState("");
      setAddrZip("");
      setAddrCountry("Canada");
      setAddrDefault(false);
      setShowAddressForm(false);
      fetchAddresses(session.user.id);
    } catch (e: any) {
      alert("Failed to add address: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm("Are you sure you want to delete this address?")) return;
    try {
      setLoading(true);
      const { error } = await supabase.from("addresses").delete().eq("id", id);
      if (error) throw error;
      if (session?.user?.id) fetchAddresses(session.user.id);
    } catch (e: any) {
      alert("Delete failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    if (!session?.user?.id) return;
    try {
      setLoading(true);
      // Reset all defaults first
      await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", session.user.id);

      // Set select address default
      const { error } = await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", id);

      if (error) throw error;
      fetchAddresses(session.user.id);
    } catch (e: any) {
      alert("Failed to set default: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveWishlist = async (id: string) => {
    try {
      const { error } = await supabase.from("favourites").delete().eq("id", id);
      if (error) throw error;
      if (session?.user?.id) fetchWishlist(session.user.id);
    } catch (e: any) {
      console.error(e.message);
    }
  };

  const handleSendSupportMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user?.id || !supportSubject || !supportMessage) return;
    try {
      setLoading(true);
      const { error } = await supabase
        .from("support_tickets")
        .insert({
          user_id: session.user.id,
          subject: supportSubject,
          message: supportMessage,
          category: "general",
          status: "open",
          priority: "normal"
        });

      if (error) throw error;
      setSupportSuccess(true);
      setSupportSubject("");
      setSupportMessage("");
      fetchSupportTickets(session.user.id);
      setTimeout(() => setSupportSuccess(false), 5000);
    } catch (e: any) {
      alert("Failed to send message: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await supabase.from("notifications").update({ is_read: true }).eq("id", id);
      if (session?.user?.id) fetchNotifications(session.user.id);
    } catch (e) {
      console.error(e);
    }
  };

  // 6. Stats computations
  const stats = React.useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    const todayOrders = allOrders.filter(o => o.created_at.startsWith(todayStr));
    const paidOrders = allOrders.filter(o => (o.order_status || o.status) !== "cancelled");

    const todaySales = todayOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const totalRevenue = paidOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const averageOrderValue = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

    const getStatus = (o: Order) => o.order_status || o.status;
    const pendingCount = allOrders.filter(o => getStatus(o) === "pending").length;
    const preparingCount = allOrders.filter(o => getStatus(o) === "preparing").length;
    const completedCount = allOrders.filter(o => ["delivered", "completed"].includes(getStatus(o))).length;
    const cancelledCount = allOrders.filter(o => getStatus(o) === "cancelled").length;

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

  const customerStats = React.useMemo(() => {
    const getStatus = (o: Order) => o.order_status || o.status;
    const validOrders = customerOrders.filter(o => getStatus(o) !== "cancelled");
    const totalOrdersCount = customerOrders.length;
    const totalSpent = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    
    const currentYear = new Date().getFullYear();
    const spentThisYear = validOrders
      .filter(o => new Date(o.created_at).getFullYear() === currentYear)
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    // Use real loyalty points from database if available, fall back to calculated value
    const loyaltyPoints = loyaltyData.points > 0 ? loyaltyData.points : Math.floor(totalSpent * 0.05);

    return {
      totalOrdersCount,
      totalSpent,
      spentThisYear,
      loyaltyPoints
    };
  }, [customerOrders, loyaltyData]);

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
  const getProviderDetails = () => {
    if (!session?.user) return { name: "Email Account", icon: Mail };
    const identities = session.user.identities || [];
    if (identities.length > 0) {
      const provider = identities[0].provider_name || identities[0].provider || "email";
      if (provider === "google") {
        return { name: "Google Account", icon: Globe };
      } else if (provider === "apple") {
        return { name: "Apple Account", icon: Shield };
      }
    }
    return { name: "Email Account", icon: Mail };
  };

  const getInitials = () => {
    if (profile?.first_name) {
      const f = profile.first_name.charAt(0);
      const l = profile.last_name ? profile.last_name.charAt(0) : "";
      return (f + l).toUpperCase();
    }
    if (session?.user?.email) {
      return session.user.email.substring(0, 2).toUpperCase();
    }
    return "LT";
  };

  const getProductImage = (name: string) => {
    const item = menuItems.find(m => m.name.toLowerCase() === name.toLowerCase());
    return item?.image_url || null;
  };

  const formatCurrency = (val: number) => {
    return `₦${val.toLocaleString()}`;
  };

  const getMemberSince = () => {
    if (profile?.created_at) {
      return new Date(profile.created_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
      });
    }
    if (session?.user?.created_at) {
      return new Date(session.user.created_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
      });
    }
    return "N/A";
  };

  const providerInfo = getProviderDetails();
  const isAdmin = profile && ["admin", "manager", "super_admin"].includes(profile.role);

  // Tabs structure definitions
  const sidebarTabs: { id: CustomerTab; label: string; icon: any }[] = [
    { id: "overview", label: "Overview", icon: Activity },
    { id: "orders", label: "My Orders", icon: ShoppingBag },
    { id: "wishlist", label: "Wishlist", icon: Heart },
    { id: "addresses", label: "Addresses", icon: MapPin },
    { id: "account", label: "Details", icon: Settings },
    { id: "notifications", label: "Alerts", icon: Bell },
    { id: "support", label: "Support", icon: HelpCircle }
  ];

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
            className="fixed inset-0 bg-black/55 backdrop-blur-[8px] z-[9998]"
          />

          {/* Sidebar Drawer Container */}
          <motion.div 
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 right-0 h-screen w-[92vw] sm:w-[480px] md:w-[500px] bg-[#0E0E0E] border-l border-[#252525] shadow-[0_0_80px_rgba(0,0,0,0.85)] z-[9999] flex rounded-l-2xl overflow-hidden font-sans text-white select-none"
          >
            {/* 1. Left Vertical Slim Navigation Sidebar */}
            <div className="w-[68px] sm:w-[76px] bg-[#0A0A0A] border-r border-[#252525] flex flex-col justify-between items-center py-6">
              <div className="w-full flex flex-col items-center">
                {/* Brand Initial */}
                <div className="font-serif font-black text-lg text-[#D4A017] tracking-wider mb-8">
                  LTK
                </div>

                {/* Tab items */}
                <div className="w-full flex flex-col gap-1">
                  {(!isAdminMode ? sidebarTabs : [
                    { id: "overview", label: "Overview", icon: Activity },
                    { id: "orders", label: "Orders", icon: ShoppingBag },
                    { id: "support", label: "Switch", icon: User }
                  ] as any[]).map((tab) => {
                    const isTabActive = activeTab === tab.id;
                    return (
                      <div key={tab.id} className="relative w-full">
                        <button
                          onClick={() => {
                            if (isAdminMode && tab.id === "support") {
                              setIsAdminMode(false);
                              handleTabChange("overview");
                            } else {
                              handleTabChange(tab.id as CustomerTab);
                            }
                          }}
                          className={cn(
                            "w-full py-4 flex flex-col items-center justify-center gap-1 border-r-2 transition-all duration-300 relative",
                            isTabActive && !isAdminMode
                              ? "border-[#D4A017] text-white bg-[#151515]"
                              : "border-transparent text-[#8A8A8A] hover:text-white hover:bg-white/[0.01]"
                          )}
                        >
                          <tab.icon size={16} className={isTabActive && !isAdminMode ? "text-[#D4A017]" : "text-[#8A8A8A]"} />
                          <span className="text-[7px] sm:text-[8px] uppercase tracking-widest mt-1 text-center font-semibold scale-90">
                            {isAdminMode && tab.id === "support" ? "Customer" : tab.label}
                          </span>

                          {/* Wishlist badge counter */}
                          {tab.id === "wishlist" && wishlist.length > 0 && (
                            <span className="absolute top-2 right-2 sm:right-3 bg-[#D4A017] text-[#0E0E0E] text-[8px] font-bold px-1 rounded-full min-w-[12px] text-center">
                              {wishlist.length}
                            </span>
                          )}

                          {/* Notifications badge */}
                          {tab.id === "notifications" && notifications.filter(n => !n.is_read).length > 0 && (
                            <span className="absolute top-2 right-2 sm:right-3 bg-red-500 text-white text-[8px] font-bold px-1 rounded-full min-w-[12px] text-center">
                              {notifications.filter(n => !n.is_read).length}
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom section (Admin toggle & Logout) */}
              <div className="w-full flex flex-col items-center gap-4">
                {/* Admin Mode Switcher Toggle */}
                {isAdmin && (
                  <button
                    onClick={() => {
                      setIsAdminMode(!isAdminMode);
                      handleTabChange("overview");
                    }}
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-300",
                      isAdminMode 
                        ? "bg-[#D4A017]/10 border-[#D4A017] text-[#D4A017]" 
                        : "border-[#252525] text-[#8A8A8A] hover:text-white"
                    )}
                    title="Toggle Admin Mode"
                  >
                    <Shield size={16} />
                  </button>
                )}

                {/* Logout Button */}
                {session && (
                  <button 
                    onClick={handleLogout}
                    className="w-full py-4 flex flex-col items-center justify-center gap-1 text-[#EF4444] hover:text-red-400 transition-colors"
                  >
                    <LogOut size={16} />
                    <span className="text-[7px] sm:text-[8px] uppercase tracking-widest mt-1 text-center font-semibold scale-90">Exit</span>
                  </button>
                )}
              </div>
            </div>

            {/* 2. Right Scrollable Content Pane */}
            <div className="flex-1 flex flex-col h-full bg-[#0E0E0E] overflow-hidden">
              {/* Top sticky header bar */}
              <div className="px-6 py-5 border-b border-[#252525] flex justify-between items-center bg-[#0E0E0E]/80 backdrop-blur-md z-10">
                <div>
                  <span className="font-serif font-bold text-sm tracking-wide text-white uppercase">
                    {isAdminMode ? "LTK // Admin Panel" : `LTK // ${activeTab}`}
                  </span>
                  <div className="text-[9px] text-[#8A8A8A] tracking-widest uppercase mt-0.5">
                    {session ? "SESSION // ESTABLISHED" : "SESSION // ANONYMOUS"}
                  </div>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 border border-[#252525] hover:border-[#8A8A8A] rounded-lg text-[#8A8A8A] hover:text-white transition-all duration-300"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Scrollable Container */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
                {loading ? (
                  <div className="h-full flex flex-col items-center justify-center gap-3 py-24">
                    <Loader2 className="animate-spin text-[#D4A017]" size={28} />
                    <span className="text-[10px] uppercase tracking-widest text-[#8A8A8A]">Processing telemetry...</span>
                  </div>
                ) : !session ? (
                  /* Authentication Prompt */
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-[#252525] rounded-2xl py-24">
                    <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-[#D4A017] mb-4">
                      <Shield size={20} />
                    </div>
                    <h3 className="font-bold text-white uppercase text-sm tracking-wider">Verification Required</h3>
                    <p className="text-xs text-[#8A8A8A] mt-2 max-w-[240px]">Kindly sign in to access your luxury account dashboard dashboard drawer.</p>
                    <button 
                      onClick={() => {
                        setIsOpen(false);
                        window.dispatchEvent(new CustomEvent("ltk-auth-open"));
                      }}
                      className="mt-6 px-5 py-2.5 bg-[#D4A017] text-black font-bold uppercase text-[10px] tracking-wider rounded-lg hover:bg-[#F2B91C] transition-colors"
                    >
                      Verify Credentials
                    </button>
                  </div>
                ) : isAdminMode ? (
                  /* ─── ADMIN DASHBOARD RENDER ────────────────────────────────── */
                  <div className="space-y-6">
                    {/* Subtabs Switcher */}
                    <div className="flex gap-2 border-b border-[#252525] pb-4">
                      {[
                        { id: "overview", label: "Overview" },
                        { id: "orders", label: "Orders" },
                        { id: "analytics", label: "Analytics" }
                      ].map(tab => (
                        <button
                          key={tab.id}
                          onClick={() => setAdminSubTab(tab.id as AdminSubTab)}
                          className={cn(
                            "px-3 py-1.5 border text-[9px] uppercase font-bold tracking-wider rounded-lg transition-colors",
                            adminSubTab === tab.id 
                              ? "bg-[#D4A017] text-black border-[#D4A017]" 
                              : "border-[#252525] text-[#8A8A8A] hover:border-white/20 hover:text-white"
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
                          <div className="border border-[#252525] p-4 rounded-2xl bg-[#151515] hover:border-[#D4A017]/20 transition-all duration-300">
                            <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider">Today's Sales</div>
                            <div className="text-base font-bold text-[#D4A017] mt-1">${stats.todaySales.toFixed(2)}</div>
                          </div>
                          <div className="border border-[#252525] p-4 rounded-2xl bg-[#151515] hover:border-[#D4A017]/20 transition-all duration-300">
                            <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider">Today's Orders</div>
                            <div className="text-base font-bold text-white mt-1">{stats.todayOrdersCount}</div>
                          </div>
                          <div className="border border-[#252525] p-4 rounded-2xl bg-[#151515] hover:border-[#D4A017]/20 transition-all duration-300">
                            <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider">Total Revenue</div>
                            <div className="text-base font-bold text-[#D4A017] mt-1">${stats.totalRevenue.toFixed(2)}</div>
                          </div>
                          <div className="border border-[#252525] p-4 rounded-2xl bg-[#151515] hover:border-[#D4A017]/20 transition-all duration-300">
                            <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider">AOV</div>
                            <div className="text-base font-bold text-white mt-1">${stats.averageOrderValue.toFixed(2)}</div>
                          </div>
                        </div>

                        {/* Live chart trend */}
                        <div className="border border-[#252525] p-4 rounded-2xl bg-[#151515]">
                          <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider mb-4 flex justify-between items-center">
                            <span>Live Order Trend</span>
                            <span className="text-[#22C55E] flex items-center gap-1"><TrendingUp size={10} /> Active</span>
                          </div>
                          <svg className="w-full h-14" viewBox="0 0 100 30" preserveAspectRatio="none">
                            <path 
                              d="M 0,25 Q 15,10 30,22 T 60,8 T 80,18 T 100,5" 
                              fill="none" 
                              stroke="#D4A017" 
                              strokeWidth="1.5"
                            />
                          </svg>
                        </div>

                        {/* Telemetry pipeline */}
                        <div className="border border-[#252525] p-4 rounded-2xl bg-[#151515] space-y-3">
                          <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider border-b border-[#252525] pb-2">Pipeline Telemetry</div>
                          <div className="flex justify-between text-xs">
                            <span className="text-[#F59E0B]">Pending Validation</span>
                            <span className="font-bold text-white">{stats.pendingCount}</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-blue-400">In Preparation</span>
                            <span className="font-bold text-white">{stats.preparingCount}</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-[#22C55E]">Dispatched/Completed</span>
                            <span className="font-bold text-white">{stats.completedCount}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SUBTAB: ORDERS LIST */}
                    {adminSubTab === "orders" && (
                      <div className="space-y-4">
                        <div className="flex gap-2">
                          <div className="flex-1 relative">
                            <Search className="absolute left-2.5 top-2.5 text-[#555]" size={12} />
                            <input 
                              type="text" 
                              placeholder="Search logs..."
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              className="w-full h-8 border border-[#252525] bg-[#151515] rounded-lg pl-8 pr-3 text-[10px] outline-none focus:border-[#D4A017] transition-all"
                            />
                          </div>
                          <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="h-8 border border-[#252525] bg-[#151515] text-[#8A8A8A] text-[10px] px-2 rounded-lg outline-none"
                          >
                            <option value="all">All</option>
                            <option value="pending">Pending</option>
                            <option value="preparing">Preparing</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>

                        {/* List */}
                        <div className="space-y-3">
                          {filteredOrders.length === 0 ? (
                            <div className="text-center py-8 text-[10px] text-[#8A8A8A] uppercase tracking-wider">No matching logs</div>
                          ) : (
                            filteredOrders.map(o => {
                              const name = o.profiles ? `${o.profiles.first_name} ${o.profiles.last_name}`.trim() : "Guest User";
                              const isExpanded = !!expandedOrders[o.id];
                              return (
                                <div key={o.id} className="border border-[#252525] rounded-2xl bg-[#151515] overflow-hidden">
                                  <div 
                                    onClick={() => toggleExpandOrder(o.id)}
                                    className="p-4 cursor-pointer hover:bg-white/[0.01] flex justify-between items-start"
                                  >
                                    <div>
                                      <div className="font-bold text-xs text-white uppercase">{name}</div>
                                      <div className="text-[9px] text-[#8A8A8A] mt-1">ID: {o.id.substring(0, 8)}... · {new Date(o.created_at).toLocaleDateString()}</div>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-xs font-bold text-[#D4A017]">${Number(o.total).toFixed(2)}</div>
                                      <span className={cn(
                                        "inline-block text-[8px] uppercase font-extrabold px-1.5 py-0.5 rounded mt-1.5",
                                        o.status === "delivered" && "bg-emerald-950/40 text-[#22C55E] border border-emerald-900/30",
                                        o.status === "preparing" && "bg-blue-950/40 text-blue-400 border border-blue-900/30",
                                        o.status === "pending" && "bg-amber-950/40 text-[#F59E0B] border border-amber-900/30",
                                        o.status === "cancelled" && "bg-rose-950/40 text-[#EF4444] border border-rose-900/30"
                                      )}>
                                        {o.status}
                                      </span>
                                    </div>
                                  </div>

                                  {isExpanded && (
                                    <div className="px-4 pb-4 pt-2 border-t border-[#252525] bg-black/25 space-y-3">
                                      <div className="space-y-1.5">
                                        {(o.order_items || []).map((item, idx) => (
                                          <div key={idx} className="flex justify-between text-xs text-[#8A8A8A]">
                                            <span>{item.menu_name} x{item.quantity}</span>
                                            <span>${Number(item.price * item.quantity).toFixed(2)}</span>
                                          </div>
                                        ))}
                                      </div>
                                      <div className="flex gap-2 pt-2">
                                        {o.status === "pending" && (
                                          <button 
                                            onClick={() => handleUpdateStatus(o.id, "preparing")}
                                            className="flex-1 py-1.5 bg-blue-900/20 border border-blue-800 text-blue-400 text-[9px] uppercase font-bold rounded-lg hover:bg-blue-800 hover:text-white transition-all"
                                          >
                                            Prepare
                                          </button>
                                        )}
                                        {(o.status === "pending" || o.status === "preparing") && (
                                          <button 
                                            onClick={() => handleUpdateStatus(o.id, "delivered")}
                                            className="flex-1 py-1.5 bg-emerald-900/20 border border-emerald-800 text-[#22C55E] text-[9px] uppercase font-bold rounded-lg hover:bg-emerald-800 hover:text-white transition-all"
                                          >
                                            Complete
                                          </button>
                                        )}
                                        {o.status !== "cancelled" && o.status !== "delivered" && (
                                          <button 
                                            onClick={() => handleUpdateStatus(o.id, "cancelled")}
                                            className="px-2.5 py-1.5 bg-rose-900/10 border border-[#rose-900] text-[#EF4444] text-[9px] uppercase font-bold rounded-lg hover:bg-[#EF4444] hover:text-white transition-all"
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
                        <div className="border border-[#252525] p-4 rounded-2xl bg-[#151515] space-y-3">
                          <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider border-b border-[#252525] pb-2">Top Selling Items</div>
                          {stats.topProducts.map((p, idx) => (
                            <div key={idx} className="flex justify-between text-xs">
                              <span className="text-white">{p.name}</span>
                              <span className="text-[#8A8A8A] font-bold">x{p.quantity} sold</span>
                            </div>
                          ))}
                        </div>

                        <div className="border border-[#252525] p-4 rounded-2xl bg-[#151515] space-y-3">
                          <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider border-b border-[#252525] pb-2">Best Customers</div>
                          {stats.bestCustomers.map((c, idx) => (
                            <div key={idx} className="flex justify-between text-xs">
                              <div>
                                <div className="text-white font-bold">{c.name}</div>
                                <div className="text-[9px] text-[#8A8A8A]">{c.email}</div>
                              </div>
                              <span className="text-[#D4A017] font-bold">${c.total.toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* ─── CUSTOMER TAB VIEWS ────────────────────────────────── */
                  <div>
                    {/* TAB: OVERVIEW */}
                    {activeTab === "overview" && (
                      <div className="space-y-6">
                        {/* Welcome header block */}
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] text-[#8A8A8A] uppercase tracking-widest font-medium">Welcome back</span>
                            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
                              Welcome, {profile?.first_name ? `${profile.first_name}` : session.user.email.split("@")[0]} 👋
                            </h2>
                            <p className="text-xs text-[#8A8A8A] mt-1 font-medium">Great to have you with us.</p>
                          </div>
                          {/* Mini Avatar top right */}
                          <div className="relative">
                            <div className="w-10 h-10 rounded-full border border-[#D4A017] bg-[#151515] flex items-center justify-center text-xs font-bold text-[#D4A017] overflow-hidden">
                              {profile?.avatar_url ? (
                                <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                              ) : (
                                getInitials()
                              )}
                            </div>
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#22C55E] border-2 border-[#0E0E0E] rounded-full" />
                          </div>
                        </div>

                        {/* Profile Details Card */}
                        <div className="border border-[#252525] p-5 rounded-2xl bg-[#151515] flex flex-col sm:flex-row gap-5 items-center justify-between hover:border-[#D4A017]/15 transition-all duration-300 shadow-md">
                          <div className="flex items-center gap-4 w-full sm:w-auto">
                            {/* Large avatar with indicator */}
                            <div className="relative">
                              <div className="w-14 h-14 rounded-full border-2 border-[#D4A017] bg-[#0E0E0E] flex items-center justify-center text-base font-black text-[#D4A017] overflow-hidden shadow-inner">
                                {profile?.avatar_url ? (
                                  <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                  getInitials()
                                )}
                              </div>
                              <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-[#22C55E] border-2 border-[#151515] rounded-full" />
                            </div>

                            {/* Name, Email, Provider */}
                            <div>
                              <h4 className="font-bold text-white text-sm sm:text-base leading-tight">
                                {profile?.first_name ? `${profile.first_name} ${profile.last_name || ""}`.trim() : session.user.email.split("@")[0]}
                              </h4>
                              <p className="text-[11px] sm:text-xs text-[#8A8A8A] mt-0.5">{session.user.email}</p>
                              
                              <div className="flex items-center gap-1.5 mt-2 text-[9px] text-[#8A8A8A] uppercase font-bold tracking-widest bg-black/30 border border-[#252525] px-2 py-0.5 rounded-md w-fit">
                                <providerInfo.icon size={10} className="text-[#D4A017]" />
                                <span>{providerInfo.name}</span>
                              </div>
                            </div>
                          </div>

                          {/* Member Since block */}
                          <div className="text-left sm:text-right border-t border-[#252525] sm:border-0 pt-4 sm:pt-0 w-full sm:w-auto">
                            <span className="text-[9px] text-[#8A8A8A] uppercase tracking-widest font-bold">Member Since</span>
                            <div className="text-xs text-white font-bold mt-1">{getMemberSince()}</div>
                          </div>
                        </div>

                        {/* Grid statistics (4 cards) */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          {[
                            { label: "Total Orders", val: customerStats.totalOrdersCount, icon: ShoppingBag },
                            { label: "Total Spent", val: formatCurrency(customerStats.totalSpent), icon: DollarSign },
                            { label: "Spent This Year", val: formatCurrency(customerStats.spentThisYear), icon: TrendingUp },
                            { label: "Loyalty Points", val: customerStats.loyaltyPoints.toLocaleString(), icon: Sparkles }
                          ].map((stat, idx) => (
                            <div 
                              key={idx} 
                              className="border border-[#252525] p-4 rounded-2xl bg-[#151515] flex flex-col justify-between hover:-translate-y-0.5 hover:border-[#D4A017]/25 hover:shadow-lg transition-all duration-300"
                            >
                              <div className="w-8 h-8 rounded-xl bg-[#D4A017]/10 flex items-center justify-center text-[#D4A017] mb-3">
                                <stat.icon size={15} />
                              </div>
                              <div>
                                <div className="text-base font-black text-white tracking-tight">{stat.val}</div>
                                <div className="text-[9px] text-[#8A8A8A] uppercase tracking-wider mt-0.5 font-bold">{stat.label}</div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Purchased Products block */}
                        <div className="space-y-4">
                          <div className="flex justify-between items-center border-b border-[#252525] pb-2">
                            <h3 className="text-xs uppercase font-extrabold tracking-widest text-white">Purchased Products</h3>
                            <button 
                              onClick={() => handleTabChange("orders")}
                              className="text-[10px] font-bold text-[#D4A017] hover:text-[#F2B91C] flex items-center gap-1 transition-colors"
                            >
                              View All <ArrowRight size={10} />
                            </button>
                          </div>

                          {purchasedProducts.length === 0 ? (
                            <div className="text-center py-10 border border-dashed border-[#252525] rounded-2xl">
                              <p className="text-xs text-[#8A8A8A] uppercase tracking-wider">No purchased items recorded.</p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {purchasedProducts.slice(0, 4).map((p, idx) => {
                                const img = getProductImage(p.name);
                                return (
                                  <div 
                                    key={idx} 
                                    onClick={() => handleTabChange("orders")}
                                    className="border border-[#252525] p-3.5 rounded-2xl bg-[#151515] hover:border-[#D4A017]/15 hover:scale-[1.01] transition-all duration-300 flex items-center justify-between cursor-pointer"
                                  >
                                    <div className="flex items-center gap-3">
                                      {/* Rounded product image */}
                                      <div className="w-12 h-12 rounded-xl bg-black/40 border border-[#252525] flex items-center justify-center text-lg overflow-hidden shrink-0">
                                        {img ? (
                                          <img src={img} alt={p.name} className="w-full h-full object-cover" />
                                        ) : (
                                          "🍛"
                                        )}
                                      </div>
                                      
                                      {/* Name, Order Number, Purchase Date */}
                                      <div>
                                        <h4 className="font-bold text-white text-xs leading-tight sm:text-sm">{p.name}</h4>
                                        <p className="text-[9px] text-[#8A8A8A] mt-0.5 uppercase tracking-wide">Order #{p.order_number || p.order_id.substring(0, 8)}</p>
                                        <p className="text-[9px] text-[#8A8A8A] mt-0.5">{new Date(p.purchaseDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                                      </div>
                                    </div>

                                    {/* Price & Delivery Status */}
                                    <div className="flex items-center gap-3">
                                      <div className="text-right">
                                        <div className="text-xs font-black text-white">{formatCurrency(p.price)}</div>
                                        <span className={cn(
                                          "inline-block text-[8px] uppercase font-extrabold px-1.5 py-0.5 rounded mt-1",
                                          p.status === "delivered" && "bg-emerald-950/40 text-[#22C55E] border border-emerald-900/30",
                                          p.status === "preparing" && "bg-blue-950/40 text-blue-400 border border-blue-900/30",
                                          p.status === "pending" && "bg-amber-950/40 text-[#F59E0B] border border-amber-900/30",
                                          p.status === "cancelled" && "bg-rose-950/40 text-[#EF4444] border border-rose-900/30"
                                        )}>
                                          {p.status}
                                        </span>
                                      </div>
                                      <ChevronRight size={14} className="text-[#8A8A8A]" />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Continue Shopping CTA */}
                        <div className="pt-2">
                          <button 
                            onClick={() => setIsOpen(false)}
                            className="w-full py-3.5 border border-[#D4A017] bg-transparent text-[#D4A017] hover:bg-[#D4A017] hover:text-black font-extrabold uppercase text-[10px] tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all duration-300"
                          >
                            <ShoppingBag size={14} /> Continue Shopping
                          </button>
                        </div>
                      </div>
                    )}

                    {/* TAB: ORDERS */}
                    {activeTab === "orders" && (
                      <div className="space-y-4">
                        <h3 className="text-xs uppercase font-extrabold tracking-widest text-white border-b border-[#252525] pb-2">My Orders</h3>
                        {customerOrders.length === 0 ? (
                          <div className="text-center py-10 border border-dashed border-[#252525] rounded-2xl space-y-4">
                            <p className="text-xs text-[#8A8A8A] uppercase tracking-wider">No orders found.</p>
                            <button 
                              onClick={() => setIsOpen(false)}
                              className="px-4 py-2 border border-[#252525] hover:border-[#8A8A8A] text-[#8A8A8A] hover:text-white rounded-lg text-[9px] uppercase font-bold tracking-wider transition-all"
                            >
                              Browse Menu
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {customerOrders.map(o => {
                              const isExpanded = !!expandedOrders[o.id];
                              return (
                                <div key={o.id} className="border border-[#252525] rounded-2xl bg-[#151515] overflow-hidden">
                                  <div 
                                    onClick={() => toggleExpandOrder(o.id)}
                                    className="p-4 cursor-pointer hover:bg-white/[0.01] flex justify-between items-start"
                                  >
                                    <div>
                                      <div className="text-xs font-bold text-white">Order #{o.order_number || o.id.substring(0, 8)}</div>
                                      <div className="text-[9px] text-[#8A8A8A] mt-1">{new Date(o.created_at).toLocaleDateString()}</div>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-xs font-bold text-[#D4A017]">{formatCurrency(Number(o.total))}</div>
                                      <span className={cn(
                                        "inline-block text-[8px] uppercase font-extrabold px-1.5 py-0.5 rounded mt-1.5",
                                        (o.order_status || o.status) === "delivered" && "bg-emerald-950/40 text-[#22C55E] border border-emerald-900/30",
                                        (o.order_status || o.status) === "preparing" && "bg-blue-950/40 text-blue-400 border border-blue-900/30",
                                        (o.order_status || o.status) === "pending" && "bg-amber-950/40 text-[#F59E0B] border border-amber-900/30",
                                        (o.order_status || o.status) === "cancelled" && "bg-rose-950/40 text-[#EF4444] border border-rose-900/30"
                                      )}>
                                        {o.order_status || o.status}
                                      </span>
                                    </div>
                                  </div>

                                  {isExpanded && (
                                    <div className="px-4 pb-4 pt-2 border-t border-[#252525] bg-black/25 space-y-2">
                                      <div className="text-[9px] text-[#8A8A8A] uppercase tracking-wider mb-2">Itemization:</div>
                                      {(o.order_items || []).map((item, idx) => (
                                        <div key={idx} className="flex justify-between text-xs text-[#8A8A8A]">
                                          <span>{item.menu_name} x{item.quantity}</span>
                                          <span>{formatCurrency(Number((item.unit_price || item.price) * item.quantity))}</span>
                                        </div>
                                      ))}
                                      {o.notes && (
                                        <div className="mt-3 pt-2 border-t border-[#252525] text-[9px] text-[#8A8A8A]">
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
                    )}

                    {/* TAB: WISHLIST */}
                    {activeTab === "wishlist" && (
                      <div className="space-y-4">
                        <h3 className="text-xs uppercase font-extrabold tracking-widest text-white border-b border-[#252525] pb-2">My Wishlist</h3>
                        {wishlist.length === 0 ? (
                          <div className="text-center py-10 border border-dashed border-[#252525] rounded-2xl">
                            <p className="text-xs text-[#8A8A8A] uppercase tracking-wider">Your wishlist is empty.</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {wishlist.map((item) => (
                              <div key={item.id} className="border border-[#252525] p-3.5 rounded-2xl bg-[#151515] flex items-center justify-between">
                                <div>
                                  <h4 className="font-bold text-white text-xs sm:text-sm">{item.name}</h4>
                                  <p className="text-[9px] text-[#D4A017] uppercase tracking-wider mt-0.5">{item.category}</p>
                                  <p className="text-[10px] text-[#8A8A8A] mt-1 max-w-[260px] line-clamp-1">{item.description}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="text-right">
                                    <div className="text-xs font-black text-white">{formatCurrency(item.price)}</div>
                                  </div>
                                  <button 
                                    onClick={() => handleRemoveWishlist(item.id)}
                                    className="p-1.5 border border-[#252525] hover:border-red-950 text-[#8A8A8A] hover:text-[#EF4444] rounded-lg transition-colors"
                                    title="Remove from wishlist"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB: ADDRESSES */}
                    {activeTab === "addresses" && (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center border-b border-[#252525] pb-2">
                          <h3 className="text-xs uppercase font-extrabold tracking-widest text-white">Saved Addresses</h3>
                          <button 
                            onClick={() => setShowAddressForm(!showAddressForm)}
                            className="text-[9px] uppercase font-bold text-[#D4A017] border border-[#D4A017]/30 hover:border-[#D4A017] px-2.5 py-1 rounded-lg transition-all"
                          >
                            {showAddressForm ? "Cancel" : "+ Add New"}
                          </button>
                        </div>

                        {/* Add address form */}
                        {showAddressForm && (
                          <form onSubmit={handleAddAddress} className="border border-[#252525] p-4 rounded-2xl bg-[#151515] space-y-3">
                            <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider">New Location Details</div>
                            <input 
                              type="text" 
                              placeholder="Address Line 1"
                              value={addrLine1}
                              onChange={(e) => setAddrLine1(e.target.value)}
                              required
                              className="w-full h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                            />
                            <input 
                              type="text" 
                              placeholder="Address Line 2 (Optional)"
                              value={addrLine2}
                              onChange={(e) => setAddrLine2(e.target.value)}
                              className="w-full h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input 
                                type="text" 
                                placeholder="City"
                                value={addrCity}
                                onChange={(e) => setAddrCity(e.target.value)}
                                required
                                className="h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                              />
                              <input 
                                type="text" 
                                placeholder="Province / State"
                                value={addrState}
                                onChange={(e) => setAddrState(e.target.value)}
                                required
                                className="h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input 
                                type="text" 
                                placeholder="Postal Code"
                                value={addrZip}
                                onChange={(e) => setAddrZip(e.target.value)}
                                required
                                className="h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                              />
                              <input 
                                type="text" 
                                placeholder="Country"
                                value={addrCountry}
                                onChange={(e) => setAddrCountry(e.target.value)}
                                required
                                className="h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                              />
                            </div>
                            <label className="flex items-center gap-2 text-xs text-[#8A8A8A] py-1 cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={addrDefault}
                                onChange={(e) => setAddrDefault(e.target.checked)}
                                className="accent-[#D4A017]"
                              />
                              <span>Set as default delivery address</span>
                            </label>
                            <button
                              type="submit"
                              disabled={loading}
                              className="w-full h-9 bg-[#D4A017] text-black font-bold uppercase text-[9px] tracking-wider rounded-lg hover:bg-[#F2B91C] transition-colors"
                            >
                              Save Address
                            </button>
                          </form>
                        )}

                        {/* List */}
                        <div className="space-y-3">
                          {addresses.length === 0 ? (
                            <div className="text-center py-10 border border-dashed border-[#252525] rounded-2xl">
                              <p className="text-xs text-[#8A8A8A] uppercase tracking-wider">No saved addresses found.</p>
                            </div>
                          ) : (
                            addresses.map(addr => (
                              <div key={addr.id} className="border border-[#252525] p-4 rounded-2xl bg-[#151515] flex flex-col justify-between gap-3">
                                <div>
                                  <div className="flex justify-between items-start">
                                    <div>
                                      {addr.full_name && <div className="text-[10px] font-bold text-[#D4A017] uppercase tracking-wide mb-0.5">{addr.full_name}</div>}
                                      <div className="text-[11px] text-white font-bold">
                                        {addr.address_line1}{addr.address_line2 ? `, ${addr.address_line2}` : ""}
                                      </div>
                                    </div>
                                    {addr.is_default && (
                                      <span className="text-[8px] uppercase tracking-widest font-extrabold text-[#D4A017] border border-[#D4A017]/30 px-2 py-0.5 rounded shrink-0">
                                        Default
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-[#8A8A8A] mt-1">
                                    {addr.city}, {addr.state_province} · {addr.postal_code} · {addr.country}
                                  </div>
                                  {addr.landmark && <div className="text-[9px] text-[#8A8A8A] mt-0.5">📍 {addr.landmark}</div>}
                                </div>
                                <div className="flex justify-end gap-2 border-t border-[#252525] pt-3">
                                  {!addr.is_default && (
                                    <button 
                                      onClick={() => handleSetDefaultAddress(addr.id)}
                                      className="text-[9px] uppercase font-bold text-[#8A8A8A] hover:text-white px-2 py-1 transition-colors"
                                    >
                                      Set Default
                                    </button>
                                  )}
                                  <button 
                                    onClick={() => handleDeleteAddress(addr.id)}
                                    className="text-[9px] uppercase font-bold text-[#EF4444] hover:text-red-400 px-2 py-1 transition-colors flex items-center gap-1"
                                  >
                                    <Trash2 size={10} /> Delete
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                    {/* TAB: ACCOUNT DETAILS */}
                    {activeTab === "account" && (
                      <div className="space-y-6">
                        <h3 className="text-xs uppercase font-extrabold tracking-widest text-white border-b border-[#252525] pb-2">Profile Details</h3>
                        <form onSubmit={handleUpdateProfile} className="border border-[#252525] p-5 rounded-2xl bg-[#151515] space-y-4">
                          <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider">Personal details</div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="text-[10px] text-[#8A8A8A] uppercase font-bold">First Name</label>
                              <input 
                                type="text" 
                                value={firstName}
                                onChange={(e) => setFirstName(e.target.value)}
                                required
                                className="w-full h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] text-[#8A8A8A] uppercase font-bold">Last Name</label>
                              <input 
                                type="text" 
                                value={lastName}
                                onChange={(e) => setLastName(e.target.value)}
                                className="w-full h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] text-[#8A8A8A] uppercase font-bold">Phone Number</label>
                            <input 
                              type="text" 
                              value={phone}
                              placeholder="+1 (000) 000-0000"
                              onChange={(e) => setPhone(e.target.value)}
                              className="w-full h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-9 bg-[#D4A017] text-black font-bold uppercase text-[9px] tracking-wider rounded-lg hover:bg-[#F2B91C] transition-colors"
                          >
                            Save Details
                          </button>
                        </form>

                        {/* Password Section */}
                        <form onSubmit={handleUpdatePassword} className="border border-[#252525] p-5 rounded-2xl bg-[#151515] space-y-4">
                          <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider">Change Password</div>
                          <div className="space-y-1">
                            <label className="text-[10px] text-[#8A8A8A] uppercase font-bold">New Password</label>
                            <input 
                              type="password" 
                              value={newPassword}
                              placeholder="••••••••"
                              onChange={(e) => setNewPassword(e.target.value)}
                              required
                              className="w-full h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-9 border border-[#252525] hover:border-[#D4A017] text-white hover:text-[#D4A017] bg-transparent font-bold uppercase text-[9px] tracking-wider rounded-lg transition-all"
                          >
                            Update Password
                          </button>
                        </form>
                      </div>
                    )}

                    {/* TAB: NOTIFICATIONS */}
                    {activeTab === "notifications" && (
                      <div className="space-y-4">
                        <h3 className="text-xs uppercase font-extrabold tracking-widest text-white border-b border-[#252525] pb-2">System Alerts</h3>
                        {notifications.length === 0 ? (
                          <div className="text-center py-10 border border-dashed border-[#252525] rounded-2xl">
                            <p className="text-xs text-[#8A8A8A] uppercase tracking-wider">You're all caught up!</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {notifications.map(item => (
                              <div 
                                key={item.id} 
                                onClick={() => handleMarkNotificationRead(item.id)}
                                className={cn(
                                  "border p-4 rounded-2xl transition-all duration-300 cursor-pointer flex flex-col justify-between gap-1",
                                  item.is_read 
                                    ? "bg-[#151515]/30 border-[#252525] opacity-60" 
                                    : "bg-[#151515] border-[#D4A017]/20 hover:border-[#D4A017]/40"
                                )}
                              >
                                <div className="flex justify-between items-start gap-3">
                                  <h4 className={cn("text-xs font-bold", !item.is_read ? "text-[#D4A017]" : "text-white")}>
                                    {item.title}
                                  </h4>
                                  {!item.is_read && (
                                    <span className="w-1.5 h-1.5 bg-[#D4A017] rounded-full shrink-0" />
                                  )}
                                </div>
                                <p className="text-[11px] text-[#8A8A8A] mt-1">{item.message}</p>
                                <span className="text-[8.5px] text-[#8A8A8A] mt-2 block">
                                  {new Date(item.created_at).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB: SUPPORT */}
                    {activeTab === "support" && (
                      <div className="space-y-4 font-sans">
                        <h3 className="text-xs uppercase font-extrabold tracking-widest text-white border-b border-[#252525] pb-2">Support Desk</h3>
                        
                        {/* Submit new ticket form */}
                        <form onSubmit={handleSendSupportMessage} className="border border-[#252525] p-5 rounded-2xl bg-[#151515] space-y-4">
                          <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider">Open New Ticket</div>
                          
                          {supportSuccess && (
                            <div className="p-3 bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-xl text-[#22C55E] text-xs font-bold text-center">
                              ✅ Ticket submitted! Our team will respond shortly.
                            </div>
                          )}

                          <div className="space-y-1">
                            <label className="text-[10px] text-[#8A8A8A] uppercase font-bold">Subject</label>
                            <input 
                              type="text" 
                              placeholder="e.g., Delivery Issue, Order Inquiry"
                              value={supportSubject}
                              onChange={(e) => setSupportSubject(e.target.value)}
                              required
                              className="w-full h-9 border border-[#252525] bg-[#0E0E0E] rounded-lg px-3 text-xs outline-none focus:border-[#D4A017] text-white"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] text-[#8A8A8A] uppercase font-bold">Message Details</label>
                            <textarea 
                              rows={4}
                              placeholder="Describe your issue in detail..."
                              value={supportMessage}
                              onChange={(e) => setSupportMessage(e.target.value)}
                              required
                              className="w-full border border-[#252525] bg-[#0E0E0E] rounded-lg p-3 text-xs outline-none focus:border-[#D4A017] text-white resize-none"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-9 bg-[#D4A017] text-black font-bold uppercase text-[9px] tracking-wider rounded-lg hover:bg-[#F2B91C] transition-colors"
                          >
                            Submit Ticket
                          </button>
                        </form>

                        {/* Previous tickets */}
                        {supportTickets.length > 0 && (
                          <div className="space-y-3">
                            <div className="text-[9px] text-[#8A8A8A] uppercase font-bold tracking-wider">Your Tickets</div>
                            {supportTickets.map(ticket => (
                              <div key={ticket.id} className="border border-[#252525] p-3.5 rounded-xl bg-[#151515]">
                                <div className="flex justify-between items-start gap-2">
                                  <div className="text-xs font-bold text-white truncate">{ticket.subject}</div>
                                  <span className={cn(
                                    "text-[8px] uppercase font-extrabold px-1.5 py-0.5 rounded shrink-0",
                                    ticket.status === "open" && "bg-amber-950/40 text-[#F59E0B] border border-amber-900/30",
                                    ticket.status === "in_progress" && "bg-blue-950/40 text-blue-400 border border-blue-900/30",
                                    ticket.status === "resolved" && "bg-emerald-950/40 text-[#22C55E] border border-emerald-900/30",
                                    ticket.status === "closed" && "bg-[#252525] text-[#8A8A8A] border border-[#252525]"
                                  )}>
                                    {ticket.status.replace("_", " ")}
                                  </span>
                                </div>
                                <p className="text-[10px] text-[#8A8A8A] mt-1 line-clamp-2">{ticket.message}</p>
                                <div className="text-[9px] text-[#555] mt-1.5">{new Date(ticket.created_at).toLocaleDateString()}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
