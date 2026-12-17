# 文件目录

```
- seeders
  ├─ DatabaseSeeder.ts//种子入口，**调用工厂，批量插入数据到数据库**
  └─ UserFactory.ts//工厂类，**定义怎么生成一条用户假数据**（搭配 faker）
- src
  ├─migrations
  	├─ .snapshot-neondb.json    # 数据库结构快照，作为迁移对比基准，不要手动修改
    └─ Migration20261203072617.ts # 迁移脚本，up () 执行改表、down () 回滚

```



# 命令

```powershell
**检查你的 MikroORM CLI 配置、环境、实体扫描是否正常**
npx mikro-orm debug
**自动生成一个名叫 `DatabaseSeeder` 的种子类模板文件（TS）**
npx mikro-orm seeder:create DatabaseSeeder
**对比你写的 Entity 实体 和 上一次快照，算出差异，自动生成迁移文件（里面带 SQL），不会直接改数据库！**
npx mikro-orm migration:create
**删表 → 重建表 → 自动跑种子导入测试数据**
npx mikro-orm migration:fresh --seed
构建一个资源
nest g resource
生成一个守卫
nest g guard auth/auth --no-spec --flat
生成一个自定义装饰器，为在这个路径下，扁平化
nest g decorator auth/decorator/public --flat


```

# 依赖

```powershell
**数据库表结构迁移**
npm add @mikro-orm/migrations
**数据种子填充**
pnpm add @mikro-orm/seeder
**伪造模拟数据生成库**
pnpm add @faker-js/faker -D
**校验**
pnpm add class-validator class-transformer
**哈希加密**
pnpm add bcrypt
pnpm add @types/bcrypt -D
**签名**
pnpm add @nestjs/jwt
** swagger **
pnpm add @nestjs/swagger
```

# mikro-orm相关配置,mikro-orm.config.ts

```typescript
extensions: [SeedManager, Migrator],
seeder: {
    path: './seeder',
    pathTs: undefined,
    defaultSeeder: 'DatabaseSeeder',
    glob: '!(*.d).{js,ts}',
    emit: 'ts',
    fileName: (className: string) => className
},
```

# 关系

## 一对多

```typescript
 @OneToMany(() => Article, (article) => article.author, { nullable: true })
 articles = new Collection<Article>(this);
```

## 多对一

```typescript
@ManyToOne()
author: User
```

## DatabaseSeeder.ts

```typescript
import type { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { UserFactory } from './UserFactory';
import { faker } from '@faker-js/faker';
import { ArticleFactory } from './ArticleFactory';

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    new UserFactory(em).each((user => {
      // 每个用户生成的时候，随机生成0到3篇文章
      const articleCount = faker.number.int({ min: 0, max: 3 });
      if (!articleCount) return;

      // 给每个用户生成的文章设置作者
      user.articles.set(new ArticleFactory(em).make(articleCount));
    })).make(10);
  }
}
```

## 执行命令

```powershell
// 因为改了entity，要重新创建迁移计划
npx mikro-orm migration:create
// 看一个数据库连接是否正常
npx mikro-orm debug
// 执行迁移计划
npx mikro-orm migration:fresh --seed
```

## populate预加载

### 查询时指定articles表时，默认查出来的author作者字段会是主键

```typescript
  async findOne(id: number) {
    const user = await this.userRepository.findOne(id, {
      // populate: ['*'],//这样会查询所有字段，包括关联的articles
      populate: ['articles'],//指定时，关联的字段默认返回的是主键
      // fields: ['articles.id', 'articles.title', 'articles.status', 'id', 'username', 'email'],//只查询关联的articles的id,title,status,id,username,email字段
      exclude: [
        'password',
        'articles.content',
        'articles.createdAt',
        'articles.updatedAt'
      ],
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
```

# 文章CRUD

## 注入MikroOrm

```typescript
imports: [MikroOrmModule.forFeature([Article])],//articles.module.ts
```

```typescript
constructor(
    @InjectRepository(Article)
    private readonly articleRepository: EntityRepository<Article>,
    private readonly em: EntityManager
  ) { }// article.service.ts
```

## create-acrticle.dto.ts

```typescript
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

  @IsPositive()//大于0，但是可以是小数
  authorId: number;
}
```

## 校验管理(main.ts)

```typescript
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,//白名单过滤,dto中没有的属性,不会被赋值
      forbidNonWhitelisted: true,//禁止白名单以外字段,如果dto中没有的属性,会抛出异常
      transform: true,//自动转换实例,将请求体中的数据转换为dto实例
      transformOptions: { enableImplicitConversion: true },//隐式类型转换
    })
  )
```

