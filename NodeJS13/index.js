import express from 'express';
import mongoose from 'mongoose';
import 'dotenv/config';

import Publisher from './models/Publisher.js';
import Magazine from './models/Magazine.js';
import Tag from './models/Tag.js';
import Article from './models/Article.js';

const app = express();
const PORT = process.env.PORT || 3333;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mongoose_hw13';

app.use(express.json());

// Подключение к MongoDB через Mongoose
mongoose
    .connect(MONGO_URI)
    .then(() => {
        console.log('Успешное подключение к MongoDB через Mongoose!');
    })
    .catch((error) => {
        console.error('Ошибка подключения к MongoDB:', error);
    });

// Базовый маршрут
app.get('/', (req, res) => {
    res.send('Сервер с Mongoose и моделями работает!');
});

// Тестовый маршрут для проверки создания связей (1:N и N:M)
app.post('/test-relations', async (req, res) => {
    try {
        // 1. Проверка связи "один ко многим" (Publisher -> Magazine)
        const publisher = await Publisher.create({
            name: 'Tech Media Press',
            location: 'Berlin'
        });

        const magazine = await Magazine.create({
            title: 'Node.js Monthly',
            issueNumber: 42,
            publisher: publisher._id
        });

        // 2. Проверка связи "многие ко многим" (Tag <-> Article)
        const tagJs = await Tag.create({ name: 'JavaScript' });
        const tagDb = await Tag.create({ name: 'MongoDB' });

        const article = await Article.create({
            title: 'Работа с Mongoose',
            content: 'Подробное руководство по схемам и связям в MongoDB.',
            tags: [tagJs._id, tagDb._id]
        });

        // Добавляем ссылку на статью в оба тега
        tagJs.articles.push(article._id);
        tagDb.articles.push(article._id);
        await tagJs.save();
        await tagDb.save();

        res.status(201).json({
            message: 'Тестовые данные со связями успешно созданы',
            publisher,
            magazine,
            article
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Тестовый маршрут для чтения данных с раскрытием связей через populate()
app.get('/test-relations', async (req, res) => {
    try {
        const magazines = await Magazine.find().populate('publisher');
        const articles = await Article.find().populate('tags');
        const tags = await Tag.find().populate('articles');

        res.status(200).json({ magazines, articles, tags });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});
