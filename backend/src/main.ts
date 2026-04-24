import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { parseBooleanFlag, parseLogLevels } from './logging/logging.config';
import { RequestLoggingInterceptor } from './logging/request-logging.interceptor';
import { GlobalExceptionFilter } from './logging/global-exception.filter';
import { attachRequestId } from './logging/request-id';

async function bootstrap() {
  const loggerLevels = parseLogLevels(process.env.LOG_LEVELS);
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: loggerLevels,
  });
  const config = app.get(ConfigService);
  app.use((req: Request, res: Response, next: NextFunction) => {
    attachRequestId(req, res);
    next();
  });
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
  if (parseBooleanFlag(config.get<string>('REQUEST_LOGGING_ENABLED'), true)) {
    app.useGlobalInterceptors(new RequestLoggingInterceptor());
  }
  app.useGlobalFilters(new GlobalExceptionFilter());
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
  const startupLog = new Logger('Bootstrap');
  startupLog.log(
    `ARMS backend started on port ${port} with log levels: ${loggerLevels.join(', ')}`,
  );
}
void bootstrap();
