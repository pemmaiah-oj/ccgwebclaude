
import 'reflect-metadata';
import cookieParser from 'cookie-parser';

import {
  Controller,
  Get,
  Module,
  ValidationPipe,
} from '@nestjs/common';

import { NestFactory } from '@nestjs/core';

import { DatabaseModule } from './db/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { PagesModule } from './modules/pages/pages.module';
import { NavigationModule } from './modules/navigation/navigation.module';
import { csrfProtection } from './modules/auth/csrf.middleware';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    PagesModule,
    NavigationModule,
  ],
  controllers: [HealthController],
})
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');

  // Parse session cookies
  app.use(cookieParser());

  // Protect state-changing requests
  app.use('/api/v1', csrfProtection);

  // Validate incoming request data
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 4000);
}

void bootstrap();
