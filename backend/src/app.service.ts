import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export type HealthPayload = {
  status: 'ok' | 'degraded';
  service: string;
  database?: 'ok' | 'unavailable';
  error?: string;
};

@Injectable()
export class AppService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  getHello(): string {
    return 'Hello World!';
  }

  async getHealth(): Promise<HealthPayload> {
    const base = { status: 'ok' as const, service: 'arms-api' };
    try {
      await this.dataSource.query('SELECT 1');
      return { ...base, database: 'ok' };
    } catch (err) {
      return {
        status: 'degraded',
        service: 'arms-api',
        database: 'unavailable',
        error: err instanceof Error ? err.message : 'unknown',
      };
    }
  }

  getImplementationBaseline() {
    return {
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
    };
  }
}
