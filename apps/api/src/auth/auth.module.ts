import { Module } from '@nestjs/common';
import { env } from '../env.js';
import { AllowedEmails } from './allowed-emails.js';
import { AuthController } from './auth.controller.js';
import { GoogleLoginService } from './google-login.service.js';
import { SessionsService } from './sessions.service.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [AuthController],
  providers: [{ provide: AllowedEmails, useFactory: () => new AllowedEmails(new Set(env.ALLOWED_EMAILS)) }, GoogleLoginService, SessionsService, UsersService],
  exports: [SessionsService],
})
export class AuthModule {}
