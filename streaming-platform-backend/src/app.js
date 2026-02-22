require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const contentRoutes = require('./routes/contentRoutes');
const streamRoutes = require('./routes/streamRoutes');
const sportsRoutes = require('./routes/sportsRoutes');
const watchlistRoutes = require('./routes/watchlistRoutes');
const searchRoutes = require('./routes/searchRoutes');
const channelRoutes = require('./routes/channelRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const deviceRoutes = require('./routes/deviceRoutes');
const downloadRoutes = require('./routes/downloadRoutes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;

app.use(cors());
app.use(express.json());

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_GENERAL, 10) || 200,
  message: { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
});
app.use('/api', generalLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/stream', streamRoutes);
app.use('/api/sports', sportsRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/channels', channelRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/download', downloadRoutes);

app.get('/health', (req, res) => res.json({ success: true, status: 'ok' }));

app.use(notFoundHandler);
app.use(errorHandler);

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`Streaming platform API running on http://localhost:${port}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      const nextPort = port + 1;
      console.warn(`Port ${port} in use, trying ${nextPort}...`);
      startServer(nextPort);
    } else {
      throw err;
    }
  });
}

startServer(PORT);

module.exports = app;
