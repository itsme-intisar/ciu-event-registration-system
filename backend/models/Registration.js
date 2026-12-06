const mongoose = require('mongoose');


// ===============================
// REGISTRATION SCHEMA
// ===============================

const registrationSchema = new mongoose.Schema({

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  }

}, {
  timestamps: true
});


// ===============================
// PREVENT DUPLICATE REGISTRATION
// ===============================

// One user can register for one event only once.

registrationSchema.index(
  { user: 1, event: 1 },
  { unique: true }
);


// ===============================
// EXPORT REGISTRATION MODEL
// ===============================

module.exports = mongoose.model(
  'Registration',
  registrationSchema
);