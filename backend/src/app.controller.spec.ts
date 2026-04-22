import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  describe('health', () => {
    it('should return status payload', () => {
      expect(appController.getHealth()).toEqual({
        status: 'ok',
        service: 'arms-api',
      });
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
