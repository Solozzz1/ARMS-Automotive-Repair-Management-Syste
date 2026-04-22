import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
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
