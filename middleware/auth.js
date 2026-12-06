exports.requireLogin = (req, res, next) => {
  if (!req.session.user) {
    req.session.notice = 'Please log in first.';
    return res.redirect('/login');
  }

  next();
};

exports.requireAdmin = (req, res, next) => {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).render('error', {
      title: 'Access denied',
      message: 'Only an administrator can perform this action.'
    });
  }

  next();
};