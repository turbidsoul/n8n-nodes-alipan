# API 接口文档

## 概述

阿里云盘 n8n 节点提供了完整的阿里云盘 API 集成，支持文件、文件夹和上传操作。本文档详细描述了所有可用的接口和参数。

## 认证

### 访问令牌认证

使用访问令牌进行认证，需要提供：

- **accessToken** (string, 必填): 访问令牌
- **refreshToken** (string, 可选): 刷新令牌，用于自动刷新访问令牌

### 请求头

所有 API 请求都包含以下请求头：

```http
Authorization: Bearer {accessToken}
Content-Type: application/json
User-Agent: n8n-nodes-alipan/1.0.0
```

## 基础 API 服务

### 刷新访问令牌

**接口**: `POST /oauth/access_token`

**描述**: 使用刷新令牌获取新的访问令牌

**请求参数**:
```json
{
  "refresh_token": "string",
  "grant_type": "refresh_token"
}
```

**响应**:
```json
{
  "access_token": "string",
  "refresh_token": "string",
  "expires_in": 7200,
  "token_type": "Bearer"
}
```

### 获取用户信息

**接口**: `POST /adrive/v1.0/user/get`

**描述**: 获取当前用户的基本信息

**响应**:
```json
{
  "user_id": "string",
  "name": "string",
  "avatar": "string",
  "phone": "string",
  "role": "string",
  "status": "string"
}
```

### 获取驱动器信息

**接口**: `POST /adrive/v1.0/user/getDriveInfo`

**描述**: 获取用户的驱动器信息

**响应**:
```json
{
  "user_id": "string",
  "name": "string",
  "avatar": "string",
  "default_drive_id": "string",
  "resource_drive_id": "string",
  "backup_drive_id": "string"
}
```

## 文件操作 API

### 列出文件

**接口**: `POST /adrive/v1.0/openFile/list`

**描述**: 获取指定文件夹下的文件和子文件夹列表

**请求参数**:
```json
{
  "drive_id": "string",
  "parent_file_id": "string",
  "limit": 50,
  "marker": "string",
  "order_by": "name",
  "order_direction": "ASC",
  "category": "all",
  "type": "all",
  "video_thumbnail_process": "video/snapshot,t_1000,f_jpg,ar_auto,w_300",
  "image_thumbnail_process": "image/resize,w_400/format,jpeg",
  "image_url_process": "image/resize,w_1920/format,jpeg",
  "url_expire_sec": 14400,
  "fields": "*"
}
```

**参数说明**:
- `drive_id`: 驱动器ID
- `parent_file_id`: 父文件夹ID，根目录使用 "root"
- `limit`: 每页返回的项目数量，默认50，最大200
- `marker`: 分页标记，用于获取下一页数据
- `order_by`: 排序字段 (name, size, updated_at, created_at)
- `order_direction`: 排序方向 (ASC, DESC)
- `category`: 文件类别 (all, image, video, audio, doc, zip, others)
- `type`: 文件类型 (all, file, folder)

**响应**:
```json
{
  "items": [
    {
      "drive_id": "string",
      "file_id": "string",
      "parent_file_id": "string",
      "name": "string",
      "size": 1024,
      "file_extension": "txt",
      "content_hash": "string",
      "content_hash_name": "sha1",
      "content_type": "text/plain",
      "crc64_hash": "string",
      "created_at": "2023-01-01T00:00:00.000Z",
      "updated_at": "2023-01-01T00:00:00.000Z",
      "type": "file",
      "thumbnail": "string",
      "url": "string"
    }
  ],
  "next_marker": "string"
}
```

### 获取文件信息

**接口**: `POST /adrive/v1.0/openFile/get`

**描述**: 获取单个文件的详细信息

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "url_expire_sec": 14400,
  "fields": "*"
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "parent_file_id": "string",
  "name": "string",
  "size": 1024,
  "file_extension": "txt",
  "content_hash": "string",
  "content_hash_name": "sha1",
  "content_type": "text/plain",
  "crc64_hash": "string",
  "created_at": "2023-01-01T00:00:00.000Z",
  "updated_at": "2023-01-01T00:00:00.000Z",
  "type": "file",
  "thumbnail": "string",
  "url": "string",
  "download_url": "string"
}
```

### 下载文件

**接口**: `POST /adrive/v1.0/openFile/getDownloadUrl`

**描述**: 获取文件的下载链接

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "expire_sec": 14400
}
```

