import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Heart, Search, ShoppingBag, SlidersHorizontal, Sparkles, UserRound, X } from 'lucide-react'
import './styles.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'
const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || ''
const stripePromise = STRIPE_PUBLISHABLE_KEY ? loadStripe(STRIPE_PUBLISHABLE_KEY) : null

const demoProducts = [
  { id: 1, name: 'SilkSculpt Serum', category_name: 'Skin Care', price: '35.00', rating: '4.9', stock: 12, image_url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=700&q=85', discount: 50 },
  { id: 2, name: 'SilkSkin Serum', category_name: 'Skin Care', price: '48.00', rating: '4.8', stock: 8, image_url: 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=700&q=85', discount: 20 },
  { id: 3, name: 'Argan Glow', category_name: 'Hair Care', price: '63.00', rating: '5.0', stock: 10, image_url: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=85', discount: 30 },
  { id: 4, name: 'Nephrolepis Exaltata', category_name: 'Body Care', price: '45.00', rating: '5.0', stock: 5, image_url: 'https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=700&q=85', discount: 10 },
  { id: 5, name: 'Smooth Foundation', category_name: 'Makeup', price: '20.00', rating: '5.0', stock: 16, image_url: 'https://images.unsplash.com/photo-1631214524020-7e18db9a8f92?auto=format&fit=crop&w=700&q=85', discount: 50 },
  { id: 6, name: 'Smooth Body Cream', category_name: 'Body Care', price: '30.00', rating: '5.0', stock: 11, image_url: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=85', discount: 50 },
  { id: 7, name: 'Aqua Wellness', category_name: 'Body Care', price: '30.00', rating: '4.8', stock: 7, image_url: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=700&q=85', discount: 50 },
  { id: 8, name: 'Velvet Rose', category_name: 'Makeup', price: '10.00', rating: '4.9', stock: 20, image_url: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=700&q=85', discount: 50 },
  { id: 9, name: 'Herbal Haven', category_name: 'Body Care', price: '10.00', rating: '5.0', stock: 18, image_url: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=700&q=85', discount: 50 },
  { id: 10, name: 'Essence Body Gel', category_name: 'Body Care', price: '30.00', rating: '4.8', stock: 9, image_url: 'https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=700&q=85', discount: 50 },
  { id: 11, name: 'HydraLuxe Serum', category_name: 'Skin Care', price: '20.00', rating: '4.9', stock: 14, image_url: 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=700&q=85', discount: 50 },
  { id: 12, name: 'OceanMist Moisturizer', category_name: 'Skin Care', price: '20.00', rating: '4.8', stock: 12, image_url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=700&q=85', discount: 50 },
]

function App() {
  const [products, setProducts] = useState(demoProducts)
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('default')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [cart, setCart] = useState([])
  const [favorites, setFavorites] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [apiOnline, setApiOnline] = useState(false)
  const [paymentSecret, setPaymentSecret] = useState('')
  const [paymentMessage, setPaymentMessage] = useState('')
  const [currentPage, setCurrentPage] = useState('shop')
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('signin')
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('webline_user') || 'null'))

  useEffect(() => {
    fetch(`${API_URL}/products/`).then((response) => response.ok ? response.json() : Promise.reject()).then((data) => {
      const result = Array.isArray(data) ? data : data.results
      if (result?.length) setProducts(result)
      setApiOnline(true)
    }).catch(() => setApiOnline(false))
  }, [])

  const categories = ['All', ...new Set(products.map((product) => product.category_name || 'Beauty'))]
  const filteredProducts = useMemo(() => {
    const result = products.filter((product) => (activeCategory === 'All' || (product.category_name || 'Beauty') === activeCategory) && product.name.toLowerCase().includes(search.toLowerCase()))
    if (sort === 'price-low') return [...result].sort((a, b) => Number(a.price) - Number(b.price))
    if (sort === 'price-high') return [...result].sort((a, b) => Number(b.price) - Number(a.price))
    if (sort === 'rating') return [...result].sort((a, b) => Number(b.rating) - Number(a.rating))
    return result
  }, [activeCategory, products, search, sort])

  const toggleFavorite = (id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const addToCart = (product) => setCart((current) => current.some((item) => item.id === product.id) ? current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item) : [...current, { ...product, quantity: 1 }])
  const cartTotal = cart.reduce((total, item) => total + Number(item.price) * item.quantity, 0)
  const navigateTo = (page, category = 'All') => {
    setCurrentPage(page)
    if (category !== 'All') setActiveCategory(category)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const openAuth = (mode = 'signin') => { setAuthMode(mode); setAuthOpen(true) }
  const signOut = () => { localStorage.removeItem('webline_access'); localStorage.removeItem('webline_refresh'); localStorage.removeItem('webline_user'); setUser(null) }
  const startPayment = async () => {
    if (!user) { setCartOpen(false); openAuth('signin'); return }
    const access = localStorage.getItem('webline_access')
    if (!access) { setCartOpen(false); openAuth('signin'); return }
    if (!STRIPE_PUBLISHABLE_KEY) { setPaymentMessage('Stripe n’est pas configuré côté frontend. Ajoute VITE_STRIPE_PUBLISHABLE_KEY dans front_end/.env.'); return }
    setPaymentMessage('Création de la commande...')
    try {
      const syncResponses = await Promise.all(cart.map((item) => fetch(`${API_URL}/cart/`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` }, body: JSON.stringify({ product_id: item.id, quantity: item.quantity }) })))
      if (syncResponses.some((response) => !response.ok)) throw new Error('Impossible de synchroniser le panier avec le serveur.')
      const checkout = await fetch(`${API_URL}/orders/checkout/`, { method: 'POST', headers: { Authorization: `Bearer ${access}` } })
      const order = await checkout.json()
      if (!checkout.ok) throw new Error(order.detail || 'Impossible de créer la commande.')
      const payment = await fetch(`${API_URL}/orders/${order.id}/pay/`, { method: 'POST', headers: { Authorization: `Bearer ${access}` } })
      const paymentData = await payment.json()
      if (!payment.ok) throw new Error(paymentData.detail || 'Impossible de démarrer le paiement Stripe.')
      setPaymentSecret(paymentData.client_secret); setPaymentMessage('')
    } catch (error) { setPaymentMessage(error.message) }
  }

  return <div className="app-shell">
    <div className="topbar"><span>Call Us : +123-456-789</span><span>Sign up and GET <b>20% OFF</b> for your first order. <button className="topbar-link" onClick={() => openAuth('signup')}>Sign up now</button></span><span className="socials">● ◉ ◎ ○</span></div>
    <header className="navbar">
      <a className="brand" href="#top"><span className="brand-mark"><Sparkles size={16} /></span> Verdant <b>Beauty.</b></a>
      <nav><button className={currentPage === 'home' ? 'active' : ''} onClick={() => navigateTo('home')}>Home</button><button className={currentPage === 'shop' ? 'active' : ''} onClick={() => navigateTo('shop')}>Shop</button><button className={currentPage === 'skin-care' ? 'active' : ''} onClick={() => navigateTo('skin-care', 'Skin Care')}>Skin Care</button><button className={currentPage === 'makeup' ? 'active' : ''} onClick={() => navigateTo('makeup', 'Makeup')}>Makeup</button><button className={currentPage === 'hair-care' ? 'active' : ''} onClick={() => navigateTo('hair-care', 'Hair Care')}>Hair Care</button><button className={currentPage === 'about' ? 'active' : ''} onClick={() => navigateTo('about')}>About Us</button><button className={currentPage === 'blogs' ? 'active' : ''} onClick={() => navigateTo('blogs')}>Blogs</button></nav>
      <div className="nav-actions"><button aria-label="Search" onClick={() => document.getElementById('search').focus()}><Search size={19} /></button><button aria-label="Favorites"><Heart size={19} /></button><button aria-label="Cart" onClick={() => setCartOpen(true)} className="cart-button"><ShoppingBag size={19} />{cart.length > 0 && <em>{cart.length}</em>}</button><button aria-label={user ? 'Account menu' : 'Sign in'} onClick={() => openAuth('signin')} className={user ? 'user-button signed-in' : 'user-button'}><UserRound size={19} /><span>{user ? user.username : ''}</span></button></div>
    </header>
    <main id="top">
      {currentPage === 'shop' || currentPage === 'skin-care' || currentPage === 'makeup' || currentPage === 'hair-care' ? <><section className="page-hero"><div className="hero-dots left" /><div><p className="eyebrow">THE EVERYDAY RITUAL</p><h1>{currentPage === 'shop' ? 'Shop' : currentPage.replace('-', ' ')}</h1><p>Home <span>/</span> {currentPage === 'shop' ? 'Shop' : currentPage.replace('-', ' ')}</p></div><div className="hero-dots right" /></section><section id="catalog" className="catalog-wrap">
        <aside className="filters"><div className="filter-heading"><h2>Filter Options</h2><SlidersHorizontal size={18} /></div><FilterGroup title="By Categories">{categories.slice(0, 7).map((category) => <label key={category}><input type="radio" checked={activeCategory === category} onChange={() => { setActiveCategory(category); setPage(1) }} />{category === 'All' ? 'All products' : category}</label>)}</FilterGroup><FilterGroup title="By Skin Type"><label><input type="checkbox" />Normal</label><label><input type="checkbox" />Oily</label><label><input type="checkbox" />Dry</label><label><input type="checkbox" />Combination</label><label><input type="checkbox" />Sensitive</label></FilterGroup><FilterGroup title="Price"><div className="price-range"><span>$10.00</span><span>$100.00</span></div><input className="range" type="range" min="10" max="100" defaultValue="65" /></FilterGroup><FilterGroup title="Review"><label className="stars">★★★★★ <small>5 Star</small></label><label className="stars">★★★★<i>★</i> <small>4 Star</small></label><label className="stars">★★★<i>★★</i> <small>3 Star</small></label><label className="stars">★★<i>★★★</i> <small>2 Star</small></label></FilterGroup><FilterGroup title="By Promotions"><label><input type="checkbox" />New Arrivals</label><label><input type="checkbox" defaultChecked />Best Sellers</label><label><input type="checkbox" />On Sale</label></FilterGroup><FilterGroup title="Availability"><label><input type="checkbox" defaultChecked />In Stock</label><label><input type="checkbox" />Out of Stocks</label></FilterGroup></aside>
        <div className="product-area"><div className="catalog-toolbar"><span>Showing <b>{filteredProducts.length ? (page - 1) * 12 + 1 : 0}-{Math.min(page * 12, filteredProducts.length)}</b> of {filteredProducts.length} results</span><div className="toolbar-right"><label htmlFor="search" className="search-box"><Search size={16} /><input id="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search product" /></label><label className="sort-label">Sort by : <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="default">Default Sorting</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Top rated</option></select><ChevronDown size={14} /></label></div></div><div className="active-filters"><span>Active Filter</span>{activeCategory !== 'All' && <button onClick={() => setActiveCategory('All')}>{activeCategory} ×</button>}<button onClick={() => setActiveCategory('All')}>Best Seller ×</button><button>In Stock ×</button><button className="clear" onClick={() => { setActiveCategory('All'); setSearch('') }}>Clear All</button></div><div className="product-grid">{filteredProducts.map((product, index) => <ProductCard key={product.id} product={product} index={index} favorite={favorites.includes(product.id)} onFavorite={() => toggleFavorite(product.id)} onOpen={() => setSelected(product)} onAdd={() => { addToCart(product); setCartOpen(true) }} />)}</div>{!filteredProducts.length && <div className="empty-state">Aucun produit ne correspond à cette recherche.</div>}<div className="pagination"><button disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft size={17} /></button><button className="current">{page}</button><button onClick={() => setPage(page + 1)}>2</button><button onClick={() => setPage(page + 1)}>3</button><span>...</span><button onClick={() => setPage(10)}>10</button><button onClick={() => setPage(page + 1)}><ChevronRight size={17} /></button></div></div>
      </section></> : <InfoPage page={currentPage} onShop={() => navigateTo('shop')} />}
      {currentPage !== 'home' && <section id="about" className="benefits"><Benefit icon="◈" title="Free Shipping" copy="Free shipping for order above $50" /><Benefit icon="▱" title="Flexible Payment" copy="Multiple secure payment options" /><Benefit icon="♧" title="24×7 Support" copy="We support online all days." /></section>}
    </main>
    {selected && <ProductModal product={selected} onClose={() => setSelected(null)} onAdd={() => { addToCart(selected); setCartOpen(true); setSelected(null) }} />}
    {cartOpen && <CartDrawer cart={cart} total={cartTotal} onClose={() => setCartOpen(false)} onRemove={(id) => setCart(cart.filter((item) => item.id !== id))} onCheckout={startPayment} message={paymentMessage} />}
    {paymentSecret && stripePromise && <Elements stripe={stripePromise} options={{ clientSecret: paymentSecret }}><PaymentModal onClose={() => { setPaymentSecret(''); setPaymentMessage('') }} onSuccess={() => { setPaymentSecret(''); setCart([]); setPaymentMessage('Paiement confirmé.') }} /></Elements>}
    {authOpen && <AuthModal mode={authMode} user={user} onModeChange={setAuthMode} onClose={() => setAuthOpen(false)} onSuccess={(nextUser) => { setUser(nextUser); setAuthOpen(false) }} onSignOut={signOut} />}
    <div className={`api-status ${apiOnline ? 'online' : ''}`}><span />{apiOnline ? 'API connectée' : 'Mode démo'}</div>
  </div>
}

function FilterGroup({ title, children }) { return <div className="filter-group"><h3>{title}</h3>{children}</div> }
function ProductCard({ product, index, favorite, onFavorite, onOpen, onAdd }) { return <article className="product-card" style={{ '--delay': `${index * 55}ms` }}><div className="product-image" onClick={onOpen}><img src={product.image_url} alt={product.name} /><span className="discount">{product.discount || 20}% off</span><div className="card-actions"><button aria-label="Add to favorites" onClick={(event) => { event.stopPropagation(); onFavorite() }} className={favorite ? 'liked' : ''}><Heart size={17} fill={favorite ? 'currentColor' : 'none'} /></button><button aria-label="View details" onClick={(event) => { event.stopPropagation(); onOpen() }}>⤢</button><button aria-label="Add to cart" onClick={(event) => { event.stopPropagation(); onAdd() }}><ShoppingBag size={17} /></button></div></div><div className="product-meta"><span>{product.category_name || 'Beauty'}</span><strong>★ {Number(product.rating || 0).toFixed(1)}</strong></div><h3 onClick={onOpen}>{product.name}</h3><div className="price">${Number(product.price).toFixed(2)} <del>${(Number(product.price) * 2).toFixed(2)}</del></div></article> }
function Benefit({ icon, title, copy }) { return <div className="benefit"><span>{icon}</span><div><strong>{title}</strong><p>{copy}</p></div></div> }
function InfoPage({ page, onShop }) {
  const content = {
    home: { eyebrow: 'WELCOME TO VERDANT', title: 'Beauty, made beautifully.', text: 'Des essentiels soigneusement choisis pour créer un rituel simple, doux et lumineux.', button: 'Explore the collection' },
    about: { eyebrow: 'OUR PHILOSOPHY', title: 'Beauty with intention.', text: 'Verdant Beauty réunit des soins, des textures et des couleurs pensés pour accompagner chaque quotidien.', button: 'Shop our essentials' },
    blogs: { eyebrow: 'THE VERDANT JOURNAL', title: 'Notes on the everyday ritual.', text: 'Conseils, inspirations et histoires autour du soin de soi, de la beauté et des gestes qui font du bien.', button: 'Discover products' },
  }[page] || { eyebrow: 'VERDANT BEAUTY', title: 'Find your ritual.', text: 'Une sélection de beauté pensée pour vous.', button: 'Shop now' }
  return <section className="info-page"><div className="info-copy"><p className="eyebrow">{content.eyebrow}</p><h1>{content.title}</h1><p>{content.text}</p><button className="primary-button" onClick={onShop}>{content.button} <ArrowRight size={17} /></button></div><div className="info-image"><img src="https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=1200&q=85" alt="Beauty products and flowers" /></div></section>
}
function ProductModal({ product, onClose, onAdd }) { return <div className="modal-backdrop" onClick={onClose}><div className="product-modal" onClick={(event) => event.stopPropagation()}><button className="close" onClick={onClose}><X size={20} /></button><img src={product.image_url} alt={product.name} /><div><p className="eyebrow">{product.category_name || 'Beauty'}</p><h2>{product.name}</h2><div className="modal-rating">★ {product.rating} <span>In stock: {product.stock}</span></div><p className="modal-description">A carefully selected beauty essential created for a soft, luminous daily ritual. Lightweight, considered and made to feel good on your skin.</p><strong className="modal-price">${Number(product.price).toFixed(2)}</strong><button className="primary-button" onClick={onAdd}>Add to bag <ArrowRight size={17} /></button></div></div></div> }
function CartDrawer({ cart, total, onClose, onRemove, onCheckout, message }) { return <div className="drawer-backdrop" onClick={onClose}><aside className="cart-drawer" onClick={(event) => event.stopPropagation()}><div className="drawer-head"><h2>Your Bag <span>{cart.length}</span></h2><button onClick={onClose}><X /></button></div>{cart.length ? <><div className="cart-items">{cart.map((item) => <div className="cart-item" key={item.id}><img src={item.image_url} alt="" /><div><strong>{item.name}</strong><span>Qty {item.quantity}</span><b>${(Number(item.price) * item.quantity).toFixed(2)}</b></div><button onClick={() => onRemove(item.id)}><X size={15} /></button></div>)}</div><div className="drawer-total"><span>Subtotal</span><strong>${total.toFixed(2)}</strong></div>{message && <p className="payment-message">{message}</p>}<button className="primary-button checkout" onClick={onCheckout}>Checkout with Stripe <ArrowRight size={17} /></button></> : <div className="empty-cart"><ShoppingBag size={30} /><p>Your bag is empty.</p></div>}</aside></div> }
function PaymentModal({ onClose, onSuccess }) {
  const stripe = useStripe(); const elements = useElements(); const [message, setMessage] = useState(''); const [loading, setLoading] = useState(false)
  const submit = async (event) => { event.preventDefault(); if (!stripe || !elements) return; setLoading(true); const result = await stripe.confirmPayment({ elements, redirect: 'if_required' }); if (result.error) setMessage(result.error.message); else onSuccess(); setLoading(false) }
  return <div className="modal-backdrop"><div className="payment-modal"><button className="close" onClick={onClose}><X size={20} /></button><p className="eyebrow">SECURE CHECKOUT</p><h2>Complete your payment</h2><form onSubmit={submit}><PaymentElement />{message && <p className="payment-message">{message}</p>}<button className="primary-button auth-submit" disabled={!stripe || loading}>{loading ? 'Processing...' : 'Pay securely'} <ArrowRight size={16} /></button></form></div></div>
}
function AuthModal({ mode, user, onModeChange, onClose, onSuccess, onSignOut }) {
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setMessage('')
    try {
      if (mode === 'signup') {
        const register = await fetch(`${API_URL}/auth/register/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
        if (!register.ok) { const error = await register.json(); throw new Error(Object.values(error).flat().join(' ')) }
        setMessage('Compte créé. Connexion en cours...')
      }
      const login = await fetch(`${API_URL}/auth/token/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: form.username, password: form.password }) })
      if (!login.ok) throw new Error('Nom d’utilisateur ou mot de passe incorrect.')
      const tokens = await login.json(); localStorage.setItem('webline_access', tokens.access); localStorage.setItem('webline_refresh', tokens.refresh)
      const nextUser = { username: form.username, email: form.email }; localStorage.setItem('webline_user', JSON.stringify(nextUser)); onSuccess(nextUser)
    } catch (error) { setMessage(error.message || 'Une erreur est survenue. Vérifie que l’API est démarrée.') } finally { setLoading(false) }
  }
  return <div className="modal-backdrop" onClick={onClose}><div className="auth-modal" onClick={(event) => event.stopPropagation()}><button className="close" onClick={onClose}><X size={20} /></button>{user ? <><p className="eyebrow">YOUR ACCOUNT</p><h2>Bonjour, {user.username}</h2><p className="auth-copy">Ton compte est connecté. Tu peux maintenant retrouver tes commandes et finaliser tes achats.</p><button className="primary-button auth-submit" onClick={onSignOut}>Se déconnecter</button></> : <><div className="auth-tabs"><button className={mode === 'signin' ? 'selected' : ''} onClick={() => { onModeChange('signin'); setMessage('') }}>Sign in</button><button className={mode === 'signup' ? 'selected' : ''} onClick={() => { onModeChange('signup'); setMessage('') }}>Sign up</button></div><p className="eyebrow">WELCOME TO VERDANT</p><h2>{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h2><p className="auth-copy">{mode === 'signin' ? 'Connecte-toi pour continuer ton rituel beauté.' : 'Rejoins-nous et profite de 20% sur ta première commande.'}</p><form onSubmit={submit}>{mode === 'signup' && <label>Username<input required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></label>}{mode === 'signin' && <label>Username<input required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></label>}{mode === 'signup' && <label>Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>}<label>Password<input required minLength="8" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>{message && <p className={`auth-message ${message.startsWith('Compte') ? 'success' : ''}`}>{message}</p>}<button className="primary-button auth-submit" disabled={loading}>{loading ? 'Connexion...' : mode === 'signin' ? 'Sign in' : 'Create account'} <ArrowRight size={16} /></button></form></>}</div></div>
}

createRoot(document.getElementById('root')).render(<App />)
