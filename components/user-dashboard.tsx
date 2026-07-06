import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ShoppingBag, Calendar, MapPin, User, Settings, Trash2, Plus, Minus,
  ChevronLeft, ChevronRight, CheckCircle2, Clock, Map, CreditCard, Lock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

type Tab = "cart" | "orders" | "reservations" | "addresses" | "settings" | "favourites";

interface CartItem {
  name: string;
  price: number;
}

interface GroupedCartItem {
  name: string;
  price: number;
  quantity: number;
  menuId?: string;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
}

interface OrderItem {
  id: string;
  menu_id: string;
  menu_name: string;
  quantity: number;
  price_at_sale: number;
}

interface Order {
  id: string;
  user_id: string;
  status: string;
  total_amount: number;
  notes: string | null;
  created_at: string;
  items?: OrderItem[];
}

interface Reservation {
  id: string;
  name: string;
  reservation_time: string;
  guest_count: number;
  special_requests: string | null;
  status: string;
  created_at: string;
}

interface Address {
  id: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
  is_default: number;
}

export function UserDashboard() {
  const [activeTab, setActiveTab] = React.useState<Tab>("cart");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // States
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([]);
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [reservations, setReservations] = React.useState<Reservation[]>([]);
  const [addresses, setAddresses] = React.useState<Address[]>([]);
  const [favourites, setFavourites] = React.useState<string[]>([]);
  
  // Profile settings state
  const [profile, setProfile] = React.useState({
    firstName: "",
    lastName: "",
    avatarUrl: "",
    email: ""
  });

  const [passwordState, setPasswordState] = React.useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  // New address state
  const [newAddress, setNewAddress] = React.useState({
    addressLine1: "",
    addressLine2: "",
    city: "",
    stateProvince: "",
    postalCode: "",
    country: "Canada",
    isDefault: false
  });

  // New reservation state
  const [newRes, setNewRes] = React.useState({
    name: "",
    email: "",
    phone: "",
    date: "",
    time: "",
    guests: "2",
    notes: ""
  });

  const [orderNotes, setOrderNotes] = React.useState("");
  const [checkoutSuccess, setCheckoutSuccess] = React.useState(false);

  // Load cart from localStorage
  const loadCart = () => {
    try {
      const items = JSON.parse(localStorage.getItem("ltk-cart") || "[]");
      setCart(items);
    } catch (_) {
      setCart([]);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      loadCart();

      // 1. Fetch menu from Supabase
      const { data: menuData, error: menuErr } = await supabase.from("menu").select("*");
      if (menuErr) throw menuErr;
      setMenuItems((menuData || []).map(m => ({
        id: m.id,
        name: m.name,
        price: Number(m.price)
      })));

      // 2. Fetch User Profile Session
      const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr) throw sessionErr;
      if (!session || !session.user) throw new Error("No active session");

      const { data: profileData, error: profileErr } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();
      
      const userObj = profileData || {};
      setProfile({
        firstName: userObj.first_name || "",
        lastName: userObj.last_name || "",
        avatarUrl: userObj.avatar_url || "",
        email: session.user.email || ""
      });
      
      // Populate reservation name/email default
      setNewRes(prev => ({
        ...prev,
        name: `${userObj.first_name || ""} ${userObj.last_name || ""}`.trim(),
        email: session.user.email || ""
      }));

      // 3. Fetch Orders
      const { data: ordersData, error: ordersErr } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });
      if (ordersErr) throw ordersErr;

      const mappedOrders: Order[] = (ordersData || []).map(o => ({
        id: o.id,
        user_id: o.user_id || "",
        status: o.status || "pending",
        total_amount: Number(o.total || 0),
        notes: o.notes || null,
        created_at: o.created_at,
        items: (o.order_items || []).map((oi: any) => ({
          id: oi.id,
          menu_id: oi.id,
          menu_name: oi.menu_name || "",
          quantity: Number(oi.quantity || 1),
          price_at_sale: Number(oi.price || 0)
        }))
      }));
      setOrders(mappedOrders);

      // 4. Fetch Reservations
      const { data: resData, error: resErr } = await supabase
        .from("reservations")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });
      if (resErr) throw resErr;
      setReservations(resData || []);

      // 5. Fetch Saved Addresses
      const { data: addrData, error: addrErr } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });
      if (addrErr) throw addrErr;
      setAddresses((addrData || []).map(a => ({
        id: a.id,
        address_line1: a.address_line1,
        address_line2: a.address_line2 || null,
        city: a.city,
        state_province: a.state_province,
        postal_code: a.postal_code,
        country: a.country,
        is_default: a.is_default ? 1 : 0
      })));

      // 6. Fetch Favourites
      const { data: favData } = await supabase
        .from("favourites")
        .select("menu_name")
        .eq("user_id", session.user.id);
      setFavourites((favData || []).map(f => f.menu_name));

    } catch (err: any) {
      setError(err.message || "Failed to sync customer profile metrics.");
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, []);

  const handleToggleFavourite = async (menuName: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) return;
      
      const isFav = favourites.includes(menuName);
      if (isFav) {
        const { error } = await supabase
          .from("favourites")
          .delete()
          .eq("user_id", session.user.id)
          .eq("menu_name", menuName);
        if (error) throw error;
        setFavourites(favourites.filter(f => f !== menuName));
      } else {
        const { error } = await supabase
          .from("favourites")
          .insert({
            user_id: session.user.id,
            menu_name: menuName
          });
        if (error) throw error;
        setFavourites([...favourites, menuName]);
      }
    } catch (err: any) {
      alert("Error toggling favourite: " + err.message);
    }
  };

  // Group cart items to compute sums
  const groupedCart: GroupedCartItem[] = React.useMemo(() => {
    const map: Record<string, GroupedCartItem> = {};
    cart.forEach(item => {
      if (map[item.name]) {
        map[item.name].quantity++;
      } else {
        const resolved = menuItems.find(m => m.name.toLowerCase() === item.name.toLowerCase());
        map[item.name] = {
          name: item.name,
          price: item.price,
          quantity: 1,
          menuId: resolved?.id
        };
      }
    });
    return Object.values(map);
  }, [cart, menuItems]);

  const cartTotal = cart.reduce((sum, item) => sum + item.price, 0);

  // Cart operations
  const updateCartItemQuantity = (name: string, diff: number) => {
    let newCart = [...cart];
    if (diff > 0) {
      const target = cart.find(item => item.name === name);
      if (target) {
        newCart.push({ name: target.name, price: target.price });
      }
    } else {
      const index = newCart.findIndex(item => item.name === name);
      if (index !== -1) {
        newCart.splice(index, 1);
      }
    }
    localStorage.setItem("ltk-cart", JSON.stringify(newCart));
    setCart(newCart);

    // Update main header cart badges in vanilla dom
    const badges = document.querySelectorAll('#cartCountBadge');
    badges.forEach(b => b.textContent = String(newCart.length));
  };

  const removeCartItem = (name: string) => {
    const newCart = cart.filter(item => item.name !== name);
    localStorage.setItem("ltk-cart", JSON.stringify(newCart));
    setCart(newCart);

    const badges = document.querySelectorAll('#cartCountBadge');
    badges.forEach(b => b.textContent = String(newCart.length));
  };

  // Action: Checkout order
  const handleCheckout = async () => {
    if (groupedCart.length === 0) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) throw new Error("No active session");

      // 1. Insert order
      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .insert({
          user_id: session.user.id,
          total: cartTotal,
          notes: orderNotes,
          payment_method: 'card',
          status: 'pending'
        })
        .select()
        .single();
      
      if (orderErr) throw orderErr;

      // 2. Insert items
      const itemsPayload = groupedCart.map(item => ({
        order_id: order.id,
        menu_name: item.name,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity
      }));

      const { error: itemsErr } = await supabase.from("order_items").insert(itemsPayload);
      if (itemsErr) throw itemsErr;

      // Clear local storage
      localStorage.setItem("ltk-cart", "[]");
      setCart([]);
      setOrderNotes("");
      setCheckoutSuccess(true);
      
      // Refresh orders list
      const { data: ordersData } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      const mappedOrders: Order[] = (ordersData || []).map(o => ({
        id: o.id,
        user_id: o.user_id || "",
        status: o.status || "pending",
        total_amount: Number(o.total || 0),
        notes: o.notes || null,
        created_at: o.created_at,
        items: (o.order_items || []).map((oi: any) => ({
          id: oi.id,
          menu_id: oi.id,
          menu_name: oi.menu_name || "",
          quantity: Number(oi.quantity || 1),
          price_at_sale: Number(oi.price || 0)
        }))
      }));
      setOrders(mappedOrders);

      // Update badges
      const badges = document.querySelectorAll('#cartCountBadge');
      badges.forEach(b => b.textContent = "0");

      setTimeout(() => setCheckoutSuccess(false), 5000);
    } catch (err: any) {
      alert("Error placing order: " + err.message);
    }
  };

  // Action: Book Table Reservation
  const handleBookTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRes.date || !newRes.time || !newRes.guests) {
      alert("Please choose date, time and guest count.");
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const datetime = `${newRes.date}T${newRes.time}:00`;

      const { data, error } = await supabase.from("reservations").insert({
        user_id: session?.user?.id || null,
        name: newRes.name,
        email: newRes.email,
        phone: newRes.phone || null,
        reservation_time: datetime,
        guest_count: parseInt(newRes.guests, 10),
        special_requests: newRes.notes || null,
        status: 'upcoming'
      }).select().single();

      if (error) throw error;

      setReservations([data, ...reservations]);
      setNewRes(prev => ({ ...prev, date: "", time: "", notes: "", phone: "" }));
      alert("Reservation scheduled successfully!");
    } catch (err: any) {
      alert("Error booking reservation: " + err.message);
    }
  };

  // Action: Cancel Table Reservation
  const handleCancelReservation = async (resId: string) => {
    if (!confirm("Are you sure you want to cancel this table booking?")) return;
    try {
      const { error } = await supabase.from("reservations").update({ status: "cancelled" }).eq("id", resId);
      if (error) throw error;
      setReservations(reservations.map(r => r.id === resId ? { ...r, status: "cancelled" } : r));
    } catch (err: any) {
      alert("Error cancelling reservation: " + err.message);
    }
  };

  // Action: Add saved address
  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddress.addressLine1 || !newAddress.city || !newAddress.stateProvince || !newAddress.postalCode) {
      alert("Please fill all required address fields.");
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) throw new Error("No active session");

      if (newAddress.isDefault) {
        await supabase.from("addresses").update({ is_default: false }).eq("user_id", session.user.id);
      }

      const { data, error } = await supabase.from("addresses").insert({
        user_id: session.user.id,
        address_line1: newAddress.addressLine1,
        address_line2: newAddress.addressLine2 || null,
        city: newAddress.city,
        state_province: newAddress.stateProvince,
        postal_code: newAddress.postalCode,
        country: newAddress.country,
        is_default: newAddress.isDefault
      }).select().single();

      if (error) throw error;

      const created: Address = {
        id: data.id,
        address_line1: data.address_line1,
        address_line2: data.address_line2 || null,
        city: data.city,
        state_province: data.state_province,
        postal_code: data.postal_code,
        country: data.country,
        is_default: data.is_default ? 1 : 0
      };

      setAddresses([created, ...addresses.map(a => newAddress.isDefault ? { ...a, is_default: 0 } : a)]);
      setNewAddress({
        addressLine1: "",
        addressLine2: "",
        city: "",
        stateProvince: "",
        postalCode: "",
        country: "Canada",
        isDefault: false
      });
    } catch (err: any) {
      alert("Error saving address: " + err.message);
    }
  };

  // Action: Update Profile Settings
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) throw new Error("No active session");

      const { error } = await supabase.from("profiles").update({
        first_name: profile.firstName,
        last_name: profile.lastName,
        avatar_url: profile.avatarUrl
      }).eq("id", session.user.id);

      if (error) throw error;
      alert("Profile details updated successfully!");
    } catch (err: any) {
      alert("Error updating profile: " + err.message);
    }
  };

  // Action: Update Password
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordState.newPassword !== passwordState.confirmPassword) {
      alert("New passwords do not match!");
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordState.newPassword
      });

      if (error) throw error;
      setPasswordState({ currentPassword: "", newPassword: "", confirmPassword: "" });
      alert("Password updated successfully!");
    } catch (err: any) {
      alert("Error updating password: " + err.message);
    }
  };

  return (
    <div className="flex min-h-screen text-[#E0E0E0] bg-[#111111] font-mono select-none" style={{
      backgroundImage: `
        linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px)
      `,
      backgroundSize: "20px 20px"
    }}>
      {/* SIDEBAR */}
      <aside className="w-[280px] border-r border-[#222] p-8 flex flex-col justify-between bg-[rgba(17,17,17,0.8)] backdrop-blur-md sticky top-0 h-screen">
        <div className="flex flex-col">
          <div className="font-sans font-[900] text-[1.5rem] tracking-[-0.04em] mb-16 text-white">
            LTK<span className="text-[#D4A520]">_</span>USER
          </div>
          <nav className="flex flex-col gap-2">
            {[
              { id: "cart", label: "01 // Active Cart" },
              { id: "orders", label: "02 // Order Archive" },
              { id: "reservations", label: "03 // Table Bookings" },
              { id: "addresses", label: "04 // Saved Addresses" },
              { id: "favourites", label: "05 // Saved Favourites" },
              { id: "settings", label: "06 // Settings" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as Tab)}
                className={cn(
                  "text-left py-4 text-xs font-bold uppercase tracking-wider border-b border-[#222] transition-all hover:text-white hover:pl-2",
                  activeTab === tab.id ? "text-white pl-2 border-[#D4A520]" : "text-[#888]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <button 
          onClick={() => {
            window.location.href = "index.html";
          }}
          className="text-left text-[#555] uppercase text-[0.8rem] font-bold flex items-center gap-2 hover:text-[#D4A520] transition-colors"
        >
          ← Back to Site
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
              <div className="w-12 h-12 border-2 border-t-[#D4A520] border-r-transparent border-l-transparent border-b-transparent rounded-full animate-spin mb-4" />
              <div className="uppercase tracking-widest text-[#666]">Decrypting session manifest...</div>
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="border border-[#D4A520] p-8 text-center bg-[rgba(212,165,32,0.05)]"
            >
              <div className="text-[#D4A520] uppercase font-bold tracking-widest mb-4">Pipeline Fault</div>
              <p className="text-xs">{error}</p>
              <button 
                onClick={fetchData} 
                className="mt-6 px-4 py-2 border border-[#D4A520] text-[#D4A520] text-xs uppercase hover:bg-[#D4A520] hover:text-[#0A0A0A] transition-colors"
              >
                Sync Data Feed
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
              {/* ACTIVE CART TAB */}
              {activeTab === "cart" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#222] pb-4">
                    ACTIVE_CART
                  </h1>

                  {checkoutSuccess ? (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="border border-[#50e3c2] p-8 bg-[rgba(80,227,194,0.03)] text-center mb-12"
                    >
                      <h2 className="text-[#50e3c2] text-xl font-bold uppercase tracking-wider mb-2">Order Confirmed! 🍛</h2>
                      <p className="text-xs text-[#888]">Your checkout payload was compiled and injected into the pipeline.</p>
                      <p className="text-xs text-[#888] mt-1">Review status logs under "Order Archive" to track kitchen preparation.</p>
                    </motion.div>
                  ) : null}

                  <div className="border border-[#222] overflow-x-auto bg-[rgba(0,0,0,0.2)]">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#222] text-[0.7rem] uppercase text-[#666]">
                          <th className="p-4 font-normal">Item</th>
                          <th className="p-4 font-normal">Qty</th>
                          <th className="p-4 font-normal">Subtotal</th>
                          <th className="p-4 font-normal text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {groupedCart.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="p-12 text-center text-[#666] uppercase">Your cart is empty. Slide items from the menu to populate.</td>
                          </tr>
                        ) : (
                          groupedCart.map(item => (
                            <tr key={item.name} className="border-b border-[#222] hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                              <td className="p-4">
                                <div className="font-sans font-semibold text-white uppercase text-sm">{item.name}</div>
                              </td>
                              <td className="p-4">
                                <div className="flex items-center gap-2">
                                  <button 
                                    onClick={() => updateCartItemQuantity(item.name, -1)}
                                    className="p-1 border border-[#333] hover:border-white text-white transition-colors"
                                  >
                                    <Minus size={10} />
                                  </button>
                                  <span className="font-bold text-white min-w-[20px] text-center">{item.quantity}</span>
                                  <button 
                                    onClick={() => updateCartItemQuantity(item.name, 1)}
                                    className="p-1 border border-[#333] hover:border-white text-white transition-colors"
                                  >
                                    <Plus size={10} />
                                  </button>
                                </div>
                              </td>
                              <td className="p-4 font-bold text-white">
                                ${(item.price * item.quantity).toFixed(2)}
                              </td>
                              <td className="p-4 text-right">
                                <button 
                                  onClick={() => removeCartItem(item.name)}
                                  className="px-2 py-1 border border-[#ff3300] text-[#ff3300] hover:bg-[#ff3300] hover:text-[#0A0A0A] text-[0.65rem] transition-colors"
                                >
                                  Remove
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {groupedCart.length > 0 && (
                    <div className="mt-8 flex flex-col md:flex-row gap-6">
                      {/* Notes Box */}
                      <div className="flex-1 flex flex-col gap-2">
                        <label className="text-[0.65rem] text-[#666] uppercase font-bold">Chef notes / instructions</label>
                        <textarea 
                          rows={3}
                          placeholder="e.g. Extra spicy, packaging preferences..."
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          className="bg-transparent border border-[#222] p-4 text-xs text-white outline-none focus:border-[#D4A520] resize-none"
                        />
                      </div>

                      {/* Checkout actions */}
                      <div className="border border-[#222] p-8 flex flex-col justify-between bg-[rgba(0,0,0,0.3)] md:w-[320px]">
                        <div>
                          <div className="text-[0.7rem] text-[#666] uppercase">Total Estimated</div>
                          <div className="font-sans font-[900] text-4xl text-[#D4A520] mt-1">
                            ${cartTotal.toFixed(2)}
                          </div>
                        </div>

                        <button 
                          onClick={handleCheckout}
                          className="mt-6 w-full py-4 bg-[#D4A520] text-[#0A0A0A] font-bold text-xs uppercase hover:bg-white hover:text-black transition-all flex items-center justify-center gap-2"
                        >
                          <CreditCard size={14} /> Checkout_Now
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ORDER ARCHIVE TAB */}
              {activeTab === "orders" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#222] pb-4">
                    ORDER_ARCHIVE
                  </h1>

                  <div className="border border-[#222] overflow-x-auto bg-[rgba(0,0,0,0.2)]">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#222] text-[0.7rem] uppercase text-[#666]">
                          <th className="p-4 font-normal">Order ID</th>
                          <th className="p-4 font-normal">Dishes Summary</th>
                          <th className="p-4 font-normal">Receipt Price</th>
                          <th className="p-4 font-normal">Date Requested</th>
                          <th className="p-4 font-normal text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {orders.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-12 text-center text-[#666] uppercase">No order logs in archive file.</td>
                          </tr>
                        ) : (
                          orders.map(o => (
                            <tr key={o.id} className="border-b border-[#222] hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                              <td className="p-4 font-bold text-white font-mono">
                                {o.id.substring(0, 8).toUpperCase()}
                              </td>
                              <td className="p-4">
                                <div className="flex flex-col gap-1 max-w-[300px]">
                                  {o.items?.map(it => (
                                    <div key={it.id} className="text-white text-[0.75rem]">
                                      {it.menu_name || "Unknown dish"} <span className="text-[#666]">x{it.quantity}</span>
                                    </div>
                                  ))}
                                  {o.notes && (
                                    <div className="text-[0.65rem] text-[#f5a623] italic mt-1 font-mono">
                                      note: "{o.notes}"
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="p-4 font-bold text-white">
                                ${o.total_amount.toFixed(2)}
                              </td>
                              <td className="p-4 text-[#888]">
                                {new Date(o.created_at).toLocaleString()}
                              </td>
                              <td className="p-4 text-right">
                                <span className={cn(
                                  "border px-2 py-0.5 text-[0.65rem] font-bold uppercase",
                                  o.status === "completed" || o.status === "delivered"
                                    ? "border-[#50e3c2] text-[#50e3c2]"
                                    : o.status === "cancelled"
                                    ? "border-[#ff3300] text-[#ff3300]"
                                    : "border-[#f5a623] text-[#f5a623]"
                                )}>
                                  {o.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TABLE BOOKINGS TAB */}
              {activeTab === "reservations" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#222] pb-4">
                    TABLE_BOOKINGS
                  </h1>

                  {/* Book a Table Inline Form */}
                  <div className="border border-[#222] p-8 mb-12">
                    <h2 className="font-sans font-[900] text-xl uppercase tracking-wider mb-6 text-[#D4A520]">
                      Schedule Table Booking
                    </h2>
                    <form onSubmit={handleBookTable} className="flex flex-col gap-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Select Date</label>
                          <input 
                            type="date" 
                            value={newRes.date}
                            onChange={(e) => setNewRes({ ...newRes, date: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520] cursor-pointer"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Select Time</label>
                          <input 
                            type="time" 
                            value={newRes.time}
                            onChange={(e) => setNewRes({ ...newRes, time: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520] cursor-pointer"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Number of Guests</label>
                          <select 
                            value={newRes.guests}
                            onChange={(e) => setNewRes({ ...newRes, guests: e.target.value })}
                            className="bg-[#111] border-b border-[#222] text-[#888] text-xs py-2 outline-none focus:border-[#D4A520] cursor-pointer"
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                              <option key={n} value={n}>{n} covers</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Phone Connection</label>
                          <input 
                            type="tel" 
                            placeholder="+1 (647) 000-0000"
                            value={newRes.phone}
                            onChange={(e) => setNewRes({ ...newRes, phone: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Special Requests</label>
                          <input 
                            type="text" 
                            placeholder="Allergies, high chair, window seat preference..."
                            value={newRes.notes}
                            onChange={(e) => setNewRes({ ...newRes, notes: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                      </div>

                      <button 
                        type="submit"
                        className="align-self-start px-6 py-3 border border-[#D4A520] text-[#D4A520] hover:bg-[#D4A520] hover:text-[#0A0A0A] text-xs font-bold uppercase transition-all flex items-center gap-2"
                      >
                        <Calendar size={14} /> Book Table Now
                      </button>
                    </form>
                  </div>

                  {/* Active Reservations */}
                  <h2 className="font-sans font-[900] text-xl uppercase tracking-wider mb-6 text-white">
                    Scheduled Bookings
                  </h2>
                  <div className="border border-[#222] overflow-x-auto bg-[rgba(0,0,0,0.2)]">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#222] text-[0.7rem] uppercase text-[#666]">
                          <th className="p-4 font-normal">Covers</th>
                          <th className="p-4 font-normal">Reservation Time</th>
                          <th className="p-4 font-normal">Created On</th>
                          <th className="p-4 font-normal">Status</th>
                          <th className="p-4 font-normal text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs">
                        {reservations.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-[#666] uppercase">No active bookings.</td>
                          </tr>
                        ) : (
                          reservations.map(r => (
                            <tr key={r.id} className="border-b border-[#222] hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                              <td className="p-4 font-bold text-white">
                                {r.guest_count} covers
                                {r.special_requests && (
                                  <div className="text-[0.65rem] text-[#f5a623] font-normal mt-1 lowercase">
                                    note: "{r.special_requests}"
                                  </div>
                                )}
                              </td>
                              <td className="p-4 text-white">
                                {new Date(r.reservation_time).toLocaleString()}
                              </td>
                              <td className="p-4 text-[#666]">
                                {new Date(r.created_at).toLocaleDateString()}
                              </td>
                              <td className="p-4">
                                <span className={cn(
                                  "border px-2 py-0.5 text-[0.65rem] font-bold uppercase",
                                  r.status === "completed"
                                    ? "border-[#50e3c2] text-[#50e3c2]"
                                    : r.status === "cancelled"
                                    ? "border-[#ff3300] text-[#ff3300]"
                                    : "border-[#f5a623] text-[#f5a623]"
                                )}>
                                  {r.status}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                {r.status === "upcoming" && (
                                  <button 
                                    onClick={() => handleCancelReservation(r.id)}
                                    className="px-2 py-1 border border-[#ff3300] text-[#ff3300] hover:bg-[#ff3300] hover:text-[#0A0A0A] text-[0.65rem] transition-colors"
                                  >
                                    Cancel
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SAVED ADDRESSES TAB */}
              {activeTab === "addresses" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#222] pb-4">
                    SAVED_ADDRESSES
                  </h1>

                  {/* Add Address Form */}
                  <div className="border border-[#222] p-8 mb-12">
                    <h2 className="font-sans font-[900] text-xl uppercase tracking-wider mb-6 text-[#D4A520]">
                      Add New Address
                    </h2>
                    <form onSubmit={handleAddAddress} className="flex flex-col gap-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Address Line 1</label>
                          <input 
                            type="text" 
                            placeholder="e.g. 100 Bay St"
                            value={newAddress.addressLine1}
                            onChange={(e) => setNewAddress({ ...newAddress, addressLine1: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Address Line 2 (Optional)</label>
                          <input 
                            type="text" 
                            placeholder="Apt, Suite, Unit..."
                            value={newAddress.addressLine2}
                            onChange={(e) => setNewAddress({ ...newAddress, addressLine2: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">City</label>
                          <input 
                            type="text" 
                            placeholder="e.g. Toronto"
                            value={newAddress.city}
                            onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">State / Province</label>
                          <input 
                            type="text" 
                            placeholder="e.g. ON"
                            value={newAddress.stateProvince}
                            onChange={(e) => setNewAddress({ ...newAddress, stateProvince: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Postal Code</label>
                          <input 
                            type="text" 
                            placeholder="e.g. M5J 2T2"
                            value={newAddress.postalCode}
                            onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Country</label>
                          <input 
                            type="text" 
                            value={newAddress.country}
                            onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input 
                          type="checkbox" 
                          id="defaultAddrCheck"
                          checked={newAddress.isDefault}
                          onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                          className="accent-[#D4A520]"
                        />
                        <label htmlFor="defaultAddrCheck" className="text-xs text-[#888] cursor-pointer">Set as default shipping/billing address</label>
                      </div>

                      <button 
                        type="submit"
                        className="align-self-start px-6 py-3 border border-[#D4A520] text-[#D4A520] hover:bg-[#D4A520] hover:text-[#0A0A0A] text-xs font-bold uppercase transition-all flex items-center gap-2"
                      >
                        <MapPin size={14} /> Add Address
                      </button>
                    </form>
                  </div>

                  {/* List of Addresses */}
                  <h2 className="font-sans font-[900] text-xl uppercase tracking-wider mb-6 text-white">
                    Addresses Catalog
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {addresses.length === 0 ? (
                      <div className="text-xs text-[#666] uppercase py-4 col-span-2">No addresses cataloged in database file.</div>
                    ) : (
                      addresses.map(a => (
                        <div key={a.id} className="border border-[#222] p-6 flex flex-col justify-between relative bg-[rgba(0,0,0,0.1)]">
                          <div>
                            <div className="flex justify-between items-start mb-4">
                              <span className="text-[0.65rem] uppercase text-[#666] font-mono">ADDR // ID: {a.id.substring(0, 8).toUpperCase()}</span>
                              {a.is_default === 1 && (
                                <span className="border border-[#50e3c2] text-[#50e3c2] text-[0.6rem] px-2 py-0.5 uppercase font-bold">Default</span>
                              )}
                            </div>
                            <div className="text-white text-sm font-sans font-semibold uppercase">{a.address_line1}</div>
                            {a.address_line2 && <div className="text-xs text-[#888] mt-1">{a.address_line2}</div>}
                            <div className="text-xs text-[#888] mt-1">{a.city}, {a.state_province} {a.postal_code}</div>
                            <div className="text-xs text-[#666] mt-1 uppercase font-bold">{a.country}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* FAVOURITES TAB */}
              {activeTab === "favourites" && (
                <section className="space-y-6">
                  <div>
                    <h1 className="font-sans font-[900] text-[2.5rem] tracking-[-0.04em] uppercase border-b border-[#222] pb-4 mb-8 text-white">
                      Saved_Favourites
                    </h1>
                    <p className="text-xs text-[#888] uppercase tracking-wider mb-6">
                      Toggle favourites for dishes on the menu
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {menuItems.map(item => {
                      const isFav = favourites.includes(item.name);
                      return (
                        <div 
                          key={item.id} 
                          className="border border-[#222] p-6 bg-[rgba(0,0,0,0.2)] flex justify-between items-center hover:border-[#D4A520] transition-colors"
                        >
                          <div>
                            <div className="font-sans font-bold text-lg text-white">{item.name}</div>
                          </div>
                          <button 
                            onClick={() => handleToggleFavourite(item.name)}
                            className={cn(
                              "px-4 py-2 border text-xs font-bold uppercase transition-all tracking-wider",
                              isFav 
                                ? "bg-[#D4A520] text-black border-[#D4A520]" 
                                : "border-[#444] text-[#888] hover:border-white hover:text-white"
                            )}
                          >
                            {isFav ? "Saved" : "Save dish"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* SETTINGS TAB */}
              {activeTab === "settings" && (
                <div>
                  <h1 className="font-sans font-[900] text-6xl uppercase tracking-[-0.05em] mb-12 border-b border-[#222] pb-4">
                    SETTINGS
                  </h1>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* Profile Settings */}
                    <div className="border border-[#222] p-8">
                      <h2 className="font-sans font-[900] text-xl uppercase tracking-wider mb-6 text-[#D4A520] flex items-center gap-2">
                        <User size={18} /> Update Profile
                      </h2>
                      <form onSubmit={handleUpdateProfile} className="flex flex-col gap-6">
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Email (Non-Editable)</label>
                          <input 
                            type="text" 
                            value={profile.email} 
                            disabled
                            className="bg-transparent border-b border-[#222] text-[#555] text-xs py-2 outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="flex flex-col gap-2">
                            <label className="text-[0.65rem] text-[#666] uppercase font-bold">First Name</label>
                            <input 
                              type="text" 
                              value={profile.firstName}
                              onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                              className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                            />
                          </div>
                          <div className="flex flex-col gap-2">
                            <label className="text-[0.65rem] text-[#666] uppercase font-bold">Last Name</label>
                            <input 
                              type="text" 
                              value={profile.lastName}
                              onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                              className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                            />
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Avatar URL</label>
                          <input 
                            type="text" 
                            placeholder="https://example.com/avatar.jpg"
                            value={profile.avatarUrl}
                            onChange={(e) => setProfile({ ...profile, avatarUrl: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>

                        <button 
                          type="submit"
                          className="align-self-start px-6 py-3 border border-[#D4A520] text-[#D4A520] hover:bg-[#D4A520] hover:text-[#0A0A0A] text-xs font-bold uppercase transition-all"
                        >
                          Save Changes
                        </button>
                      </form>
                    </div>

                    {/* Security Settings */}
                    <div className="border border-[#222] p-8">
                      <h2 className="font-sans font-[900] text-xl uppercase tracking-wider mb-6 text-[#D4A520] flex items-center gap-2">
                        <Lock size={18} /> Update Password
                      </h2>
                      <form onSubmit={handleUpdatePassword} className="flex flex-col gap-6">
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Current Password</label>
                          <input 
                            type="password" 
                            value={passwordState.currentPassword}
                            onChange={(e) => setPasswordState({ ...passwordState, currentPassword: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">New Password</label>
                          <input 
                            type="password" 
                            value={passwordState.newPassword}
                            onChange={(e) => setPasswordState({ ...passwordState, newPassword: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[0.65rem] text-[#666] uppercase font-bold">Confirm New Password</label>
                          <input 
                            type="password" 
                            value={passwordState.confirmPassword}
                            onChange={(e) => setPasswordState({ ...passwordState, confirmPassword: e.target.value })}
                            className="bg-transparent border-b border-[#222] text-white text-xs py-2 outline-none focus:border-[#D4A520]"
                          />
                        </div>

                        <button 
                          type="submit"
                          className="align-self-start px-6 py-3 border border-[#D4A520] text-[#D4A520] hover:bg-[#D4A520] hover:text-[#0A0A0A] text-xs font-bold uppercase transition-all"
                        >
                          Change Password
                        </button>
                      </form>
                    </div>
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