**响应**:
```json
{
  "url": "string",
  "internal_url": "string",
  "cdn_url": "string",
  "expiration": "2023-01-01T04:00:00.000Z",
  "method": "GET",
  "size": 1024
}
```

### 删除文件

**接口**: `POST /adrive/v1.0/openFile/delete`

**描述**: 删除指定的文件

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string"
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "async_task_id": "string"
}
```

### 移动文件

**接口**: `POST /adrive/v1.0/openFile/move`

**描述**: 将文件移动到其他文件夹

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "to_parent_file_id": "string",
  "check_name_mode": "auto_rename"
}
```

**参数说明**:
- `check_name_mode`: 名称冲突处理方式
  - `auto_rename`: 自动重命名
  - `refuse`: 拒绝操作
  - `ignore`: 忽略冲突

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "async_task_id": "string"
}
```

### 复制文件

**接口**: `POST /adrive/v1.0/openFile/copy`

**描述**: 复制文件到其他位置

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "to_parent_file_id": "string",
  "to_drive_id": "string",
  "auto_rename": true
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "async_task_id": "string"
}
```

### 重命名文件

**接口**: `POST /adrive/v1.0/openFile/update`

**描述**: 修改文件名称

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "name": "string",
  "check_name_mode": "auto_rename"
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "name": "string",
  "updated_at": "2023-01-01T00:00:00.000Z"
}
```

## 文件夹操作 API

### 创建文件夹

**接口**: `POST /adrive/v1.0/openFile/create`

**描述**: 在指定位置创建新文件夹

**请求参数**:
```json
{
  "drive_id": "string",
  "parent_file_id": "string",
  "name": "string",
  "type": "folder",
  "check_name_mode": "auto_rename"
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "parent_file_id": "string",
  "name": "string",
  "type": "folder",
  "created_at": "2023-01-01T00:00:00.000Z"
}
```

### 删除文件夹

**接口**: `POST /adrive/v1.0/openFile/delete`

**描述**: 删除指定文件夹及其内容

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string"
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "async_task_id": "string"
}
```

### 移动文件夹

**接口**: `POST /adrive/v1.0/openFile/move`

**描述**: 将文件夹移动到其他位置

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "to_parent_file_id": "string",
  "check_name_mode": "auto_rename"
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "async_task_id": "string"
}
```

### 重命名文件夹

**接口**: `POST /adrive/v1.0/openFile/update`

**描述**: 修改文件夹名称

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "name": "string",
  "check_name_mode": "auto_rename"
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "name": "string",
  "updated_at": "2023-01-01T00:00:00.000Z"
}
```

## 上传操作 API

### 创建上传任务

**接口**: `POST /adrive/v1.0/openFile/create`

**描述**: 创建文件上传任务

**请求参数**:
```json
{
  "drive_id": "string",
  "parent_file_id": "string",
  "name": "string",
  "type": "file",
  "size": 1024,
  "content_hash": "string",
  "content_hash_name": "sha1",
  "check_name_mode": "auto_rename",
  "part_info_list": [
    {
      "part_number": 1,
      "part_size": 1024
    }
  ]
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "parent_file_id": "string",
  "name": "string",
  "type": "file",
  "upload_id": "string",
  "part_info_list": [
    {
      "part_number": 1,
      "upload_url": "string",
      "internal_upload_url": "string",
      "content_type": "application/octet-stream"
    }
  ]
}
```

### 完成上传

**接口**: `POST /adrive/v1.0/openFile/complete`

**描述**: 完成文件上传

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "upload_id": "string"
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "name": "string",
  "size": 1024,
  "content_hash": "string",
  "content_hash_name": "sha1",
  "created_at": "2023-01-01T00:00:00.000Z"
}
```

### 获取上传进度

**接口**: `POST /adrive/v1.0/openFile/get_upload_url`

**描述**: 获取上传进度和状态

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "upload_id": "string",
  "part_info_list": [
    {
      "part_number": 1
    }
  ]
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string",
  "upload_id": "string",
  "part_info_list": [
    {
      "part_number": 1,
      "upload_url": "string",
      "internal_upload_url": "string",
      "content_type": "application/octet-stream"
    }
  ]
}
```

