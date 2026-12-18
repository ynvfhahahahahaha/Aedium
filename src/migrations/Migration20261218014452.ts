import { Migration } from '@mikro-orm/migrations';

export class Migration20261218014452 extends Migration {

  override name = 'Migration20261218014452';

  override up(): void | Promise<void> {
    this.addSql(`create table "user" ("id" serial primary key, "username" varchar(255) not null, "email" varchar(255) not null, "password" text not null, "refresh_token" text null, "roles" text[] not null default '{user}');`);
    this.addSql(`alter table "user" add constraint "user_username_unique" unique ("username");`);
    this.addSql(`alter table "user" add constraint "user_email_unique" unique ("email");`);
    this.addSql(`alter table "user" add constraint "user_roles_check" check ("roles" <@ array['user'::text, 'admin'::text]);`);

    this.addSql(`create table "article" ("id" serial primary key, "title" varchar(255) not null, "content" text not null, "status" text not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "author_id" int not null);`);
    this.addSql(`alter table "article" add constraint "article_status_check" check ("status" in ('draft', 'published'));`);

    this.addSql(`create table "comments" ("id" serial primary key, "content" text not null, "created_at" timestamptz not null, "author_id" int not null, "article_id" int not null);`);

    this.addSql(`alter table "article" add constraint "article_author_id_foreign" foreign key ("author_id") references "user" ("id");`);

    this.addSql(`alter table "comments" add constraint "comments_author_id_foreign" foreign key ("author_id") references "user" ("id");`);
    this.addSql(`alter table "comments" add constraint "comments_article_id_foreign" foreign key ("article_id") references "article" ("id");`);
  }

}
