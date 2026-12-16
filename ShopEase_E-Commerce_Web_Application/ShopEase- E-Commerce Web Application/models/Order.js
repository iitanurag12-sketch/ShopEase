const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  total_amount: { type: Number, required: true, min: 0 },
  delivery_address: { type: String, required: true, trim: true },
  status: { type: String, default: 'Placed' },
  items: [{
    product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    product_name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unit_price: { type: Number, required: true, min: 0 }
  }]
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

module.exports = mongoose.models.Order || mongoose.model('Order', orderSchema);