### 取消上传

**接口**: `POST /adrive/v1.0/openFile/delete`

**描述**: 取消正在进行的上传任务

**请求参数**:
```json
{
  "drive_id": "string",
  "file_id": "string"
}
```

**响应**:
```json
{
  "drive_id": "string",
  "file_id": "string"
}
```

## 工具方法

### 文件ID验证

**方法**: `validateFileId(fileId: string): boolean`

**描述**: 验证文件ID格式是否正确

**参数**:
- `fileId`: 要验证的文件ID

**返回值**: 布尔值，表示ID是否有效

### 文件大小格式化

**方法**: `formatFileSize(bytes: number): string`

**描述**: 将字节数转换为可读的文件大小格式

**参数**:
- `bytes`: 文件大小（字节）

**返回值**: 格式化的文件大小字符串（如 "1.5 MB"）

### 文件哈希生成

**方法**: `generateFileHash(content: Buffer): string`

**描述**: 生成文件内容的SHA1哈希值

**参数**:
- `content`: 文件内容缓冲区

**返回值**: SHA1哈希值字符串

### 分页参数构建

**方法**: `buildPaginationParams(options: PaginationOptions): object`

**描述**: 构建分页查询参数

**参数**:
- `options`: 分页选项对象

**返回值**: 分页参数对象

## 错误处理

### 错误响应格式

```json
{
  "code": "string",
  "message": "string",
  "requestId": "string"
}
```

### 常见错误码

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| `InvalidParameter.DriveId` | 驱动器ID无效 | 检查驱动器ID是否正确 |
| `InvalidParameter.FileId` | 文件ID无效 | 检查文件ID格式是否正确 |
| `NotFound.File` | 文件不存在 | 确认文件是否已被删除或移动 |
| `Forbidden.FileAlreadyExist` | 文件已存在 | 使用不同的文件名或启用自动重命名 |
| `InvalidParameter.Name` | 文件名无效 | 检查文件名是否包含非法字符 |
| `QuotaExhausted.Drive` | 存储空间不足 | 清理不需要的文件或升级存储空间 |
| `TooManyRequests` | 请求过于频繁 | 降低请求频率或使用重试机制 |
| `AccessTokenInvalid` | 访问令牌无效 | 刷新访问令牌或重新授权 |

### 重试机制

对于临时性错误（如网络超时、服务器繁忙），节点会自动重试：

- 最大重试次数：3次
- 重试间隔：指数退避（1s, 2s, 4s）
- 可重试的错误：网络错误、5xx服务器错误、限流错误

## 限制说明

### API 限制

- **请求频率**: 每秒最多100个请求
- **文件大小**: 单个文件最大50GB
- **文件名长度**: 最大255个字符
- **路径深度**: 最大10层目录
- **批量操作**: 单次最多处理100个文件

### 分页限制

- **最大页面大小**: 200个项目
- **默认页面大小**: 50个项目
- **最大分页深度**: 10000个项目

### 上传限制

- **分片大小**: 最小1MB，最大100MB
- **最大分片数**: 10000个
- **并发上传**: 最多5个分片同时上传
- **上传超时**: 单个分片30分钟

## 最佳实践

### 性能优化

1. **使用分页**: 处理大量文件时使用分页避免超时
2. **并发控制**: 限制并发请求数量避免触发限流
3. **缓存结果**: 缓存不经常变化的数据如驱动器信息
4. **批量操作**: 尽可能使用批量接口减少请求次数

### 错误处理

1. **检查参数**: 在发送请求前验证所有必填参数
2. **处理异常**: 为所有API调用添加错误处理逻辑
3. **重试机制**: 对临时性错误实施重试策略
4. **日志记录**: 记录详细的错误信息便于调试

### 安全考虑

1. **令牌管理**: 安全存储访问令牌，定期刷新
2. **权限控制**: 只请求必要的权限范围
3. **数据验证**: 验证所有输入数据防止注入攻击
4. **HTTPS传输**: 确保所有通信使用HTTPS加密