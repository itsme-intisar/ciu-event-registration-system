// ===============================
// GLOBAL VIEW LOCALS MIDDLEWARE
// ===============================

module.exports = (req, res, next) => {

  // Logged-in user information
  res.locals.currentUser = req.session?.user || null;


  // CSRF security token
  res.locals.csrfToken = req.csrfToken
    ? req.csrfToken()
    : '';


  // Success or error notification
  res.locals.notice = req.session?.notice || null;


  // Clear notification after displaying it
  if (req.session) {
    delete req.session.notice;
  }


  next();

};