import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronRight,
  Clock3,
  CreditCard,
  Eye,
  Flame,
  Heart,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  Minus,
  Moon,
  PackageCheck,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { categories, colorFamilies, products as fallbackProducts, sizes } from "./data/products";
import { useDriftStore } from "./store/useDriftStore";
import type { Product, ShippingAddress, SortMode, View } from "./types";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const cn = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");
const productById = (catalog: Product[], id: string) =>
  catalog.find((product) => product.id === id) ?? catalog[0] ?? fallbackProducts[0];
const emailStatusLabel = (status?: string) =>
  ({
    sent: "Email sent",
    pending: "Email pending",
    not_configured: "Email not configured",
    failed: "Email failed",
  })[status ?? ""] ?? "Email pending";

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0 },
};

function useSaleCountdown() {
  const [target] = useState(() => Date.now() + 1000 * 60 * 60 * 18 + 1000 * 60 * 47 + 1000 * 33);
  const [left, setLeft] = useState(target - Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setLeft(Math.max(0, target - Date.now())), 1000);
    return () => window.clearInterval(timer);
  }, [target]);

  const totalSeconds = Math.floor(left / 1000);
  return {
    hours: Math.floor(totalSeconds / 3600)
      .toString()
      .padStart(2, "0"),
    minutes: Math.floor((totalSeconds % 3600) / 60)
      .toString()
      .padStart(2, "0"),
    seconds: Math.floor(totalSeconds % 60)
      .toString()
      .padStart(2, "0"),
  };
}

