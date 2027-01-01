
import 'reflect-metadata';
import cookieParser from 'cookie-parser';

import {
  Controller,
  Get,
  Module,
  ValidationPipe,
} from '@nestjs/common';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';

import { DatabaseModule } from './db/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { PagesModule } from './modules/pages/pages.module';
import { NavigationModule } from './modules/navigation/navigation.module';
import { MediaModule } from './modules/media/media.module';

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
    MediaModule,
  ],
  controllers: [HealthController],
})
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');

  // Allow the Next.js frontend to communicate with the API.
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Parse session cookies.
  app.use(cookieParser());

  // Protect state-changing requests.
  app.use('/api/v1', csrfProtection);

  // Validate incoming request data.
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
