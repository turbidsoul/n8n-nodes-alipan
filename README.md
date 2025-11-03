# n8n-nodes-alipan

阿里云盘 n8n 自定义节点，提供完整的阿里云盘文件管理功能。

## 功能特性

### 文件操作
- **列出文件** - 获取指定文件夹下的文件和子文件夹列表
- **获取文件信息** - 获取单个文件的详细信息
- **下载文件** - 下载文件到本地或获取下载链接
- **删除文件** - 删除指定的文件
- **移动文件** - 将文件移动到其他文件夹
- **复制文件** - 复制文件到其他位置
- **重命名文件** - 修改文件名称

### 文件夹操作
- **创建文件夹** - 在指定位置创建新文件夹
- **删除文件夹** - 删除指定文件夹及其内容
- **移动文件夹** - 将文件夹移动到其他位置
- **重命名文件夹** - 修改文件夹名称

### 上传操作
- **单文件上传** - 上传单个文件到阿里云盘
- **多文件上传** - 批量上传多个文件
- **分片上传** - 支持大文件分片上传
- **上传进度查询** - 查询上传任务进度
- **取消上传** - 取消正在进行的上传任务
- **上传预检查** - 检查文件是否可以上传

## 安装

### 前置条件
- Node.js 18.10 或更高版本
- n8n 1.0 或更高版本

### 安装步骤

1. 克隆项目到本地：
```bash
git clone <repository-url>
cd n8n-nodes-alipan
```

2. 安装依赖：
```bash
pnpm install
```

3. 构建项目：
```bash
pnpm build
```

4. 链接到 n8n：
```bash
# 在项目根目录下
pnpm link --global

# 在 n8n 安装目录下
pnpm link --global n8n-nodes-alipan
```

5. 重启 n8n 服务

## 配置

### 认证设置

本节点支持两种认证方式，请根据您的使用场景选择合适的方式：

#### 方式一：直接 API 认证（推荐用于个人使用）

1. 在 n8n 中创建新的凭据
2. 选择 "阿里云盘 API" 凭据类型
3. 填入以下信息：
   - **API 服务器地址** - 阿里云盘 API 基础 URL
   - **访问令牌 (Access Token)** - 从阿里云盘获取的访问令牌
   - **刷新令牌 (Refresh Token)** - 用于自动刷新访问令牌
   - **高级设置**（可选）：
     - 请求超时时间：默认 30000 毫秒
     - 重试次数：默认 3 次
     - 启用调试日志：默认关闭
     - 自动刷新令牌：默认开启

> **注意**: 从 v0.1.0 开始，不再需要在凭证中配置驱动器ID。您可以在工作流的前置节点中通过用户信息接口获取驱动器ID。

#### 方式二：OAuth2 认证（推荐用于生产环境）

1. 在 n8n 中创建新的凭据
2. 选择 "阿里云盘 OAuth2 API" 凭据类型
3. 填入以下信息：
   - **客户端 ID** - 应用的客户端 ID
   - **客户端密钥** - 应用的客户端密钥
   - **权限范围** - 选择所需的权限范围
   - **高级设置**（可选）：
     - 网盘类型：backup（备份盘）、resource（资源盘）、normal（普通盘）
     - 状态参数：用于防止 CSRF 攻击
     - 刷新令牌提前时间：默认 300 秒

### 获取 API 凭据

