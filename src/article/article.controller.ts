import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Req } from '@nestjs/common';
import { ArticleService } from './article.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { Public } from 'src/auth/decorator/public.decorator';
import { PaginationArticleDto } from './dto/pagination-article.dto';
import { FilterArticleDto } from './dto/filter-article.dto';
import { Roles } from 'src/auth/decorator/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';

@Controller('articles')
export class ArticleController {
  constructor(private readonly articleService: ArticleService) { }
  // 公共的路由，不需要token验证
  @Public()
  @Get('public')
  findAllPublic(@Query() paginationArticleDto: PaginationArticleDto) {
    return this.articleService.findAllPublic(paginationArticleDto);
  }
  @Get('public/:id')
  @Public()
  findOnePublic(@Param('id') id: number) {
    return this.articleService.findOnePublic(id);
  }
  @Post("me")
  createByUser(@Req() request: any, @Body() createArticleDto: CreateArticleDto) {
    const authorId = Number(request.user.sub);
    return this.articleService.createByUser(authorId, createArticleDto);
  }

  @Get()
  @Roles(Role.Admin)
  findAll(@Query() filterArticleDto: FilterArticleDto) {
    return this.articleService.findAll(filterArticleDto);
  }

  @Get('me')
  findAllByUser(@Req() request: any, @Query() filterArticleDto: FilterArticleDto) {
    const authorId = Number(request.user.sub)
    return this.articleService.findAllByUser(authorId, filterArticleDto);
  }

  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.articleService.findOne(id);
  }
  @Get('me/:id')
  findOneByUser(@Req() request: any, @Param('id') id: number) {
    const authorId = Number(request.user.sub);
    return this.articleService.findOneByUser(authorId, id);
  }

  @Patch("me/:id")
  updateByUser(@Req() request: any, @Param('id') atricleId: number, @Body() updateArticleDto: UpdateArticleDto) {
    const authorId = Number(request.user.sub);
    return this.articleService.updateByUser(authorId, atricleId, updateArticleDto);
  }

  @Delete('me/:id')
  removeByUser(@Req() request: any, @Param('id') id: number) {
    const authorId = Number(request.user.sub);
    return this.articleService.removeByUser(authorId, id);
  }
  @Delete(':id')
  @Roles(Role.Admin)// 只有管理员才能删除文章
  remove(@Req() request: any, @Param('id') id: number) {
    const authorId = Number(request.user.sub);
    return this.articleService.remove(authorId, id);
  }
}
