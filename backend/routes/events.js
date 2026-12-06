const express = require('express');
const { body, validationResult } = require('express-validator');
const mongoose = require('mongoose');

const Event = require('../models/Event');
const User = require('../models/User');
const Registration = require('../models/Registration');

const { requireLogin, requireAdmin } = require('../../middleware/auth');

const router = express.Router();

// ==========================================
// EVENT VALIDATION RULES
// ==========================================

const eventRules = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Title must be 3–100 characters.'),

  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must be under 2,000 characters.'),

  body('date')
    .isISO8601()
    .withMessage('Choose a valid date and time.')
    .custom(value => {
      if (new Date(value) <= new Date()) {
        throw new Error('Event date must be in the future.');
      }
      return true;
    }),

  body('venue')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Venue must be 2–120 characters.'),

  body('seatLimit')
    .isInt({ min: 1, max: 100000 })
    .withMessage('Seat limit must be at least 1.')
];

// ==========================================
// 1. SHOW ALL EVENTS
// ==========================================

router.get('/', async (req, res, next) => {
  try {
    const events = await Event.find().sort({ date: 1 });

    let myIds = [];

    if (req.session.user) {
      const registrations = await Registration.find({
        user: req.session.user.id
      }).select('event');

      myIds = registrations.map(reg => reg.event.toString());
    }

    res.render('events', {
      title: 'Events',
      events,
      myIds
    });

  } catch (err) {
    next(err);
  }
});

// ==========================================
// 2. USER'S REGISTRATIONS
// ==========================================

router.get('/my-registrations', requireLogin, async (req, res, next) => {
  try {
    const registrations = await Registration.find({
      user: req.session.user.id
    })
      .populate('event')
      .sort({ createdAt: -1 });

    res.render('my-registrations', {
      title: 'My Registrations',
      registrations
    });

  } catch (err) {
    next(err);
  }
});

// ==========================================
// 3. ADMIN VIEW ALL REGISTRATIONS
// ==========================================

router.get('/admin/registrations', requireLogin, requireAdmin, async (req, res, next) => {
  try {
    const registrations = await Registration.find()
      .populate('user', 'name email')
      .populate('event', 'title date venue')
      .sort({ createdAt: -1 });

    res.render('admin-registrations', {
      title: 'All Registrations',
      registrations
    });

  } catch (err) {
    next(err);
  }
});

// ==========================================
// 4. ADMIN EDIT REGISTRATION PAGE
// ==========================================

router.get(
  '/admin/registrations/:id/edit',
  requireLogin,
  requireAdmin,
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).render('error', {
          title: 'Not Found',
          message: 'Registration not found.'
        });
      }

      const registration = await Registration.findById(req.params.id);

      if (!registration) {
        return res.status(404).render('error', {
          title: 'Not Found',
          message: 'Registration not found.'
        });
      }

      const users = await User.find().select('name email').sort({ name: 1 });
      const events = await Event.find().sort({ date: 1 });

      res.render('admin-registration-form', {
        title: 'Edit Registration',
        registration,
        users,
        events,
        errors: []
      });

    } catch (err) {
      next(err);
    }
  }
);

// ==========================================
// 5. ADMIN UPDATE REGISTRATION
// ==========================================

