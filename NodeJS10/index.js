import express from 'express';
import bcrypt from 'bcrypt';
import 'dotenv/config';
import { users, removeUserById } from './data/users.js';
import {
    generateToken,
    authenticateJWT,
    authorizeRole
} from './middlewares/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 3333;

app.use(express.json());

// Вход (логин) и получение JWT
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({ error: 'Email и пароль обязательны' });
        }

        const user = users.find((u) => u.email === email);
        if (!user) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }

        const token = generateToken(user);
        res.status(200).json({
            message: 'Авторизация успешна',
            token
        });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера при входе' });
    }
});

// Просмотр списка пользователей (для проверки изменений)
app.get('/users', authenticateJWT, (req, res) => {
    const safeUsers = users.map(({ password, ...rest }) => rest);
    res.status(200).json(safeUsers);
});

// ЗАДАНИЕ 1: Обновление email пользователя
const updateEmailHandler = (req, res) => {
    const { newEmail } = req.body || {};

    if (!newEmail) {
        return res.status(400).json({ error: 'Необходимо указать newEmail' });
    }

    const user = users.find((u) => u.id === req.user.id);
    if (!user) {
        return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const emailTaken = users.some((u) => u.email === newEmail && u.id !== user.id);
    if (emailTaken) {
        return res.status(400).json({ error: 'Этот email уже используется' });
    }

    user.email = newEmail;
    const { password, ...userWithoutPassword } = user;

    res.status(200).json({
        message: 'Email успешно обновлён',
        user: userWithoutPassword
    });
};
app.put('/update-email', authenticateJWT, updateEmailHandler);
app.post('/update-email', authenticateJWT, updateEmailHandler);

// ЗАДАНИЕ 2: Удаление аккаунта пользователя через filter
const deleteAccountHandler = (req, res) => {
    const userExists = users.some((u) => u.id === req.user.id);

    if (!userExists) {
        return res.status(404).json({ error: 'Пользователь не найден' });
    }

    removeUserById(req.user.id);

    res.status(200).json({ message: 'Ваш аккаунт успешно удалён' });
};
app.delete('/delete-account', authenticateJWT, deleteAccountHandler);
app.post('/delete-account', authenticateJWT, deleteAccountHandler);

// ЗАДАНИЕ 3: Обновление роли пользователя (только для admin)
const updateRoleHandler = (req, res) => {
    const { userId, newRole } = req.body || {};

    if (!userId || !newRole) {
        return res.status(400).json({ error: 'Укажите userId и newRole' });
    }

    const targetUser = users.find((u) => u.id === Number(userId));
    if (!targetUser) {
        return res.status(404).json({ error: 'Пользователь с указанным ID не найден' });
    }

    targetUser.role = newRole;
    const { password, ...userWithoutPassword } = targetUser;

    res.status(200).json({
        message: 'Роль пользователя успешно обновлена',
        user: userWithoutPassword
    });
};
app.put('/update-role', authenticateJWT, authorizeRole('admin'), updateRoleHandler);
app.post('/update-role', authenticateJWT, authorizeRole('admin'), updateRoleHandler);

// ЗАДАНИЕ 4: Обновление JWT токена (/refresh-token)
app.post('/refresh-token', authenticateJWT, (req, res) => {
    const currentUser = users.find((u) => u.id === req.user.id);

    if (!currentUser) {
        return res.status(404).json({ error: 'Пользователь не найден, обновление токена невозможно' });
    }

    const newToken = generateToken(currentUser);

    res.status(200).json({
        message: 'Токен успешно обновлён',
        token: newToken
    });
});

app.get('/', (req, res) => {
    res.status(200).send('Сервер Домашней работы 10 работает!');
});

app.listen(PORT, () => {
    console.log(`Сервер успешно запущен на http://localhost:${PORT}`);
});
