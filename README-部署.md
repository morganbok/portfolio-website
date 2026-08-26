# Morgan Bok 作品集网站

这是一个不需要数据库或服务器的静态网站，可直接部署到 Cloudflare Pages。

## 发布前需要补充

1. 确认 MG 项目图片已经获得公开发布授权。
2. 将 `index.html` 中的 `Contact details available on request` 替换为邮箱、LinkedIn 或其他公开联系方式。
3. 如需调整英文名、所在地或岗位名称，直接修改 `index.html`。

## 最简单的部署方式

1. 登录 GitHub，新建一个仓库，例如 `morgan-portfolio`。
2. 将 `website` 文件夹内的全部内容上传到仓库根目录。
3. 登录 Cloudflare，进入 `Workers & Pages`。
4. 选择 `Create application` → `Pages` → `Connect to Git`。
5. 选择刚创建的 GitHub 仓库。
6. Framework preset 选择 `None`，Build command 留空，Build output directory 填写 `/`。
7. 点击 `Save and Deploy`，发布后会获得一个 `*.pages.dev` 免费网址。

## 绑定自己的域名

1. 打开 Cloudflare Pages 项目。
2. 进入 `Custom domains`。
3. 点击 `Set up a domain`。
4. 输入你的域名并按页面提示确认。

如果域名也在 Cloudflare 管理，DNS 通常会自动完成；在其他平台购买的域名，请按照 Cloudflare 提示添加 CNAME 记录。

## Vimeo 视频设置

发布后请在 Vimeo 的视频隐私设置中确认允许外部嵌入。如果设置为只允许指定域名，请把最终域名和 Cloudflare 提供的 `*.pages.dev` 域名都加入允许列表。

## 更新网站

以后只要在 GitHub 中修改文件并提交，Cloudflare Pages 会自动重新发布，无需手动维护服务器。
