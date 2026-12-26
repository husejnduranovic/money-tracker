import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { GoogleLoginService } from './google-login.service.js';
import { SessionsService } from './sessions.service.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [AuthController],
  providers: [GoogleLoginService, SessionsService, UsersService],
  exports: [SessionsService],
})
export class AuthModule {}