function App() {
  const view = useDriftStore((state) => state.view);
  const theme = useDriftStore((state) => state.theme);
  const loadBackend = useDriftStore((state) => state.loadBackend);

  useEffect(() => {
    void loadBackend();
  }, [loadBackend]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const page: Record<View, ReactNode> = {
    home: <HomePage />,
    shop: <ShopPage />,
    product: <ProductDetailsPage />,
    checkout: <CheckoutPage />,
    login: <LoginPage />,
    dashboard: <DashboardPage />,
    admin: <AdminPage />,
    tracking: <TrackingPage />,
  };

  return (
    <div className="min-h-screen bg-porcelain text-ink transition-colors duration-500 dark:bg-ink dark:text-porcelain">
      <Navigation />
      <AnimatePresence mode="wait">
        <motion.main
          key={view}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
        >
          {page[view]}
        </motion.main>
      </AnimatePresence>
      <SiteFooter />
      <CartDrawer />
      <QuickViewModal />
    </div>
  );
}

function Navigation() {
  const view = useDriftStore((state) => state.view);
  const setView = useDriftStore((state) => state.setView);
  const toggleTheme = useDriftStore((state) => state.toggleTheme);
  const theme = useDriftStore((state) => state.theme);
  const cart = useDriftStore((state) => state.cart);
  const openCart = useDriftStore((state) => state.openCart);
  const search = useDriftStore((state) => state.search);
  const setSearch = useDriftStore((state) => state.setSearch);
  const wishlist = useDriftStore((state) => state.wishlist);
  const user = useDriftStore((state) => state.user);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const navItems: Array<{ view: View; label: string }> = [
    { view: "home", label: "Home" },
    { view: "shop", label: "Shop" },
    user ? { view: "dashboard", label: "Profile" } : { view: "login", label: "Login" },
  ];

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setSearch(search.trim());
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-porcelain/90 backdrop-blur-xl dark:border-porcelain/10 dark:bg-ink/90">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <button
          className="group flex items-center gap-3"
          onClick={() => setView("home")}
          aria-label="Go to home"
        >
          <span className="grid h-10 w-10 place-items-center border border-ink bg-ink font-display text-2xl text-porcelain dark:border-porcelain dark:bg-porcelain dark:text-ink">
            D
          </span>
          <span className="hidden leading-none sm:block">
            <span className="block font-display text-3xl">DRIFT</span>
            <span className="font-mono text-[10px] uppercase text-ink/60 dark:text-porcelain/60">
              Studio streetwear
            </span>
          </span>
        </button>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <button
              key={item.view}
              onClick={() => setView(item.view)}
              className={cn("nav-link", view === item.view && "nav-link-active")}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <form onSubmit={submitSearch} className="ml-auto hidden min-w-56 max-w-xs flex-1 items-center md:flex">
          <label className="relative w-full">
            <span className="sr-only">Search products</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50 dark:text-porcelain/50" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-10 w-full border border-ink/20 bg-white/60 pl-10 pr-3 font-mono text-xs outline-none transition focus:border-teal dark:border-porcelain/20 dark:bg-white/5"
              placeholder="Search drops"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme" title="Toggle theme">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            className="icon-button"
            onClick={() => setView(user ? "dashboard" : "login")}
            aria-label={user ? "Open profile" : "Log in"}
            title={user ? "Profile" : "Log in"}
          >
            {user ? <UserRound className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
          </button>
          <button
            className="icon-button relative"
            onClick={() => setView("dashboard")}
            aria-label="Open wishlist"
            title="Wishlist"
          >
            <Heart className="h-4 w-4" />
            {wishlist.length > 0 && <span className="counter-badge">{wishlist.length}</span>}
          </button>
          <button className="icon-button relative" onClick={openCart} aria-label="Open cart" title="Cart">
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && <span className="counter-badge">{cartCount}</span>}
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto border-t border-ink/10 px-4 py-2 dark:border-porcelain/10 md:hidden">
        {navItems.map((item) => (
          <button
            key={item.view}
            onClick={() => setView(item.view)}
            className={cn("mobile-nav-link", view === item.view && "mobile-nav-link-active")}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}

function HomePage() {
  const setView = useDriftStore((state) => state.setView);
  const selectProduct = useDriftStore((state) => state.selectProduct);
  const products = useDriftStore((state) => state.products);
  const countdown = useSaleCountdown();
  const newDrops = products.filter((product) => product.isNew).slice(0, 4);
  const bestSellers = [...products].sort((a, b) => b.reviews - a.reviews).slice(0, 4);
  const saleProducts = products.filter((product) => product.isSale).slice(0, 3);

  return (
    <>
      <section className="hero-stage">
        <div className="hero-backdrop" />
        <div className="hero-grid mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="show"
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="z-10 max-w-3xl"
          >
            <div className="mb-5 inline-flex items-center gap-2 border border-porcelain/20 bg-ink/40 px-3 py-2 font-mono text-xs uppercase text-porcelain backdrop-blur">
              <Flame className="h-4 w-4 text-ember" />
              Tokyo Static Drop is live
            </div>
            <h1 className="font-display text-7xl leading-none text-porcelain sm:text-8xl lg:text-9xl">
              DRIFT
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-porcelain/75 sm:text-lg">
              Premium oversized fits, anime-inspired graphics, and after-hours essentials built for people who
              dress like the city is moving.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="primary-button" onClick={() => setView("shop")}>
                Shop new drop
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button className="ghost-button-on-dark" onClick={() => selectProduct("signal-oversized-tee")}>
                View hero piece
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: "easeOut" }}
            className="fit-board"
          >
            <div className="fit-board-label">
              <span>Complete the Fit</span>
              <Sparkles className="h-4 w-4 text-volt" />
            </div>
            <button className="fit-tile fit-tile-a" onClick={() => selectProduct("night-runner-hoodie")}>
              <img src={productById(products, "night-runner-hoodie").image} alt="Night Runner Hoodie" />
              <span>Hoodie</span>
            </button>
            <button className="fit-tile fit-tile-b" onClick={() => selectProduct("drift-cargo-sweatpant")}>
              <img src={productById(products, "drift-cargo-sweatpant").image} alt="Drift Cargo Sweatpant" />
              <span>Sweatpant</span>
            </button>
            <button className="fit-tile fit-tile-c" onClick={() => selectProduct("chrome-beanie")}>
              <img src={productById(products, "chrome-beanie").image} alt="Chrome Fold Beanie" />
              <span>Beanie</span>
            </button>
          </motion.div>
        </div>
      </section>

      <section className="ticker-strip" aria-label="Store highlights">
        <span>Oversized silhouettes</span>
        <span>260gsm cotton</span>
        <span>Limited anime drops</span>
        <span>Free shipping over $150</span>
        <span>Styled fit builder</span>
      </section>

      <SectionShell
        eyebrow="New drop"
        title="Fresh cuts for the late commute"
        action={
          <button className="text-link" onClick={() => setView("shop")}>
            Browse shop
            <ArrowUpRight className="h-4 w-4" />
          </button>
        }
      >
        <ProductGrid products={newDrops} />
      </SectionShell>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <div className="sale-panel">
          <div>
            <div className="mb-4 flex items-center gap-2 font-mono text-xs uppercase text-volt">
              <Clock3 className="h-4 w-4" />
              Flash sale
            </div>
            <h2 className="font-display text-6xl leading-none text-porcelain sm:text-7xl">48-Hour Heat</h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-porcelain/70">
              Select tees, cargo sweats, and overshirts are marked down until the next drop lock.
            </p>
          </div>
          <div className="countdown-grid">
            <TimeBox label="Hours" value={countdown.hours} />
            <TimeBox label="Minutes" value={countdown.minutes} />
            <TimeBox label="Seconds" value={countdown.seconds} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {saleProducts.map((product) => (
            <button key={product.id} className="sale-row" onClick={() => selectProduct(product.id)}>
              <img src={product.image} alt={product.name} />
              <span>
                <strong>{product.name}</strong>
                <small>{money.format(product.price)}</small>
              </span>
              <ChevronRight className="h-5 w-5" />
            </button>
          ))}
        </div>
      </section>

      <SectionShell eyebrow="Best sellers" title="The pieces customers keep styling">
        <ProductGrid products={bestSellers} />
      </SectionShell>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
        <div className="brand-story">
          <span className="eyebrow">Brand story</span>
          <h2 className="mt-4 font-display text-6xl leading-none sm:text-7xl">Made for motion after midnight</h2>
          <p className="mt-5 text-sm leading-7 text-ink/70 dark:text-porcelain/70">
            DRIFT takes the texture of night buses, arcade posters, underground shows, and studio floors, then
            turns it into sharp streetwear made to be worn hard. Every drop starts with a full fit, not a single item.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            <Metric value="260" label="gsm tees" />
            <Metric value="14" label="day drops" />
            <Metric value="4.8" label="avg rating" />
          </div>
        </div>
        <div className="look-panel">
          <div className="look-image">
            <img
              src="/photos/look-editorial.jpg"
              alt="Streetwear editorial look"
            />
          </div>
          <div className="look-copy">
            <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase text-teal">
              <Sparkles className="h-4 w-4" />
              AI-style recommendation
            </div>
            <h3 className="font-display text-4xl leading-none">Complete the Look</h3>
            <p className="mt-3 text-sm leading-6 text-ink/70 dark:text-porcelain/70">
              Pair the Night Runner Hoodie with cargo sweats and a chrome fold beanie for a monochrome fit with one
              bright signal.
            </p>
            <button className="secondary-button mt-5" onClick={() => selectProduct("night-runner-hoodie")}>
              Build this fit
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

function ShopPage() {
  const filters = useDriftStore((state) => state.filters);
  const setFilter = useDriftStore((state) => state.setFilter);
  const search = useDriftStore((state) => state.search);
  const products = useDriftStore((state) => state.products);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => setLoading(false), 520);
    return () => window.clearTimeout(timer);
  }, [filters, search]);

  const filteredProducts = useMemo(() => {
    const query = search.toLowerCase();
    const matches = products.filter((product) => {
      const text = `${product.name} ${product.category} ${product.drop} ${product.tags.join(" ")}`.toLowerCase();
      const categoryMatch = filters.category === "All" || product.category === filters.category;
      const sizeMatch = filters.size === "All" || product.sizes.includes(filters.size);
      const colorMatch =
        filters.color === "All" ||
        product.colors.some((color) => color.name.toLowerCase().includes(filters.color.toLowerCase()));
      const priceMatch = product.price <= filters.maxPrice;
      const searchMatch = !query || text.includes(query);
      return categoryMatch && sizeMatch && colorMatch && priceMatch && searchMatch;
    });

    const sorters: Record<SortMode, (a: Product, b: Product) => number> = {
      newest: (a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)),
      popular: (a, b) => b.reviews - a.reviews,
      "low-high": (a, b) => a.price - b.price,
      "high-low": (a, b) => b.price - a.price,
    };

    return [...matches].sort(sorters[filters.sort]);
  }, [filters, search]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="shop-hero">
        <div>
          <span className="eyebrow">Shop</span>
          <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">Streetwear sorted by fit</h1>
        </div>
        <div className="shop-search-note">
          <SlidersHorizontal className="h-5 w-5 text-teal" />
          <span>{filteredProducts.length} pieces match your current edit</span>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="filter-panel">
          <FilterSelect
            label="Category"
            value={filters.category}
            options={categories}
            onChange={(value) => setFilter("category", value)}
          />
          <FilterSelect label="Size" value={filters.size} options={sizes} onChange={(value) => setFilter("size", value)} />
          <FilterSelect
            label="Color"
            value={filters.color}
            options={colorFamilies}
            onChange={(value) => setFilter("color", value)}
          />
          <label className="block">
            <span className="filter-label">Max price</span>
            <input
              type="range"
              min="40"
              max="220"
              value={filters.maxPrice}
              onChange={(event) => setFilter("maxPrice", Number(event.target.value))}
              className="range-input"
            />
            <span className="mt-2 block font-mono text-xs">{money.format(filters.maxPrice)}</span>
          </label>
          <FilterSelect
            label="Sort"
            value={filters.sort}
            options={[
              { label: "Newest", value: "newest" },
              { label: "Popular", value: "popular" },
              { label: "Low to high", value: "low-high" },
              { label: "High to low", value: "high-low" },
            ]}
            onChange={(value) => setFilter("sort", value as SortMode)}
          />
        </aside>

        <div>
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : filteredProducts.length ? (
            <ProductGrid products={filteredProducts} />
          ) : (
            <EmptyState
              title="No pieces found"
              text="Adjust the filters or search another drop name."
              action="Reset filters"
              onClick={() => {
                setFilter("category", "All");
                setFilter("size", "All");
                setFilter("color", "All");
                setFilter("maxPrice", 220);
              }}
            />
          )}
        </div>
      </div>
    </section>
  );
}

