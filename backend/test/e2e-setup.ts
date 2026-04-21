import { join } from 'path';

process.env.SQLITE_PATH ??= join(process.cwd(), 'arms-e2e.sqlite');
