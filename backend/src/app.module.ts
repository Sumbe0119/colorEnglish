import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { SessionsModule } from './sessions/sessions.module';
import { ProfileModule } from './profile/profile.module';
import { CurriculumModule } from './curriculum/curriculum.module';
import { ProgressModule } from './progress/progress.module';
import { ExamsModule } from './exams/exams.module';
import { SpeakingModule } from './speaking/speaking.module';
import { WritingModule } from './writing/writing.module';
import { VocabularyModule } from './vocabulary/vocabulary.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AdminModule } from './admin/admin.module';
import { ReadingModule } from './reading/reading.module';
import { GrammarModule } from './grammar/grammar.module';
import { TypeRushModule } from './type-rush/type-rush.module';
import { DrawGuessModule } from './draw-guess/draw-guess.module';
import { TugOfWarModule } from './tug-of-war/tug-of-war.module';
import { ListeningModule } from './listening/listening.module';
import { GamesModule } from './games/games.module';
import { PlacementTestModule } from './placement-test/placement-test.module';
import { TeacherApplicationsModule } from './teacher-applications/teacher-applications.module';
import { SiteSettingsModule } from './site-settings/site-settings.module';
import { OnlineClassesModule } from './online-classes/online-classes.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'production'
          ? ['.env.prod', 'backend/.env.prod']
          : ['.env.local', 'backend/.env.local'],
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    SessionsModule,
    AuthModule,
    ProfileModule,
    CurriculumModule,
    ProgressModule,
    ExamsModule,
    SpeakingModule,
    WritingModule,
    VocabularyModule,
    SubscriptionsModule,
    NotificationsModule,
    AdminModule,
    ReadingModule,
    GrammarModule,
    GamesModule,
    TypeRushModule,
    DrawGuessModule,
    TugOfWarModule,
    ListeningModule,
    PlacementTestModule,
    TeacherApplicationsModule,
    SiteSettingsModule,
    OnlineClassesModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
