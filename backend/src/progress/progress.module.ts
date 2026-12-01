import { Module } from '@nestjs/common';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';
import { LearningOverviewService } from './learning-overview.service';

@Module({
  imports: [SubscriptionsModule],
  controllers: [ProgressController],
  providers: [ProgressService, LearningOverviewService],
  exports: [ProgressService],
})
export class ProgressModule {}
