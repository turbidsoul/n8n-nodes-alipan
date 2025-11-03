# 功能说明文档

## 概述

阿里云盘 n8n 节点是一个功能完整的 n8n 自定义节点，提供与阿里云盘 API 的深度集成。该节点支持文件管理、文件夹操作、文件上传等全面功能，适用于自动化工作流程中的文件处理需求。

## 主要功能特性

### 🔐 认证方式
- **访问令牌认证**: 支持使用访问令牌进行快速认证
- **自动令牌刷新**: 自动处理访问令牌的刷新，确保长期稳定运行
- **安全存储**: 安全存储认证凭据，防止敏感信息泄露

### 📁 文件操作
- **文件列表**: 获取指定目录下的文件和文件夹列表
- **文件详情**: 获取单个文件的详细信息
- **文件下载**: 获取文件的临时下载链接
- **文件删除**: 删除指定文件
- **文件移动**: 将文件移动到其他目录
- **文件复制**: 复制文件到指定位置
- **文件重命名**: 修改文件名称
- **文件搜索**: 在指定范围内搜索文件

### 📂 文件夹管理
- **创建文件夹**: 在指定位置创建新文件夹
- **文件夹列表**: 获取文件夹下的内容
- **文件夹删除**: 删除文件夹及其内容
- **文件夹移动**: 移动文件夹到其他位置
- **文件夹重命名**: 修改文件夹名称
- **路径获取**: 获取文件夹的完整路径

### ⬆️ 文件上传
- **单文件上传**: 上传单个文件到指定目录
- **批量上传**: 同时上传多个文件
- **分片上传**: 对大文件进行分片上传，提高成功率
- **上传进度**: 实时监控上传进度
- **断点续传**: 支持上传失败后的断点续传
- **预检查**: 上传前检查文件是否已存在

## 节点配置

### 认证配置

#### 访问令牌认证
1. 在 n8n 中创建新的凭据
2. 选择 "阿里云盘 API" 认证类型
3. 填入以下信息：
   - **访问令牌**: 从阿里云盘开发者平台获取的访问令牌
   - **刷新令牌**: 用于自动刷新访问令牌的刷新令牌

### 节点参数配置

#### 基础参数
- **资源类型**: 选择操作的资源类型（文件、文件夹、上传）
- **操作**: 选择具体的操作类型
- **驱动器ID**: 指定要操作的驱动器ID（可选，默认使用默认驱动器）

#### 文件操作参数
- **父文件夹ID**: 指定父文件夹ID，使用 "root" 表示根目录
- **文件ID**: 要操作的文件ID
- **文件名**: 新文件名或搜索关键词
- **排序方式**: 文件列表的排序方式（名称、大小、创建时间、修改时间）
- **排序方向**: 升序或降序
- **文件类型**: 过滤特定类型的文件
- **分页参数**: 控制返回结果的数量和分页

## 使用示例

### 示例 1: 获取文件列表

**场景**: 获取根目录下的所有文件和文件夹

**配置**:
```json
{
  "resource": "file",
  "operation": "list",
  "parentFolderId": "root",
  "limit": 50,
  "orderBy": "name",
  "orderDirection": "ASC"
}
```

**输出**:
```json
{
  "items": [
    {
      "file_id": "63c8f9d7e4b0a1b2c3d4e5f6",
      "name": "文档.pdf",
      "type": "file",
      "size": 2048576,
      "size_formatted": "2 MB",
      "created_at": "2023-01-01T00:00:00.000Z",
      "updated_at": "2023-01-01T00:00:00.000Z"
    }
  ],
  "next_marker": "next_page_token",
  "total_count": 25
}
```

### 示例 2: 上传文件

**场景**: 将本地文件上传到指定文件夹

**配置**:
```json
{
  "resource": "upload",
  "operation": "singleFile",
  "filePath": "/path/to/local/file.txt",
  "parentFolderId": "63c8f9d7e4b0a1b2c3d4e5f6",
  "fileName": "上传的文件.txt",
  "checkNameMode": "auto_rename"
}
```

**输出**:
```json
{
  "file_id": "64d9f0e8f5c1b2c3d4e5f6g7",
  "name": "上传的文件.txt",
  "size": 1024,
  "upload_id": "upload_session_123",
  "progress": 100,
  "status": "completed"
}
```

### 示例 3: 创建文件夹

**场景**: 在指定位置创建新文件夹

