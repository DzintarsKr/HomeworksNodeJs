import { MongoClient } from 'mongodb';
import 'dotenv/config';

const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.DB_NAME || 'shop_db';

const client = new MongoClient(uri);
let db;

export async function connectToDatabase() {
    try {
        await client.connect();
        db = client.db(dbName);
        console.log(`Успешное подключение к MongoDB (база данных: "${dbName}")`);
    } catch (error) {
        console.error('Ошибка при подключении к MongoDB:', error);
        throw error;
    }
}

export function getDB() {
    if (!db) {
        throw new Error('База данных не инициализирована. Сначала вызовите connectToDatabase().');
    }
    return db;
}