router.post(
  '/admin/registrations/:id/update',
  requireLogin,
  requireAdmin,
  async (req, res, next) => {
    try {
      const registrationId = req.params.id;
      const { userId, eventId } = req.body;

      if (
        !mongoose.isValidObjectId(registrationId) ||
        !mongoose.isValidObjectId(userId) ||
        !mongoose.isValidObjectId(eventId)
      ) {
        return res.status(400).send('Invalid registration, user, or event ID.');
      }

      const registration = await Registration.findById(registrationId);

      if (!registration) {
        return res.status(404).render('error', {
          title: 'Not Found',
          message: 'Registration not found.'
        });
      }

      const selectedUser = await User.findById(userId);
      const selectedEvent = await Event.findById(eventId);

      if (!selectedUser || !selectedEvent) {
        return res.status(400).send('Selected user or event does not exist.');
      }

      const oldEventId = registration.event.toString();
      const newEventId = selectedEvent._id.toString();

      let newSeatReserved = false;

      // Reserve a seat if the event is changing.
      if (oldEventId !== newEventId) {

        const availableEvent = await Event.findOneAndUpdate(
          {
            _id: newEventId,
            seatsRemaining: { $gt: 0 },
            date: { $gte: new Date() }
          },
          {
            $inc: { seatsRemaining: -1 }
          },
          { new: true }
        );

        if (!availableEvent) {
          req.session.notice = 'The selected event is full, has passed, or does not exist.';
          return res.redirect('/events/admin/registrations');
        }

        newSeatReserved = true;
      }

      try {
        await Registration.findOneAndUpdate(
          { _id: registrationId },
          {
            user: userId,
            event: eventId
          },
          {
            new: true,
            runValidators: true
          }
        );

      } catch (err) {

        // Restore the reserved seat if updating fails.
        if (newSeatReserved) {
          await Event.updateOne(
            { _id: newEventId },
            { $inc: { seatsRemaining: 1 } }
          );
        }

        if (err.code === 11000) {
          req.session.notice = 'This user is already registered for the selected event.';
          return res.redirect('/events/admin/registrations');
        }

        throw err;
      }

      // Release the old event seat after successful transfer.
      if (oldEventId !== newEventId) {
        await Event.updateOne(
          {
            _id: oldEventId,
            $expr: {
              $lt: ['$seatsRemaining', '$seatLimit']
            }
          },
          {
            $inc: { seatsRemaining: 1 }
          }
        );
      }

      req.session.notice = 'Registration updated successfully.';
      res.redirect('/events/admin/registrations');

    } catch (err) {
      next(err);
    }
  }
);

// ==========================================
// 6. ADMIN DELETE REGISTRATION
// ==========================================

router.post(
  '/admin/registrations/:id/delete',
  requireLogin,
  requireAdmin,
  async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).render('error', {
          title: 'Not Found',
          message: 'Registration not found.'
        });
      }

      const registration = await Registration.findByIdAndDelete(
        req.params.id
      );

      if (!registration) {
        req.session.notice = 'Registration not found.';
        return res.redirect('/events/admin/registrations');
      }

      // Return one seat to the event.
      await Event.updateOne(
        {
          _id: registration.event,
          $expr: {
            $lt: ['$seatsRemaining', '$seatLimit']
          }
        },
        {
          $inc: { seatsRemaining: 1 }
        }
      );

      req.session.notice = 'Registration deleted successfully.';
      res.redirect('/events/admin/registrations');

    } catch (err) {
      next(err);
    }
  }
);

// ==========================================
// 7. USER REGISTER FOR AN EVENT
// ==========================================

router.post('/:id/register', requireLogin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Event not found.'
      });
    }

    const event = await Event.findOneAndUpdate(
      {
        _id: req.params.id,
        seatsRemaining: { $gt: 0 },
        date: { $gte: new Date() }
      },
      {
        $inc: { seatsRemaining: -1 }
      },
      { new: true }
    );

    if (!event) {
      req.session.notice = 'This event is full, has passed, or does not exist.';
      return res.redirect('/events');
    }

    try {
      await Registration.create({
        user: req.session.user.id,
        event: event._id
      });

    } catch (err) {
      await Event.updateOne(
        { _id: event._id },
        { $inc: { seatsRemaining: 1 } }
      );

      if (err.code === 11000) {
        req.session.notice = 'You are already registered for this event.';
        return res.redirect('/events');
      }

      throw err;
    }

    req.session.notice = 'You are registered successfully.';
    res.redirect('/events/my-registrations');

  } catch (err) {
    next(err);
  }
});

// ==========================================
// 8. CANCEL EVENT REGISTRATION
// ==========================================