## 业务代码

### 增

```typescript
  async create(createArticleDto: CreateArticleDto) {
    const { authorId, ...createArticleData } = createArticleDto
    const user = await this.em.findOne(User, { id: authorId })
    if (!user) {
      throw new NotFoundException('User not found')
    }
    // 创建文章的时候，查用户表，对于dto来说要补充创造时间和更新时间，以及author
    this.articleRepository.create({
      ...createArticleData,
      author: user
    })

    await this.em.flush()

    return {
      statusCode: HttpStatus.CREATED,
      message: 'Article created successfully',
      data: {
        id: createArticleData
      }
    }
  }
```

### 删

```typescript
  async remove(id: number) {
    const article = await this.findOne(id)
    await this.em.remove(article).flush()
    return {
      statusCode: HttpStatus.OK,
      message: 'Article deleted successfully',
      data: {
        id: article.id,
      }
    }
  }
```

### 改

```typescrit
  async update(id: number, updateArticleDto: UpdateArticleDto) {
    const article = await this.findOne(id)

    const { authorId, ...updateArticleData } = updateArticleDto

    this.em.assign(article, updateArticleData)

    await this.em.flush()

    return {
      statusCode: HttpStatus.OK,
      message: 'Article updated successfully',
      data: {
        id: article.id,
      }
    }
  }
```

### 全查

```typescript
  async findAll() {
    // TODO:分页
    const articles = await this.articleRepository.findAll()
    return articles
  }
```

### 单查

```typescript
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
```

# 注册登录

## 哈希的依赖

```powershell
pnpm add bcrypt
pnpm add @types/bcrypt -D
```

### 创建文件

```powershell
nest g module auth
nest g controller auth
nest g service auth
```

## 暴露 / 导入usersModult

### users.module.ts

```typescript
import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { User } from './entities/user.entity';

@Module({
  imports: [MikroOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],//导出用户服务
})
export class UsersModule { }
```

### auth.module.ts

```typescript
import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [UsersModule],//导入用户模块
  controllers: [AuthController],
  providers: [AuthService]
})
export class AuthModule { }
```

## 用户模块添加方法，通过email查用户，users.service.ts

```typescript
  // 通过邮箱查询用户
  async findByEmail(email: string) {
    const user = await this.userRepository.findOne({ email });
    return user;
  }
```

## jwt依赖

```powershell
pnpm add @nestjs/jwt
```

## 在auth.module.ts中导入，并配置

```typescript
  imports: [
    UsersModule,//导入用户模块
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '2h', algorithm: 'HS256' }
    })
  ],
```

## auth.controller.ts

```typescript
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) { }

  // 登录
  @HttpCode(HttpStatus.OK)// 登录成功返回200状态码
  @Post('login')
  sighIn(@Body() signInDto: SignInDto) {
    return this.authService.signIn(signInDto.email, signInDto.password)
  }

  // 注册
  @HttpCode(HttpStatus.OK)// 登录成功返回200状态码
  @Post('register')
  sighUp(@Body() signUpDto: SignUpDto) {
    return this.authService.signUp(signUpDto.email, signUpDto.password)
  }
}

```

## auth.service.ts

```typescript
import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { UsersService } from 'src/users/users.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService
  ) { }
  async signIn(emial: string, pass: string): Promise<{ access_token: string }> {
    // 通过email查user
    const user = await this.usersService.findByEmail(emial);
    if (!user) {
      throw new NotFoundException('User not found')
    }
    // 加密后比对
    const comparedResult = await bcrypt.compare(pass, user.password)
    if (!comparedResult) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const payload = { sub: user.id, email: user.email }
    // 返回一个JWT token
    return {
      access_token: await this.jwtService.signAsync(payload)
    }
  }

  async signUp(email: string, pass: string): Promise<{ access_token: string }> {
    const user = await this.usersService.findByEmail(email)
    // 判断用户是否已经存在
    if (user) {
      throw new ConflictException('User already exists')//用户已经被注册了
    }
    const rounds = 10//加密轮数
    const hashedPassword = await bcrypt.hash(pass, rounds)
    // 创建用户
    const createdUser = await this.usersService.create({
      email,
      password: hashedPassword
    })
	// 返回一个JWT token
    const payload = { sub: createdUser.id, email: createdUser.email }
    return {
      access_token: await this.jwtService.signAsync(payload)
    }
  }
}
```

# RefreshToken

## 普通的JWT

```
client =>登录=> server

client <=发送access_token <= server

client =>带着token请求接口 => server

client <= 发送返回报文 <= server
```

