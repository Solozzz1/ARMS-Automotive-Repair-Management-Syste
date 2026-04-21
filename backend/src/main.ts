import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const port = parseInt(config.get<string>('PORT') ?? '3000', 10);
  const corsRaw = config.get<string>('CORS_ORIGIN') ?? 'http://localhost:5173';
  let corsOrigins = corsRaw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (corsOrigins.length === 0) {
    corsOrigins = ['http://localhost:5173'];
  }
  app.enableCors({ origin: corsOrigins, credentials: true });
  await app.listen(port);
}
void bootstrap();
