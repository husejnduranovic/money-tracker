import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AccountModule } from './account/account.module.js';
import { AiModule } from './ai/ai.module.js';
import { AuthModule } from './auth/auth.module.js';
import { SessionGuard } from './auth/session.guard.js';
import { DatabaseModule } from './database/database.module.js';
import { ExpensesModule } from './expenses/expenses.module.js';
import { HealthController } from './health/health.controller.js';
import { AddressGuard } from './http/address.guard.js';
import { OriginGuard } from './http/origin.guard.js';
import { SavingsModule } from './savings/savings.module.js';
import { SpacesModule } from './spaces/spaces.module.js';

@Module({
  imports: [
    // Per address and endpoint. Generous, because many phones can share one mobile address.
    ThrottlerModule.forRoot([{ limit: 300, ttl: 60_000 }]),
    DatabaseModule,
    AuthModule,
    AccountModule,
    SpacesModule,
    ExpensesModule,
    AiModule,
    SavingsModule,
  ],
  controllers: [HealthController],
  // These run before every endpoint, in this order. A new endpoint is closed unless marked @Public().
  providers: [
    { provide: APP_GUARD, useClass: AddressGuard },
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
})
export class AppModule {}
