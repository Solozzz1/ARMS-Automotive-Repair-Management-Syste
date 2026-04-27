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

function parseInteger(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

async function listenWithPortRetry(
  app: NestExpressApplication,
  preferredPort: number,
  autoIncrement: boolean,
  maxRetries: number,
): Promise<number> {
  let port = preferredPort;
  let attempts = 0;
  const bootstrapLog = new Logger('Bootstrap');

  while (true) {
    try {
      await app.listen(port);
      return port;
    } catch (err) {
      const isAddressInUse =
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: string }).code === 'EADDRINUSE';
      if (!isAddressInUse || !autoIncrement || attempts >= maxRetries) {
        throw err;
      }
      attempts += 1;
      const nextPort = port + 1;
      bootstrapLog.warn(
        `Port ${port} is in use; retrying on ${nextPort} (${attempts}/${maxRetries}).`,
      );
      port = nextPort;
    }
  }
}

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
  const port = parseInteger(config.get<string>('PORT'), 3000);
  const autoIncrementPort = parseBooleanFlag(
    config.get<string>('PORT_AUTO_INCREMENT'),
    true,
  );
  const maxPortRetries = Math.max(
    0,
    parseInteger(config.get<string>('PORT_MAX_RETRIES'), 10),
  );
  const corsRaw = config.get<string>('CORS_ORIGIN') ?? 'http://localhost:5173';
  let corsOrigins = corsRaw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (corsOrigins.length === 0) {
    corsOrigins = ['http://localhost:5173'];
  }
  app.enableCors({ origin: corsOrigins, credentials: true });
  const activePort = await listenWithPortRetry(
    app,
    port,
    autoIncrementPort,
    maxPortRetries,
  );
  const startupLog = new Logger('Bootstrap');
  startupLog.log(
    `ARMS backend started on port ${activePort} with log levels: ${loggerLevels.join(', ')}`,
  );
  if (activePort !== port) {
    startupLog.warn(
      `API is not on configured PORT=${port}. Set frontend VITE_API_BASE_URL (e.g. http://localhost:${activePort}) to match, or free port ${port}.`,
    );
  }
}
void bootstrap();
