import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { attachRequestId, getRequestId } from './request-id';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      this.logger.error(
        'Non-HTTP exception caught by global filter',
        exception,
      );
      return;
    }

    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    let requestId = getRequestId(req, res);
    if (requestId === 'n/a') {
      requestId = attachRequestId(req, res);
    }

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const responsePayload = isHttpException
      ? exception.getResponse()
      : { message: 'Internal server error' };

    const errorMessage =
      exception instanceof Error
        ? (exception.stack ?? exception.message)
        : String(exception);

    this.logger.error(
      `[${requestId}] HTTP exception: ${req.method} ${req.originalUrl ?? req.url} -> ${status}`,
      errorMessage,
    );

    if (!res.headersSent) {
      res
        .status(status)
        .json(
          typeof responsePayload === 'object'
            ? responsePayload
            : { statusCode: status, message: responsePayload },
        );
    }
  }
}
