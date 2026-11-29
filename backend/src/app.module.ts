import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './database/users/users.module';
import { DatabaseModule } from './database/database.module';
import { TeamsModule } from './database/teams/teams.module';
import { TasksModule } from './database/tasks/tasks.module';

@Module({
  imports: [
    DatabaseModule,
    UsersModule,
    AuthModule,
    TeamsModule,
    TasksModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
