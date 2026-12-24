{
const CATS = { 'Electronics': 'radio', 'Clothing & Accessories': 'tote', 'Furniture & Home': 'armchair', 'Books & Stationery': 'notebook', 'Bottles & Kitchenware': 'bottle', 'Sports & Outdoors': 'bicycle' };
const CONDITIONS = ['New', 'Used - Like New', 'Refurbished'];
const PAYMENTS = ['Cash on Delivery', 'Credit Card', 'Debit Card', 'PayPal', 'Bank Transfer'];
const USERS = [
  { id: 'nadia', name: 'Nadia', role: 'Shopper', about: 'Buys, and sells a few things from home' },
  { id: 'greenloop', name: 'GreenLoop Repairs', role: 'Company', about: 'Lists refurbished stock and tracks sales' },
  { id: 'admin', name: 'Sam', role: 'Admin', about: 'Looks after every user and product' },
];
const P = (id, name, price, cat, cond, seller, art, bg, text) => ({ id, name, price, cat, cond, seller, art, bg, text });
const SAMPLE = [
  P(1, 'City bicycle, serviced', 95, 'Sports & Outdoors', 'Refurbished', 'greenloop', 'bicycle', '#cfe6ee', 'New brake pads, new chain and trued wheels. The frame has a few honest scratches near the seat post.'),
  P(2, 'Teal reading chair', 120, 'Furniture & Home', 'Used - Like New', 'nadia', 'armchair', '#f6ddb8', 'Reupholstered last year and barely sat in since. The yellow cushion comes with it.'),
  P(3, 'Tabletop radio', 48, 'Electronics', 'Refurbished', 'greenloop', 'radio', '#d5ead2', 'Rewired and tested. Warm sound, wooden case, and a dial that still glows.'),
  P(4, 'Denim offcut tote', 18, 'Clothing & Accessories', 'New', 'greenloop', 'tote', '#f9e3a6', 'Sewn from old jeans, so every bag is slightly different. Holds a laptop and a weekly shop.'),
  P(5, 'Round sunglasses', 14, 'Clothing & Accessories', 'Used - Like New', 'nadia', 'sunglasses', '#f7cdbb', 'Thin metal frame and tinted lenses with no scratches. Selling because they never suited me.'),
  P(6, 'Adjustable desk lamp', 26, 'Furniture & Home', 'Refurbished', 'greenloop', 'lamp', '#c9dfe4', 'New switch and cable, original orange paint. The arm holds any position you leave it in.'),
  P(7, 'Steel water bottle', 12, 'Bottles & Kitchenware', 'New', 'greenloop', 'bottle', '#fbe0b0', 'Made from recycled steel with a bamboo cap. Keeps water cold through a long day out.'),
  P(8, 'Recycled paper notebook', 6, 'Books & Stationery', 'New', 'greenloop', 'notebook', '#cfe8d4', '120 plain pages of recycled paper in a kraft cover, wire bound so it lies flat.'),
  P(9, 'Pink smartphone', 210, 'Electronics', 'Refurbished', 'greenloop', 'phone', '#d8e3f3', 'New battery and a full reset. Unlocked, 128 GB, with a small mark on one corner.'),
  P(10, 'Backgammon table', 85, 'Furniture & Home', 'Used - Like New', 'nadia', 'table', '#dcead0', 'Solid wood with an inlaid board. Seats two, and doubles as a side table.'),
  P(11, 'Bottle glass vase', 16, 'Bottles & Kitchenware', 'New', 'greenloop', 'vase', '#fbdccb', 'Blown from melted bottles, so you may spot a bubble or two. Greenery not included.'),
  P(12, 'Pair of stoneware mugs', 9, 'Bottles & Kitchenware', 'Used - Like New', 'nadia', 'mugs', '#d3e5e8', 'One yellow, one orange, no chips. They stack, which saves a surprising amount of shelf.'),
];

const KEY = 'recyclify-demo';
const fresh = () => ({ products: SAMPLE.map(p => ({ ...p, sold: false })), users: USERS, me: null, cart: [], orders: [], next: 13 });
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { S = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } };

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => '$' + Number(n).toFixed(2);
const user = id => S.users.find(u => u.id === id);
const me = () => user(S.me);
const product = id => S.products.find(p => p.id === Number(id));
const cart = () => S.cart.map(product).filter(p => p && !p.sold);
const sum = list => list.reduce((t, p) => t + p.price, 0);
const options = (list, now) => list.map(o => `<option${o === now ? ' selected' : ''}>${esc(o)}</option>`).join('');
let timer;
const toast = t => { $('#toast').textContent = t; clearTimeout(timer); timer = setTimeout(() => { $('#toast').textContent = ''; }, 3200); };
const go = h => { if (location.hash === h) render(); else location.hash = h; };

