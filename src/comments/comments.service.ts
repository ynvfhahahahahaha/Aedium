import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';

import { Comment } from './entities/comment.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { PaginationCommentDto } from './dto/pagination-comment.dto';
import { UsersService } from 'src/users/users.service';
import { ArticleService } from 'src/article/article.service';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepository: EntityRepository<Comment>,
    private readonly em: EntityManager,
    private readonly usersService: UsersService,
    private readonly articleService: ArticleService,
  ) { }
  // 评论分页默认数量
  COMMENT_LIMIT = 10

  // 创建评论
  async createByUser(authorId: number, articleId: number, createCommentDto: CreateCommentDto) {
    await this.em.begin()// 开始事务

    // 检查用户是否存在,文章是否存在
    await this.usersService.findOne(authorId);
    await this.articleService.findOne(articleId);

    // 创建评论
    this.commentRepository.create({
      content: createCommentDto.content,
      article: articleId,
      author: authorId
    })
    await this.em.flush();// 将数据写入数据库。

    await this.em.commit()// 提交事务
    return {
      message: '评论创建成功',
      status: HttpStatus.CREATED
    }
  }

  async findAllByArticleId(articleId: number, paginationCommentDto: PaginationCommentDto) {
    const offset = (paginationCommentDto.page - 1) * this.COMMENT_LIMIT

    const comments = await this.commentRepository.findAll({
      where: {
        article: {
          id: articleId,
        },
      },
      limit: this.COMMENT_LIMIT,
      offset,
      populate: ['author'],
      exclude: ['author.password', 'author.refreshToken', 'author.email', 'author.roles'],
    });
    return comments
  }

  async findAll(paginationCommentDto: PaginationCommentDto) {
    // 计算偏移量
    const offset = (paginationCommentDto.page - 1) * this.COMMENT_LIMIT

    // 查询所有评论
    const comments = await this.commentRepository.findAll({
      offset,
      limit: this.COMMENT_LIMIT,
      populate: ['author', 'article'],
      exclude: ['author.password', 'author.refreshToken', 'author.email', 'author.roles', 'article.content', 'article.updatedAt', 'article.createdAt'],
    })

    return comments
  }

  async findOne(id: number) {
    const comment = await this.commentRepository.findOne(id)
    if (!comment) {
      throw new NotFoundException('评论不存在');
    }
    return comment
  }

  update(id: number, updateCommentDto: UpdateCommentDto) {
    return `This action updates a #${id} comment`;
  }

  async removeByUser(authorId: number, commentId: number) {
    await this.em.begin()// 开始事务

    await this.usersService.findOne(authorId);
    const comment = await this.findOne(commentId);

    await this.em.remove(comment).flush()// 删除评论

    await this.em.commit()// 提交事务
    return {
      message: '评论删除成功',
      status: HttpStatus.OK
    }
  }

  async remove(commentId: number) {
    await this.em.begin()// 开始事务

    const comment = await this.findOne(commentId);
    await this.em.remove(comment).flush()// 删除评论

    await this.em.commit()// 提交事务

    return {
      message: '评论删除成功',
      status: HttpStatus.OK
    }
  }
}
