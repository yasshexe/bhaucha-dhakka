
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownRight, ArrowUpRight, Clock3, Instagram, MapPin, Menu,
  Phone, ShoppingBag, Sparkles, X, Plus, Minus, Trash2, CheckCircle2
} from "lucide-react";
import "./App.css";
import sandwichImage from "./assets/bhaucha-dhakka-shop.png";
import KitchenDisplay from "./KitchenDisplay";

const foodImage = sandwichImage;
const foodClose = "https://images.unsplash.com/photo-1559561722-2f539320fa5e?auto=format&fit=crop&w=1000&q=85";
const coffeeImage = "https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=1200";
const coffeeClose = "https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg?auto=compress&cs=tinysrgb&w=900";

const coffeeMenu = [
  { category: "Coffee", items: [
    ["Espresso", "A strong little shot, made by going straight through", "₹79"],
    ["Café Americano", "An espresso drink made bold and smooth", "₹89"],
    ["Cappuccino", "Espresso with steamed milk and foam", "₹90"],
    ["Café Latte", "An espresso-based coffee with steamed milk", "₹109"],
    ["Café Mocha", "Espresso, chocolate and rich steamed milk", "₹119"]
  ]},
  { category: "Cold Dessert Coffee", items: [
    ["Café Frappe", "Classic iced coffee blended with ice cream", "₹129"],
    ["Hazelnut Frappe", "Hazelnut syrup, ice cream and whipped cream", "₹139"],
    ["Caramel Frappe", "Smooth caramel, coffee and sweet cream", "₹139"],
    ["Mocha Frappe", "Chocolate-coffee comfort, served cold", "₹139"],
    ["Irish Caramel Frappe", "A lush caramel coffee with whipped cream", "₹159"]
  ]},
  { category: "Smoothies", items: [
    ["Crunchy Oreo Smoothie", "Ice cream, Oreo cookies and chocolate", "₹139"],
    ["Strawberry Smoothie", "Fresh strawberry and creamy ice cream", "₹139"],
    ["Alphonso Mango Smoothie", "Mango sunshine in a glass", "₹139"],
    ["Chocolate Brownie Smoothie", "Brownie pieces, chocolate and ice cream", "₹159"],
    ["Brownie Cookie Smoothie", "Brownie, cookie and chocolate sauce", "₹159"]
  ]},
  { category: "Hot Teas & Coco", items: [
    ["Assam Tea", "Strong black tea brewed with milk", "₹79"],
    ["Green Tea", "Light, clean and soothing", "₹79"],
    ["Lemon Ginger Honey Tea", "Fresh ginger, lemon and honey", "₹89"],
    ["Traditional Hot Chocolate", "Classic chocolate made with milk", "₹99"],
    ["Hazelnut Hot Chocolate", "Smooth hot chocolate with hazelnut", "₹139"]
  ]}
];

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api"
).replace(/\/$/, "");

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function LogoSlot({ coffee = false }) {
  return (
    <div className={`logo-slot ${coffee ? "coffee-logo" : "food-logo"}`}>
      <span>{coffee ? "STREET" : "हॉटेल"}</span>
      <strong>{coffee ? "COFFEE" : "भाऊचा धक्का"}</strong>
      <small>{coffee ? "COFFEE • SMOOTHIE • DESSERTS" : "गरम • तिखट • झकास"}</small>
    </div>
  );
}