const pic = (p, tag = '') => `<div class="pic" style="background:${esc(p.bg)}">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : art(p.art)}${tag}</div>`;
const card = p => `<a class="card" href="#/product/${p.id}">${pic(p, p.sold ? '<span class="sold">Sold</span>' : '')}
  <div class="line"><h3>${esc(p.name)}</h3><span class="price">${money(p.price)}</span></div><p class="meta">${esc(p.cond)}</p></a>`;
const grid = list => `<div class="grid">${list.map(card).join('')}</div>`;
const empty = (t, link, label) => `<div class="empty"><p>${t}</p><a class="btn" href="${link}">${label}</a></div>`;
const items = (list, extra) => `<ul class="items">${list.map(p => `<li>${pic(p)}<div><h3><a href="#/product/${p.id}">${esc(p.name)}</a></h3><p class="meta">${money(p.price)}</p></div>${extra(p)}</li>`).join('')}</ul>`;
const wrap = h => `<div class="wrap">${h}</div>`;

let filter = { q: '', cat: '', sort: 'Newest' };
const found = () => {
  const q = filter.q.trim().toLowerCase();
  const list = S.products.filter(p => (!filter.cat || p.cat === filter.cat) && (p.name + ' ' + p.text).toLowerCase().includes(q));
  if (filter.sort === 'Price, low to high') list.sort((a, b) => a.price - b.price);
  if (filter.sort === 'Price, high to low') list.sort((a, b) => b.price - a.price);
  return list.sort((a, b) => a.sold - b.sold);
};
const results = () => { const l = found(); return l.length ? grid(l) : '<div class="empty"><p>Nothing matches that search. Try a shorter word or another category.</p></div>'; };

let after = '';  // page to return to once someone signs in
const needs = view => (...a) => { if (me()) return view(...a); after = location.hash; return VIEWS.login(); };

