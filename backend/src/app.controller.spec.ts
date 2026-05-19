import { HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;
  const mockQuery = jest.fn();

  beforeEach(async () => {
    mockQuery.mockResolvedValue([{ '1': 1 }]);
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: getDataSourceToken(),
          useValue: { query: mockQuery },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  describe('health', () => {
    it('should return ok payload with database check', async () => {
      await expect(appController.getHealth()).resolves.toEqual({
        status: 'ok',
        service: 'arms-api',
        database: 'ok',
      });
      expect(mockQuery).toHaveBeenCalledWith('SELECT 1');
    });
  });

  describe('health/ready', () => {
    it('does not set error status when database is healthy', async () => {
      const res = { status: jest.fn() };
      await appController.getHealthReady(res as never);
      expect(res.status).not.toHaveBeenCalled();
    });

    it('sets 503 when database check fails', async () => {
      mockQuery.mockRejectedValueOnce(new Error('db unavailable'));
      const res = { status: jest.fn() };
      await appController.getHealthReady(res as never);
      expect(res.status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    });
  });

  describe('implementation baseline', () => {
    it('should expose implementation controls', () => {
      expect(appController.getImplementationBaseline()).toEqual({
        system: 'ARMS',
        stack: {
          backend: 'NestJS',
          frontend: 'React',
          database: 'SQLite (sql.js)',
        },
        controls: {
          envConfigurationOnly: true,
          migrationDrivenSchema: true,
          versionedApiEnabled: true,
        },
      });
    });
  });
});
