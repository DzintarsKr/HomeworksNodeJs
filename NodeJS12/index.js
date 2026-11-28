import express from 'express';
import { ObjectId } from 'mongodb';
import 'dotenv/config';
import { connectToDatabase, getDB } from './db/index.js';

const app = express();
const PORT = process.env.PORT || 3333;

app.use(express.json());

// Базовый маршрут для проверки работы сервера
app.get('/', (req, res) => {
    res.send('MongoDB Products API работает!');
});

// 1. POST /products — создание нового продукта
app.post('/products', async (req, res) => {
    try {
        const { name, price, description } = req.body || {};

        if (!name || price === undefined || !description) {
            return res.status(400).json({
                error: 'Поля "name", "price" и "description" обязательны для заполнения'
            });
        }

        if (typeof price !== 'number') {
            return res.status(400).json({
                error: 'Поле "price" должно быть числом'
            });
        }

        const db = getDB();
        const newProduct = { name, price, description };
        const result = await db.collection('products').insertOne(newProduct);

        res.status(201).json({
            message: 'Продукт успешно создан',
            product: {
                _id: result.insertedId,
                ...newProduct
            }
        });
    } catch (error) {
        console.error('Ошибка при создании продукта:', error);
        res.status(500).json({
            error: 'Ошибка сервера при создании продукта',
            details: error.message
        });
    }
});

// 2. GET /products — получение списка всех продуктов
app.get('/products', async (req, res) => {
    try {
        const db = getDB();
        const products = await db.collection('products').find({}).toArray();
        res.status(200).json(products);
    } catch (error) {
        console.error('Ошибка при получении продуктов:', error);
        res.status(500).json({
            error: 'Ошибка сервера при получении списка продуктов',
            details: error.message
        });
    }
});

// 3. GET /products/:id — получение конкретного продукта по ID
app.get('/products/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Некорректный формат ID продукта' });
        }

        const db = getDB();
        const product = await db.collection('products').findOne({ _id: new ObjectId(id) });

        if (!product) {
            return res.status(404).json({ error: 'Продукт не найден' });
        }

        res.status(200).json(product);
    } catch (error) {
        console.error('Ошибка при получении продукта по ID:', error);
        res.status(500).json({
            error: 'Ошибка сервера при получении продукта',
            details: error.message
        });
    }
});

// 4. PUT /products/:id — обновление информации о продукте
app.put('/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, price, description } = req.body || {};

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Некорректный формат ID продукта' });
        }

        const updateFields = {};
        if (name !== undefined) updateFields.name = name;
        if (price !== undefined) updateFields.price = price;
        if (description !== undefined) updateFields.description = description;

        if (Object.keys(updateFields).length === 0) {
            return res.status(400).json({ error: 'Не переданы данные для обновления' });
        }

        const db = getDB();
        const result = await db.collection('products').updateOne(
            { _id: new ObjectId(id) },
            { $set: updateFields }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Продукт с таким ID не найден' });
        }

        const updatedProduct = await db.collection('products').findOne({ _id: new ObjectId(id) });
        res.status(200).json({
            message: 'Продукт успешно обновлён',
            product: updatedProduct
        });
    } catch (error) {
        console.error('Ошибка при обновлении продукта:', error);
        res.status(500).json({
            error: 'Ошибка сервера при обновлении продукта',
            details: error.message
        });
    }
});

// 5. DELETE /products/:id — удаление продукта
app.delete('/products/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Некорректный формат ID продукта' });
        }

        const db = getDB();
        const result = await db.collection('products').deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Продукт с таким ID не найден' });
        }

        res.status(200).json({ message: 'Продукт успешно удалён' });
    } catch (error) {
        console.error('Ошибка при удалении продукта:', error);
        res.status(500).json({
            error: 'Ошибка сервера при удалении продукта',
            details: error.message
        });
    }
});

// Запуск сервера только после успешного подключения к MongoDB
async function startServer() {
    try {
        await connectToDatabase();
        app.listen(PORT, () => {
            console.log(`Сервер успешно запущен на http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Не удалось запустить сервер из-за ошибки БД:', error);
        process.exit(1);
    }
}

startServer();