const VIEWS = {
  '': () => ['Recyclify', `<div class="hero"><div><h1>Give old things new life</h1><p>Buy, sell and pass on second-hand and recycled goods, from bicycles to coffee mugs.</p>
      <div class="row"><a class="btn" href="#/shop">Browse the shop</a><a class="btn ghost" href="#/sell">Sell something</a></div></div><div class="scene">${SCENE}</div></div>
    ${wrap(`<div class="head"><h2>Just listed</h2><a href="#/shop">See everything</a></div>${grid(S.products.filter(p => !p.sold).slice(0, 8))}`)}
    <div class="cats">${wrap(`<h2>Shop by category</h2><div class="grid">${Object.entries(CATS).map(([c, a]) => `<a href="#/shop/${encodeURIComponent(c)}">${art(a)}${esc(c)}</a>`).join('')}</div>`)}</div>
    <div class="sell">${wrap(`<div><h2>Got something gathering dust?</h2><p>Add a photo, name your price, and it appears in the shop straight away.</p><a class="btn" href="#/sell">List an item</a></div>${art('box')}`)}</div>`],

  shop: cat => {
    filter.cat = CATS[cat] ? cat : '';
    return ['Shop', wrap(`<h1>Shop</h1><form class="filters" id="filters"><label>Search<input type="search" name="q" id="q" value="${esc(filter.q)}" placeholder="Try “lamp”"></label>
      <label>Category<select name="cat" id="cat"><option value="">All categories</option>${options(Object.keys(CATS), filter.cat)}</select></label>
      <label>Sort by<select name="sort" id="sort">${options(['Newest', 'Price, low to high', 'Price, high to low'], filter.sort)}</select></label></form><div id="results">${results()}</div>`)];
  },

  product: id => {
    const p = product(id);
    if (!p) return VIEWS.missing();
    const mine = S.me === p.seller, inCart = S.cart.includes(p.id);
    const action = p.sold ? '<p><strong>This item has been sold.</strong></p>' : mine ? '<p>This is your listing.</p><button class="ghost" data-act="remove" data-id="' + p.id + '">Remove listing</button>'
      : inCart ? '<a class="btn" href="#/cart">Go to cart</a>' : `<button data-act="add" data-id="${p.id}">Add to cart</button>`;
    const review = p.review ? `<section><h2>Buyer’s review</h2><p><strong>${p.review.stars} out of 5</strong></p><p>${esc(p.review.text)}</p></section>` : '';
    return [p.name, wrap(`<div class="two">${pic(p, p.sold ? '<span class="sold">Sold</span>' : '')}<div><h1>${esc(p.name)}</h1><p class="price big">${money(p.price)}</p><p>${esc(p.text)}</p>
      <dl class="facts"><dt>Condition</dt><dd>${esc(p.cond)}</dd><dt>Category</dt><dd>${esc(p.cat)}</dd><dt>Seller</dt><dd>${esc(user(p.seller)?.name || 'Former member')}</dd></dl>${action}${review}</div></div>`)];
  },

  cart: () => {
    const c = cart();
    return ['Cart', wrap(`<h1>Your cart</h1>${c.length ? `${items(c, p => `<button class="text" data-act="drop" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">Remove</button>`)}
      <p class="total"><span>Total</span><strong>${money(sum(c))}</strong></p><a class="btn" href="#/checkout">Check out</a>` : empty('Your cart is empty.', '#/shop', 'Browse the shop')}`)];
  },

  checkout: needs(() => {
    const c = cart();
    if (!c.length) return VIEWS.cart();
    return ['Checkout', wrap(`<h1>Checkout</h1><div class="two"><form class="stack" id="checkout">
      <label>Full name<input name="name" id="name" required autocomplete="off" value="${esc(me().name)}"></label>
      <label>Delivery address<textarea name="address" id="address" required autocomplete="off">12 Sample Street, Green City</textarea></label>
      <label>Payment method<select name="pay" id="pay">${options(PAYMENTS)}</select></label><p>No payment is taken. Choosing a method only shows how checkout looks.</p><button>Place order</button></form>
      <div class="panel"><h2>Order summary</h2>${items(c, () => '<span></span>')}<p class="total"><span>Total</span><strong>${money(sum(c))}</strong></p></div></div>`)];
  }),

  order: needs(id => {
    const o = S.orders.find(o => o.id === Number(id) && (o.buyer === S.me || me().role === 'Admin'));
    if (!o) return VIEWS.missing();
    const list = o.items.map(i => ({ ...i, ...(product(i.id) || {}) }));
    return [`Order ${o.id}`, wrap(`<h1>Thanks, your order is placed</h1><p>Order ${o.id}, placed ${esc(o.date)}. In this demo nothing is charged or delivered.</p>
      <div class="two"><div>${items(list, () => '<span></span>')}<p class="total"><span>Total</span><strong>${money(sum(o.items))}</strong></p></div>
      <div class="panel"><h2>Delivery</h2><p>${esc(o.name)}<br>${esc(o.address)}</p><p>Paying by ${esc(o.pay)}</p></div></div>
      ${o.buyer === S.me ? list.filter(p => product(p.id) && !p.review).map(p => `<section><h2>Review ${esc(p.name)}</h2><form class="stack" data-review="${p.id}">
        <label>Rating<select name="stars">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${n} out of 5</option>`).join('')}</select></label>
        <label>Your review<textarea name="text" required maxlength="500"></textarea></label><div><button>Post review</button></div></form></section>`).join('') : ''}`)];
  }),

  login: () => ['Sign in', wrap(`<h1>Choose a demo account</h1><p>There are no passwords here. Pick someone to see the site as they would.</p>
    <div class="people">${USERS.map(u => `<button data-act="login" data-id="${u.id}"><div>${u.name}, ${u.role.toLowerCase()}<span>${u.about}</span></div></button>`).join('')}</div>
    <section><h2>Or make your own</h2><form class="stack" id="register"><label>Display name<input name="name" id="newname" required minlength="3" maxlength="40" autocomplete="off"></label>
    <label>Account type<select name="role" id="role"><option>Shopper</option><option>Company</option></select></label><div><button>Create account</button></div></form></section>`)],

  sell: needs(() => me().role === 'Admin' ? ['Sell', wrap(`<h1>List an item</h1>${empty('Admins look after listings but don’t sell. Switch to a shopper or company account to list something.', '#/login', 'Switch account')}`)]
    : ['Sell', wrap(`<h1>List an item</h1><form class="stack" id="sell"><label>Product name<input name="name" id="pname" required minlength="3" maxlength="60"></label>
    <label>Price in dollars<input name="price" id="price" type="number" min="0.01" max="99999" step="0.01" required inputmode="decimal"></label>
    <label>Category<select name="cat" id="pcat">${options(Object.keys(CATS))}</select></label><label>Condition<select name="cond" id="cond">${options(CONDITIONS)}</select></label>
    <label>Description<textarea name="text" id="text" maxlength="600"></textarea></label>
    <label>Photo (optional)<input type="file" name="photo" id="photo" accept="image/jpeg,image/png,image/webp"></label><div><button>Add to the shop</button></div></form>`)]),

  dashboard: needs(() => {
    const u = me(), mine = S.products.filter(p => p.seller === u.id), sold = mine.filter(p => p.sold), orders = S.orders.filter(o => o.buyer === u.id);
    const remove = p => p.sold ? '<strong>Sold</strong>' : `<button class="text" data-act="remove" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">Remove</button>`;
    const top = `<div class="head"><h1>${esc(u.name)}</h1><button class="ghost" data-act="logout">Sign out</button></div>`;
    if (u.role === 'Admin') return ['Dashboard', wrap(`${top}<p>${S.users.length} users, ${S.products.length} products and ${S.orders.length} orders in this demo.</p>
      <section><h2>Users</h2><table><thead><tr><th>Name</th><th>Role</th><th>Listings</th></tr></thead><tbody>${S.users.map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.role)}</td><td>${S.products.filter(p => p.seller === x.id).length}</td></tr>`).join('')}</tbody></table></section>
      <section><h2>Products</h2>${items(S.products, remove)}</section>`)];
    return ['Dashboard', wrap(`${top}<section><div class="head"><h2>Your listings</h2><a class="btn" href="#/sell">List an item</a></div>${mine.length ? items(mine, remove) : '<p>You haven’t listed anything yet.</p>'}</section>
      <section><h2>Your sales</h2>${sold.length ? `<p>${sold.length} sold for ${money(sum(sold))}.</p>` : '<p>No sales yet. Sign in as someone else and buy one of your items to see it here.</p>'}</section>
      <section><h2>Your orders</h2>${orders.length ? `<table><thead><tr><th>Order</th><th>Date</th><th>Total</th></tr></thead><tbody>${orders.map(o => `<tr><td><a href="#/order/${o.id}">Order ${o.id}</a></td><td>${esc(o.date)}</td><td>${money(sum(o.items))}</td></tr>`).join('')}</tbody></table>` : '<p>You haven’t bought anything yet.</p>'}</section>`)];
  }),

  about: () => ['About', wrap(`<div class="two"><div class="prose"><h1>Less waste, more second chances</h1><p>Recyclify is a marketplace for things that still have life in them. People clear out what they no longer use, repair shops sell what they have fixed, and buyers pay less than they would for new.</p>
    <h2>What you can do here</h2><p>Browse and search listings, add your own, fill a cart, check out and review what you bought. Shoppers, companies and admins each see their own dashboard.</p>
    <h2>About this demo</h2><p>This version runs entirely in your browser with sample products. The full application is written in PHP and MySQL.</p></div><div class="pic" style="background:#cfe6ee">${art('bicycle')}</div></div>`)],
  contact: () => ['Contact', wrap(`<h1>Contact</h1><p>This form shows how contact would work. Messages aren’t sent anywhere.</p><form class="stack" id="contact"><label>Your name<input name="name" id="cname" required autocomplete="off"></label><label>Message<textarea name="message" id="message" required></textarea></label><div><button>Try sending</button></div></form>`)],
  privacy: () => ['Privacy policy', wrap(`<div class="prose"><h1>Privacy policy</h1><p>This covers the demo site only. It would need to be replaced before a real shop opened.</p>
    <h2>What is stored</h2><p>Accounts, listings, photos, cart items, orders and reviews you create are saved in your own browser. They aren’t sent to Recyclify or seen by other visitors.</p>
    <h2>Outside services</h2><p>The site is hosted on GitHub Pages and loads its typefaces from Google Fonts. Both receive your IP address when the page loads, as any web host does.</p>
    <h2>Deleting your data</h2><p>Choose “Reset demo” at the bottom of any page, or clear this site’s data in your browser.</p></div>`)],
  terms: () => ['Terms of service', wrap(`<div class="prose"><h1>Terms of service</h1><p>This covers the demo site only. It would need to be replaced before a real shop opened.</p>
    <h2>Nothing is for sale</h2><p>Products, sellers and prices are made up. Placing an order creates no contract, takes no payment and sends no goods.</p>
    <h2>Using the demo</h2><p>Try anything you like. Please use made-up details instead of real names and addresses.</p><h2>No guarantees</h2><p>The demo may change or disappear at any time, and saved entries may be lost.</p></div>`)],
  missing: () => ['Page not found', wrap(empty('That page isn’t here. The item may have been removed.', '#/shop', 'Browse the shop'))],
};

function render(moved) {
  if (location.hash === '#main') return;
  let [, page = '', arg = ''] = location.hash.split('/');
  try { arg = decodeURIComponent(arg); } catch { arg = ''; }
  const [title, html] = (Object.hasOwn(VIEWS, page) ? VIEWS[page] : VIEWS.missing)(arg);
  $('#main').innerHTML = html;
  document.title = title === 'Recyclify' ? 'Recyclify' : `${title} | Recyclify`;
  const n = cart().length;
  $('#nav').innerHTML = [['shop', 'Shop'], ['sell', 'Sell'], ['cart', 'Cart' + (n ? `<span class="count">${n}</span>` : '')], me() ? ['dashboard', 'Dashboard'] : ['login', 'Sign in']]
    .map(([h, t]) => `<a href="#/${h}"${h === page ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  if (moved) { scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
}

const signIn = id => { S.me = id; S.cart = S.cart.filter(i => product(i)?.seller !== id); save(); const to = after || '#/dashboard'; after = ''; go(to); };
const ACTS = {
  add: id => { if (!S.cart.includes(id)) S.cart.push(id); toast('Added to your cart'); },
  drop: id => { S.cart = S.cart.filter(i => i !== id); },
  remove: id => { S.products = S.products.filter(p => p.id !== id); S.cart = S.cart.filter(i => i !== id); toast('Listing removed'); if (location.hash.startsWith('#/product')) { save(); go('#/dashboard'); } },
  login: (_, id) => signIn(id),
  logout: () => { S.me = null; save(); go('#/'); },
  reset: () => { S = fresh(); filter = { q: '', cat: '', sort: 'Newest' }; save(); go('#/'); scrollTo(0, 0); toast('The demo is back to how it started'); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  ACTS[act](Number(b.dataset.id), b.dataset.id);
  if (['add', 'drop', 'remove'].includes(act)) { save(); render(); $('#main').focus({ preventScroll: true }); }
});

// Shrink photos so several fit in the browser's storage
const shrink = async file => {
  const img = await createImageBitmap(file), k = Math.min(1, 640 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8);
};
const FORMS = {
  register: d => { const id = 'u' + Date.now(); S.users = [...S.users, { id, name: d.name.trim(), role: d.role }]; signIn(id); },
  checkout: d => {
    const c = cart(), id = 1001 + S.orders.length;
    S.orders.push({ id, buyer: S.me, name: d.name, address: d.address, pay: d.pay, date: new Date().toLocaleDateString(undefined, { dateStyle: 'medium' }), items: c.map(({ id, name, price, art, bg }) => ({ id, name, price, art, bg })) });
    c.forEach(p => { p.sold = true; }); S.cart = []; save(); go('#/order/' + id);
  },
  sell: async d => {
    let photo;
    if (d.photo?.size) { try { photo = await shrink(d.photo); } catch { return toast('That photo couldn’t be read. Try a JPG or PNG.'); } }
    const p = { ...P(S.next++, d.name.trim(), Number(d.price), d.cat, d.cond, S.me, 'box', '#e6eedd', d.text.trim()), photo, sold: false };
    S.products.unshift(p);
    if (!save()) { delete p.photo; save(); toast('Listed without the photo, because this browser’s storage is full'); } else toast('Your item is in the shop');
    go('#/product/' + p.id);
  },
  contact: () => { toast('Thanks for trying it. Nothing was sent.'); render(); },
};
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, d = Object.fromEntries(new FormData(f));
  if (f.dataset.review) { product(f.dataset.review).review = { stars: Number(d.stars), text: d.text }; save(); toast('Review posted'); return render(); }
  FORMS[f.id]?.(d);
});
document.addEventListener('input', e => {
  if (e.target.form?.id !== 'filters') return;
  Object.assign(filter, Object.fromEntries(new FormData(e.target.form)));
  $('#results').innerHTML = results();
});
addEventListener('hashchange', () => render(true));
render();
}