function MenuList({ mode, groups, onAdd, cart }) {
  return (
    <div className={`menu-list ${mode}-menu`} data-testid={`${mode}-menu-list`}>
      {groups.map((group) => (
        <section className="menu-group" key={group.category}>
          <h3>{group.category}</h3>

          {group.items.map((item, index) => {
            const isDatabaseItem = typeof item === "object" && !Array.isArray(item);
            const name = isDatabaseItem ? item.name : item[0];
            const description = isDatabaseItem ? item.desc : item[1];
            const price = isDatabaseItem ? item.price : item[2];
            const quantity = isDatabaseItem
              ? cart.find((cartItem) => cartItem.id === item.id)?.quantity || 0
              : 0;

            return (
              <div className="menu-item menu-item-animated" key={isDatabaseItem ? item.id : name || index}>
                <div>
                  <h4>{name}</h4>
                  <p>{description}</p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <b>{isDatabaseItem ? money(price) : price}</b>

                  {isDatabaseItem && (
                    <button
                      type="button"
                      onClick={() => onAdd(item)}
                      aria-label={`Add ${name} to cart`}
                      style={{
                        border: "1px solid currentColor",
                        borderRadius: 30,
                        padding: "7px 12px",
                        background: "transparent",
                        cursor: "pointer",
                        fontWeight: 700
                      }}
                    >
                      {quantity ? `ADD + (${quantity})` : "ADD +"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}

function App() {
  const isKitchenDisplay = new URLSearchParams(window.location.search).get("kds") === "1";
  const [mode, setMode] = useState("food");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [apiFoodMenu, setApiFoodMenu] = useState([]);
  const [branchId, setBranchId] = useState("");
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState("");

  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderType, setOrderType] = useState("TAKEAWAY");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [tableToken, setTableToken] = useState("");
  const [tableName, setTableName] = useState("");
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState(null);
  

  // Keep the same idempotency key when retrying a failed network request.
  const pendingOrderKey = useRef(null);

  const activeCoffee = mode === "coffee";

  useEffect(() => {
    document.title = "भाऊचा धक्का × Street Coffee";

    const description =
      document.querySelector('meta[name="description"]') ||
      document.head.appendChild(document.createElement("meta"));

    description.setAttribute("name", "description");
    description.setAttribute(
      "content",
      "One address, two distinct worlds: Marathi street food at भाऊचा धक्का and coffee culture at Street Coffee."
    );
  }, []);

  // Load food menu from the backend.
  useEffect(() => {
    let cancelled = false;

    async function loadMenu() {
      try {
        setMenuLoading(true);
        setMenuError("");

        const response = await fetch(
          `${API_BASE}/menu/bhaucha-dhakka/main-branch`
        );

        if (!response.ok) {
          throw new Error("Unable to load the food menu.");
        }

        const data = await response.json();

        if (cancelled) return;

        setBranchId(data.branch?.id || "");

        setApiFoodMenu(
          (data.categories || []).map((category) => ({
            category: category.name,
            items: (category.items || []).map((item) => ({
              id: item.id,
              name: item.name,
              desc: item.description || "",
              price: Number(item.price)
            }))
          }))
        );
      } catch (error) {
        if (!cancelled) setMenuError(error.message);
      } finally {
        if (!cancelled) setMenuLoading(false);
      }
    }

    loadMenu();

    return () => {
      cancelled = true;
    };
  }, []);

  // Read and validate a table token from the QR URL: ?table=TOKEN
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("table");

    if (!token) return;

    let cancelled = false;

    async function resolveTable() {
      try {
        setTableLoading(true);
        setTableError("");

        const response = await fetch(
          `${API_BASE}/tables/qr/${encodeURIComponent(token)}`
        );

        const data = await response.json();

        if (!response.ok || !data.table || !data.branch) {
          throw new Error("This table QR code is invalid or inactive.");
        }

        if (cancelled) return;

        setTableToken(token);
        setTableName(data.table.name || "");
        setBranchId(data.branch.id);
        setOrderType("DINE_IN");
      } catch (error) {
        if (!cancelled) {
          setTableToken("");
          setTableName("");
          setTableError(error.message);
        }
      } finally {
        if (!cancelled) setTableLoading(false);
      }
    }

    resolveTable();

    return () => {
      cancelled = true;
    };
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

  const currentMenu = useMemo(
    () => (activeCoffee ? coffeeMenu : apiFoodMenu),
    [activeCoffee, apiFoodMenu]
  );

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMobileOpen(false);
  };

  const addToCart = (item) => {
    setCart((current) => {
      const existing = current.find((cartItem) => cartItem.id === item.id);

      if (existing) {
        return current.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }

      return [...current, { ...item, quantity: 1 }];
    });

    setCartOpen(true);
  };

  const updateQuantity = (id, change) => {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((current) => current.filter((item) => item.id !== id));
  };

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  );

  const openCheckout = () => {
    setCartOpen(false);
    setOrderError("");
    setCheckoutOpen(true);
  };

  const submitOrder = async (event) => {
    event.preventDefault();

    if (!cart.length || !branchId) {
      setOrderError("Your cart is empty or restaurant details are unavailable.");
      return;
    }

    if (orderType === "DINE_IN" && !tableToken) {
      setOrderError("Please scan a valid table QR code to place a dine-in order.");
      return;
    }

    if (orderType === "TAKEAWAY") {
      if (customerName.trim().length < 2) {
        setOrderError("Please enter your name.");
        return;
      }

      if (!/^\d{10}$/.test(customerPhone.trim())) {
        setOrderError("Enter a valid 10-digit mobile number.");
        return;
      }
    }

    setOrderLoading(true);
    setOrderError("");

    if (!pendingOrderKey.current) {
      pendingOrderKey.current = crypto.randomUUID();
    }

    try {
      const payload = {
        branchId,
        type: orderType,
        ...(orderType === "DINE_IN"
          ? { tableToken }
          : {
              customerName: customerName.trim(),
              customerPhone: customerPhone.trim()
            }),
        paymentMethod: "COUNTER",
        idempotencyKey: pendingOrderKey.current,
        notes: orderNotes.trim() || undefined,
        items: cart.map((item) => ({
          menuItemId: item.id,
          quantity: item.quantity
        }))
      };

      const response = await fetch(`${API_BASE}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Unable to place your order."
        );
      }

      setOrderSuccess(data);
      setCart([]);
      setCheckoutOpen(false);
      setCartOpen(false);
      setOrderNotes("");
      pendingOrderKey.current = null;
    } catch (error) {
      setOrderError(error.message || "Something went wrong.");
    } finally {
      setOrderLoading(false);
    }
  };

  if (isKitchenDisplay) {
    return <KitchenDisplay />;
  }

  return (
    <div className={`site ${activeCoffee ? "coffee-active" : "food-active"}`} data-testid="dual-brand-site">
      <div className="grain" aria-hidden="true" />

      <header className="nav" data-testid="site-navigation">
        <a className="nav-mark" href="#top">
          <span>भाऊचा धक्का</span><b>×</b><span>Street Coffee</span>
        </a>

        <nav className={mobileOpen ? "open" : ""}>
          <button onClick={() => scrollTo("portals")}>TWO BRANDS</button>
          <button onClick={() => scrollTo("menu")}>MENU</button>
          <button onClick={() => scrollTo("same-place")}>ABOUT</button>
          <button onClick={() => scrollTo("visit")}>VISIT</button>
          <button onClick={() => scrollTo("visit")}>CONTACT</button>
        </nav>

        <div className="nav-actions">
          <button
            className="mini-switch"
            onClick={() => setMode(activeCoffee ? "food" : "coffee")}
          >
            <span className={!activeCoffee ? "active" : ""}>भाऊ</span>
            <i>↔</i>
            <span className={activeCoffee ? "active" : ""}>COFFEE</span>
          </button>

          <button
            onClick={() => setCartOpen(true)}
            aria-label="Open cart"
            style={{ position: "relative", background: "transparent", border: 0, cursor: "pointer" }}
          >
            <ShoppingBag size={21} />
            {cartCount > 0 && (
              <span style={{
                position: "absolute", top: -9, right: -9,
                background: "#d94b2b", color: "#fff",
                borderRadius: "50%", minWidth: 18, height: 18,
                fontSize: 11, display: "grid", placeItems: "center"
              }}>{cartCount}</span>
            )}
          </button>

          <button
            className="menu-toggle"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero" data-testid="hero-section">
          <div className="hero-copy reveal visible">
            <p className="eyebrow"><span className="live-dot" /> OPEN FOR THE NEXT CRAVING</p>
            <h1 className="hero-title-reveal">One space.<br /><em>Two moods.</em></h1>
            <p className="hero-lede">
              A loud local kitchen and a restless coffee counter, sharing one address in the city.
            </p>
            <div className="hero-actions">
              <button className="solid-button" onClick={() => scrollTo("menu")}>
                EXPLORE THE MENU <ArrowDownRight size={16} />
              </button>
              <span className="hero-note">ONE ADDRESS<br /><b>COME HUNGRY</b></span>
            </div>
          </div>

          <div className="hero-stamp">
            <Sparkles size={15} /> TWO BRANDS<br /><b>ONE EXPERIENCE</b>
          </div>

          <div className="hero-image-wrap reveal reveal-delay-1 visible">
            <img
              src={activeCoffee ? coffeeImage : foodImage}
              alt={activeCoffee ? "Fresh coffee being poured" : "Indian street food"}
            />
            <div className="image-caption">{activeCoffee ? "BREW IT." : "खाऊया!"}</div>
          </div>
        </section>

        <section className="portals" id="portals" data-testid="brand-portals">
          <div className="section-intro reveal">
            <h2>Different cravings.<br /><span>Same front door.</span></h2>
          </div>

          <div className="portal-grid reveal reveal-delay-1">
            <button className="portal food-portal" onClick={() => { setMode("food"); scrollTo("menu"); }}>
              <div className="portal-top">
                <LogoSlot />
                <span className="portal-arrow"><ArrowUpRight /></span>
              </div>
              <div className="portal-photo">
                <img src={foodClose} alt="Indian street food" loading="lazy" />
              </div>
              <div className="portal-bottom">
                <span>01 / STREET FOOD</span>
                <strong>भूक लागली?<br />बाकी सगळं नंतर.</strong>
                <small>ENTER FOOD MODE →</small>
              </div>
            </button>

            <button className="portal coffee-portal" onClick={() => { setMode("coffee"); scrollTo("menu"); }}>
              <div className="portal-top">
                <LogoSlot coffee />
                <span className="portal-arrow"><ArrowUpRight /></span>
              </div>
              <div className="portal-photo">
                <img src={coffeeClose} alt="Coffee with foam art" loading="lazy" />
              </div>
              <div className="portal-bottom">
                <span>02 / COFFEE CULTURE</span>
                <strong>Coffee for<br /><i>the restless.</i></strong>
                <small>ENTER COFFEE MODE →</small>
              </div>
            </button>
          </div>
        </section>

        <section className="manifesto" id="same-place" data-testid="same-place-section">
          <span className="side-note"></span>
          <div>
            <p className="eyebrow">YOUR DAY, TWO WAYS</p>
            <h2>Breakfast?<br /><b>भाऊचा धक्का.</b><br />Coffee?<br /><i>STREET COFFEE.</i></h2>
          </div>
          <div className="map-card">
            <div className="map-lines">
              <span>ONE LOCATION</span>
              <div className="map-pin"><MapPin size={21} /></div>
              <div className="map-line line-a" />
              <div className="map-line line-b" />
            </div>
            <p>Two distinct stops,<br />one memorable detour.</p>
            <a href="https://maps.google.com/?q=Shinde+Plaza+Narhe" target="_blank" rel="noreferrer">
              OPEN THE MAP <ArrowUpRight size={14} />
            </a>
          </div>
        </section>

        <section className="signature" data-testid="signature-section">
          <div className="section-intro reveal">
            <h2>Worth the<br /><span>detour.</span></h2>
          </div>
          <div className="signature-grid reveal reveal-delay-1">
            <article className="sig-food">
              <img src={foodImage} alt="Street food" loading="lazy" />
              <div>
                <span>Bhau&apos;s signature</span>
                <h3>गरम.<br />तिखट.<br /><i>झकास.</i></h3>
                <b>Amul Butter Pav Bhaji <small>₹100 / ₹150</small></b>
              </div>
            </article>
            <article className="sig-coffee">
              <img src={coffeeImage} alt="Coffee" loading="lazy" />
              <div>
                <span>Street Coffee / daily ritual</span>
                <h3>Good coffee.<br /><i>No ceremony.</i></h3>
                <b>Hazelnut Frappe <small>₹139</small></b>
              </div>
            </article>
          </div>
        </section>

        <section className="menu-section" id="menu" data-testid="menu-section">
          <div className="menu-head reveal">
            <div>
              <p className="eyebrow"></p>
              <h2>{activeCoffee ? "Slow down." : "Come hungry."}</h2>
              <p className="menu-sub">
                {activeCoffee
                  ? "Coffee, desserts and little detours for the in-between hours."
                  : "Big flavours, local favourites, and a little extra butter."}
              </p>
            </div>

            <div className="mode-toggle" role="group" aria-label="Menu mode">
              <button className={!activeCoffee ? "selected" : ""} onClick={() => setMode("food")}>
                FOOD MODE
              </button>
              <button className={activeCoffee ? "selected" : ""} onClick={() => setMode("coffee")}>
                COFFEE MODE
              </button>
            </div>
          </div>

          <div className="menu-rule reveal reveal-delay-1">
            <span>{activeCoffee ? "STREET COFFEE / MENU" : "भाऊचा धक्का / MENU"}</span>
            <span>
              {menuLoading && !activeCoffee
                ? "LOADING MENU"
                : `${currentMenu.reduce((n, group) => n + group.items.length, 0)} GOOD THINGS`}
            </span>
          </div>

          {menuLoading && !activeCoffee ? (
            <p style={{ padding: 20 }}>Loading food menu...</p>
          ) : menuError && !activeCoffee ? (
            <p style={{ padding: 20 }}>{menuError}</p>
          ) : (
            <div key={mode} className="menu-list-animated">
              <MenuList
                mode={mode}
                groups={currentMenu}
                onAdd={addToCart}
                cart={cart}
              />
            </div>
          )}
        </section>

        <section className="visit" id="visit" data-testid="visit-section">
          <div className="reveal">
            <p className="eyebrow"></p>
            <h2>Make a<br /><i>day</i> of it.</h2>
            <p className="visit-copy">
              Start with something spicy. Finish with something iced. The best plans are usually this simple.
            </p>
          </div>

          <div className="visit-details reveal reveal-delay-1">
            <div className="detail">
              <MapPin size={18} />
              <div><small>ADDRESS</small><strong>Shinde plaza, JSPM College Rd, Narhe.</strong></div>
            </div>
            <div className="detail">
              <Clock3 size={18} />
              <div><small>OPENING HOURS</small><strong>8:00 am to 11:00 pm</strong></div>
            </div>
            <div className="visit-buttons">
              <a href="tel:+919082926028"><Phone size={16} /> CALL US</a>
              <a href="https://wa.me/919082926028" target="_blank" rel="noreferrer">WHATSAPP <ArrowUpRight size={14} /></a>
              <a href="https://maps.google.com/?q=Shinde+Plaza+Narhe" target="_blank" rel="noreferrer">
                <MapPin size={16} /> GET DIRECTIONS
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer" data-testid="site-footer">
        <div className="footer-brand">
          <LogoSlot /><span className="times">×</span><LogoSlot coffee />
        </div>
        <div className="footer-links">
          <span>ONE SPACE. TWO IDENTITIES.</span>
          <a href="#menu">MENU</a>
          <a href="#visit">VISIT</a>
          <a href="#"><Instagram size={15} /> INSTAGRAM</a>
        </div>
        <p className="footer-bottom">MADE FOR THE HUNGRY & THE RESTLESS / © 2026</p>
      </footer>

      {/* CART DRAWER */}
      {cartOpen && (
        <div style={overlayStyle} onClick={() => setCartOpen(false)}>
          <div style={drawerStyle} onClick={(event) => event.stopPropagation()}>
            <div style={panelHeaderStyle}>
              <h2>Your cart ({cartCount})</h2>
              <button style={closeButtonStyle} onClick={() => setCartOpen(false)}><X /></button>
            </div>

            {cart.length === 0 ? (
              <p>Your cart is empty. Add something from the menu.</p>
            ) : (
              <>
                <div style={{ flex: 1, overflowY: "auto" }}>
                  {cart.map((item) => (
                    <div key={item.id} style={cartItemStyle}>
                      <div style={{ flex: 1 }}>
                        <strong>{item.name}</strong>
                        <p style={{ margin: "5px 0" }}>{money(item.price)} each</p>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          style={textButtonStyle}
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>

                      <div style={quantityStyle}>
                        <button onClick={() => updateQuantity(item.id, -1)}><Minus size={14} /></button>
                        <b>{item.quantity}</b>
                        <button onClick={() => updateQuantity(item.id, 1)}><Plus size={14} /></button>
                      </div>

                      <strong>{money(item.price * item.quantity)}</strong>
                    </div>
                  ))}
                </div>

                <div style={totalStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Subtotal</span><strong>{money(cartTotal)}</strong>
                  </div>
                  <p style={{ fontSize: 13 }}>Payment will be collected at the counter.</p>
                  <button style={primaryButtonStyle} onClick={openCheckout}>
                    PROCEED TO CHECKOUT
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* CHECKOUT */}
      {checkoutOpen && (
        <div style={overlayStyle} onClick={() => !orderLoading && setCheckoutOpen(false)}>
          <div style={checkoutPanelStyle} onClick={(event) => event.stopPropagation()}>
            <div style={panelHeaderStyle}>
              <h2>Complete your order</h2>
              <button style={closeButtonStyle} onClick={() => setCheckoutOpen(false)} disabled={orderLoading}>
                <X />
              </button>
            </div>

            <form onSubmit={submitOrder} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <label style={fieldLabelStyle}>ORDER TYPE</label>

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setOrderType("DINE_IN")}
                  disabled={!tableToken}
                  style={choiceButtonStyle(orderType === "DINE_IN", !tableToken)}
                >
                  DINE IN
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("TAKEAWAY")}
                  style={choiceButtonStyle(orderType === "TAKEAWAY", false)}
                >
                  TAKEAWAY
                </button>
              </div>

              {tableLoading && <p>Verifying your table QR code...</p>}
              {tableError && <p style={{ color: "#c0392b" }}>{tableError}</p>}

              {orderType === "DINE_IN" ? (
                <div style={infoPanelStyle}>
                  {tableToken
                    ? `Your table: ${tableName || "Verified"}`
                    : "Scan the QR code on your table to place a dine-in order."}
                </div>
              ) : (
                <>
                  <label style={fieldLabelStyle}>YOUR NAME</label>
                  <input
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Enter your name"
                    required
                    minLength={2}
                    style={inputStyle}
                  />

                  <label style={fieldLabelStyle}>MOBILE NUMBER</label>
                  <input
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    placeholder="10-digit mobile number"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    style={inputStyle}
                  />
                </>
              )}

              <label style={fieldLabelStyle}>ORDER NOTES (OPTIONAL)</label>
              <textarea
                value={orderNotes}
                onChange={(event) => setOrderNotes(event.target.value)}
                placeholder="Any special instructions?"
                rows={3}
                style={{ ...inputStyle, resize: "vertical" }}
              />

              <div style={infoPanelStyle}>
                <strong>PAYMENT METHOD: PAY AT COUNTER</strong>
                <p style={{ margin: "6px 0 0", fontSize: 13 }}>
                  No online payment required. Pay at the restaurant counter.
                </p>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18 }}>
                <strong>Order total</strong><strong>{money(cartTotal)}</strong>
              </div>

              {orderError && (
                <p style={{ color: "#c0392b", margin: 0 }}>{orderError}</p>
              )}

              <button type="submit" disabled={orderLoading || tableLoading} style={primaryButtonStyle}>
                {orderLoading ? "PLACING ORDER..." : "CONFIRM ORDER"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ORDER CONFIRMATION */}
      {orderSuccess && (
        <div style={overlayStyle}>
          <div style={confirmationStyle}>
            <CheckCircle2 size={48} color="#27834b" />
            <h2>Order placed!</h2>
            <p>Your order has been sent to the restaurant.</p>
            <h3>Order #{orderSuccess.orderNumber ?? orderSuccess.id}</h3>
            <p>Status: {orderSuccess.status || "NEW"}</p>
            <div style={infoPanelStyle}>
              <strong>Payment: Pay at counter</strong>
              <p style={{ margin: "6px 0 0", fontSize: 13 }}>
                Please pay when collecting your takeaway or settling your dine-in bill.
              </p>
            </div>
            <button
              style={primaryButtonStyle}
              onClick={() => setOrderSuccess(null)}
            >
              CONTINUE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const overlayStyle = {
  position: "fixed", inset: 0, zIndex: 9999,
  background: "rgba(0,0,0,.55)", display: "flex",
  justifyContent: "flex-end", alignItems: "stretch"
};

const drawerStyle = {
  background: "#fff", color: "#222", width: "min(480px, 100%)",
  height: "100%", padding: 24, display: "flex",
  flexDirection: "column", boxSizing: "border-box"
};

const checkoutPanelStyle = {
  background: "#fff", color: "#222", width: "min(480px, 100%)",
  height: "100%", padding: 24, overflowY: "auto",
  boxSizing: "border-box"
};

const confirmationStyle = {
  background: "#fff", color: "#222", width: "min(420px, calc(100% - 32px))",
  margin: "auto", padding: 28, borderRadius: 12,
  display: "flex", flexDirection: "column", alignItems: "center",
  textAlign: "center", gap: 12, boxSizing: "border-box"
};

const panelHeaderStyle = {
  display: "flex", justifyContent: "space-between",
  alignItems: "center", marginBottom: 24
};

const closeButtonStyle = {
  background: "transparent", border: 0, cursor: "pointer"
};

const cartItemStyle = {
  display: "flex", alignItems: "center", gap: 12,
  padding: "16px 0", borderBottom: "1px solid #ddd"
};

const quantityStyle = {
  display: "flex", alignItems: "center", gap: 10
};

const textButtonStyle = {
  display: "inline-flex", alignItems: "center", gap: 5,
  background: "transparent", border: 0, cursor: "pointer"
};

const totalStyle = {
  borderTop: "1px solid #ddd", paddingTop: 18, marginTop: 16
};

const primaryButtonStyle = {
  width: "100%", padding: "15px 18px", background: "#242424",
  color: "#fff", border: 0, cursor: "pointer",
  fontWeight: 700, letterSpacing: 1, borderRadius: 4
};

const fieldLabelStyle = {
  fontSize: 12, fontWeight: 700, letterSpacing: 1
};

const inputStyle = {
  width: "100%", padding: 13, border: "1px solid #ccc",
  borderRadius: 4, boxSizing: "border-box", font: "inherit"
};

const infoPanelStyle = {
  padding: 14, background: "#f4f1eb",
  borderRadius: 5, fontSize: 14
};

const choiceButtonStyle = (selected, disabled) => ({
  flex: 1, padding: 13, border: selected ? "2px solid #242424" : "1px solid #ccc",
  background: selected ? "#eee9df" : "#fff",
  opacity: disabled ? 0.45 : 1,
  cursor: disabled ? "not-allowed" : "pointer",
  fontWeight: 700
});

export default App;