**配置**:
```json
{
  "resource": "folder",
  "operation": "create",
  "name": "新文件夹",
  "parentFolderId": "root",
  "checkNameMode": "auto_rename"
}
```

**输出**:
```json
{
  "file_id": "65eaf1f9g6d2c3d4e5f6g7h8",
  "name": "新文件夹",
  "type": "folder",
  "parent_file_id": "root",
  "created_at": "2023-01-01T00:00:00.000Z"
}
```

### 示例 4: 搜索文件

**场景**: 在指定文件夹中搜索包含关键词的文件

**配置**:
```json
{
  "resource": "file",
  "operation": "search",
  "query": "报告",
  "parentFolderId": "root",
  "type": "file",
  "limit": 20
}
```

**输出**:
```json
{
  "items": [
    {
      "file_id": "66fbg2gah7e3d4e5f6g7h8i9",
      "name": "月度报告.docx",
      "type": "file",
      "size": 512000,
      "parent_file_id": "root"
    }
  ],
  "next_marker": null
}
```

## 工作流集成

### 与其他节点的集成

#### 1. 与 HTTP Request 节点集成
```json
{
  "nodes": [
    {
      "name": "下载文件",
      "type": "n8n-nodes-base.httpRequest",
      "parameters": {
        "url": "={{ $node['阿里云盘'].json['download_url'] }}",
        "method": "GET"
      }
    }
  ]
}
```

#### 2. 与 Code 节点集成
```javascript
// 处理文件列表数据
const files = $input.all();
const processedFiles = files.map(file => ({
  id: file.json.file_id,
  name: file.json.name,
  size: file.json.size_formatted,
  isFolder: file.json.type === 'folder'
}));

return processedFiles.map(file => ({ json: file }));
```

#### 3. 与 Schedule Trigger 集成
```json
{
  "nodes": [
    {
      "name": "定时备份",
      "type": "n8n-nodes-base.scheduleTrigger",
      "parameters": {
        "rule": {
          "interval": [
            {
              "field": "hours",
              "hoursInterval": 24
            }
          ]
        }
      }
    },
    {
      "name": "上传备份文件",
      "type": "n8n-nodes-alipan",
      "parameters": {
        "resource": "upload",
        "operation": "singleFile"
      }
    }
  ]
}
```

### 常用工作流模板

#### 1. 文件同步工作流
```json
{
  "name": "文件同步",
  "description": "定期同步本地文件到阿里云盘",
  "nodes": [
    {
      "name": "定时触发",
      "type": "n8n-nodes-base.scheduleTrigger"
    },
    {
      "name": "扫描本地文件",
      "type": "n8n-nodes-base.executeCommand"
    },
    {
      "name": "上传到阿里云盘",
      "type": "n8n-nodes-alipan"
    }
  ]
}
```

#### 2. 文件清理工作流
```json
{
  "name": "文件清理",
  "description": "清理过期文件",
  "nodes": [
    {
      "name": "获取文件列表",
      "type": "n8n-nodes-alipan",
      "parameters": {
        "resource": "file",
        "operation": "list"
      }
    },
    {
      "name": "过滤过期文件",
      "type": "n8n-nodes-base.code"
    },
    {
      "name": "删除文件",
      "type": "n8n-nodes-alipan",
      "parameters": {
        "resource": "file",
        "operation": "delete"
      }
    }
  ]
}
```

## 错误处理和调试

### 常见错误及解决方案

#### 1. 认证错误
**错误**: `AccessTokenInvalid`
**原因**: 访问令牌无效或已过期
**解决方案**: 
- 检查访问令牌是否正确
- 确保刷新令牌有效
- 重新获取访问令牌

#### 2. 文件不存在错误
**错误**: `NotFound.File`
**原因**: 指定的文件ID不存在
**解决方案**:
- 验证文件ID是否正确
- 检查文件是否已被删除或移动
- 使用文件搜索功能重新定位文件

#### 3. 权限错误
**错误**: `Forbidden`
**原因**: 没有足够的权限执行操作
**解决方案**:
- 检查访问令牌的权限范围
- 确认对目标文件/文件夹有操作权限
- 联系管理员获取必要权限

#### 4. 存储空间不足
**错误**: `QuotaExhausted.Drive`
**原因**: 云盘存储空间已满
**解决方案**:
- 清理不需要的文件
- 升级存储空间
- 使用其他驱动器