**服务器不存储token，所以不用redis或者别的方案，不能后端退出登录**

## 引入RefreshToken

```
client => 登录 => server
client <= 发送access_token <= server
client >= 带access_token >= server
client <= 发送响应报文 => server
```

## RefreshToken过期刷新

```
client => 带accessToken发请求 => server
client <= 过期返回401 <= server
client >= 带RefreshToken发刷新accessToken接口 => server
client <= 把两个token刷新并返回 <= server
```

## 刷新token

```typescript
  async refresh(refreshToken: string) {
    // 验证refresh_token
    const payload = await this.jwtService.verifyAsync(refreshToken, {
      secret: this.REFRESH_SECRET
    })
    // 通过返回的payload能拿到user的id，从数据库中查询user是否存在
    const user = await this.usersService.findOne(payload.sub)
    if (!user.refreshToken) {
      throw new UnauthorizedException('Invalid credentials')
    }
    // 把前端传过来的refresh_token和数据库中的refresh_token比对
    const comparedResult = this.hashRefreshToken(refreshToken) === user.refreshToken

    if (!comparedResult) {
      throw new UnauthorizedException('Invalid credentials')
    }

    return await this.issueTokens(user.id, user.email)
  }
  // 加密token,因为用bcrypt进行比对只会对，前72个字节，所以太长不行，而token就会很长
  private hashRefreshToken(refreshToken: string) {
    return createHash('sha256').update(refreshToken).digest('hex')
  }
```

## 退出登录

```
client => 退出登录 => server
client <= 发送成功响应 <= server(删除refreshToken)
client（删除两个token） => 发请求 => server
client <= 响应401 <= server
```

### auth.service.ts

```
  async signOut(accessToken: string) {
    const payload = await this.jwtService.verifyAsync(accessToken, {
      secret: this.ACCESS_SECRET
    })
    // 更新user的refreshToken为空
    await this.usersService.update(payload.sub, { refreshToken: null })
    return {
      message: 'Sign out successfully'
    }
  }
```

## 认证端点

### auth.guard.ts

```typescript
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthService } from '../auth.service';
import { IS_PUBLIC_KEY } from '../decorator/public.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private reflector: Reflector,
    private authService: AuthService,
  ) { }
  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    // 检查是否为公共路由
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    // 如果是公共的路由就跳过token验证
    if (isPublic) {
      return true
    }
    // 获取request
    const request = context.switchToHttp().getRequest()
    const token = this.authService.extractTokenFromHeader(request)
    if (!token) {
      throw new UnauthorizedException('No token provided')
    }
    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_ACCESS_SECRET
      })
      request['user'] = payload
    } catch (error) {
      throw new UnauthorizedException('Invalid token')
    }
    return true
  }
}

  // auth.service.ts
  extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') || []
    return type === 'Bearer' ? token : undefined
  }
```

# 端点测试

```powershell
pnpm add @nestjs/swagger
```

## main.ts

```
  // 接口文档
  const config = new DocumentBuilder()
    .setTitle('Aedium API')// 文档标题
    .setDescription('The Aedium API')// 文档描述
    .setVersion('1.0')// 文档版本
    .build();// 构建文档
  const documentFactory = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);
```

## nest-cli.json

```typescript
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true,
    "plugins": ["@nestjs/swagger"]
  }
}
```

# 授权

## 创建装饰器

```powershell
nest g decorator auth/decorator/roles --flat
```

```typescript
import { SetMetadata } from '@nestjs/common';
import { Role } from '../enums/role.enum';

export const ROLES_KEY = 'roles'
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
```

## 创建管道

```powershell
nest g guard auth/guards/Roles --no-spec --flat
```

### roles.guard.ts

```typescript
import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorator/roles.decorator";
import { Role } from "../enums/role.enum";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) { }

  canActivate(
    context: ExecutionContext,
  ): boolean {
    // 从上下文获取路由装饰器中的角色
    const requestdRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    // 如果没有指定角色，允许所有用户访问
    if (!requestdRoles) {
      return true
    }
    // 从请求中获取用户信息
    const { user } = context.switchToHttp().getRequest()
    return requestdRoles.some((role) => user.roles?.includes(role))
  }
}
```

# 管理员模块

## roles.decorator.ts

创建一个装饰器，把ROLES_KEY这个字段设置成roles

```typescript
import { SetMetadata } from '@nestjs/common';
import { Role } from '../enums/role.enum';

export const ROLES_KEY = 'roles'
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
```

## article.controller.ts

给这个接口设置只有Admin才能访问。

然后当发请求时，到管道，上面的逻辑就会判断，遍历这个数组，然后看接口带回来的token里的roles其中有没有一个能匹配上的

