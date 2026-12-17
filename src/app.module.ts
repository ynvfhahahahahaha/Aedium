import { Module } from '@nestjs/common';
import { UsersModule } from './users/users.module';
import { ArticleModule } from './article/article.module';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AuthModule } from './auth/auth.module';
import { CommentsModule } from './comments/comments.module';
import mikroOrmConfig from './mikro-orm.config'

@Module({
  imports: [UsersModule, ArticleModule, MikroOrmModule.forRoot(mikroOrmConfig), AuthModule, CommentsModule],
})
export class AppModule { }
