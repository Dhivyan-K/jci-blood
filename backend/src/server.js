import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDatabase } from './config/db.js';
import { ensureInitialAdmin } from './services/bootstrapAdmin.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import donorRoutes from './routes/donorRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const app = express();
const configuredOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const localDevelopmentOrigins = process.env.NODE_ENV === 'production'
  ? []
  : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174', 'http://127.0.0.1:5175'];
const allowedOrigins = new Set([...configuredOrigins, ...localDevelopmentOrigins]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: false,
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((error, req, res, next) => {
  if (error?.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(error.errors)[0]?.message || 'Invalid data' });
  }
  if (error?.code === 11000) return res.status(409).json({ message: 'Duplicate record' });
  console.error(error);
  res.status(500).json({ message: 'Internal server error' });
});

const port = Number(process.env.PORT || 5000);
connectDatabase()
  .then(async () => {
    const seeded = await ensureInitialAdmin();
    if (seeded.created) {
      console.log(`Initial administrator provisioned for username "${seeded.username}".`);
    }
    app.listen(port, () => console.log(`JCI Blood Connect API listening on port ${port}`));
  })
  .catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