```typescript
  @Delete(':id')
  @Roles(Role.Admin)// 只有管理员才能删除文章
  remove(@Req() request: any, @Param('id') id: number) {
    const authorId = Number(request.user.sub);
    return this.articleService.remove(authorId, id);
  }
```

# 评论模块

## 生成所需文件

```powershell
nest g resource comments
```

## 定义实体类

```typescript
import { OptionalProps } from "@mikro-orm/core";
import { Entity, ManyToOne, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import { Article } from "src/article/entities/article.entity";
import { User } from "src/users/entities/user.entity";

@Entity()
export class Comment {
  [OptionalProps]?: 'createdAt'// 可选属性，用于创建时间

  @PrimaryKey()
  id: number;

  @Property({ type: 'text' })
  content!: string//!是因为评论内容不能为空，所以用!表示必填项

  @Property()
  createdAt = new Date()

  @ManyToOne(() => User)// 多个评论可以属于一个用户
  author: User

  @ManyToOne(() => Article)// 多个评论可以属于一个文章
  article: Article
}
```

## 作者和文章实体类，一对多关系

```typescript
  // 一个用户可以评论多个文章
  @OneToMany(() => Comment, (comment) => comment.author, {
    nullable: true// 可以没有评论
  })
  comments = new Collection<Comment>(this)
```

此时，会有循环依赖的问题

```typescript
  import { OptionalProps, type Rel } from "@mikro-orm/core";

  @ManyToOne(() => User)// 多个评论可以属于一个用户
  author: Rel<User>
```

## 生成评论的工厂

```typescript
import { faker } from "@faker-js/faker";
import { Factory } from "@mikro-orm/seeder";
import { Comment } from "src/comments/entities/comment.entity";

export class CommentFactory extends Factory<Comment> {
  model = Comment;

  definition(): Partial<Comment> {
    return {
      content: faker.lorem.lines(1),// 评论的内容
    }
  }
}
```

## 生成用户的时候，给每个用户生成随机文章，再给文章生成评论，同时把评论的作者设置成当前用户

```typescript
  // DatabaseSeeder.ts  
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
```

## 创建评论

### 给comments导入mikroOrm

```typescript
import { Module } from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CommentsController } from './comments.controller';
import { MikroOrmModule } from '@mikro-orm/nestjs';

@Module({
  imports: [MikroOrmModule.forFeature([Comment])],// 导入评论实体
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule { }
```

### 获取文章下所有的评论

#### comments.controller.ts

```typescript
 // 获取文章下的所有评论
  @Get()
  @Public()
  findAllByArticlePublic(
    @Query() articleId: number,
    @Body() paginationCommentDto: PaginationCommentDto
  ) {
    return this.commentsService.findAllByArticleId(articleId, paginationCommentDto);
  }
```

#### comments.service.ts

```typescript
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
    });
    return comments
  }
```

### 评论DTO

#### create-comment.dto.ts

```typescript
import { IsNotEmpty, IsString } from "class-validator";

export class CreateCommentDto {
  @IsNotEmpty()
  @IsString()
  content: string
}
```

### 导出文章模块

#### article.module.ts

```typescript
@Module({
  imports: [MikroOrmModule.forFeature([Article])],
  controllers: [ArticleController],
  providers: [ArticleService],
  exports: [ArticleService],// 导出文章模块
})
```

### 引入文章模块

#### comments.module.ts

```typescript
imports: [MikroOrmModule.forFeature([Comment]), UsersModule, ArticleModule],//引入
```

### 注入

#### comments.service.ts

```typescript
constructor(
    @InjectRepository(Comment)
    private readonly commentRepository: EntityRepository<Comment>,
    private readonly em: EntityManager,
    private readonly usersService: UsersService,// 注入用户模块
    private readonly articleService: ArticleService,// 注入文章模块
  ) { }
```

### 业务逻辑

#### comments.service.ts

```typescript
  async create(authorId: number, articleId: number, createCommentDto: CreateCommentDto) {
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
```

## 删除评论

### comments.controller.ts

```typescript
  @Delete('me/:id')
  removeByUser(@Req() req: any, @Param('id') commentId: number) {
    const authorId = Number(req.user.sub)

    return this.commentsService.removeByUser(authorId, commentId);
  }
```

### comments.service.ts

```typescript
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
```

## 管理员查询评论

### coments.controller.ts

```typescript
  @Get()
  @Roles(Role.Admin)// 只有管理员才能获取所有评论
  findAll(@Body() paginationCommentDto: PaginationCommentDto) {
    return this.commentsService.findAll(paginationCommentDto);
  }
```

