import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { join } from 'path';

config({
  path: [join(process.cwd(), '.env'), join(process.cwd(), '..', '.env')],
});

const location = process.env.SQLITE_PATH ?? join(process.cwd(), 'arms.sqlite');

export default new DataSource({
  type: 'sqljs',
  location,
  autoSave: true,
  synchronize: false,
  logging: false,
  migrations: [join(__dirname, 'database', 'migrations', '*.{ts,js}')],
});
