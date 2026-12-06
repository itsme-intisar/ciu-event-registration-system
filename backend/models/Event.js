const mongoose = require('mongoose');


// ===============================
// EVENT SCHEMA
// ===============================

const eventSchema = new mongoose.Schema({

  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 100
  },

  description: {
    type: String,
    trim: true,
    maxlength: 2000,
    default: ''
  },

  date: {
    type: Date,
    required: true
  },

  venue: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },

  seatLimit: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'Seat limit must be a whole number.'
    }
  },

  seatsRemaining: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'Remaining seats must be a whole number.'
    }
  }

}, {
  timestamps: true
});


// ===============================
// SEAT VALIDATION
// ===============================

eventSchema.pre('validate', function () {

  if (this.seatsRemaining > this.seatLimit) {
    this.invalidate(
      'seatsRemaining',
      'Remaining seats cannot exceed the total seat limit.'
    );
  }

});


// ===============================
// EVENT DATE INDEX
// ===============================

eventSchema.index({ date: 1 });


// ===============================
// EXPORT EVENT MODEL
// ===============================

module.exports = mongoose.model('Event', eventSchema);