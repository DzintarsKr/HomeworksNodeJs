import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import sequelize from './config/db.js';
import User from './models/user.js';
import {
    authenticateToken,
    checkMustChangePassword,
    isAdmin
} from './middlewares/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 3333;

app.use(express.json());

// ЗАДАЧА 1: Регистрация с проверкой уникальности email
app.post('/register', async (req, res) => {
    try {
        const { email, password, role, mustChangePassword } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email и пароль обязательны' });
        }

        // Проверяем, существует ли уже пользователь с таким email
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ error: 'Этот email уже зарегистрирован' });
        }

        // Хэшируем пароль с помощью bcrypt
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            email,
            password: hashedPassword,
            role: role || 'user',
            mustChangePassword: Boolean(mustChangePassword)
        });

        res.status(201).json({
            message: 'Пользователь успешно зарегистрирован',
            user: {
                id: newUser.id,
                email: newUser.email,
                role: newUser.role,
                mustChangePassword: newUser.mustChangePassword
            }
        });
    } catch (error) {
        console.error('Ошибка при регистрации:', error);
        res.status(500).json({ error: 'Ошибка сервера при регистрации' });
    }
});

// Вход в систему (выдача JWT-токена для тестирования защищённых маршрутов)
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        // Если при входе стоит флаг mustChangePassword, сообщаем или перенаправляем
        if (user.mustChangePassword) {
            return res.status(200).json({
                message: 'Необходимо сменить пароль перед продолжением работы',
                redirectTo: '/change-password',
                token
            });
        }

        res.status(200).json({
            message: 'Вход выполнен успешно',
            token
        });
    } catch (error) {
        console.error('Ошибка при входе:', error);
        res.status(500).json({ error: 'Ошибка сервера при входе' });
    }
});

// Страница/маршрут перенаправления при mustChangePassword = true
app.all('/change-password-required', (req, res) => {
    res.status(403).json({
        error: 'Требуется обязательная смена пароля. Отправьте POST-запрос на /change-password с полем newPassword.'
    });
});

// ЗАДАЧА 2: Принудительное обновление пароля
app.post('/change-password', authenticateToken, async (req, res) => {
    try {
        const { newPassword } = req.body;

        if (!newPassword) {
            return res.status(400).json({ error: 'Укажите новый пароль (newPassword)' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        req.user.password = hashedPassword;
        req.user.mustChangePassword = false;
        await req.user.save();

        res.status(200).json({ message: 'Пароль успешно обновлён, ограничение снято' });
    } catch (error) {
        console.error('Ошибка при смене пароля:', error);
        res.status(500).json({ error: 'Ошибка сервера при смене пароля' });
    }
});

// ЗАДАЧА 3: Удаление аккаунта с подтверждением текущего пароля
app.post('/delete-account', authenticateToken, checkMustChangePassword, async (req, res) => {
    try {
        const { currentPassword } = req.body;

        if (!currentPassword) {
            return res.status(400).json({ error: 'Введите текущий пароль для подтверждения' });
        }

        const isMatch = await bcrypt.compare(currentPassword, req.user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Неверный текущий пароль' });
        }

        await req.user.destroy();

        res.status(200).json({ message: 'Ваш аккаунт успешно удалён из базы данных' });
    } catch (error) {
        console.error('Ошибка при удалении аккаунта:', error);
        res.status(500).json({ error: 'Ошибка сервера при удалении аккаунта' });
    }
});

// ЗАДАЧА 4: Маршрут только для администраторов
app.get('/admin', authenticateToken, checkMustChangePassword, isAdmin, (req, res) => {
    res.status(200).json({
        message: `Добро пожаловать в панель администратора, ${req.user.email}!`
    });
});

// ЗАДАЧА 5: Изменение email с проверкой пароля и уникальности нового email
app.post('/change-email', authenticateToken, checkMustChangePassword, async (req, res) => {
    try {
        const { newEmail, currentPassword } = req.body;

        if (!newEmail || !currentPassword) {
            return res.status(400).json({ error: 'Укажите новый email и текущий пароль' });
        }

        // Проверяем текущий пароль
        const isMatch = await bcrypt.compare(currentPassword, req.user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Неверный текущий пароль' });
        }

        // Проверяем уникальность нового email
        const emailExists = await User.findOne({ where: { email: newEmail } });
        if (emailExists) {
            return res.status(400).json({ error: 'Этот email уже занят другим пользователем' });
        }

        req.user.email = newEmail;
        await req.user.save();

        res.status(200).json({
            message: 'Email успешно обновлён',
            email: req.user.email
        });
    } catch (error) {
        console.error('Ошибка при смене email:', error);
        res.status(500).json({ error: 'Ошибка сервера при смене email' });
    }
});

// Запуск сервера
app.listen(PORT, async () => {
    try {
        await sequelize.authenticate();
        console.log('Подключение к базе данных MySQL успешно установлено.');
        console.log(`Сервер запущен на http://localhost:${PORT}`);
    } catch (error) {
        console.error('Ошибка подключения к базе данных:', error);
    }
});
