import { Module } from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CommentsController } from './comments.controller';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { UsersModule } from 'src/users/users.module';
import { ArticleModule } from 'src/article/article.module';
import { Comment } from './entities/comment.entity';

@Module({
  imports: [MikroOrmModule.forFeature([Comment]), UsersModule, ArticleModule],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule { }
