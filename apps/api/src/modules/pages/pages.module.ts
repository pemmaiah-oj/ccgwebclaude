
import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';

import { PagesController } from './pages.controller';
import { PublicPagesController } from './public-pages.controller';

@Module({
  imports: [AuthModule],
  controllers: [
    PagesController,
    PublicPagesController,
  ],
})
export class PagesModule {}