### 调试技巧

#### 1. 启用详细日志
```json
{
  "parameters": {
    "options": {
      "enableLogging": true,
      "logLevel": "debug"
    }
  }
}
```

#### 2. 使用测试模式
```json
{
  "parameters": {
    "options": {
      "dryRun": true
    }
  }
}
```

#### 3. 分步调试
- 先测试简单操作（如获取用户信息）
- 逐步增加复杂度
- 使用 Code 节点输出中间结果

## 性能优化

### 1. 批量操作优化
```javascript
// 批量处理文件
const batchSize = 10;
const files = $input.all();
const batches = [];

for (let i = 0; i < files.length; i += batchSize) {
  batches.push(files.slice(i, i + batchSize));
}

// 分批处理
for (const batch of batches) {
  // 处理当前批次
  await processBatch(batch);
}
```

### 2. 并发控制
```json
{
  "parameters": {
    "options": {
      "concurrency": 3,
      "retryCount": 3,
      "retryDelay": 1000
    }
  }
}
```

### 3. 缓存策略
```javascript
// 缓存文件信息
const cache = new Map();
const cacheKey = `file_${fileId}`;

if (cache.has(cacheKey)) {
  return cache.get(cacheKey);
}

const fileInfo = await getFileInfo(fileId);
cache.set(cacheKey, fileInfo);
return fileInfo;
```

## 安全最佳实践

### 1. 凭据管理
- 使用 n8n 的凭据管理系统存储敏感信息
- 定期轮换访问令牌
- 不在工作流中硬编码认证信息

### 2. 权限控制
- 使用最小权限原则
- 定期审查权限设置
- 为不同用途创建不同的访问令牌

### 3. 数据保护
- 对敏感文件进行加密
- 使用 HTTPS 传输
- 定期备份重要数据

### 4. 访问日志
- 启用详细的访问日志
- 监控异常访问模式
- 设置告警机制

## 限制和注意事项

### API 限制
- **请求频率**: 每秒最多 100 个请求
- **文件大小**: 单个文件最大 50GB
- **文件名长度**: 最大 255 个字符
- **路径深度**: 最大 10 层目录

### 使用限制
- **并发上传**: 建议不超过 5 个并发上传
- **分片大小**: 建议 10MB-100MB 之间
- **批量操作**: 单次最多处理 100 个文件

### 注意事项
1. **网络稳定性**: 确保网络连接稳定，特别是上传大文件时
2. **错误重试**: 实现适当的重试机制处理临时性错误
3. **资源清理**: 及时清理不需要的上传会话和临时文件
4. **版本兼容**: 注意 API 版本更新，及时升级节点版本

## 故障排除

### 常见问题诊断

#### 1. 连接问题
```bash
# 检查网络连接
ping openapi.aliyundrive.com

# 检查 DNS 解析
nslookup openapi.aliyundrive.com
```

#### 2. 认证问题
```javascript
// 测试访问令牌
const response = await fetch('https://openapi.aliyundrive.com/adrive/v1.0/user/get', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json'
  }
});
```

#### 3. 权限问题
- 检查令牌权限范围
- 验证文件/文件夹访问权限
- 确认操作权限

### 性能问题诊断
1. **响应时间慢**: 检查网络延迟，考虑使用 CDN
2. **上传失败**: 检查文件大小，使用分片上传
3. **内存占用高**: 优化批量操作，减少并发数

## 更新和维护

### 版本更新
1. 定期检查节点版本更新
2. 阅读更新日志了解新功能和修复
3. 在测试环境中验证更新
4. 备份现有工作流配置

### 维护建议
1. **定期清理**: 清理过期的上传会话和临时文件
2. **监控告警**: 设置关键指标的监控告警
3. **性能优化**: 定期分析性能瓶颈并优化
4. **安全审计**: 定期进行安全审计和权限检查

## 技术支持

### 获取帮助
1. **文档**: 查阅完整的 API 文档和使用指南
2. **社区**: 参与 n8n 社区讨论
3. **问题反馈**: 通过 GitHub Issues 报告问题
4. **技术支持**: 联系技术支持团队

### 贡献代码
1. Fork 项目仓库
2. 创建功能分支
3. 提交代码更改
4. 创建 Pull Request
5. 参与代码审查

欢迎为项目贡献代码和文档，共同完善阿里云盘 n8n 节点的功能和稳定性！