const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');

const router = express.Router();


// ===============================
// REGISTER PAGE
// ===============================

router.get('/register', (req, res) => {
  res.render('register', {
    title: 'Create account',
    errors: []
  });
});


// ===============================
// REGISTER USER
// ===============================

router.post('/register', [

  body('name')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Name must be 2–60 characters.'),

  body('email')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .normalizeEmail(),

  body('password')
    .isString()
    .withMessage('Password must be valid.')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must contain at least 8 characters.')

], async (req, res, next) => {

  try {

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).render('register', {
        title: 'Create account',
        errors: errors.array()
      });
    }

    const { name, email, password } = req.body;

    // Check existing email
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).render('register', {
        title: 'Create account',
        errors: [
          { msg: 'An account with this email already exists.' }
        ]
      });
    }

    // Create new user
    const user = await User.create({
      name,
      email,
      password
    });

    // Regenerate session for security
    req.session.regenerate((err) => {

      if (err) {
        return next(err);
      }

      req.session.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role
      };

      req.session.notice = 'Account created successfully.';

      req.session.save((err) => {

        if (err) {
          return next(err);
        }

        res.redirect('/events');

      });

    });

  } catch (err) {

    // Handle duplicate email database error
    if (err.code === 11000) {
      return res.status(409).render('register', {
        title: 'Create account',
        errors: [
          { msg: 'An account with this email already exists.' }
        ]
      });
    }

    next(err);
  }

});


// ===============================
// LOGIN PAGE
// ===============================

router.get('/login', (req, res) => {

  res.render('login', {
    title: 'Log in',
    errors: []
  });

});


// ===============================
// LOGIN USER
// ===============================

router.post('/login', [

  body('email')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .normalizeEmail(),

  body('password')
    .isString()
    .withMessage('Password must be valid.')
    .bail()
    .notEmpty()
    .withMessage('Password is required.')

], async (req, res, next) => {

  try {

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).render('login', {
        title: 'Log in',
        errors: errors.array()
      });
    }

    const email = req.body.email;
    const password = req.body.password;

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');

    // Generic error prevents email discovery
    if (!user || !(await user.comparePassword(password))) {

      return res.status(401).render('login', {
        title: 'Log in',
        errors: [
          { msg: 'Invalid email or password.' }
        ]
      });

    }

    // Regenerate session after successful login
    req.session.regenerate((err) => {

      if (err) {
        return next(err);
      }

      req.session.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role
      };

      req.session.notice = 'Welcome back.';

      req.session.save((err) => {

        if (err) {
          return next(err);
        }

        res.redirect('/events');

      });

    });

  } catch (err) {

    next(err);

  }

});


// ===============================
// LOGOUT USER
// ===============================

router.post('/logout', (req, res, next) => {

  req.session.destroy((err) => {

    if (err) {
      return next(err);
    }

    res.clearCookie('event.sid');

    res.redirect('/login');

  });

});


// ===============================
// EXPORT ROUTER
// ===============================

module.exports = router;