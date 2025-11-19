// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

// Імпортуємо роутери
const authRoutes = require('./routes/authRoutes');
const personnelRoutes = require('./routes/personnelRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Middleware ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'view')));
app.use('/api/personnel', personnelRoutes);

// --- Підключення до MongoDB ---
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/military_personnel', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => console.log('MongoDB підключено успішно'))
    .catch(err => console.error('Помилка підключення до MongoDB:', err));


// --- Підключення Роутів ---
app.use('/api/auth', authRoutes);
app.use('/api/personnel', personnelRoutes);

// Головна сторінка
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


// --- Глобальна обробка помилок ---
app.use((error, req, res, next) => {
    console.error('Глобальна помилка:', error);
    res.status(500).json({ success: false, message: 'Внутрішня помилка сервера' });
});


// --- Запуск сервера ---
const server = app.listen(PORT, () => {
    console.log(`Сервер запущено на порті ${PORT}`);
    console.log(`Відкрийте http://localhost:${PORT} в браузері`);
});


// --- Обробка Graceful Shutdown ---
const gracefulShutdown = (signal) => {
    process.on(signal, () => {
        console.log(`${signal} отримано, закриваємо сервер...`);
        server.close(() => {
            mongoose.connection.close(false, () => {
                console.log('MongoDB з\'єднання закрито');
                process.exit(0);
            });
        });
    });
};

gracefulShutdown('SIGTERM');
gracefulShutdown('SIGINT');