import express from 'express';
import mongoose from 'mongoose';
import 'dotenv/config';

import Category from './models/Category.js';
import Product from './models/Product.js';

const app = express();
const PORT = process.env.PORT || 3333;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/store_hw14';

app.use(express.json());

// Подключение к MongoDB
mongoose
    .connect(MONGO_URI)
    .then(() => {
        console.log('Успешное подключение к базе данных MongoDB!');
    })
    .catch((error) => {
        console.error('Ошибка подключения к MongoDB:', error);
    });

// Базовый маршрут
app.get('/', (req, res) => {
    res.send('API категорий и продуктов работает!');
});

// 1. POST /categories — добавление новой категории
app.post('/categories', async (req, res) => {
    try {
        const { name } = req.body || {};

        if (!name) {
            return res.status(400).json({ error: 'Поле "name" обязательно для заполнения' });
        }

        const category = await Category.create({ name });
        res.status(201).json(category);
    } catch (error) {
        console.error('Ошибка при создании категории:', error);
        res.status(500).json({ error: 'Ошибка сервера при создании категории' });
    }
});

// 2. POST /products — добавление нового продукта с привязкой к категории
app.post('/products', async (req, res) => {
    try {
        const { name, price, category } = req.body || {};

        if (!name || price === undefined || !category) {
            return res.status(400).json({
                error: 'Поля "name", "price" и "category" (ObjectId) обязательны'
            });
        }

        if (!mongoose.Types.ObjectId.isValid(category)) {
            return res.status(400).json({ error: 'Некорректный формат ObjectId для категории' });
        }

        const product = await Product.create({ name, price, category });
        res.status(201).json(product);
    } catch (error) {
        console.error('Ошибка при создании продукта:', error);
        res.status(500).json({ error: 'Ошибка сервера при создании продукта' });
    }
});

// 3. GET /products — получение всех продуктов с данными о категории (populate)
app.get('/products', async (req, res) => {
    try {
        const products = await Product.find().populate('category');
        res.status(200).json(products);
    } catch (error) {
        console.error('Ошибка при получении продуктов:', error);
        res.status(500).json({ error: 'Ошибка сервера при получении продуктов' });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});
