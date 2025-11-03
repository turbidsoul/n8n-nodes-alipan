# 阿里云盘 n8n 节点凭证接口文档

## 概述

本文档描述了阿里云盘 n8n 节点的凭证系统，包括两种认证方式：直接 API 认证和 OAuth2 认证。

## 凭证类型

### 1. AlipanApi 凭证 (直接 API 认证)

#### 基本配置

| 字段名 | 类型 | 必填 | 描述 | 验证规则 |
|--------|------|------|------|----------|
| `apiBaseUrl` | string | 是 | API 服务器地址 | 必须是有效的 HTTP/HTTPS URL |
| `accessToken` | string | 是 | 访问令牌 | 长度至少 16 字符，支持字母数字和特殊字符 |
| `refreshToken` | string | 是 | 刷新令牌 | 长度至少 16 字符，支持字母数字和特殊字符 |

#### 高级设置

| 字段名 | 类型 | 必填 | 默认值 | 描述 | 验证规则 |
|--------|------|------|--------|------|----------|
| `timeout` | number | 否 | 30000 | 请求超时时间(毫秒) | 1000-300000 之间 |
| `retryCount` | number | 否 | 3 | 重试次数 | 0-10 之间 |
| `enableDebugLog` | boolean | 否 | false | 启用调试日志 | - |
| `autoRefreshToken` | boolean | 否 | true | 自动刷新令牌 | - |

#### 验证方法

```typescript
/**
 * 验证 API 凭证
 * @param credentials - 凭证对象
 * @returns 验证结果
 */
validateCredentials(credentials: IAlipanApiCredentials): ICredentialValidationResult
```

### 2. AlipanOAuth2Api 凭证 (OAuth2 认证)

#### 基本配置

| 字段名 | 类型 | 必填 | 描述 | 验证规则 |
|--------|------|------|------|----------|
| `clientId` | string | 是 | 客户端 ID | 长度至少 10 字符，支持字母数字和连字符 |
| `clientSecret` | string | 是 | 客户端密钥 | 长度至少 16 字符 |
| `scope` | string | 否 | 权限范围 | 预定义选项或自定义范围 |
| `customScope` | string | 否 | 自定义权限范围 | 支持空格分隔的权限列表 |

#### 权限范围选项

- `user:base` - 基础用户信息
- `file:all:read` - 读取所有文件
- `file:all:write` - 写入所有文件
- `album:shared:read` - 读取共享相册
- `album:shared:write` - 写入共享相册

#### 高级 OAuth2 设置

| 字段名 | 类型 | 必填 | 默认值 | 描述 | 验证规则 |
|--------|------|------|--------|------|----------|
| `driveType` | string | 否 | backup | 网盘类型 | backup/resource/normal |
| `stateParameter` | string | 否 | - | 状态参数 | 长度 8-128 字符 |
| `refreshTokenAdvanceTime` | number | 否 | 300 | 刷新令牌提前时间(秒) | 60-3600 之间 |

#### 验证方法

```typescript
/**
 * 验证 OAuth2 凭证
 * @param credentials - 凭证对象
 * @returns 验证结果
 */
validateOAuth2Credentials(credentials: IAlipanOAuth2Credentials): ICredentialValidationResult

/**
 * 生成状态参数
 * @param length - 参数长度
 * @returns 状态参数
 */
generateStateParameter(length?: number): string

/**
 * 生成 PKCE 代码验证器
 * @returns 代码验证器
 */
generateCodeVerifier(): string
```

## 工具类

### CredentialValidator

提供凭证验证功能的工具类。

#### 方法列表

