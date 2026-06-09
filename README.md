# Backlink Count

在 Obsidian 文件列表中显示每篇 Markdown 文档的反向链接数。没有反向链接的文档不会显示任何标记。

计数按“来源文档”计算：同一篇文档无论链接到目标文档多少次，都只计为一个反向链接。

## 开发

```bash
npm install
npm run dev
```

开发时可将此目录放到 Vault 的 `.obsidian/plugins/backlink-count`，然后在 Obsidian 的“第三方插件”设置中启用 **Backlink Count**。

## 构建

```bash
npm run build
```

发布或手动安装时需要以下文件：

- `main.js`
- `manifest.json`
- `styles.css`
