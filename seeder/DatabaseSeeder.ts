import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { UserFactory } from './UserFactory';
import { faker } from '@faker-js/faker';
import { ArticleFactory } from './ArticleFactory';
import { Role } from 'src/auth/enums/role.enum';
import * as bcrypt from 'bcrypt';
import { CommentFactory } from './CommentFactory';

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    new UserFactory(em).each((user => {
      // 每个用户生成的时候，随机生成0到3篇文章
      const articleCount = faker.number.int({ min: 0, max: 3 });
      if (!articleCount) return;

      // 给每个用户生成的文章设置作者
      user.articles.set(new ArticleFactory(em).each((article) => {
        const comments = new CommentFactory(em).each((comment) => {
          comment.author = user// 评论的作者是当前用户
        }).make(faker.number.int({ min: 1, max: 3 }))

        article.comments.set(comments)// 为文章设置评论
      }).make(articleCount));
    })).make(10);

    new UserFactory(em).makeOne({
      username: 'admin',
      email: 'admin@example.com',
      password: bcrypt.hashSync('12345678', 10),
      roles: [Role.Admin],
    })

    new UserFactory(em).makeOne({
      username: 'test1',
      email: 'test1@example.com',
      password: bcrypt.hashSync('12345678', 10),
      roles: [Role.User],
    })
  }
}
