import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import {
  deleteGroupSchema,
  groupInputSchema,
  idSchema,
  leaveGroupSchema,
  spaceChangeSchema,
  transferGroupSchema,
  type SpaceChange,
  type SpaceDetails,
  type SpaceSummary,
} from '@money-tracker/shared';
import type { z } from 'zod';
import { UserId } from '../auth/session.guard.js';
import { SpacesService } from './spaces.service.js';

@Controller('spaces')
export class SpacesController {
  constructor(private readonly spaces: SpacesService) {}

  @Post()
  create(
    @UserId() userId: string,
    @Body({ schema: groupInputSchema }) body: z.infer<typeof groupInputSchema>,
  ): Promise<SpaceSummary> {
    return this.spaces.createGroup(userId, body.name);
  }

  @Get(':id')
  get(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) id: string,
  ): Promise<SpaceDetails> {
    return this.spaces.get(id, userId);
  }

  @Patch(':id')
  change(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: spaceChangeSchema }) body: SpaceChange,
  ): Promise<SpaceSummary> {
    return this.spaces.change(id, userId, body);
  }

  @Delete(':id')
  @HttpCode(204)
  delete(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: deleteGroupSchema }) body: z.infer<typeof deleteGroupSchema>,
  ): Promise<void> {
    return this.spaces.delete(id, userId, body.name);
  }

  @Post(':id/leave')
  @HttpCode(204)
  leave(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: leaveGroupSchema }) body: z.infer<typeof leaveGroupSchema>,
  ): Promise<void> {
    return this.spaces.leave(id, userId, body.deleteGroup);
  }

  @Post(':id/transfer')
  @HttpCode(204)
  transfer(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: transferGroupSchema }) body: z.infer<typeof transferGroupSchema>,
  ): Promise<void> {
    return this.spaces.transfer(id, userId, body.userId);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  removeMember(
    @UserId() userId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Param('userId', { schema: idSchema }) memberId: string,
  ): Promise<void> {
    return this.spaces.removeMember(id, userId, memberId);
  }
}
