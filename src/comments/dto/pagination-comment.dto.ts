import { IsInt, IsPositive } from "class-validator";

export class PaginationCommentDto {
  @IsPositive()// 文章id必须是正数
  @IsInt()// 文章id必须是整数
  page: number;
}