import React, { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Clock3, Instagram, MapPin, Menu, Phone, ShoppingBag, Sparkles, X } from "lucide-react";
import "./App.css";
import sandwichImage from "./assets/bhaucha-dhakka-shop.png";

const foodImage = sandwichImage;
const foodClose = "https://images.unsplash.com/photo-1559561722-2f539320fa5e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1OTV8MHwxfHNlYXJjaHwxfHxJbmRpYW4lMjBzdHJlZXQlMjBmb29kfGVufDB8fHxyZWR8MTc4NzIzNjUwNHww&ixlib=rb-4.1.0&q=85";
const coffeeImage = "https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=1200";
const coffeeClose = "https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg?auto=compress&cs=tinysrgb&w=900";

const foodMenu = [
  { category: "Bhau's Special", items: [["मिसळ पाव", "Sprouted legumes, farsan, coriander & onion", "₹90"], ["SPL Amul Butter Pav Bhaji", "Fresh vegetables with generous Amul butter", "₹100 / ₹150"], ["Amul Butter Pav Jodi", "Two toasted pav with Amul butter", "₹50"]] },
  { category: "Little Bites", items: [["Veg Maggi", "A spicy, cheesy comfort bowl", "₹60"], ["Veg Cheese Maggi", "Noodles, vegetables and melted cheese", "₹75"], ["Red Sauce Pasta", "Creamy tomato sauce, served hot", "₹120"], ["White Sauce Pasta", "Silky sauce with a cheesy finish", "₹120"]] },
  { category: "Sandwiches", items: [["Plain Chutney Sandwich", "Fresh vegetables and house chutney", "₹50"], ["Cold Cucumber Sandwich", "Cucumber, cream and chilled seasoning", "₹60"], ["Cheese Chutney Grilled Sandwich", "Grilled, toasted and gloriously gooey", "₹70"], ["Corn Cheese Grilled Sandwich", "Sweet corn, vegetables and cheese", "₹95"]] },
  { category: "Pizza Ka Majja", items: [["Bread Pizza", "Crunchy bread base, sauce and cheese", "₹70"], ["Maharashtrian Pizza", "Tomato sauce, cheese and local spice", "₹120"], ["Veg Farmhouse Pizza", "Fresh vegetables, mushroom and cheese", "₹149"], ["Corn Cheese Pizza", "Golden corn baked with rich cheese", "₹149"]] },
];
const coffeeMenu = [
  { category: "Coffee", items: [["Espresso", "A strong little shot, made by going straight through", "₹79"], ["Café Americano", "An espresso drink made bold and smooth", "₹89"], ["Cappuccino", "Espresso with steamed milk and foam", "₹90"], ["Café Latte", "An espresso-based coffee with steamed milk", "₹109"], ["Café Mocha", "Espresso, chocolate and rich steamed milk", "₹119"]] },
  { category: "Cold Dessert Coffee", items: [["Café Frappe", "Classic iced coffee blended with ice cream", "₹129"], ["Hazelnut Frappe", "Hazelnut syrup, ice cream and whipped cream", "₹139"], ["Caramel Frappe", "Smooth caramel, coffee and sweet cream", "₹139"], ["Mocha Frappe", "Chocolate-coffee comfort, served cold", "₹139"], ["Irish Caramel Frappe", "A lush caramel coffee with whipped cream", "₹159"]] },
  { category: "Smoothies", items: [["Crunchy Oreo Smoothie", "Ice cream, Oreo cookies and chocolate", "₹139"], ["Strawberry Smoothie", "Fresh strawberry and creamy ice cream", "₹139"], ["Alphonso Mango Smoothie", "Mango sunshine in a glass", "₹139"], ["Chocolate Brownie Smoothie", "Brownie pieces, chocolate and ice cream", "₹159"], ["Brownie Cookie Smoothie", "Brownie, cookie and chocolate sauce", "₹159"]] },
  { category: "Hot Teas & Coco", items: [["Assam Tea", "Strong black tea brewed with milk", "₹79"], ["Green Tea", "Light, clean and soothing", "₹79"], ["Lemon Ginger Honey Tea", "Fresh ginger, lemon and honey", "₹89"], ["Traditional Hot Chocolate", "Classic chocolate made with milk", "₹99"], ["Hazelnut Hot Chocolate", "Smooth hot chocolate with hazelnut", "₹139"]] },
];

function LogoSlot({ coffee = false }) { return <div className={`logo-slot ${coffee ? "coffee-logo" : "food-logo"}`} data-testid={coffee ? "street-coffee-logo-slot" : "bhau-logo-slot"}><span>{coffee ? "STREET" : "हॉटेल"}</span><strong>{coffee ? "COFFEE" : "भाऊचा धक्का"}</strong><small>{coffee ? "COFFEE • SMOOTHIE • DESSERTS" : "गरम • तिखट • झकास"}</small></div>; }