```typescript
/**
 * 验证 URL 格式
 * @param url - 待验证的 URL
 * @returns 是否有效
 */
static isValidUrl(url: string): boolean

/**
 * 验证访问令牌格式
 * @param token - 待验证的令牌
 * @returns 是否有效
 */
static isValidAccessToken(token: string): boolean

/**
 * 验证刷新令牌格式
 * @param token - 待验证的令牌
 * @returns 是否有效
 */
static isValidRefreshToken(token: string): boolean

/**
 * 验证客户端 ID 格式
 * @param clientId - 待验证的客户端 ID
 * @returns 是否有效
 */
static isValidClientId(clientId: string): boolean

/**
 * 验证客户端密钥格式
 * @param clientSecret - 待验证的客户端密钥
 * @returns 是否有效
 */
static isValidClientSecret(clientSecret: string): boolean

/**
 * 验证权限范围格式
 * @param scope - 待验证的权限范围
 * @returns 是否有效
 */
static isValidScope(scope: string): boolean

/**
 * 验证超时时间
 * @param timeout - 待验证的超时时间
 * @returns 是否有效
 */
static isValidTimeout(timeout: number): boolean

/**
 * 验证重试次数
 * @param retryCount - 待验证的重试次数
 * @returns 是否有效
 */
static isValidRetryCount(retryCount: number): boolean
```

### CredentialSecurityUtils

提供凭证安全功能的工具类。

#### 方法列表

```typescript
/**
 * 生成随机状态参数
 * @param length - 参数长度 (默认 32)
 * @returns 状态参数
 */
static generateStateParameter(length?: number): string

/**
 * 生成 PKCE 代码验证器
 * @returns 代码验证器
 */
static generateCodeVerifier(): string

/**
 * 掩码敏感信息
 * @param value - 原始值
 * @param visibleChars - 可见字符数 (默认 4)
 * @returns 掩码后的值
 */
static maskSensitiveInfo(value: string, visibleChars?: number): string
```

## 类型定义

### ICredentialValidationResult

```typescript
interface ICredentialValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}
```

### IAlipanApiCredentials

```typescript
interface IAlipanApiCredentials {
  apiBaseUrl: string;
  accessToken: string;
  refreshToken: string;
  timeout?: number;
  retryCount?: number;
  enableDebugLog?: boolean;
  autoRefreshToken?: boolean;
}
```

### IAlipanOAuth2Credentials

```typescript
interface IAlipanOAuth2Credentials {
  clientId: string;
  clientSecret: string;
  scope?: string;
  customScope?: string;
  authQueryParameters?: string;
  driveType?: 'backup' | 'resource' | 'normal';
  stateParameter?: string;
  refreshTokenAdvanceTime?: number;
}
```

## 使用示例

### 直接 API 认证

```typescript
const apiCredentials: IAlipanApiCredentials = {
  apiBaseUrl: 'https://api.alipan.com',
  accessToken: 'your-access-token-here',
  refreshToken: 'your-refresh-token-here',
  timeout: 30000,
  retryCount: 3,
  enableDebugLog: false,
  autoRefreshToken: true
};

// 验证凭证
const result = validateCredentials(apiCredentials);
if (!result.isValid) {
  console.error('凭证验证失败:', result.errors);
}
```

### OAuth2 认证

```typescript
const oauth2Credentials: IAlipanOAuth2Credentials = {
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  scope: 'user:base file:all:read',
  driveType: 'backup',
  refreshTokenAdvanceTime: 300
};

// 验证凭证
const result = validateOAuth2Credentials(oauth2Credentials);
if (!result.isValid) {
  console.error('OAuth2 凭证验证失败:', result.errors);
}

// 生成状态参数和代码验证器
const stateParameter = generateStateParameter(32);
const codeVerifier = generateCodeVerifier();
```

## 安全注意事项

1. **敏感信息保护**: 所有敏感信息（如访问令牌、客户端密钥）都会自动掩码显示
2. **输入验证**: 所有输入都经过严格的格式验证和长度检查
3. **HTTPS 要求**: API 服务器地址必须使用 HTTPS 协议
4. **令牌刷新**: 支持自动刷新访问令牌以保持连接有效性
5. **状态参数**: OAuth2 流程使用随机状态参数防止 CSRF 攻击
6. **PKCE 支持**: OAuth2 流程支持 PKCE (Proof Key for Code Exchange) 增强安全性

## 错误处理

凭证验证失败时，系统会返回详细的错误信息：

- **格式错误**: 输入格式不符合要求
- **长度错误**: 输入长度不在有效范围内
- **类型错误**: 输入类型不正确
- **范围错误**: 数值不在有效范围内

所有错误信息都会以中文形式提供，便于用户理解和修正。