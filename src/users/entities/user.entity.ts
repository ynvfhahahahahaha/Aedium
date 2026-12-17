import { Collection } from '@mikro-orm/core';
import { Entity, Enum, OneToMany, PrimaryKey, Property } from '@mikro-orm/decorators/legacy';
import { Article } from 'src/article/entities/article.entity';
import { Role } from 'src/auth/enums/role.enum';
import { Comment } from 'src/comments/entities/comment.entity';

@Entity()
export class User {
  @PrimaryKey()
  id: number;

  @Property({ unique: true })// 用户名唯一
  username: string;

  @Property({ unique: true })// 邮箱唯一
  email: string;

  @Property({ type: 'text' })
  password: string;

  @OneToMany(() => Article, (article) => article.author, {
    nullable: true
  })
  articles = new Collection<Article>(this);

  // 一个用户可以评论多个文章
  @OneToMany(() => Comment, (comment) => comment.author, {
    nullable: true// 可以没有评论
  })
  comments = new Collection<Comment>(this)

  @Property({ type: 'text', nullable: true })
  refreshToken?: string | null

  @Enum({ default: [Role.User] })
  roles = [Role.User]
}
