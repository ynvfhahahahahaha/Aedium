import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { InjectRepository } from '@mikro-orm/nestjs';
import { User } from './entities/user.entity';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { Role } from 'src/auth/enums/role.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: EntityRepository<User>,
    private readonly em: EntityManager,
  ) { }
  async create(createUserDto: CreateUserDto) {
    const user = this.userRepository.create({
      username: `随机用户名：${Date.now()}`,
      ...createUserDto,
      roles: [Role.User],
    })
    await this.em.flush()
    return user
  }

  async findAll() {
    const users = await this.userRepository.findAll({
      exclude: ['password', 'refreshToken', 'roles'],
      where: {
        roles: {
          $nin: [Role.Admin]// 查询所有不是admin的用户
        }
      }
    })
    return users
  }

  async findOne(id: number) {
    const user = await this.userRepository.findOne(id, {
      // populate: ['*'],//这样会查询所有字段，包括关联的articles
      populate: ['articles'],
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

  // 获取当前用户的信息
  async findMe(id: number) {
    const user = await this.userRepository.findOne({ id }, {
      exclude: ['password', 'refreshToken']
    })

    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user
  }

  // 通过邮箱查询用户
  async findByEmail(email: string) {
    const user = await this.userRepository.findOne({ email });
    return user;
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    const user = await this.findOne(id)

    this.em.assign(user, updateUserDto)
    await this.em.flush()
    return user
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
