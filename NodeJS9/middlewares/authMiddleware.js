import jwt from 'jsonwebtoken';
import User from '../models/user.js';

// 1. Проверка авторизации пользователя по JWT-токену
export const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({ error: 'Доступ запрещён: токен не предоставлен' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return res.status(401).json({ error: 'Пользователь не найден' });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(403).json({ error: 'Недействительный или истёкший токен' });
    }
};

// 2. Задача 2: Проверка необходимости принудительной смены пароля
export const checkMustChangePassword = (req, res, next) => {
    if (req.user && req.user.mustChangePassword) {
        // Перенаправляем на страницу/маршрут смены пароля
        return res.redirect(307, '/change-password-required');
    }
    next();
};

// 3. Задача 4: Проверка роли администратора
export const isAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещён: требуются права администратора' });
    }
    next();
};