1. 访问 [阿里云盘开放平台](https://www.aliyundrive.com/o/getting_started)
2. 创建应用并获取客户端 ID 和客户端密钥
3. 配置回调 URL 和权限范围
4. 通过 OAuth2 流程完成授权

### 详细配置指南

更多详细的配置说明和故障排除，请参考：
- [凭证配置指南](./docs/CREDENTIALS_GUIDE.md)
- [凭证接口文档](./docs/CREDENTIALS_API.md)

## 使用方法

### 基本用法

1. 在 n8n 工作流中添加 "阿里云盘" 节点
2. 选择要执行的操作类型（文件、文件夹或上传）
3. 配置相应的参数
4. 连接认证凭据
5. 运行工作流

### 示例工作流

#### 列出文件夹内容
```json
{
  "operation": "listFiles",
  "parentFileId": "root",
  "pagination": {
    "limit": 50
  },
  "orderBy": "updated_at DESC",
  "category": "all"
}
```

#### 上传文件
```json
{
  "operation": "singleFile",
  "fileName": "example.txt",
  "parentFileId": "root",
  "checkNameMode": "auto_rename",
  "binaryPropertyName": "data"
}
```

#### 创建文件夹
```json
{
  "operation": "createFolder",
  "name": "新文件夹",
  "parentFileId": "root",
  "checkNameMode": "refuse"
}
```

## API 参考

### 文件操作参数

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| `parentFileId` | string | 是 | 父文件夹ID，根目录使用 "root" |
| `fileId` | string | 是* | 文件ID（获取、删除、移动等操作需要） |
| `fileName` | string | 是* | 文件名（重命名操作需要） |
| `targetParentFileId` | string | 是* | 目标父文件夹ID（移动操作需要） |

### 分页参数

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| `limit` | number | 否 | 每页返回的项目数量，默认50，最大200 |
| `marker` | string | 否 | 分页标记，用于获取下一页数据 |

### 排序参数

支持的排序字段：
- `name` - 按名称排序
- `size` - 按文件大小排序
- `updated_at` - 按更新时间排序
- `created_at` - 按创建时间排序

排序方向：
- `ASC` - 升序
- `DESC` - 降序

### 文件类别

- `all` - 所有文件
- `image` - 图片文件
- `video` - 视频文件
- `audio` - 音频文件
- `doc` - 文档文件
- `zip` - 压缩文件
- `others` - 其他文件

## 错误处理

节点提供完整的错误处理机制：

- **认证错误** - 访问令牌无效或过期
- **参数错误** - 必填参数缺失或格式不正确
- **权限错误** - 没有足够权限执行操作
- **网络错误** - 网络连接问题
- **API 限制** - 超出 API 调用限制

所有错误都会包含详细的错误信息和建议的解决方案。

## 性能优化

### 批量操作
- 使用批量处理功能处理大量文件
- 支持并发控制，避免 API 限制
- 自动重试机制处理临时错误

### 大文件处理
- 支持分片上传大文件
- 自动计算文件哈希值
- 上传进度监控

### 缓存机制
- 自动缓存驱动器信息
- 智能刷新访问令牌
- 减少不必要的 API 调用

## 开发

### 项目结构
```
n8n-nodes-alipan/
├── nodes/
│   └── Alipan/
│       ├── Alipan.node.ts          # 主节点文件
│       ├── shared/                 # 共享服务
│       │   ├── AlipanApiService.ts # API 服务
│       │   ├── AlipanFileService.ts # 文件服务
│       │   ├── AlipanFolderService.ts # 文件夹服务
│       │   └── AlipanUploadService.ts # 上传服务
│       └── descriptions/           # 节点描述
├── credentials/
│   └── AlipanApi.credentials.ts    # 认证配置
├── test/                          # 测试文件
└── package.json
```

### 运行测试
```bash
# 运行所有测试
pnpm test

# 运行特定测试文件
pnpm test -- AlipanApiService.test.ts

# 运行测试并生成覆盖率报告
pnpm test:coverage
```

### 构建项目
```bash
# 开发构建
pnpm build

# 生产构建
pnpm build:prod

# 监听模式构建
pnpm build:watch
```

### 代码规范
项目使用 ESLint 和 Prettier 确保代码质量：

```bash
# 检查代码规范
pnpm lint

# 自动修复代码规范问题
pnpm lint:fix

# 格式化代码
pnpm format
```

## 贡献

欢迎贡献代码！请遵循以下步骤：

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

### 贡献指南
- 遵循现有的代码风格
- 添加适当的测试用例
- 更新相关文档
- 确保所有测试通过

## 安全性

### 凭证安全
- 所有敏感信息（访问令牌、客户端密钥）都会自动掩码显示
- 支持自动令牌刷新，减少令牌泄露风险
- OAuth2 流程支持 PKCE 增强安全性
- 建议在生产环境中使用 HTTPS

### 输入验证
- 所有用户输入都经过严格的格式验证
- 支持正则表达式验证和长度检查
- 自动过滤和转义特殊字符

### 网络安全
- 支持请求超时和重试机制
- 自动处理网络异常和 API 限制
- 详细的错误日志和调试信息

## 版本历史

### v0.1.0
- 初始版本发布
- 支持基本的文件和文件夹操作
- 实现直接 API 认证和 OAuth2 认证
- 添加完整的输入验证和错误处理
- 提供详细的文档和示例

## 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE.md](LICENSE.md) 文件了解详情。

## 支持

如果您在使用过程中遇到问题，请：

1. 查看 [文档](./docs/) 中的相关说明
2. 检查 [常见问题](./docs/CREDENTIALS_GUIDE.md#故障排除) 部分
3. 在 GitHub 上提交 Issue
4. 参与社区讨论

## 致谢

感谢以下项目和贡献者：
- [n8n](https://n8n.io/) - 强大的工作流自动化平台
- [阿里云盘](https://www.aliyundrive.com/) - 提供云存储服务
- 所有贡献代码和反馈的开发者

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 支持

如果遇到问题或需要帮助：

1. 查看 [常见问题](docs/FAQ.md)
2. 搜索现有的 [Issues](../../issues)
3. 创建新的 Issue 描述问题
4. 联系维护者

## 更新日志

查看 [CHANGELOG.md](CHANGELOG.md) 了解版本更新历史。

## 相关链接

- [n8n 官方文档](https://docs.n8n.io/)
- [阿里云盘开放平台](https://www.aliyundrive.com/o/getting_started)
- [n8n 社区节点开发指南](https://docs.n8n.io/integrations/creating-nodes/)

---

**注意**: 本项目为非官方实现，与阿里巴巴集团无关。使用前请确保遵守阿里云盘的服务条款。