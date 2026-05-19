import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';

/** Keep e2e on the same SQLite file global migrations used (dotenv may overwrite SQLITE_PATH later). */
function restoreE2eSqlitePathFromMarker(): void {
  const markerPath = join(__dirname, '..', '.e2e-sqlite-path');
  if (existsSync(markerPath)) {
    process.env.SQLITE_PATH = readFileSync(markerPath, 'utf8').trim();
  }
}

export async function createE2eApplication(): Promise<INestApplication> {
  restoreE2eSqlitePathFromMarker();
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  await app.init();
  return app;
}
