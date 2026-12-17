import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { Article, ArticleStatus } from './entities/article.entity';
import { User } from 'src/users/entities/user.entity';
import { PaginationArticleDto } from './dto/pagination-article.dto';
import { FilterArticleDto } from './dto/filter-article.dto';

@Injectable()
export class ArticleService {
  constructor(
    @InjectRepository(Article)
    private readonly articleRepository: EntityRepository<Article>,
    private readonly em: EntityManager
  ) { }
  async createByUser(authorId: number, createArticleDto: CreateArticleDto) {
    // 查出authorId对应的用户是否存在
    const user = await this.em.findOne(User, { id: authorId })
    if (!user) {
      throw new NotFoundException('User not found')
    }
    // 创建文章的时候，查用户表，对于dto来说要补充创造时间和更新时间，以及author
    const article = this.articleRepository.create({
      ...createArticleDto,
      author: user
    })

    await this.em.flush()

    return {
      statusCode: HttpStatus.CREATED,
      message: 'Article created successfully',
      data: {
        id: article.id,//把创建的文章id返回给前端
      }
    }
  }

  async findAll(filterArticleDto: FilterArticleDto) {
    const { page, query } = filterArticleDto
    const limit = Number(process.env.ARTICLE_LIST_LIMIT) || 10
    const offset = (page - 1) * limit

    const where: any = {}
    // 判断是否有查询参数
    if (query && query.trim().length > 0) {
      where.title = {
        $ilike: `%${query}%`,//模糊查询
      }
    }

    const articles = await this.articleRepository.findAll({
      limit,
      offset,
      exclude: ['content', 'updatedAt'],
      where
    })
    return articles
  }
  async findAllByUser(authorId: number, filterArticleDto: FilterArticleDto) {
    const { page, query } = filterArticleDto
    const limit = Number(process.env.ARTICLE_LIST_LIMIT) || 10
    const offset = (page - 1) * limit

    const where: any = {
      author: {
        id: authorId
      }
    }
    if (query && query.trim().length > 0) {
      where.title = {
        $ilike: `%${query}%`,//模糊查询
      }
    }
    const articles = await this.articleRepository.findAll({
      limit,
      offset,
      exclude: ['content', 'updatedAt'],
      where,
    })
    return articles
  }
  // 公共的路由，不需要token验证
  async findAllPublic(filterArticleDto: FilterArticleDto) {

    const { page, query } = filterArticleDto
    const limit = Number(process.env.ARTICLE_LIST_LIMIT) || 10
    const offset = (page - 1) * limit

    // 分页查询，查询公共状态的文章
    const where: any = {
      status: ArticleStatus.PUBLISHED
    }
    const total = await this.articleRepository.count(where)
    console.log('符合条件总数：', total)

    if (query && query.trim().length > 0) {
      where.title = {
        $ilike: `%${query}%`,
      }
    }

    const articles = await this.articleRepository.findAll({
      limit,
      offset,
      exclude: ['content', 'updatedAt'],
      where,
    })
    return articles
  }

  async findOne(id: number) {
    // TODO:还要加上author
    const article = await this.articleRepository.findOne(id, {
      populate: ['author'],//查这个字段对应的用户表
      exclude: ['author.password']//不要返回author的密码
    })
    if (!article) {
      throw new NotFoundException(`Article ${id} not found`)
    }
    return article
  }

  // 通过作者id和文章id查询文章
  async findOneByUser(authorId: number, articleId: number) {
    const article = await this.findOndWithAuthId(articleId, authorId);
    return article
  }

  // 通过文章id查询公共状态的文章
  async findOnePublic(id: number) {
    const article = await this.articleRepository.findOne({
      id, status: ArticleStatus.PUBLISHED,// 游客只能查询公共状态的文章
    }, {
      populate: ['author'],//查这个字段对应的用户表
      exclude: ['author.password', 'author.refreshToken', 'author.email'],//不要返回author的密码，刷新token，邮箱
    })
    // 没有文章，抛出异常
    if (!article) {
      throw new NotFoundException(`Article ${id} not found`)
    }
    return article
  }

  // 更新文章
  async updateByUser(authId: number, articleId: number, updateArticleDto: UpdateArticleDto) {
    const article = await this.findOndWithAuthId(articleId, authId);

    this.em.assign(article, updateArticleDto)

    await this.em.flush()

    return {
      statusCode: HttpStatus.OK,
      message: 'Article updated successfully',
      data: {
        id: article.id,
      }
    }
  }

  async removeByUser(authorId: number, articleId: number) {
    const article = await this.findOndWithAuthId(articleId, authorId);

    await this.em.remove(article).flush()

    return {
      statusCode: HttpStatus.OK,
      message: 'Article deleted successfully',
      data: {
        id: articleId,
      }
    }
  }
  async remove(authorId: number, articleId: number) {
    const article = await this.articleRepository.findOne(articleId)
    if (!article) {
      throw new NotFoundException(`Article ${articleId} not found`)
    }
    await this.em.remove(article).flush()

    return {
      statusCode: HttpStatus.OK,
      message: 'Article deleted successfully',
      data: {
        id: articleId,
      }
    }
  }
  // 通过作者id和文章id查询文章
  private async findOndWithAuthId(articleId: number, authorId: number) {
    const article = await this.articleRepository.findOne({
      id: articleId,
      author: {
        id: authorId
      }
    });
    if (!article) {
      throw new NotFoundException(`Article ${articleId} not found`);
    }
    return article;
  }
}
