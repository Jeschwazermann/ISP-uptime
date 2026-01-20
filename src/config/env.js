require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 5722,
  NODE_ENV: process.env.NODE_ENV || 'development',
};
