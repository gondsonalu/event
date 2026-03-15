import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import helmet from 'helmet';
import winston from 'winston';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Logger setup
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/app.log' })
  ]
});

// Database setup
const db = new Database('database.db');
db.pragma('journal_mode = WAL');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT DEFAULT 'student',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT,
    date TEXT NOT NULL,
    startTime TEXT,
    endTime TEXT,
    location TEXT,
    expectedAudience INTEGER,
    budget REAL,
    equipment TEXT,
    security TEXT,
    facultyAdvisor TEXT,
    status TEXT DEFAULT 'draft',
    organizer_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organizer_id) REFERENCES users(id)
  );
`);

// Seed default admin
const seedAdmin = () => {
  const adminEmail = 'admin@gmail.com';
  const existingAdmin = db.prepare('SELECT * FROM users WHERE email = ?').get(adminEmail);
  
  if (!existingAdmin) {
    const hashedPassword = bcrypt.hashSync('admin@123', 10);
    const id = 'admin-001';
    db.prepare('INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, ?)')
      .run(id, adminEmail, hashedPassword, 'System Administrator', 'admin');
    logger.info('Default admin user seeded');
  }
};
seedAdmin();

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Trust proxy for rate limiting behind nginx
  app.set('trust proxy', 1);

  // Security & Middleware
  app.use(helmet({
    contentSecurityPolicy: false,
    frameguard: false,
  }));
  app.use(cors());
  app.use(express.json());

  // Rate Limiting
  const authLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 10,
    message: { error: 'Too Many Requests' },
    standardHeaders: true,
    legacyHeaders: false,
  });

  const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 100,
    message: { error: 'Too Many Requests' },
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api/auth', authLimiter);
  app.use('/api', apiLimiter);

  // Authentication Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  // Health Check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      database: 'sqlite-connected',
      timestamp: new Date().toISOString()
    });
  });

  // Auth APIs
  app.post('/api/auth/register', async (req, res) => {
    const { email, password, name } = req.body;
    
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const id = Math.random().toString(36).substr(2, 9);
      
      const stmt = db.prepare('INSERT INTO users (id, email, password, name) VALUES (?, ?, ?, ?)');
      stmt.run(id, email, hashedPassword, name);
      
      logger.info(`User registered: ${email}`);
      res.status(201).json({ message: 'User registered successfully' });
    } catch (err: any) {
      if (err.code === 'SQLITE_CONSTRAINT') {
        return res.status(400).json({ error: 'Email already exists' });
      }
      logger.error('Registration error', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    try {
      const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role, name: user.name },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        token,
        user: { id: user.id, email: user.email, role: user.role, name: user.name }
      });
    } catch (err) {
      logger.error('Login error', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.get('/api/auth/me', authenticateToken, (req: any, res) => {
    res.json(req.user);
  });

  // Admin APIs
  app.get('/api/admin/users', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'superAdmin') {
      return res.sendStatus(403);
    }
    try {
      const users = db.prepare('SELECT id, email, name, role FROM users').all();
      res.json(users);
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  });

  app.get('/api/admin/events', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'superAdmin') {
      return res.sendStatus(403);
    }
    try {
      const events = db.prepare('SELECT * FROM events ORDER BY date ASC').all();
      res.json(events);
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch events' });
    }
  });

  app.patch('/api/admin/users/:id/role', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'superAdmin') {
      return res.sendStatus(403);
    }
    const { role } = req.body;
    try {
      db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update role' });
    }
  });

  app.delete('/api/admin/users/:id', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'superAdmin') {
      return res.sendStatus(403);
    }
    try {
      db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete user' });
    }
  });

  app.patch('/api/admin/events/:id/status', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'superAdmin') {
      return res.sendStatus(403);
    }
    const { status } = req.body;
    try {
      db.prepare('UPDATE events SET status = ? WHERE id = ?').run(status, req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update event status' });
    }
  });

  // Event APIs
  app.get('/api/events', authenticateToken, async (req: any, res) => {
    try {
      let events;
      // If superAdmin, they can see everything
      if (req.user.role === 'superAdmin') {
        events = db.prepare('SELECT * FROM events ORDER BY date ASC').all();
      } else {
        // For others, only show their own events (where they are the organizer)
        // Note: The user explicitly asked for Faculty, Student, Administrator, and Head to only see their own.
        events = db.prepare('SELECT * FROM events WHERE organizer_id = ? ORDER BY date ASC').all(req.user.id);
      }
      res.json(events);
    } catch (err) {
      logger.error('Error fetching events', err);
      res.status(500).json({ error: 'Failed to fetch events' });
    }
  });

  app.post('/api/events', authenticateToken, async (req: any, res) => {
    const { 
      title, description, category, date, startTime, endTime, 
      location, expectedAudience, budget, equipment, security, 
      facultyAdvisor, status 
    } = req.body;
    
    try {
      const id = Math.random().toString(36).substr(2, 9);
      const stmt = db.prepare(`
        INSERT INTO events (
          id, title, description, category, date, startTime, endTime, 
          location, expectedAudience, budget, equipment, security, 
          facultyAdvisor, status, organizer_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      stmt.run(
        id, title, description, category, date, startTime, endTime, 
        location, expectedAudience, budget, equipment, security, 
        facultyAdvisor, status || 'draft', req.user.id
      );
      
      res.status(201).json({ id, title, status: status || 'draft' });
    } catch (err) {
      logger.error('Event creation error', err);
      res.status(500).json({ error: 'Failed to create event' });
    }
  });

  // Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    
    app.get('*', async (req, res, next) => {
      const url = req.originalUrl;
      try {
        let template = await fs.promises.readFile(
          path.resolve(__dirname, 'index.html'),
          'utf-8'
        );
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    logger.info(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  logger.error('Failed to start server', err);
});
