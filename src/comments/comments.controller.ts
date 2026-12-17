import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Req } from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { Public } from 'src/auth/decorator/public.decorator';
import { PaginationCommentDto } from './dto/pagination-comment.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from 'src/auth/decorator/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';

@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) { }

  @Post('me/:id')
  @ApiBearerAuth()
  createByUser(
    @Req() req: any,
    @Param('id') articleId: number,
    @Body() createCommentDto: CreateCommentDto
  ) {
    const authorId = Number(req.user.sub)

    return this.commentsService.createByUser(authorId, articleId, createCommentDto);
  }

  // 获取文章下的所有评论
  @Get('public')
  @Public()
  findAllByArticlePublic(
    @Query() articleId: number,
    @Body() paginationCommentDto: PaginationCommentDto
  ) {
    return this.commentsService.findAllByArticleId(articleId, paginationCommentDto);
  }

  @Get()
  @Roles(Role.Admin)// 只有管理员才能获取所有评论
  findAll(@Body() paginationCommentDto: PaginationCommentDto) {
    return this.commentsService.findAll(paginationCommentDto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.commentsService.findOne(+id);
  }

  @Delete('me/:id')
  removeByUser(@Req() req: any, @Param('id') commentId: number) {
    const authorId = Number(req.user.sub)

    return this.commentsService.removeByUser(authorId, commentId);
  }

  @Delete(':id')
  @Roles(Role.Admin)// 只有管理员才能删除评论
  remove(@Param('id') commentId: number) {
    return this.commentsService.remove(commentId);
  }
}
