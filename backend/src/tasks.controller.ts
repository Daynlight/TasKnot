import {
  Body,
  Controller,
  Get,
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
import { TasksService } from './database/tasks/tasks.service';
import { AssignTaskDto, CreateTaskDto } from './database/tasks/dto/task.dto';
import { CurrentUserId } from './auth/current-user.decorator';

@ApiTags('tasks')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('teams/:teamId/tasks')
export class TasksController {
  constructor(private tasksService: TasksService) {}

  @Post()
  @ApiOperation({ summary: 'Create a task in a team (OWNER/ADMIN)' })
  @ApiResponse({ status: 201 })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  create(
    @CurrentUserId() userId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasksService.create(teamId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List tasks of a team' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 403, description: 'Not a member' })
  @ApiResponse({ status: 404, description: 'Team not found' })
  findAll(
    @CurrentUserId() userId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
  ) {
    return this.tasksService.findAll(teamId, userId);
  }

  @Patch(':taskId/assignee')
  @ApiOperation({
    summary: 'Assign (or unassign with null) a team member to a task',
  })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 400, description: 'Assignee not in team' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  assign(
    @CurrentUserId() userId: string,
    @Param('teamId', ParseUUIDPipe) teamId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: AssignTaskDto,
  ) {
    return this.tasksService.assign(teamId, taskId, userId, dto);
  }
}
