const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');


// ===============================
// USER SCHEMA
// ===============================

const userSchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 60
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  password: {
    type: String,
    required: true,
    minlength: 8,
    select: false
  },

  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  }

}, {
  timestamps: true
});


// ===============================
// PASSWORD HASHING
// ===============================

userSchema.pre('save', async function () {

  // Hash password only when it is modified
  if (!this.isModified('password')) {
    return;
  }

  this.password = await bcrypt.hash(this.password, 12);

});


// ===============================
// PASSWORD COMPARISON
// ===============================

userSchema.methods.comparePassword = function (candidate) {

  return bcrypt.compare(candidate, this.password);

};


// ===============================
// EXPORT USER MODEL
// ===============================

module.exports = mongoose.model('User', userSchema);