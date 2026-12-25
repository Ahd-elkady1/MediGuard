const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const { id, iat } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(id);
    const changed = req.user?.passwordChangedAt;
    if (!req.user || (changed && iat < Math.floor(changed / 1000))) throw new Error('Invalid session');
    next();
  } catch (err) {
    res.status(401).json({ message: 'Not authorized' });
  }
};