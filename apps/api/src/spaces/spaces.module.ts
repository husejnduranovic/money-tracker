import { Module } from '@nestjs/common';
import { InvitesController, SpaceInvitesController } from './invites.controller.js';
import { InvitesService } from './invites.service.js';
import { SpacesController } from './spaces.controller.js';
import { SpacesService } from './spaces.service.js';

@Module({
  controllers: [SpacesController, SpaceInvitesController, InvitesController],
  providers: [SpacesService, InvitesService],
})
export class SpacesModule {}