function ProductDetailsPage() {
  const selectedProductId = useDriftStore((state) => state.selectedProductId);
  const addRecentlyViewed = useDriftStore((state) => state.addRecentlyViewed);
  const products = useDriftStore((state) => state.products);
  const product = productById(products, selectedProductId);

  useEffect(() => {
    addRecentlyViewed(product.id);
  }, [addRecentlyViewed, product.id]);

  return <ProductDetails product={product} />;
}

function ProductDetails({ product }: { product: Product }) {
  const addToCart = useDriftStore((state) => state.addToCart);
  const toggleWishlist = useDriftStore((state) => state.toggleWishlist);
  const wishlist = useDriftStore((state) => state.wishlist);
  const selectProduct = useDriftStore((state) => state.selectProduct);
  const recentlyViewed = useDriftStore((state) => state.recentlyViewed);
  const products = useDriftStore((state) => state.products);
  const [imageIndex, setImageIndex] = useState(0);
  const [size, setSize] = useState(product.sizes[0]);
  const [color, setColor] = useState(product.colors[0].name);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setImageIndex(0);
    setSize(product.sizes[0]);
    setColor(product.colors[0].name);
    setQuantity(1);
  }, [product]);

  const related = products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 3);
  const viewed = recentlyViewed
    .filter((id) => id !== product.id)
    .map((id) => productById(products, id))
    .slice(0, 3);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="product-layout">
        <div className="product-gallery">
          <div className="detail-image">
            <img src={product.gallery[imageIndex]} alt={product.name} />
          </div>
          <div className="thumbnail-row">
            {product.gallery.map((image, index) => (
              <button
                key={image}
                className={cn("thumbnail", index === imageIndex && "thumbnail-active")}
                onClick={() => setImageIndex(index)}
              >
                <img src={image} alt={`${product.name} view ${index + 1}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="product-info">
          <span className="eyebrow">{product.drop}</span>
          <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">{product.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Rating rating={product.rating} reviews={product.reviews} />
            <span className="stock-pill">{product.stock} left</span>
          </div>
          <p className="mt-5 text-sm leading-7 text-ink/70 dark:text-porcelain/70">{product.description}</p>
          <div className="mt-6 flex items-end gap-3">
            <span className="font-display text-5xl">{money.format(product.price)}</span>
            {product.compareAt && <span className="pb-2 font-mono text-sm text-ink/50 line-through dark:text-porcelain/50">{money.format(product.compareAt)}</span>}
          </div>

          <ProductControls
            product={product}
            size={size}
            setSize={setSize}
            color={color}
            setColor={setColor}
            quantity={quantity}
            setQuantity={setQuantity}
          />

          <div className="mt-6 flex flex-wrap gap-3">
            <button className="primary-button" onClick={() => addToCart({ productId: product.id, size, color, quantity })}>
              Add to cart
              <ShoppingBag className="h-4 w-4" />
            </button>
            <button className="secondary-button" onClick={() => toggleWishlist(product.id)}>
              <Heart className={cn("h-4 w-4", wishlist.includes(product.id) && "fill-current text-ember")} />
              {wishlist.includes(product.id) ? "Saved" : "Wishlist"}
            </button>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <PromiseItem icon={<Truck className="h-4 w-4" />} title="2-day dispatch" />
            <PromiseItem icon={<ShieldCheck className="h-4 w-4" />} title="Secure checkout" />
            <PromiseItem icon={<PackageCheck className="h-4 w-4" />} title="Easy returns" />
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <SizeChart />
        <Reviews product={product} />
      </div>

      {related.length > 0 && (
        <SectionShell eyebrow="Complete the Look" title="Styled with this piece">
          <ProductGrid products={related} />
        </SectionShell>
      )}

      {viewed.length > 0 && (
        <section className="mt-10 border-t border-ink/10 pt-8 dark:border-porcelain/10">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-4xl">Recently viewed</h2>
            <button className="text-link" onClick={() => selectProduct(viewed[0].id)}>
              Return to last piece
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <ProductGrid products={viewed} />
        </section>
      )}
    </section>
  );
}

function CheckoutPage() {
  const cart = useDriftStore((state) => state.cart);
  const setView = useDriftStore((state) => state.setView);
  const user = useDriftStore((state) => state.user);
  const products = useDriftStore((state) => state.products);
  const checkoutError = useDriftStore((state) => state.checkoutError);
  const placeOrder = useDriftStore((state) => state.placeOrder);
  const isProcessing = useDriftStore((state) => state.isProcessing);
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [shipping, setShipping] = useState<ShippingAddress>({
    firstName: user?.name?.split(" ")[0] ?? "",
    lastName: user?.name?.split(" ").slice(1).join(" ") ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    address: "",
    city: "",
    postal: "",
    country: "",
  });

  useEffect(() => {
    if (!user) {
      return;
    }

    const [firstName = "", ...restName] = user.name.split(" ");
    const lastName = restName.join(" ");
    setShipping((current) => ({
      ...current,
      firstName: current.firstName || firstName,
      lastName: current.lastName || lastName,
      email: user.email,
      phone: current.phone || user.phone || "",
    }));
  }, [user]);

  const subtotal = cart.reduce((total, item) => total + productById(products, item.productId).price * item.quantity, 0);
  const shippingCost = subtotal > 150 || subtotal === 0 ? 0 : 12;
  const total = subtotal + shippingCost;

  const updateShipping = (key: keyof ShippingAddress, value: string) => {
    setShipping((current) => ({ ...current, [key]: value }));
  };

  const submitOrder = (event: FormEvent) => {
    event.preventDefault();
    void placeOrder(shipping, paymentMethod);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="eyebrow">Checkout</span>
        <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">Secure the drop</h1>
      </div>

      {cart.length === 0 ? (
        <EmptyState
          title="Your cart is waiting"
          text="Add a fit from the shop before checking out."
          action="Shop collection"
          onClick={() => setView("shop")}
        />
      ) : !user ? (
        <EmptyState
          title="Customer login required"
          text="Create a customer account or sign in before placing an order."
          action="Open login"
          onClick={() => setView("login")}
        />
      ) : (
        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={submitOrder}>
            <FormSection title="Shipping">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="First name"
                  placeholder="Ari"
                  value={shipping.firstName}
                  onChange={(value) => updateShipping("firstName", value)}
                  required
                />
                <Input
                  label="Last name"
                  placeholder="Khan"
                  value={shipping.lastName}
                  onChange={(value) => updateShipping("lastName", value)}
                  required
                />
              </div>
              <Input
                label="Account email"
                placeholder="ari@example.com"
                type="email"
                value={shipping.email}
                required
                readOnly
              />
              <Input
                label="Phone"
                placeholder="+1 555 0148"
                type="tel"
                value={shipping.phone}
                onChange={(value) => updateShipping("phone", value)}
                required
              />
              <Input
                label="Address"
                placeholder="Street address"
                value={shipping.address}
                onChange={(value) => updateShipping("address", value)}
                required
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  label="City"
                  placeholder="New York"
                  value={shipping.city}
                  onChange={(value) => updateShipping("city", value)}
                  required
                />
                <Input
                  label="Postal"
                  placeholder="10001"
                  value={shipping.postal}
                  onChange={(value) => updateShipping("postal", value)}
                  required
                />
                <Input
                  label="Country"
                  placeholder="United States"
                  value={shipping.country}
                  onChange={(value) => updateShipping("country", value)}
                  required
                />
              </div>
            </FormSection>

            <FormSection title="Payment">
              <div className="payment-strip">
                <CreditCard className="h-5 w-5 text-teal" />
                <span>Payment is recorded with the order and marked pending until staff confirms it.</span>
              </div>
              <label className="block">
                <span className="filter-label">Payment method</span>
                <select className="select-input" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                  <option value="cash_on_delivery">Cash on delivery</option>
                  <option value="card_on_delivery">Card on delivery</option>
                  <option value="bank_transfer">Bank transfer</option>
                </select>
              </label>
            </FormSection>

            {checkoutError && <p className="auth-error">{checkoutError}</p>}

            <button type="submit" className="primary-button w-full justify-center" disabled={isProcessing}>
              {isProcessing ? "Processing..." : "Place order"}
              <PackageCheck className="h-4 w-4" />
            </button>
          </form>

          <OrderSummary subtotal={subtotal} shipping={shippingCost} total={total} />
        </div>
      )}
    </section>
  );
}

function LoginPage() {
  const login = useDriftStore((state) => state.login);
  const register = useDriftStore((state) => state.register);
  const loginError = useDriftStore((state) => state.loginError);
  const setView = useDriftStore((state) => state.setView);
  const isProcessing = useDriftStore((state) => state.isProcessing);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submitLogin = (event: FormEvent) => {
    event.preventDefault();
    if (mode === "register") {
      void register(name, email, password, phone);
      return;
    }

    void login(email, password);
  };

  return (
    <section className="login-page">
      <div className="login-shell">
        <div className="login-shot">
          <img src="/photos/hero-editorial.jpg" alt="DRIFT streetwear editorial" />
          <div>
            <span className="eyebrow">Members only</span>
            <h1>DRIFT access</h1>
            <p>Create an account, save your wishlist, track orders, and manage your store access.</p>
          </div>
        </div>

        <form className="login-panel" onSubmit={submitLogin}>
          <div>
            <span className="eyebrow">{mode === "login" ? "Login" : "Create account"}</span>
            <h2 className="mt-3 font-display text-6xl leading-none sm:text-7xl">
              {mode === "login" ? "Enter the locker" : "Join DRIFT"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-ink/60 dark:text-porcelain/60">
              Accounts are stored in Django. Store owners can use their owner account to review received orders.
            </p>
          </div>

          {mode === "register" && (
            <>
              <label className="auth-field">
                <span>Full name</span>
                <div>
                  <UserRound className="h-4 w-4" />
                  <input value={name} onChange={(event) => setName(event.target.value)} type="text" required />
                </div>
              </label>

              <label className="auth-field">
                <span>Phone</span>
                <div>
                  <Phone className="h-4 w-4" />
                  <input value={phone} onChange={(event) => setPhone(event.target.value)} type="tel" required />
                </div>
              </label>
            </>
          )}

          <label className="auth-field">
            <span>Email</span>
            <div>
              <Mail className="h-4 w-4" />
              <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
            </div>
          </label>

          <label className="auth-field">
            <span>Password</span>
            <div>
              <KeyRound className="h-4 w-4" />
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                minLength={mode === "register" ? 8 : undefined}
                required
              />
            </div>
          </label>

          {loginError && <p className="auth-error">{loginError}</p>}

          <button className="primary-button w-full justify-center" type="submit" disabled={isProcessing}>
            {isProcessing ? (mode === "login" ? "Logging in..." : "Creating account...") : (mode === "login" ? "Log in" : "Create account")}
            <LogIn className="h-4 w-4" />
          </button>

          <button
            type="button"
            className="text-link w-fit"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
          >
            {mode === "login" ? "Create a customer account" : "Sign in instead"}
            <ArrowUpRight className="h-4 w-4" />
          </button>

          <button type="button" className="text-link w-fit" onClick={() => setView("shop")}>
            Continue shopping
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}

function DashboardPage() {
  const user = useDriftStore((state) => state.user);
  const logout = useDriftStore((state) => state.logout);
  const products = useDriftStore((state) => state.products);
  const wishlist = useDriftStore((state) => state.wishlist).map((id) => productById(products, id));
  const orders = useDriftStore((state) => state.orders);
  const selectProduct = useDriftStore((state) => state.selectProduct);
  const setView = useDriftStore((state) => state.setView);
  const latestShipping = orders.find((order) => order.shipping)?.shipping;

  if (!user) {
    return <LoginPage />;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="dashboard-hero">
        <div>
          <span className="eyebrow">User dashboard</span>
          <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">My DRIFT locker</h1>
        </div>
        <div className="dashboard-actions">
          <div className="profile-tile">
            <UserRound className="h-6 w-6" />
            <span>
              <strong>{user.name}</strong>
              <small>
                {user.tier} / {user.email}
              </small>
            </span>
          </div>
          {user.role === "admin" && (
            <button className="secondary-button" onClick={() => setView("admin")}>
              Admin panel
              <LayoutDashboard className="h-4 w-4" />
            </button>
          )}
          <button className="secondary-button" onClick={logout}>
            Sign out
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="panel">
          <div className="panel-heading">
            <h2>My orders</h2>
            <button className="text-link" onClick={() => setView("tracking")}>
              Track latest
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {orders.length ? (
            <div className="space-y-4">
              {orders.map((order) => (
                <button key={order.id} className="order-row" onClick={() => setView("tracking")}>
                  <span>
                    <strong>{order.id}</strong>
                    <small>{order.items.join(" + ")}</small>
                  </span>
                  <span className="order-progress" style={{ "--progress": `${order.progress}%` } as React.CSSProperties} />
                  <span className="text-right font-mono text-xs">
                    {order.status}
                    <br />
                    {emailStatusLabel(order.confirmationEmailStatus)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No orders yet"
              text="Orders placed with this email will appear here."
              action="Shop collection"
              onClick={() => setView("shop")}
            />
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Address book</h2>
            <button className="small-icon-button" aria-label="Add address" title="Add address">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="address-block">
            <strong>{latestShipping ? `${latestShipping.firstName} ${latestShipping.lastName}` : user.name}</strong>
            {latestShipping ? (
              <>
                <span>{latestShipping.address}</span>
                <span>
                  {latestShipping.city}, {latestShipping.postal}, {latestShipping.country}
                </span>
                <span>{latestShipping.phone}</span>
              </>
            ) : (
              <>
                <span>No saved shipping address yet.</span>
                <span>Place an order to save delivery details.</span>
              </>
            )}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Metric value={String(orders.length)} label="orders" />
            <Metric value={String(orders.filter((order) => order.status === "Delivered").length)} label="delivered" />
          </div>
        </section>
      </div>

      <section className="mt-8">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-4xl">Wishlist</h2>
          <button className="text-link" onClick={() => setView("shop")}>
            Add more
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
        {wishlist.length ? (
          <ProductGrid products={wishlist} />
        ) : (
          <EmptyState
            title="No saved pieces"
            text="Save products you want to style later."
            action="Browse shop"
            onClick={() => selectProduct(products[0]?.id ?? "signal-oversized-tee")}
          />
        )}
      </section>
    </section>
  );
}

function AdminPage() {
  const user = useDriftStore((state) => state.user);
  const setView = useDriftStore((state) => state.setView);
  const products = useDriftStore((state) => state.products);
  const adminOrders = useDriftStore((state) => state.adminOrders);
  const adminStats = useDriftStore((state) => state.adminStats);
  const refreshAdmin = useDriftStore((state) => state.refreshAdmin);

  useEffect(() => {
    if (user?.role === "admin") {
      void refreshAdmin();
    }
  }, [refreshAdmin, user?.role]);

  if (user?.role !== "admin") {
    return (
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Admin login required"
          text="Order management is hidden from customers. Sign in with the store owner account to continue."
          action="Open login"
          onClick={() => setView("login")}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="dashboard-hero">
        <div>
          <span className="eyebrow">Admin dashboard</span>
          <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">Order management</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <a className="secondary-button" href="/admin/" target="_blank" rel="noreferrer">
            Django admin
            <LayoutDashboard className="h-4 w-4" />
          </a>
          <button className="primary-button" onClick={() => setView("shop")}>
            View storefront
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-4">
        <AdminMetric icon={<BarChart3 className="h-5 w-5" />} label="Revenue" value={money.format(adminStats.revenue)} />
        <AdminMetric icon={<ShoppingBag className="h-5 w-5" />} label="Orders" value={String(adminStats.orders)} />
        <AdminMetric icon={<UserRound className="h-5 w-5" />} label="Customers" value={String(adminStats.customers)} />
        <AdminMetric icon={<LayoutDashboard className="h-5 w-5" />} label="SKUs" value={String(adminStats.products)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="panel">
          <div className="panel-heading">
            <h2>Received orders</h2>
            <span className="font-mono text-xs text-ink/50 dark:text-porcelain/50">{adminOrders.length} visible</span>
          </div>
          {adminOrders.length ? (
            <div className="space-y-4">
              {adminOrders.map((order) => (
                <div key={order.id} className="order-row">
                  <span>
                    <strong>{order.id}</strong>
                    <small>
                      {order.customer?.name} / {order.customer?.email} / {order.customer?.phone}
                    </small>
                    <small>{order.items.join(" + ")}</small>
                    {order.shipping && (
                      <small>
                        {order.shipping.address}, {order.shipping.city}, {order.shipping.postal}, {order.shipping.country}
                      </small>
                    )}
                  </span>
                  <span className="order-progress" style={{ "--progress": `${order.progress}%` } as React.CSSProperties} />
                  <span className="text-right font-mono text-xs">
                    {order.status}
                    <br />
                    {order.paymentStatus} / {money.format(order.total)}
                    <br />
                    {emailStatusLabel(order.confirmationEmailStatus)}
                    {order.confirmationEmailError && (
                      <>
                        <br />
                        <small>{order.confirmationEmailError}</small>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No received orders" text="Customer orders will appear here as soon as checkout is completed." />
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Operations</h2>
          </div>
          <div className="grid gap-3 text-sm leading-6 text-ink/70 dark:text-porcelain/70">
            <p>Use Django admin to update order status, inspect buyer details, and manage catalog records.</p>
            <button className="secondary-button w-full justify-center" onClick={() => void refreshAdmin()}>
              Refresh orders
              <Check className="h-4 w-4" />
            </button>
            <a className="primary-button w-full justify-center" href="/admin/" target="_blank" rel="noreferrer">
              Open Django admin
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </section>
      </div>

      <section className="panel mt-6">
        <div className="panel-heading">
          <h2>Product inventory</h2>
          <span className="font-mono text-xs text-ink/50 dark:text-porcelain/50">{products.length} SKUs</span>
        </div>
        <div className="inventory-list">
          {products.slice(0, 6).map((product) => (
            <div key={product.id} className="inventory-row">
              <img src={product.image} alt={product.name} />
              <span>
                <strong>{product.name}</strong>
                <small>{product.category}</small>
              </span>
              <span className="font-mono text-xs">{product.stock} in stock</span>
              <span className="font-mono text-xs">{money.format(product.price)}</span>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}

function TrackingPage() {
  const setView = useDriftStore((state) => state.setView);
  const latestOrder = useDriftStore((state) => state.orders[0]);
  const steps = ["Order confirmed", "Cut and packed", "Courier pickup", "Out for delivery", "Delivered"];
  const activeStep = Math.min(steps.length - 1, Math.floor(((latestOrder?.progress ?? 78) / 100) * steps.length));

  if (!latestOrder) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="No order to track"
          text="Place an order and the tracking timeline will appear here."
          action="Shop collection"
          onClick={() => setView("shop")}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="tracking-hero">
        <span className="eyebrow">Order tracking</span>
        <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">{latestOrder.id}</h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-ink/70 dark:text-porcelain/70">
          Your latest fit is {latestOrder.status.toLowerCase()}. Staff will update this timeline as fulfillment moves.
        </p>
      </div>
      <div className="timeline">
        {steps.map((step, index) => (
          <div key={step} className={cn("timeline-step", index <= activeStep && "timeline-step-active")}>
            <span>
              {index < activeStep ? <Check className="h-4 w-4" /> : index === activeStep ? <Truck className="h-4 w-4" /> : index + 1}
            </span>
            <strong>{step}</strong>
            <small>{index <= activeStep ? "Complete" : "Pending"}</small>
          </div>
        ))}
      </div>
      <button className="secondary-button mt-8" onClick={() => setView("shop")}>
        Continue shopping
        <ArrowUpRight className="h-4 w-4" />
      </button>
    </section>
  );
}

function ProductGrid({ products: gridProducts }: { products: Product[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {gridProducts.map((product, index) => (
        <ProductCard key={product.id} product={product} index={index} />
      ))}
    </div>
  );
}

function ProductCard({ product, index }: { product: Product; index: number }) {
  const selectProduct = useDriftStore((state) => state.selectProduct);
  const openQuickView = useDriftStore((state) => state.openQuickView);
  const toggleWishlist = useDriftStore((state) => state.toggleWishlist);
  const wishlist = useDriftStore((state) => state.wishlist);
  const addToCart = useDriftStore((state) => state.addToCart);
  const liked = wishlist.includes(product.id);

  return (
    <motion.article
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.2) }}
      className="product-card"
    >
      <button className="product-media" onClick={() => selectProduct(product.id)}>
        <img src={product.image} alt={product.name} />
        <span className="product-badge">{product.isNew ? "New" : product.isSale ? "Sale" : product.drop}</span>
      </button>
      <div className="product-actions">
        <button className="small-icon-button" onClick={() => openQuickView(product.id)} aria-label="Quick view" title="Quick view">
          <Eye className="h-4 w-4" />
        </button>
        <button
          className="small-icon-button"
          onClick={() => toggleWishlist(product.id)}
          aria-label="Add to wishlist"
          title="Wishlist"
        >
          <Heart className={cn("h-4 w-4", liked && "fill-current text-ember")} />
        </button>
      </div>
      <div className="p-4">
        <button className="text-left" onClick={() => selectProduct(product.id)}>
          <span className="block font-mono text-[10px] uppercase text-ink/50 dark:text-porcelain/50">{product.category}</span>
          <h3 className="mt-1 font-display text-3xl leading-none">{product.name}</h3>
        </button>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-mono text-sm">{money.format(product.price)}</span>
          <Rating rating={product.rating} compact />
        </div>
        <div className="mt-4 flex gap-2">
          <button
            className="mini-buy-button"
            onClick={() =>
              addToCart({
                productId: product.id,
                size: product.sizes[0],
                color: product.colors[0].name,
                quantity: 1,
              })
            }
          >
            <ShoppingBag className="h-4 w-4" />
            Add
          </button>
          <button className="mini-view-button" onClick={() => selectProduct(product.id)}>
            Details
          </button>
        </div>
      </div>
    </motion.article>
  );
}

function QuickViewModal() {
  const quickViewId = useDriftStore((state) => state.quickViewId);
  const closeQuickView = useDriftStore((state) => state.closeQuickView);
  const selectProduct = useDriftStore((state) => state.selectProduct);
  const addToCart = useDriftStore((state) => state.addToCart);
  const products = useDriftStore((state) => state.products);
  const product = quickViewId ? productById(products, quickViewId) : null;
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");

  useEffect(() => {
    if (product) {
      setSize(product.sizes[0]);
      setColor(product.colors[0].name);
    }
  }, [product]);

  return (
    <AnimatePresence>
      {product && (
        <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            className="quick-modal"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.25 }}
          >
            <button className="modal-close" onClick={closeQuickView} aria-label="Close quick view">
              <X className="h-5 w-5" />
            </button>
            <img src={product.image} alt={product.name} />
            <div className="quick-copy">
              <span className="eyebrow">{product.drop}</span>
              <h2 className="mt-3 font-display text-5xl leading-none">{product.name}</h2>
              <p className="mt-3 text-sm leading-6 text-ink/70 dark:text-porcelain/70">{product.description}</p>
              <ProductControls
                product={product}
                size={size}
                setSize={setSize}
                color={color}
                setColor={setColor}
                quantity={1}
                setQuantity={() => undefined}
                compact
              />
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  className="primary-button"
                  onClick={() => {
                    addToCart({ productId: product.id, size, color, quantity: 1 });
                    closeQuickView();
                  }}
                >
                  Add to cart
                  <ShoppingBag className="h-4 w-4" />
                </button>
                <button
                  className="secondary-button"
                  onClick={() => {
                    selectProduct(product.id);
                    closeQuickView();
                  }}
                >
                  Full details
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CartDrawer() {
  const cartOpen = useDriftStore((state) => state.cartOpen);
  const closeCart = useDriftStore((state) => state.closeCart);
  const cart = useDriftStore((state) => state.cart);
  const products = useDriftStore((state) => state.products);
  const updateCartItem = useDriftStore((state) => state.updateCartItem);
  const removeCartItem = useDriftStore((state) => state.removeCartItem);
  const coupon = useDriftStore((state) => state.coupon);
  const setCoupon = useDriftStore((state) => state.setCoupon);
  const setView = useDriftStore((state) => state.setView);

  const subtotal = cart.reduce((total, item) => total + productById(products, item.productId).price * item.quantity, 0);
  const discount = coupon.trim().toUpperCase() === "DRIFT10" ? subtotal * 0.1 : 0;
  const shipping = subtotal - discount > 150 || subtotal === 0 ? 0 : 12;
  const total = subtotal - discount + shipping;

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.aside className="cart-shell" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button className="cart-scrim" onClick={closeCart} aria-label="Close cart" />
          <motion.div
            className="cart-drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          >
            <div className="cart-header">
              <div>
                <span className="eyebrow">Cart</span>
                <h2 className="font-display text-5xl">Your fit</h2>
              </div>
              <button className="icon-button" onClick={closeCart} aria-label="Close cart" title="Close cart">
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <EmptyState title="Cart is empty" text="Add one piece or build a full look." />
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => {
                    const product = productById(products, item.productId);
                    return (
                      <div key={`${item.productId}-${item.size}-${item.color}`} className="cart-item">
                        <img src={product.image} alt={product.name} />
                        <div className="min-w-0 flex-1">
                          <strong>{product.name}</strong>
                          <span>
                            {item.size} / {item.color}
                          </span>
                          <div className="quantity-stepper">
                            <button
                              onClick={() => updateCartItem(item.productId, item.size, item.color, item.quantity - 1)}
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span>{item.quantity}</span>
                            <button
                              onClick={() => updateCartItem(item.productId, item.size, item.color, item.quantity + 1)}
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-xs">{money.format(product.price * item.quantity)}</span>
                          <button
                            className="mt-4 block font-mono text-[10px] uppercase text-ember"
                            onClick={() => removeCartItem(item.productId, item.size, item.color)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <label className="mt-6 block">
                  <span className="filter-label">Coupon</span>
                  <input
                    value={coupon}
                    onChange={(event) => setCoupon(event.target.value)}
                    className="text-input"
                    placeholder="Try DRIFT10"
                  />
                </label>

                <div className="cart-totals">
                  <PriceLine label="Subtotal" value={subtotal} />
                  <PriceLine label="Discount" value={-discount} />
                  <PriceLine label="Shipping" value={shipping} />
                  <PriceLine label="Total" value={total} strong />
                </div>

                <button
                  className="primary-button mt-5 w-full justify-center"
                  onClick={() => {
                    closeCart();
                    setView("checkout");
                  }}
                >
                  Checkout
                  <CreditCard className="h-4 w-4" />
                </button>
              </>
            )}
          </motion.div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function ProductControls({
  product,
  size,
  setSize,
  color,
  setColor,
  quantity,
  setQuantity,
  compact = false,
}: {
  product: Product;
  size: string;
  setSize: (size: string) => void;
  color: string;
  setColor: (color: string) => void;
  quantity: number;
  setQuantity: (quantity: number) => void;
  compact?: boolean;
}) {
  return (
    <div className={cn("mt-6 space-y-5", compact && "space-y-4")}>
      <div>
        <span className="filter-label">Size</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {product.sizes.map((item) => (
            <button key={item} className={cn("size-chip", size === item && "size-chip-active")} onClick={() => setSize(item)}>
              {item}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="filter-label">Color</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {product.colors.map((item) => (
            <button
              key={item.name}
              className={cn("color-chip", color === item.name && "color-chip-active")}
              onClick={() => setColor(item.name)}
            >
              <span style={{ backgroundColor: item.value }} />
              {item.name}
            </button>
          ))}
        </div>
      </div>
      {!compact && (
        <div>
          <span className="filter-label">Quantity</span>
          <div className="quantity-stepper mt-2 w-fit">
            <button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity">
              <Minus className="h-3 w-3" />
            </button>
            <span>{quantity}</span>
            <button onClick={() => setQuantity(quantity + 1)} aria-label="Increase quantity">
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionShell({
  eyebrow,
  title,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2 className="mt-3 max-w-3xl font-display text-5xl leading-none sm:text-6xl">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<string> | Array<{ label: string; value: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="filter-label">{label}</span>
      <select className="select-input" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => {
          const item = typeof option === "string" ? { label: option, value: option } : option;
          return (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

function Rating({ rating, reviews, compact = false }: { rating: number; reviews?: number; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs">
      <Star className="h-4 w-4 fill-current text-volt" />
      {rating}
      {!compact && reviews ? <span className="text-ink/50 dark:text-porcelain/50">({reviews} reviews)</span> : null}
    </span>
  );
}

function TimeBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="time-box">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="metric">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function PromiseItem({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="promise-item">
      {icon}
      <span>{title}</span>
    </div>
  );
}

function SizeChart() {
  const rows = [
    ["S", "39 in", "27 in", "23 in"],
    ["M", "42 in", "28 in", "24 in"],
    ["L", "45 in", "29 in", "25 in"],
    ["XL", "48 in", "30 in", "26 in"],
  ];

  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Size chart</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="size-table">
          <thead>
            <tr>
              <th>Size</th>
              <th>Chest</th>
              <th>Length</th>
              <th>Sleeve</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell) => (
                  <td key={cell}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Reviews({ product }: { product: Product }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Reviews</h2>
        <Rating rating={product.rating} reviews={product.reviews} />
      </div>
      <div className="space-y-4">
        {[
          ["Mira", "Boxy in the right way. The print still feels soft after washing."],
          ["Joon", "Styled it with cargos and the fit sits exactly like the photos."],
        ].map(([name, text]) => (
          <div key={name} className="review-row">
            <strong>{name}</strong>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <span />
      <span />
      <span />
    </div>
  );
}

function EmptyState({
  title,
  text,
  action,
  onClick,
}: {
  title: string;
  text: string;
  action?: string;
  onClick?: () => void;
}) {
  return (
    <div className="empty-state">
      <ShoppingBag className="h-8 w-8 text-teal" />
      <h3>{title}</h3>
      <p>{text}</p>
      {action && onClick && (
        <button className="secondary-button mt-4" onClick={onClick}>
          {action}
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function Input({
  label,
  placeholder,
  type = "text",
  value,
  onChange,
  required = false,
  readOnly = false,
}: {
  label: string;
  placeholder: string;
  type?: string;
  value?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  readOnly?: boolean;
}) {
  return (
    <label className="block">
      <span className="filter-label">{label}</span>
      <input
        className="text-input"
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        required={required}
        readOnly={readOnly}
      />
    </label>
  );
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="form-section">
      <legend>{title}</legend>
      <div className="grid gap-3">{children}</div>
    </fieldset>
  );
}

function OrderSummary({ subtotal, shipping, total }: { subtotal: number; shipping: number; total: number }) {
  const cart = useDriftStore((state) => state.cart);
  const products = useDriftStore((state) => state.products);

  return (
    <aside className="order-summary">
      <h2 className="font-display text-4xl">Order summary</h2>
      <div className="mt-5 space-y-4">
        {cart.map((item) => {
          const product = productById(products, item.productId);
          return (
            <div key={`${item.productId}-${item.size}-${item.color}`} className="summary-row">
              <img src={product.image} alt={product.name} />
              <span>
                <strong>{product.name}</strong>
                <small>
                  {item.quantity} x {item.size}
                </small>
              </span>
              <span>{money.format(product.price * item.quantity)}</span>
            </div>
          );
        })}
      </div>
      <div className="cart-totals mt-6">
        <PriceLine label="Subtotal" value={subtotal} />
        <PriceLine label="Shipping" value={shipping} />
        <PriceLine label="Total" value={total} strong />
      </div>
    </aside>
  );
}

function PriceLine({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={cn("price-line", strong && "price-line-strong")}>
      <span>{label}</span>
      <strong>{value < 0 ? `-${money.format(Math.abs(value))}` : money.format(value)}</strong>
    </div>
  );
}

function AdminMetric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="admin-metric">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function SiteFooter() {
  const setView = useDriftStore((state) => state.setView);

  return (
    <footer className="mt-10 border-t border-ink/10 px-4 py-10 dark:border-porcelain/10 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
        <div>
          <span className="font-display text-5xl">DRIFT</span>
          <p className="mt-3 max-w-md text-sm leading-6 text-ink/60 dark:text-porcelain/60">
            Premium streetwear storefront with customer accounts, checkout, order tracking, and Django order management.
          </p>
        </div>
        <div>
          <h3 className="footer-title">Explore</h3>
          <button onClick={() => setView("shop")}>Shop</button>
          <button onClick={() => setView("tracking")}>Order tracking</button>
          <button onClick={() => setView("dashboard")}>Profile</button>
        </div>
        <div>
          <h3 className="footer-title">Support</h3>
          <span>Contact: hello@drift.shop</span>
          <span>FAQ: sizing, shipping, returns</span>
          <span>Drop alerts: every second Friday</span>
        </div>
      </div>
    </footer>
  );
}

export default App;
