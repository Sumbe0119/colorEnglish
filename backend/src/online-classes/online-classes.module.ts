// backend/src/online-classes/online-classes.module.ts
import { Module } from '@nestjs/common';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { OnlineClassesController } from './online-classes.controller';
import { OnlineClassesService } from './online-classes.service';

/** Online анги — QpayService-ийг SubscriptionsModule-оос дахин ашиглана */
@Module({
  imports: [SubscriptionsModule],
  controllers: [OnlineClassesController],
  providers: [OnlineClassesService],
})
export class OnlineClassesModule {}
