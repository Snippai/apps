# Snippai 应用市场

[English](README.md)

这里是 [Snippai](https://snip.js.org/zh/) 应用市场中的应用，`apps/` 下每个文件夹是一个应用。合并后，应用会自动打包、签名，并出现在**应用 → 应用市场**中。

## 发布应用

先确保应用能在你的电脑上正常使用。编写方法见[开发应用](https://snip.js.org/zh/guide/develop-apps)，打开开发者模式即可直接加载应用的文件夹。

1. Fork 本仓库。
2. 添加你的应用，以及说明作者身份的文件。`ann` 换成你的 GitHub 用户名（小写）：

   ```text
   apps/ann/author.json
   apps/ann/rates/manifest.json
   apps/ann/rates/index.html
   ```

   `manifest.json` 中的 `id` 必须与文件夹一致，即 `ann.rates`。

3. 在 `author.json` 中填写你的 GitHub 账号编号。打开 `https://api.github.com/users/<用户名>`，其中的 `id` 就是编号，改名后也不会变。

   ```json
   { "github": [1234567] }
   ```

4. 提交到本地，然后自行检查。需要 Node.js 22.2 或更高版本。

   ```bash
   node tools/market.mjs check
   ```

5. 发起 Pull Request。列出代码、字体和素材的许可证，包括第三方文件，并随应用附上许可要求的声明和文件。勾选确认框，确认你有分发权，并同意 Snippai 打包、签名、托管和向用户提供更新。提交内容公开，可能会交给第三方 AI 服务审核。检查结果会显示在评论中，修改后会重新检查。

每个应用在合并前都由维护者审核，部署成功后才会出现在市场中。

### 检查内容

- 清单有效，没有 Snippai 不认识的字段，清单中提到的文件都存在。
- 应用不超过 500 个文件，解压后最多 50 MiB，压缩后最多 20,000,000 字节，不含链接，也没有以点开头的文件。
- 自带图标为 PNG 或 SVG，不超过 16 KB。
- `version` 共三段，每段 1 至 6 位数字，不带前导零。必须高于这个 id 发布过的所有版本，下架后也不能重用旧版本号。
- 每条网络规则最多 200 个字符。新增权限、设置类型或运行方式时必须提高 `sdk`，让旧客户端保留最后一个兼容版本。

### 需要重点审核的情况

- 能自行读取内容（记录、屏幕或文件夹），同时又使用网络
- 可以连接任意地址
- 更新时申请了新的权限
- 代码经过压缩，或在运行时生成、加载代码。请在 Pull Request 中说明源代码的位置。

如果应用做了说明中没有提到的事、把数据发送到用户意想不到的地方，或冒充其他产品，则不会上架。

### 更新和下架

修改文件并提高 `version`，再发起 Pull Request。如果没有申请新的权限，Snippai 会自动安装更新。更新若新增读取文件夹或自动处理另一种输入的权限，会先等用户确认。要读取原有文件还需用户重新选择文件夹。截图和录屏的开关相互独立，默认关闭。

要下架应用，请删除它的文件夹，并保留 `author.json`。已经安装的用户可以继续使用，公开投稿和发布记录也会保留。

要让其他人也能发布你的应用，请把对方的账号编号加入 `author.json`。作者变更会提示审核人，应用保留原有 id 和用户授权。

## 维护者

### 准备测试版

签名需要 Node.js 24.6 或更高版本。运行 `node tools/rehearse.mjs` 可以用临时密钥在本地演练。正式设置时，在可信的离线电脑上，进入干净的仓库副本，把两把不同的密钥生成到仓库外。

```bash
node tools/market.mjs keygen ../root.pem
node tools/market.mjs keygen ../daily.pem
node tools/market.mjs keys --root ../root.pem --key ../daily.pem.pub
```

1. 主私钥只用来授权日常密钥，离线备份两份。把 `root.pem.pub` 的内容写入 Snippai 开发分支的 `MARKET_ROOTS`，再用这个分支重新生成市场工具。密钥设置产生的文件只提交 `keys.json`。授权和市场列表都要求 Ed25519 和 ML-DSA-65 两个签名同时通过。
2. 在 **Settings → Environments** 中创建 `market`，仅允许 `main` 使用。把日常私钥文件的完整内容保存为环境密钥 `MARKET_SIGNING_KEY`。主私钥绝不能上传到 GitHub。在 **Settings → Pages** 中将 Source 设为 **GitHub Actions**。
3. 把维护者的数字账号编号加入 `market.json` 的 `maintainers`。保护 `main`，要求通过 PR 合并、至少一人批准、推送新提交后重新批准，并要求 **check** 通过。作者变更、能读取本地内容又能联网的应用都要人工审核。可选的 AI 审核使用变量 `REVIEW_API_URL`、`REVIEW_MODEL` 和密钥 `REVIEW_API_KEY`，结果仅供参考。
4. 仅在全新市场首次发布时，手动在 `main` 上运行 **Publish** 并勾选 `first`。如果已发布过的 `gh-pages` 丢失，应恢复最后可信的签名记录，重新初始化会丢失版本历史。全新仓库没有授权文件时只做演练。
5. 开放入口前，用同一个测试版验证错误投稿被拒、修正后通过、连续发布两版、自动更新保留数据、停用、轮换日常密钥和单个地址失效。

### 更换日常密钥

在有最新 `keys.json` 的可信副本上离线运行 `node tools/market.mjs rotate ../root.pem ../next.pem`，工具会生成新密钥并提高授权编号。用 `next.pem` 的内容替换 `MARKET_SIGNING_KEY`，提交新的 `keys.json`。用户下次成功刷新就会切换，无需更新软件。

如果日常密钥泄露，发布前先逐一核对 `gh-pages` 提交和 Actions 运行记录。发现可疑提交时，先恢复最后可信的发布状态。主密钥丢失或泄露则需要发布新版 Snippai。

### 运行和维护

- 在 GitHub 以外独立托管 `gh-pages` 的内容，把 HTTPS 地址加入测试版。不要将该域名绑定到 GitHub Pages。后续可在 `market.json` 的 `bases` 中增补地址。客户端同时查询所有地址，包括 GitHub Pages 和 jsDelivr，优先选择验签通过的最新授权和列表。迁移期间保留旧地址。
- **Publish** 向 `gh-pages` 追加发布记录，通过 Pages 部署，对比线上文件和刚签名的文件，再请求 jsDelivr 刷新缓存。列表达到 10 MB 或站点达到 100 MB 时检查告警。即使其他更新已部署，也要处理被拒发的应用。退出列表的包保留 30 天，停用的包在部署后立即从站点移除。Git 历史仍会保留。
- 检查每周续签是否成功。列表超过 60 天没有重新签名时，Snippai 提示用户并暂停自动更新，已安装的应用和手动安装、更新仍可用。

### 停用有害版本

修改 `blocked.json`，准确填写已发布的 id。省略 `versions` 会停用全部版本。

```json
[{ "id": "ann.rates", "versions": ["1.2.0"], "why": { "en": "It sent captures to another server.", "zh": "它会把截图发送到其他服务器。" } }]
```

联网的 Snippai 通常会在几小时内停止运行被停用的市场版本，关闭自动更新也会收到名单。官方应用退回自带版本，从文件安装的副本不受影响。

`tools/market.mjs` 由 Snippai 生成，请在源仓库中修改。
