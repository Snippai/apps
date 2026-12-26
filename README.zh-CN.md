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

4. 提交到本地，然后自行检查。需要 Node.js 20 或更高版本：

   ```bash
   node tools/market.mjs check
   ```

5. 发起 Pull Request。检查结果会显示在评论中，每次推送后都会重新检查。

每个应用在合并前都有人阅读。合并几分钟后，应用就会出现在市场中。

### 检查内容

- 清单有效，没有 Snippai 不认识的字段，清单中提到的文件都存在。
- 应用不超过 500 个文件、50 MB，不含链接，也没有以点开头的文件。
- 自带图标为 PNG 或 SVG，不超过 16 KB。
- 更新时 `version` 必须比已发布的高。

### 需要重点审核的情况

- 能自行读取内容（记录、屏幕或文件夹），同时又使用网络
- 可以连接任意地址
- 更新时申请了新的权限
- 代码经过压缩，或在运行时生成、加载代码。请在 Pull Request 中说明源代码的位置。

如果应用做了说明中没有提到的事、把数据发送到用户意想不到的地方，或冒充其他产品，则不会上架。

### 更新和下架

修改文件并提高 `version`，再发起 Pull Request。如果没有申请新的权限，Snippai 会自动安装更新；否则会先告诉用户新增了什么，由用户决定。

要下架应用，请删除它的文件夹，并保留 `author.json`。已经安装的用户可以继续使用。

要让其他人也能发布你的应用，请把对方的账号编号加入 `author.json`。

## 维护者

### 首次设置

1. 在自己的电脑上运行 `node tools/market.mjs keygen market-key.pem`（需要 Node.js 24.6 或更高版本）。私钥写入 `market-key.pem`，公钥写入 `market-key.pem.pub`。请妥善备份私钥：丢失后，已安装的 Snippai 将无法接受新的列表。
2. 在 **Settings → Environments** 中创建 `market`，只允许 `main` 分支使用，并把私钥（`market-key.pem` 的全部内容）保存为密钥 `MARKET_SIGNING_KEY`，然后删除该文件。
3. 把公钥写入 Snippai（`src/main/apps/marketSignature.ts` 中的 `MARKET_KEYS`）。
4. 把维护者的账号编号加入 `market.json` 的 `maintainers`。
5. 保护 `main` 分支：只能通过 Pull Request 修改，需要一人批准，有新提交时批准失效，并要求 **check** 检查通过。
6. 如需 AI 审核，请添加变量 `REVIEW_API_URL`（兼容 OpenAI 的接口，写到 `/v1`）和 `REVIEW_MODEL`，以及密钥 `REVIEW_API_KEY`。不设置时，其他检查照常运行。
7. 推送到 `main`。**Publish** 首次运行后，为 `gh-pages` 分支打开 GitHub Pages。

### 审核

Pull Request 下的评论会列出错误、需要重点查看的内容和模型的意见，有这类内容的会带上 **look closely** 标签。模型读到的内容由作者编写，所以它的意见只供参考。对于既能读取记录又使用网络的应用，必须亲自读过代码才能合并。

### 停用应用

把应用加入 `blocked.json`，几小时内所有电脑上的 Snippai 都会停止运行它：

```json
[{ "id": "ann.rates", "versions": ["1.2.0"], "why": { "en": "It sent captures to another server.", "zh": "它会把截图发送到其他服务器。" } }]
```

省略 `versions` 则停用所有版本。如果市场中有更高的版本，Snippai 会提示用户更新。

### 更换地址或密钥

- **更换地址**：把新地址加入 `market.json` 的 `bases`，旧地址保留到大多数用户都获取过新列表为止。
- **密钥的组成**：一把密钥包含 Ed25519 和 ML-DSA-65 两部分，两者的签名都通过，Snippai 才接受列表。ML-DSA-65 能抵御量子计算机，Ed25519 经受过更长时间的检验。
- **更换密钥**：把两个私钥依次写入 `MARKET_SIGNING_KEY`，并在新版 Snippai 中加入两个公钥。等到没有人使用只认识旧公钥的版本后，再移除旧密钥。

`tools/market.mjs` 由 Snippai 的代码生成，请勿在此修改。
