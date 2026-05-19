import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { sanitizeHeaders } from './logging.config';
import { attachRequestId } from './request-id';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const startedAt = Date.now();
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const requestId = attachRequestId(req, res);

    const metadata = {
      requestId,
      method: req.method,
      path: req.originalUrl ?? req.url,
      ip: req.ip,
      userAgent: req.get('user-agent') ?? 'unknown',
      headers: sanitizeHeaders(req.headers),
    };

    this.logger.debug(
      `[${requestId}] HTTP request started: ${metadata.method} ${metadata.path}`,
    );
    this.logger.debug(
      JSON.stringify({ event: 'http_request_in', ...metadata }),
    );

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = Date.now() - startedAt;
          const statusCode = res.statusCode;
          const line = `[${requestId}] HTTP ${metadata.method} ${metadata.path} -> ${statusCode} (${durationMs}ms)`;
          if (statusCode >= 500) {
            this.logger.error(line);
            return;
          }
          if (statusCode >= 400) {
            this.logger.warn(line);
            return;
          }
          this.logger.debug(line);
        },
        error: (error: unknown) => {
          const durationMs = Date.now() - startedAt;
          const statusCode = res.statusCode;
          const detail =
            error instanceof Error
              ? `${error.message}${error.stack ? `\n${error.stack}` : ''}`
              : String(error);
          this.logger.error(
            `[${requestId}] HTTP ${metadata.method} ${metadata.path} failed (${statusCode}) after ${durationMs}ms: ${detail}`,
          );
        },
      }),
    );
  }
}
