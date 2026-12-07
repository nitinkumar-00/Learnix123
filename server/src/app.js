const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const env = require('./config/env');
const ApiError = require('./utils/ApiError');
const { apiLimiter } = require('./middleware/rateLimiters');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/error');
const v1Routes = require('./routes');

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.clientUrls.includes(origin) || env.isTest) {
        return callback(null, true);
      }
      return callback(ApiError.forbidden(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: true, limit: '256kb' }));
app.use(mongoSanitize({ replaceWith: '_' }));

if (!env.isTest) {
  app.use(morgan(env.isProd ? 'combined' : 'dev'));
}

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: 'Learnix API',
      health: '/api/v1/health',
      apiBase: '/api/v1',
    },
    message: 'Learnix backend is running',
  });
});

app.use('/api/v1', apiLimiter, v1Routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
