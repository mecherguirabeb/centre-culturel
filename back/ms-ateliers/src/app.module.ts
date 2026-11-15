import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ActivityRegistration } from './entities/activity-registration.entity.js';
import { EventEntity } from './entities/event.entity.js';
import { EventRegistration } from './entities/event-registration.entity.js';
import { User } from './entities/user.entity.js';
import { Workshop } from './entities/workshop.entity.js';
import { WorkshopRegistration } from './entities/workshop-registration.entity.js';
import { SiteContentSection } from './entities/site-content-section.entity.js';
import { MediaFile } from './entities/media-file.entity.js';
import { AdminController } from './modules/admin/admin.controller.js';
import { AdminRegistrationsController } from './modules/admin/admin-registrations.controller.js';
import { AdminRegistrationsService } from './modules/admin/admin-registrations.service.js';
import { AdminService } from './modules/admin/admin.service.js';
import { AdminContentController } from './modules/content/admin-content.controller.js';
import { AdminRoleGuard } from './modules/content/admin-role.guard.js';
import { PublicContentController } from './modules/content/public-content.controller.js';
import { SiteContentService } from './modules/content/site-content.service.js';
import { ContentModule } from './modules/content/content.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { AuthMiddlewareModule } from './modules/auth/auth.middleware.module.js';
import { AuthInterceptorModule } from './modules/auth/auth.interceptor.module.js';
import { ActivityController } from './modules/activity/activity.controller.js';
import { ActivityService } from './modules/activity/activity.service.js';
import { ActivityModule } from './modules/activity/activity.module.js';
import { EventController } from './modules/event/event.controller.js';
import { EventService } from './modules/event/event.service.js';
import { EventModule } from './modules/event/event.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { StorageController } from './modules/storage/storage.controller.js';
import { WorkshopController } from './modules/workshop/workshop.controller.js';
import { WorkshopService } from './modules/workshop/workshop.service.js';
import { WorkshopModule } from './modules/workshop/workshop.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get<string>('DATABASE_URL'),
        entities: [User, Workshop, EventEntity, WorkshopRegistration, EventRegistration, ActivityRegistration, SiteContentSection, MediaFile],
        // synchronize à true pour créer automatiquement les tables dans la BDD Neon
        synchronize: true,
        migrationsRun: false,
        logging: ['error', 'warn'],
        // SSL requis par Neon.tech en production
        ssl: configService.get<string>('NODE_ENV') === 'production'
          ? { rejectUnauthorized: false }
          : false,
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    AuthMiddlewareModule,
    AuthInterceptorModule,
    ContentModule,
    AdminModule,
    MediaModule,
    EventModule,
    WorkshopModule,
    ActivityModule,
  ],
  controllers: [
    AppController,
    WorkshopController,
    EventController,
    ActivityController,
    StorageController,
    AdminController,
    AdminRegistrationsController,
    PublicContentController,
    AdminContentController,
  ],
  providers: [
    AppService,
    AdminService,
    AdminRegistrationsService,
    SiteContentService,
    AdminRoleGuard,
    WorkshopService,
    EventService,
    ActivityService,
  ],
})
export class AppModule {}