router.post('/:id/cancel', requireLogin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.redirect('/events/my-registrations');
    }

    const registration = await Registration.findOneAndDelete({
      user: req.session.user.id,
      event: req.params.id
    });

    if (registration) {
      await Event.updateOne(
        {
          _id: registration.event,
          $expr: {
            $lt: ['$seatsRemaining', '$seatLimit']
          }
        },
        {
          $inc: { seatsRemaining: 1 }
        }
      );
    }

    req.session.notice = registration
      ? 'Registration cancelled successfully.'
      : 'Registration not found.';

    res.redirect('/events/my-registrations');

  } catch (err) {
    next(err);
  }
});

// ==========================================
// 9. ADMIN ADD EVENT PAGE
// ==========================================

router.get('/admin/new', requireLogin, requireAdmin, (req, res) => {
  res.render('event-form', {
    title: 'Add Event',
    event: null,
    errors: []
  });
});

// ==========================================
// 10. ADMIN CREATE NEW EVENT
// ==========================================

router.post('/admin', requireLogin, requireAdmin, eventRules, async (req, res, next) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).render('event-form', {
        title: 'Add Event',
        event: req.body,
        errors: errors.array()
      });
    }

    const seatLimit = Number(req.body.seatLimit);

    await Event.create({
      title: req.body.title,
      description: req.body.description,
      date: new Date(req.body.date),
      venue: req.body.venue,
      seatLimit,
      seatsRemaining: seatLimit
    });

    req.session.notice = 'Event created successfully.';
    res.redirect('/events');

  } catch (err) {
    next(err);
  }
});

// ==========================================
// 11. ADMIN EDIT EVENT PAGE
// ==========================================

router.get('/admin/:id/edit', requireLogin, requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Event not found.'
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Event not found.'
      });
    }

    res.render('event-form', {
      title: 'Edit Event',
      event,
      errors: []
    });

  } catch (err) {
    next(err);
  }
});

// ==========================================
// 12. ADMIN UPDATE EVENT
// ==========================================

router.post('/admin/:id/update', requireLogin, requireAdmin, eventRules, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Event not found.'
      });
    }

    const errors = validationResult(req);
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Event not found.'
      });
    }

    if (!errors.isEmpty()) {
      return res.status(400).render('event-form', {
        title: 'Edit Event',
        event: { ...req.body, _id: event._id },
        errors: errors.array()
      });
    }

    const newLimit = Number(req.body.seatLimit);
    const registeredCount = event.seatLimit - event.seatsRemaining;

    if (newLimit < registeredCount) {
      return res.status(400).render('event-form', {
        title: 'Edit Event',
        event,
        errors: [{
          msg: `Seat limit cannot be below ${registeredCount}, the number already registered.`
        }]
      });
    }

    event.title = req.body.title;
    event.description = req.body.description;
    event.date = new Date(req.body.date);
    event.venue = req.body.venue;
    event.seatLimit = newLimit;
    event.seatsRemaining = newLimit - registeredCount;

    await event.save();

    req.session.notice = 'Event updated successfully.';
    res.redirect('/events');

  } catch (err) {
    next(err);
  }
});

// ==========================================
// 13. ADMIN DELETE EVENT
// ==========================================

router.post('/admin/:id/delete', requireLogin, requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Event not found.'
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Event not found.'
      });
    }

    await Registration.deleteMany({
      event: req.params.id
    });

    await Event.findByIdAndDelete(req.params.id);

    req.session.notice = 'Event deleted successfully.';
    res.redirect('/events');

  } catch (err) {
    next(err);
  }
});

// ==========================================
// 14. VIEW SINGLE EVENT DETAILS
// ==========================================

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Event not found.'
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Event not found.'
      });
    }

    let isRegistered = false;

    if (req.session.user) {
      const registration = await Registration.findOne({
        user: req.session.user.id,
        event: event._id
      });

      isRegistered = Boolean(registration);
    }

    res.render('event-details', {
      title: event.title,
      event,
      isRegistered
    });

  } catch (err) {
    next(err);
  }
});

module.exports = router;