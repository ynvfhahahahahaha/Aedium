import { OptionalProps, type Rel } from "@mikro-orm/core";
import { Entity, ManyToOne, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import { Article } from "src/article/entities/article.entity";
import { User } from "src/users/entities/user.entity";

@Entity({ tableName: 'comments' })
export class Comment {
  [OptionalProps]?: 'createdAt'// 可选属性，用于创建时间

  @PrimaryKey()
  id: number;

  @Property({ type: 'text' })
  content!: string//!是因为评论内容不能为空，所以用!表示必填项

  @Property()
  createdAt = new Date()

  @ManyToOne(() => User)// 多个评论可以属于一个用户
  author: Rel<User>

  @ManyToOne(() => Article)// 多个评论可以属于一个文章
  article: Rel<Article>
}
