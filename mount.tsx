
import React from 'react';
import { createRoot } from 'react-dom/client';
import { TravelCard } from './components/ui/travel-card';
import { FaqSection } from './components/ui/faq-section';
import { FocusRail } from './components/ui/focus-rail';
import { AdminDashboard } from './components/admin-dashboard';
import { UserDashboard } from './components/user-dashboard';

declare global {
  interface Window {
    openQtyModal: (name: string, price: number, desc: string, cardImg: any, btn: any) => void;
  }
}

// Menu Cards
const dcards = document.querySelectorAll('.dcard');
dcards.forEach((card) => {
  const addSlide = card.querySelector('.add-slide');
  if (!addSlide) return;

  const name = addSlide.getAttribute('data-name') || card.querySelector('.dcard-name')?.textContent || '';
  const priceStr = addSlide.getAttribute('data-price') || card.querySelector('.dcard-price')?.textContent?.replace('$', '') || '0';
  const price = parseFloat(priceStr);
  const desc = card.querySelector('.dcard-desc')?.textContent || '';
  const imgEl = card.querySelector('.dcard-img-el');
  const cardImg = imgEl ? imgEl.getAttribute('src') || '' : '';

  // Wipe out the dcard's CSS to turn it into a naked grid cell
  const origDataCat = card.getAttribute('data-cat');
  const origDataCat2 = card.getAttribute('data-cat2');
  
  card.style.background = 'transparent';
  card.style.border = 'none';
  card.style.padding = '0';
  card.style.boxShadow = 'none';

  const root = createRoot(card);
  root.render(
    <TravelCard 
      imageUrl={cardImg}
      imageAlt={name}
      title={name}
      location="Lasgidi Tingz Kitchen"
      overview={desc}
      price={price}
      pricePeriod=""
      onBookNow={() => {
        if (window.openQtyModal) {
          const imgDom = card.querySelector('.dcard-img-el');
          const plasticBtnDom = card.querySelector('.plastic-button');
          window.openQtyModal(name, price, desc, imgDom || card, plasticBtnDom || card);
        }
      }} 
    />
  );
});

// FAQ Section
const faqNode = document.getElementById('faqWrap');
if (faqNode) {
  const root = createRoot(faqNode);
  root.render(<FaqSection />);
}

// Focus Rail Showcase Items
const focusRailItems = [
  {
    id: 1,
    title: "Asun Spaghetti",
    description: "Smoky, spicy spaghetti tossed with our signature Asun and rich Lagos-style pepper sauce. Served in a 1 Litre Bowl.",
    imageSrc: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=700&q=80",
    href: "menu.html",
    meta: "$18 CAD · Signature"
  },
  {
    id: 2,
    title: "Asun Pasta",
    description: "Rich penne pasta tossed in our fiery house-made Asun sauce with sautéed bell peppers and slow-roasted goat meat. Served in a 1 Litre Bowl.",
    imageSrc: "asun-pasta.jpg",
    href: "menu.html",
    meta: "$18 CAD · Hot & Spicy"
  },
  {
    id: 3,
    title: "Concoction Rice",
    description: "Traditional Lagos village-style rice cooked with palm oil, locust beans (iru), dried fish, and local spices. Served in a 1 Litre Bowl.",
    imageSrc: "concoction-rice.jpg",
    href: "menu.html",
    meta: "$16 CAD · Village Style"
  },
  {
    id: 4,
    title: "Asun Tray - Small",
    description: "Slow-roasted spicy goat meat tray, perfect for small gatherings. Serves 4-6 people.",
    imageSrc: "asun-tray-small.jpg",
    href: "menu.html",
    meta: "$100 CAD · Catering"
  },
  {
    id: 5,
    title: "Asun Tray - Large",
    description: "Double portion of our legendary chopped Asun goat meat with spicy pepper base. Serves 8-10 people.",
    imageSrc: "asun.png",
    href: "menu.html",
    meta: "$150 CAD · Catering"
  },
  {
    id: 6,
    title: "Asun Tray - Party",
    description: "Mega catering tray of authentic, smoke-infused peppered goat meat. Serves 15+ people.",
    imageSrc: "asun-party-tray.png",
    href: "menu.html",
    meta: "$200 CAD · Feast"
  },
  {
    id: 7,
    title: "Fried Yam & Sauce",
    description: "Golden crispy fried yam slices served with our rich, spicy bell pepper and tomato stew. Serves 6-8 people.",
    imageSrc: "fried-yam-sauce.jpg",
    href: "menu.html",
    meta: "$60 CAD · Crispy"
  },
  {
    id: 8,
    title: "Refreshed Zobo - 2L",
    description: "Chilled, premium hibiscus flower brew infused with pineapple, ginger, and cloves. Served in a 2 Litres container.",
    imageSrc: "refreshed-zobo-2l.jpg",
    href: "menu.html",
    meta: "$15 CAD · Beverage"
  }
];

// Mount Focus Rail on Index page
const focusRailNode = document.getElementById('focusRailWrap');
if (focusRailNode) {
  const root = createRoot(focusRailNode);
  root.render(<FocusRail items={focusRailItems} autoPlay={true} />);
}

// Mount Admin Dashboard
const adminNode = document.getElementById('admin-root');
if (adminNode) {
  const root = createRoot(adminNode);
  root.render(<AdminDashboard />);
}

// Mount User Dashboard
const userNode = document.getElementById('user-root');
if (userNode) {
  const root = createRoot(userNode);
  root.render(<UserDashboard />);
}


