const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const dayjs = require('dayjs');
const { JWT_ACCESS_SECRET, JWT_REFRESH_SECRET } = require('./env');

const ACCESS_EXPIRES_IN = '15m';
const REFRESH_EXPIRES_IN = '7d';

function signAccessToken(payload) {
  const jti = uuidv4();
  const token = jwt.sign(payload, JWT_ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES_IN, jwtid: jti });
  const decoded = jwt.decode(token);
  return { token, jti, exp: decoded.exp };
}

function signRefreshToken(payload) {
  const jti = uuidv4();
  const token = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES_IN, jwtid: jti });
  const decoded = jwt.decode(token);
  return { token, jti, exp: decoded.exp };
}

function verifyAccessToken(token) {
  return jwt.verify(token, JWT_ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, JWT_REFRESH_SECRET);
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  ACCESS_EXPIRES_IN,
  REFRESH_EXPIRES_IN,
};