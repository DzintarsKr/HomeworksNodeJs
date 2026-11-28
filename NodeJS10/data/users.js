import bcrypt from 'bcrypt';

// Симуляция базы данных пользователей
export let users = [
    {
        id: 1,
        username: 'adminUser',
        email: 'admin@test.com',
        password: bcrypt.hashSync('123', 10),
        role: 'admin'
    },
    {
        id: 2,
        username: 'regularUser',
        email: 'user@test.com',
        password: bcrypt.hashSync('123', 10),
        role: 'user'
    }
];

export const removeUserById = (id) => {
    users = users.filter((u) => u.id !== id);
};