### comments.service.ts

```typescript
  async findAll(paginationCommentDto: PaginationCommentDto) {
    // 计算偏移量
    const offset = (paginationCommentDto.page - 1) * this.COMMENT_LIMIT

    // 查询所有评论
    const comments = await this.commentRepository.findAll({
      offset,
      limit: this.COMMENT_LIMIT,
    })

    return comments
  }
```

## 管理员删除评论

### comments.controller.ts

```typescript
  @Delete(':id')
  @Roles(Role.Admin)// 只有管理员才能删除评论
  remove(@Param('id') commentId: number) {
    return this.commentsService.remove(commentId);
  }
```

### comments.service.ts

```typescript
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
```

# 部署

## 要去掉"sourceMap": true

1. **泄露源码风险：`.map` 文件里包含原始 TS 源码信息，如果跟着 dist 一起丢到服务器，别人拿到 map 文件就能反向还原你的业务代码****
2. **包体积变大：多出一堆 `.map` 文件，打包产物更大、上传部署变慢**
3. **线上一般不需要本地调试：生产环境不需要断点调试；线上报错如果要收集清晰栈，一般是单独上传 map 到错误监控平台（Sentry），而不是直接放服务器公开访问****

```typescript
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "resolvePackageJsonExports": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2023",
    // "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": true,
    "forceConsistentCasingInFileNames": true,
    "noImplicitAny": false,
    "strictBindCallApply": false,
    "noFallthroughCasesInSwitch": false,
    "strictPropertyInitialization": false
  }
}

```

## 安装swc

```powershell
pnpm add @swc/cli @swc/core -D
```

builder: "swc"` = **换一个 Rust 高速编译器替代 tsc，加速 ts→js 编译；typeCheck=true 补上类型校验**。

### nest-cli.json

```typescript
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true,
    // "plugins": ["@nestjs/swagger"]
    "builder": "swc",
    "typeCheck": true
  }
}
```

## 在main.ts中去除生成接口文档的逻辑

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 接口文档
  // const config = new DocumentBuilder()
  //   .setTitle('Aedium API')// 文档标题
  //   .setDescription('The Aedium API')// 文档描述
  //   .setVersion('1.0')// 文档版本
  //   .addBearerAuth()
  //   .build();// 构建文档
  // const documentFactory = SwaggerModule.createDocument(app, config);
  // SwaggerModule.setup('api', app, documentFactory, {
  //   jsonDocumentUrl: 'swagger/json'
  // });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,//白名单过滤,dto中没有的属性,不会被赋值
      forbidNonWhitelisted: true,//禁止白名单以外字段,如果dto中没有的属性,会抛出异常
      transform: true,//自动转换实例,将请求体中的数据转换为dto实例
      transformOptions: { enableImplicitConversion: true },//隐式类型转换
    })
  )
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();

```

## 编译出错的地方

### 1、循环依赖问题

 xx.entity.ts

```typescript
  // @ManyToOne()
  @ManyToOne(() => User)//**延迟求值（lazy 函数）**
  author: Rel<User>
```

### 2、MikroORM 的「元数据读取器」

**MikroORM MetadataProvider 说明**

- **TsMorphMetadataProvider**：开发、migration 迁移时使用
  - 原理：读取 `.ts` 源码 AST 获取实体元数据
  - 优点：推导能力强，关联支持简写 `@ManyToOne(() => User)`
  - 缺点：依赖ts源码，打包dist后缺少ts文件，**不能用于生产启动**

- **ReflectMetadataProvider**：打包后 `node dist/main` 生产运行使用
  - 原理：读取编译后JS里的 reflect-metadata 元数据
  - 优点：只需要编译后的js产物，dist目录可直接启动
  - 缺点：推导弱，循环关联不能简写，必须写 `@ManyToOne({ entity: () => User })`，配合 `Rel<T>`

### 自动切换配置
```typescript
const isProd = process.env.NODE_ENV === 'production'
metadataProvider: isProd ? ReflectMetadataProvider : TsMorphMetadataProvider,
```

### 3、mikro-orm.config的位置要放在src下，如果没有做别的配置的话

## 禁用终端打印一些细节

###　在mikro-orm.config里

- 会**打印执行的完整 SQL**、参数、实体扫描信息、元数据解析过程
- 排查：SQL 报错、关联没识别、查询条件不对、join 异常、迁移生成异常的时候非常好用

```typescript
  // debug: true
```

### 在main.ts里

禁用掉nestjs打印的日志

```typescript
  const app = await NestFactory.create(AppModule, {
    logger: false//关闭日志
  });
```

