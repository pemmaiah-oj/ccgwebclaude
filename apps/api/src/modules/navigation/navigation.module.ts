
import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';

import {
  NavigationController,
  PublicNavigationController,
} from './navigation.controller';

@Module({
  imports: [AuthModule],
  controllers: [
    NavigationController,
    PublicNavigationController,
  ],
})
export class NavigationModule {}
