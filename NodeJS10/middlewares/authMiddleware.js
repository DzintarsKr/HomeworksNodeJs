import jwt from 'jsonwebtoken';
import 'dotenv/config';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// Генерация JWT-токена
export const generateToken = (user) => {
    return jwt.sign(
        { id: user.id, username: user.username, email: user.email, role: user.role },
        JWT_SECRET,
        { expiresIn: '1h' }
    );
};

// Middleware для проверки JWT токена
export const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ');

    if (!token) {
        return res.status(401).json({ error: 'Доступ запрещён: токен отсутствует' });
    }

    jwt.verify(token, JWT_SECRET, (err, decodedUser) => {
        if (err) {
            return res.status(403).json({ error: 'Недействительный или просроченный токен' });
        }
        req.user = decodedUser;
        next();
    });
};

// Middleware для проверки роли пользователя (Задание 3)
export const authorizeRole = (requiredRole) => {
    return (req, res, next) => {
        if (!req.user || req.user.role !== requiredRole) {
            return res.status(403).json({
                error: `Доступ запрещён: требуется роль "${requiredRole}"`
            });
        }
        next();
    };
};
