import { Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  inviteTokenSchema,
  type Invite,
  type InvitePreview,
  type NewInvite,
  type SpaceSummary,
} from '@money-tracker/shared';
import { z } from 'zod';
import { UserId } from '../auth/session.guard.js';
import { InvitesService } from './invites.service.js';

/** For the group's owner. */
@Controller('spaces/:id/invites')
export class SpaceInvitesController {
  constructor(private readonly invites: InvitesService) {}

  @Get()
  async list(
    @UserId() userId: string,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<{ invites: Invite[] }> {
    return { invites: await this.invites.list(id, userId) };
  }

  @Post()
  create(
    @UserId() userId: string,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<NewInvite> {
    return this.invites.create(id, userId);
  }

  @Delete(':inviteId')
  @HttpCode(204)
  revoke(
    @UserId() userId: string,
    @Param('id', { schema: z.uuid() }) id: string,
    @Param('inviteId', { schema: z.uuid() }) inviteId: string,
  ): Promise<void> {
    return this.invites.revoke(id, userId, inviteId);
  }
}

/** For the person who got the link. They must be logged in. */
@Throttle({ default: { limit: 30, ttl: 60_000 } })
@Controller('invites/:token')
export class InvitesController {
  constructor(private readonly invites: InvitesService) {}

  @Get()
  preview(
    @UserId() userId: string,
    @Param('token', { schema: inviteTokenSchema }) token: string,
  ): Promise<InvitePreview> {
    return this.invites.preview(token, userId);
  }

  @Post('accept')
  @HttpCode(200)
  accept(
    @UserId() userId: string,
    @Param('token', { schema: inviteTokenSchema }) token: string,
  ): Promise<SpaceSummary> {
    return this.invites.accept(token, userId);
  }
}
