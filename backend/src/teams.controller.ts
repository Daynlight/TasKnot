import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { TeamsService } from './database/teams/teams.service';
import { AddMemberDto, ChangeRoleDto, CreateTeamDto } from './database/teams/dto/team.dto';
import { CurrentUserId } from './auth/current-user.decorator';

@ApiTags('teams')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('teams')
export class TeamsController {
  constructor(private teamsService: TeamsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a team (creator becomes OWNER)' })
  @ApiResponse({ status: 201, description: 'Team created' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  create(@CurrentUserId() userId: string, @Body() dto: CreateTeamDto) {
    return this.teamsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List teams of the current user' })
  findAll(@CurrentUserId() userId: string) {
    return this.teamsService.findAllForUser(userId);
  }

  @Get(':teamId')
  @ApiOperation({ summary: 'Get team details with members and roles' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 403, description: 'Not a member' })
  @ApiResponse({ status: 404, description: 'Team not found' })
  findOne(
    @CurrentUserId() userId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
  ) {
    return this.teamsService.findOne(teamId, userId);
  }

  @Post(':teamId/members')
  @ApiOperation({ summary: 'Add a user to the team with a role (OWNER/ADMIN)' })
  @ApiResponse({ status: 201, description: 'Member added' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Team or user not found' })
  @ApiResponse({ status: 409, description: 'Already a member' })
  addMember(
    @CurrentUserId() userId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
    @Body() dto: AddMemberDto,
  ) {
    return this.teamsService.addMember(teamId, userId, dto);
  }

  @Patch(':teamId/members/:userId')
  @ApiOperation({ summary: 'Change a member role (OWNER only)' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 400, description: 'Owner role cannot be changed' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  changeRole(
    @CurrentUserId() actorId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
    @Param('userId', ParseUUIDPipe) targetUserId: string,
    @Body() dto: ChangeRoleDto,
  ) {
    return this.teamsService.changeRole(teamId, actorId, targetUserId, dto);
  }

  @Delete(':teamId/members/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a member (OWNER/ADMIN)' })
  @ApiResponse({ status: 204, description: 'Member removed' })
  @ApiResponse({ status: 400, description: 'Owner cannot be removed' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  removeMember(
    @CurrentUserId() actorId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
    @Param('userId', ParseUUIDPipe) targetUserId: string,
  ) {
    return this.teamsService.removeMember(teamId, actorId, targetUserId);
  }
}
