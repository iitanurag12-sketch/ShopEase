require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;
const SECRET = process.env.JWT_SECRET;
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const User = require('./models/User');
const Product = require('./models/Product');
const Order = require('./models/Order');

function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!token) return res.status(401).json({ message: 'Please sign in first.' });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { res.status(401).json({ message: 'Your session expired. Please sign in again.' }); }
}

const sampleProducts = [
  { name:'Wireless Headphones', description:'Comfortable headphones with rich sound.', price:1799, image_url:'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800', category:'Electronics', stock:20 },
  { name:'Smart Watch', description:'Smart watch for everyday fitness tracking.', price:2499, image_url:'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800', category:'Electronics', stock:15 },
  { name:'Everyday Backpack', description:'Minimal backpack for college and work.', price:999, image_url:'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800', category:'Fashion', stock:25 },
  { name:'Running Sneakers', description:'Lightweight sneakers for daily comfort.', price:1599, image_url:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800', category:'Fashion', stock:18 },
  { name:'Desk Lamp', description:'Modern lamp for your study space.', price:799, image_url:'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800', category:'Home', stock:12 },
  { name:'Ceramic Mug Set', description:'Simple ceramic mugs for home.', price:499, image_url:'https://images.unsplash.com/photo-1514228742587-6b1558feca3d?w=800', category:'Home', stock:30 }
];

app.get('/api/health', (_req, res) => res.json({
  status: 'ok',
  database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
}));

app.get('/api/products', async (req, res) => {
  try {
    const filter = {};
    if (req.query.search) filter.name = { $regex: req.query.search, $options: 'i' };
    if (req.query.category) filter.category = req.query.category;
    const rows = await Product.find(filter).sort({ name: 1 }).lean();
    res.json(rows.map(p => ({ ...p, id: p._id.toString() })));
  } catch { res.status(500).json({ message: 'Unable to load products.' }); }
});

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ message: 'Enter all fields. Password must be at least 6 characters.' });
  try {
    const normalizedEmail = email.toLowerCase().trim();
    if (await User.findOne({ email: normalizedEmail })) return res.status(409).json({ message: 'Email already registered.' });
    const hash = await bcrypt.hash(password, 10);
    const userDoc = await User.create({ name: name.trim(), email: normalizedEmail, password_hash: hash });
    const user = { id: userDoc._id.toString(), name: userDoc.name, email: userDoc.email };
    res.status(201).json({ token: jwt.sign(user, SECRET, { expiresIn: '7d' }), user });
  } catch { res.status(500).json({ message: 'Registration failed.' }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const account = await User.findOne({ email: (req.body.email || '').toLowerCase().trim() });
    if (!account || !(await bcrypt.compare(req.body.password || '', account.password_hash)))
      return res.status(401).json({ message: 'Invalid email or password.' });
    const user = { id: account._id.toString(), name: account.name, email: account.email };
    res.json({ token: jwt.sign(user, SECRET, { expiresIn: '7d' }), user });
  } catch { res.status(500).json({ message: 'Login failed.' }); }
});

app.post('/api/orders', requireAuth, async (req, res) => {
  const { items, address } = req.body;
  if (!Array.isArray(items) || !items.length || !address || !address.trim())
    return res.status(400).json({ message: 'Cart and delivery address are required.' });
  const session = await mongoose.startSession();
  try {
    let createdOrder;
    await session.withTransaction(async () => {
      let total = 0;
      const checkedItems = [];
      for (const item of items) {
        if (!mongoose.isValidObjectId(item.id)) throw new Error('Invalid product in cart.');
        const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
        const product = await Product.findOneAndUpdate(
          { _id: item.id, stock: { $gte: qty } },
          { $inc: { stock: -qty } },
          { new: true, session }
        );
        if (!product) throw new Error('A product is unavailable or has insufficient stock.');
        total += product.price * qty;
        checkedItems.push({ product_id: product._id, product_name: product.name, quantity: qty, unit_price: product.price });
      }
      const docs = await Order.create([{
        user_id: req.user.id, total_amount: total, delivery_address: address.trim(),
        status: 'Placed', items: checkedItems
      }], { session });
      createdOrder = docs[0];
    });
    res.status(201).json({ message: 'Order placed successfully!', orderId: createdOrder._id.toString(), total: createdOrder.total_amount });
  } catch (e) { res.status(400).json({ message: e.message || 'Could not place order.' }); }
  finally { await session.endSession(); }
});

app.get('/api/orders', requireAuth, async (req, res) => {
  try {
    const rows = await Order.find({ user_id: req.user.id }).sort({ created_at: -1 }).lean();
    res.json(rows.map(o => ({ id: o._id.toString(), total_amount: o.total_amount, delivery_address: o.delivery_address, status: o.status, created_at: o.created_at })));
  } catch { res.status(500).json({ message: 'Unable to load orders.' }); }
});

app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

async function start() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing. Add your MongoDB Atlas connection string to .env.');
  if (!SECRET) throw new Error('JWT_SECRET is missing. Add a long random secret to .env.');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected.');
  if (await Product.countDocuments() === 0) {
    await Product.insertMany(sampleProducts);
    console.log('Sample products added.');
  }
  app.listen(PORT, () => console.log(`ShopEase running at http://localhost:${PORT}`));
}
start().catch(err => { console.error('Startup failed:', err.message); process.exit(1); });
