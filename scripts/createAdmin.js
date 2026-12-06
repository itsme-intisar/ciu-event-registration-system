require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../backend/models/User');
(async () => {
  try {
    if (!process.env.MONGODB_URI || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) throw new Error('Set MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD in .env first.');
    await mongoose.connect(process.env.MONGODB_URI);
    const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
    let admin = await User.findOne({ email });
    if (admin) {
      admin.role = 'admin';
      if (process.env.ADMIN_NAME) admin.name = process.env.ADMIN_NAME;
      admin.password = process.env.ADMIN_PASSWORD;
      await admin.save();
      console.log('Existing account promoted to admin and password updated.');
    } else {
      await User.create({ name: process.env.ADMIN_NAME || 'Administrator', email, password: process.env.ADMIN_PASSWORD, role: 'admin' });
      console.log('Admin account created.');
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
  finally { await mongoose.disconnect(); }
})();
