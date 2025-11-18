require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const passport = require('passport');
const mongoSanitize = require('express-mongo-sanitize');
const xssClean = require('xss-clean');
const rateLimiter = require('./middlewares/rateLimiter');
const { connectMongo } = require('./database/mongoose');
const { errorHandler } = require('./middlewares/errorHandler');
const authRoutes = require('./routes/authRoutes');
const aiRoutes = require('./routes/ai.routes');
const userRoutes = require('./routes/user.routes');
const judgmentsRoutes = require('./routes/judgments.routes');
const lawsRoutes = require('./routes/laws.routes');
const blogRoutes = require('./routes/blog.routes');
const { initPassport } = require('./config/passport');
const { FRONTEND_URL, PORT } = require('./config/env');

const app = express();

// Security & common middlewares
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use(xssClean());

// CORS
app.use(
  cors({
    origin: FRONTEND_URL || '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Rate limiter for all routes
app.use(rateLimiter);

// Passport (Google OAuth)
initPassport(passport);
app.use(passport.initialize());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/user', userRoutes);
app.use('/api/judgments', judgmentsRoutes);
app.use('/api/laws', lawsRoutes);
app.use('/api/blog', blogRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Error handler
app.use(errorHandler);

connectMongo()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`NyayaAI backend listening at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err && err.message ? err.message : err);
    process.exit(1);
  });

module.exports = app;