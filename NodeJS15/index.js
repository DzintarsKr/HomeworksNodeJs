import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import 'dotenv/config';

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3333;

// Раздаем статические файлы из папки public
app.use(express.static('public'));

// Обработка WebSocket-соединений через Socket.IO
io.on('connection', (socket) => {
    console.log(`Новый пользователь подключился (ID: ${socket.id})`);

    // Получаем сообщение от клиента
    socket.on('chat message', (msg) => {
        console.log(`Сообщение от [${socket.id}]: ${msg}`);

        // Отправляем обратно клиенту подтверждение о получении
        socket.emit('message confirmation', `Сервер получил ваше сообщение: "${msg}"`);
    });

    // Обработка отключения пользователя
    socket.on('disconnect', () => {
        console.log(`Пользователь отключился (ID: ${socket.id})`);
    });
});

server.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});
