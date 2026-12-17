import { ArticleStatus } from "../entities/article.entity";
import { IsEnum, IsInt, IsString, MaxLength, IsNotEmpty, IsPositive } from "class-validator";
export class CreateArticleDto {
  @IsString()
  @MaxLength(50)
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  content: string;

  @IsEnum(ArticleStatus)
  status: ArticleStatus;
}
