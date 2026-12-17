import { Collection, OptionalProps, type Rel } from "@mikro-orm/core"
import { Entity, PrimaryKey, Property, Enum, ManyToOne, OneToMany } from "@mikro-orm/decorators/legacy"
import { Comment } from "src/comments/entities/comment.entity"
import { User } from "src/users/entities/user.entity"

export enum ArticleStatus {
  DRAFT = 'draft',//草稿状态
  PUBLISHED = 'published',//公共状态，已发布
}

@Entity()
export class Article {
  // 可以让属性可选,避开createdAt和updatedAt属性
  [OptionalProps]?: 'createdAt' | 'updatedAt'

  @PrimaryKey()
  id: number

  @Property()
  title: string

  @Property({ type: 'text' })
  content: string

  @Enum(() => ArticleStatus)
  status: ArticleStatus

  @Property()
  createdAt: Date = new Date()

  // 在更新时候设置成当前日期
  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date()

  // @ManyToOne()
  @ManyToOne(() => User)//**延迟求值（lazy 函数）**
  author: Rel<User>

  // 一个文章可以有多个评论
  @OneToMany(() => Comment, (comment) => comment.article, {
    nullable: true
  })
  comments = new Collection<Comment>(this)
}
