import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { join } from 'path';

config({
  path: [join(process.cwd(), '.env'), join(process.cwd(), '..', '.env')],
});

const database = process.env.SQLITE_PATH ?? join(process.cwd(), 'arms.sqlite');

export default new DataSource({
  type: 'better-sqlite3',
  database,
  synchronize: false,
  logging: false,
  migrations: [join(__dirname, 'database', 'migrations', '*.{ts,js}')],
});
