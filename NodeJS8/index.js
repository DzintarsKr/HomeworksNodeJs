import express from 'express';
import 'dotenv/config';
import sequelize from './config/db.js';
import Book from './models/book.js';

const app = express();
const PORT = process.env.PORT || 3333;

// Middleware для парсинга JSON из тела запроса
app.use(express.json());

// 1. GET /books — получение списка всех книг
app.get('/books', async (req, res) => {
    try {
        const books = await Book.findAll();
        res.status(200).json(books);
    } catch (error) {
        console.error('Ошибка при получении списка книг:', error);
        res.status(500).json({ error: 'Ошибка сервера при получении книг' });
    }
});

// 2. POST /books — создание новой книги
app.post('/books', async (req, res) => {
    try {
        const { title, author, year } = req.body;

        if (!title || !author || !year) {
            return res.status(400).json({
                error: 'Поля "title", "author" и "year" обязательны для заполнения'
            });
        }

        const newBook = await Book.create({ title, author, year });
        res.status(201).json(newBook);
    } catch (error) {
        console.error('Ошибка при создании книги:', error);
        res.status(500).json({ error: 'Ошибка сервера при создании книги' });
    }
});

// 3. PUT /books/:id — обновление данных книги по id
app.put('/books/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, author, year } = req.body;

        const [updatedRowsCount] = await Book.update(
            { title, author, year },
            { where: { id } }
        );

        if (updatedRowsCount === 0) {
            return res.status(404).json({ error: 'Книга с таким ID не найдена' });
        }

        const updatedBook = await Book.findByPk(id);
        res.status(200).json({
            message: 'Книга успешно обновлена',
            book: updatedBook
        });
    } catch (error) {
        console.error('Ошибка при обновлении книги:', error);
        res.status(500).json({ error: 'Ошибка сервера при обновлении книги' });
    }
});

// 4. DELETE /books/:id — удаление книги по id
app.delete('/books/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const deletedRowsCount = await Book.destroy({
            where: { id }
        });

        if (deletedRowsCount === 0) {
            return res.status(404).json({ error: 'Книга с таким ID не найдена' });
        }

        res.status(200).json({ message: `Книга с ID ${id} успешно удалена` });
    } catch (error) {
        console.error('Ошибка при удалении книги:', error);
        res.status(500).json({ error: 'Ошибка сервера при удалении книги' });
    }
});

// Запуск сервера и проверка подключения к БД
app.listen(PORT, async () => {
    try {
        await sequelize.authenticate();
        console.log('Подключение к базе данных MySQL успешно установлено.');
        console.log(`Сервер запущен на http://localhost:${PORT}`);
    } catch (error) {
        console.error('Ошибка подключения к базе данных:', error);
    }
});