function MenuList({ mode }) {
  const groups = mode === "food" ? foodMenu : coffeeMenu;
  return <div className={`menu-list ${mode}-menu`} data-testid={`${mode}-menu-list`}>
    {groups.map((group) => <section className="menu-group" key={group.category} data-testid={`menu-category-${group.category.toLowerCase().replaceAll(" ", "-")}`}>
      <h3>{group.category}</h3>{group.items.map(([name, desc, price]) => <div className="menu-item menu-item-animated" key={name} data-testid={`menu-item-${name.toLowerCase().replaceAll(" ", "-")}`}><div><h4>{name}</h4><p>{desc}</p></div><b data-testid={`menu-price-${name.toLowerCase().replaceAll(" ", "-")}`}>{price}</b></div>)}
    </section>)}
  </div>;
}

function App() {
  const [mode, setMode] = useState("food");
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeCoffee = mode === "coffee";
  useEffect(() => {
    document.title = "भाऊचा धक्का × Street Coffee";
    const description = document.querySelector('meta[name="description"]') || document.head.appendChild(document.createElement("meta"));
    description.setAttribute("name", "description");
    description.setAttribute("content", "One address, two distinct worlds: Marathi street food at भाऊचा धक्का and coffee culture at Street Coffee.");
  }, []);

  useEffect(() => {
    const elements = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);
  const currentMenu = useMemo(() => activeCoffee ? coffeeMenu : foodMenu, [activeCoffee]);
  const scrollTo = (id) => { document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); setMobileOpen(false); };
  return <div className={`site ${activeCoffee ? "coffee-active" : "food-active"}`} data-testid="dual-brand-site">
    <div className="grain" aria-hidden="true" />
    <header className="nav" data-testid="site-navigation"><a className="nav-mark" href="#top" data-testid="nav-brand-link"><span>भाऊचा धक्का</span><b>×</b><span>Street Coffee</span></a><nav className={mobileOpen ? "open" : ""} data-testid="desktop-navigation"><button onClick={() => scrollTo("portals")} data-testid="nav-two-brands">TWO BRANDS</button><button onClick={() => scrollTo("menu")} data-testid="nav-menu">MENU</button><button onClick={() => scrollTo("same-place")} data-testid="nav-about">ABOUT</button><button onClick={() => scrollTo("visit")} data-testid="nav-visit">VISIT</button><button onClick={() => scrollTo("visit")} data-testid="nav-contact">CONTACT</button></nav><div className="nav-actions"><button className="mini-switch" onClick={() => setMode(activeCoffee ? "food" : "coffee")} data-testid="nav-brand-switcher"><span className={!activeCoffee ? "active" : ""}>भाऊ</span><i>↔</i><span className={activeCoffee ? "active" : ""}>COFFEE</span></button><button className="menu-toggle" onClick={() => setMobileOpen(!mobileOpen)} data-testid="mobile-menu-toggle" aria-label="Toggle navigation">{mobileOpen ? <X /> : <Menu />}</button></div></header>

    <main id="top"><section className="hero" data-testid="hero-section"><div className="hero-copy reveal visible"><p className="eyebrow"><span className="live-dot" /> OPEN FOR THE NEXT CRAVING</p><h1 className="hero-title-reveal">One space.<br /><em>Two moods.</em></h1><p className="hero-lede">A loud local kitchen and a restless coffee counter, sharing one address in the city.</p><div className="hero-actions"><button className="solid-button" onClick={() => scrollTo("menu")} data-testid="hero-menu-button">EXPLORE THE MENU <ArrowDownRight size={16} /></button><span className="hero-note">ONE ADDRESS<br /><b>COME HUNGRY</b></span></div></div><div className="hero-stamp" data-testid="hero-sticker"><Sparkles size={15} /> TWO BRANDS<br /><b>ONE EXPERIENCE</b></div><div className="hero-image-wrap reveal reveal-delay-1 visible"><img src={activeCoffee ? coffeeImage : foodImage} alt={activeCoffee ? "Fresh coffee being poured" : "Indian street food being prepared"} data-testid="hero-image" /><div className="image-caption">{activeCoffee ? "BREW IT." : "खाऊया!"}</div></div></section>

    <section className="portals" id="portals" data-testid="brand-portals"><div className="section-intro reveal"><p className="eyebrow"></p><h2>Different cravings.<br /><span>Same front door.</span></h2></div><div className="portal-grid reveal reveal-delay-1"><button className="portal food-portal" onClick={() => { setMode("food"); scrollTo("menu"); }} data-testid="food-brand-portal"><div className="portal-top"><LogoSlot /><span className="portal-arrow"><ArrowUpRight /></span></div><div className="portal-photo"><img src={foodClose} alt="Colourful Indian street food" loading="lazy" /></div><div className="portal-bottom"><span>01 / STREET FOOD</span><strong>भूक लागली?<br />बाकी सगळं नंतर.</strong><small>ENTER FOOD MODE →</small></div></button><button className="portal coffee-portal" onClick={() => { setMode("coffee"); scrollTo("menu"); }} data-testid="coffee-brand-portal"><div className="portal-top"><LogoSlot coffee /><span className="portal-arrow"><ArrowUpRight /></span></div><div className="portal-photo"><img src={coffeeClose} alt="Coffee with foam art" loading="lazy" /></div><div className="portal-bottom"><span>02 / COFFEE CULTURE</span><strong>Coffee for<br /><i>the restless.</i></strong><small>ENTER COFFEE MODE →</small></div></button></div></section>

    <section className="manifesto" id="same-place" data-testid="same-place-section"><span className="side-note"></span><div><p className="eyebrow">YOUR DAY, TWO WAYS</p><h2>Breakfast?<br /><b>भाऊचा धक्का.</b><br />Coffee?<br /><i>STREET COFFEE.</i></h2></div><div className="map-card"><div className="map-lines"><span>ONE LOCATION</span><div className="map-pin"><MapPin size={21} /></div><div className="map-line line-a" /><div className="map-line line-b" /></div><p>Two distinct stops,<br />one memorable detour.</p><a href="https://maps.google.com/?q=Your+Address" target="_blank\" rel="noreferrer" data-testid="same-place-maps-link">OPEN THE MAP <ArrowUpRight size={14} /></a></div></section>

    <section className="signature" data-testid="signature-section"><div className="section-intro reveal"><p className="eyebrow"></p><h2>Worth the<br /><span>detour.</span></h2></div><div className="signature-grid reveal reveal-delay-1"><article className="sig-food" data-testid="food-signature-item"><img src={foodImage} alt="Hot pav bhaji and street food" loading="lazy" /><div><span>Bhau&apos;s signature</span><h3>गरम.<br />तिखट.<br /><i>झकास.</i></h3><b>Amul Butter Pav Bhaji <small>₹100 / ₹150</small></b></div></article><article className="sig-coffee" data-testid="coffee-signature-item"><img src={coffeeImage} alt="Coffee in a ceramic cup" loading="lazy" /><div><span>Street Coffee / daily ritual</span><h3>Good coffee.<br /><i>No ceremony.</i></h3><b>Hazelnut Frappe <small>₹139</small></b></div></article></div></section>

    <section className="menu-section" id="menu" data-testid="menu-section"><div className="menu-head reveal"><div><p className="eyebrow"></p><h2>{activeCoffee ? "Slow down." : "Come hungry."}</h2><p className="menu-sub">{activeCoffee ? "Coffee, desserts and little detours for the in-between hours." : "Big flavours, local favourites, and a little extra butter."}</p></div><div className="mode-toggle" role="group" aria-label="Menu mode"><button className={!activeCoffee ? "selected" : ""} onClick={() => setMode("food")} aria-pressed={!activeCoffee} data-testid="food-mode-button">FOOD MODE</button><button className={activeCoffee ? "selected" : ""} onClick={() => setMode("coffee")} aria-pressed={activeCoffee} data-testid="coffee-mode-button">COFFEE MODE</button></div></div><div className="menu-rule reveal reveal-delay-1"><span>{activeCoffee ? "STREET COFFEE / MENU" : "भाऊचा धक्का / MENU"}</span><span>{currentMenu.reduce((n, g) => n + g.items.length, 0)} GOOD THINGS</span></div><div key={mode} className="menu-list-animated"><MenuList mode={mode} /></div></section>

    <section className="visit" id="visit" data-testid="visit-section"><div className="reveal"><p className="eyebrow"></p><h2>Make a<br /><i>day</i> of it.</h2><p className="visit-copy">Start with something spicy. Finish with something iced. The best plans are usually this simple.</p></div><div className="visit-details reveal reveal-delay-1"><div className="detail"><MapPin size={18} /><div><small>ADDRESS</small><strong data-testid="placeholder-address">Shinde plaza, JSPM College Rd, Narhe.</strong></div></div><div className="detail"><Clock3 size={18} /><div><small>OPENING HOURS</small><strong data-testid="placeholder-hours">8:00 am to 11:00 pm</strong></div></div><div className="visit-buttons"><a href="tel:+910000000000" data-testid="call-button"><Phone size={16} /> CALL US</a><a href="https://wa.me/910000000000" target="_blank" rel="noreferrer" data-testid="whatsapp-button">WHATSAPP <ArrowUpRight size={14} /></a><a href="https://maps.google.com/?q=Your+Address" target="_blank" rel="noreferrer" data-testid="maps-button"><MapPin size={16} /> GET DIRECTIONS</a><a href="#" onClick={(e) => e.preventDefault()} data-testid="order-button"><ShoppingBag size={16} /> ORDER ONLINE <small>[LINK PENDING]</small></a></div></div></section></main>

    <footer className="footer" data-testid="site-footer"><div className="footer-brand"><LogoSlot /><span className="times">×</span><LogoSlot coffee /></div><div className="footer-links"><span>ONE SPACE. TWO IDENTITIES.</span><a href="#menu" data-testid="footer-menu-link">MENU</a><a href="#visit" data-testid="footer-visit-link">VISIT</a><a href="#" data-testid="footer-instagram-link"><Instagram size={15} /> INSTAGRAM</a></div><p className="footer-bottom">MADE FOR THE HUNGRY & THE RESTLESS / © 2026</p></footer>
  </div>;
}

export default App;

