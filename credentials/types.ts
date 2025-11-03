/**
 * 阿里云盘凭证相关的类型定义
 * 提供完整的类型检查和输入验证支持
 */

/**
 * 阿里云盘API基础凭证接口
 */
export interface IAlipanApiCredentials {
	/** API服务器地址 */
	apiBaseUrl: string;
	/** 访问令牌 */
	accessToken: string;
	/** 刷新令牌（可选） */
	refreshToken?: string;
	/** 高级设置 */
	advancedSettings?: IAlipanAdvancedSettings;
}

/**
 * 阿里云盘OAuth2凭证接口
 */
export interface IAlipanOAuth2Credentials {
	/** 客户端ID */
	clientId: string;
	/** 客户端密钥 */
	clientSecret: string;
	/** 授权范围 */
	scope: string;
	/** 自定义权限范围（当scope为custom时使用） */
	customScope?: string;
	/** 授权URL查询参数 */
	authQueryParameters?: string;
	/** 高级OAuth2设置 */
	advancedOAuth2Settings?: IAlipanOAuth2AdvancedSettings;
}

/**
 * 阿里云盘API高级设置接口
 */
export interface IAlipanAdvancedSettings {
	/** 请求超时时间（秒） */
	timeout?: number;
	/** 重试次数 */
	retryCount?: number;
	/** 启用调试日志 */
	enableDebugLog?: boolean;
	/** 自动刷新令牌 */
	autoRefreshToken?: boolean;
}

/**
 * 阿里云盘OAuth2高级设置接口
 */
export interface IAlipanOAuth2AdvancedSettings {
	/** 启用PKCE */
	enablePKCE?: boolean;
	/** 强制重新登录 */
	forceRelogin?: boolean;
	/** 自动登录 */
	autoLogin?: boolean;
	/** 指定驱动器类型 */
	driveType?: string[];
	/** 状态参数 */
	stateParameter?: string;
	/** 令牌刷新提前时间（分钟） */
	refreshTokenAdvanceTime?: number;
}

/**
 * OAuth2令牌数据接口
 */
export interface IOAuth2TokenData {
	/** 访问令牌 */
	access_token: string;
	/** 刷新令牌 */
	refresh_token: string;
	/** 令牌类型 */
	token_type: string;
	/** 过期时间（秒） */
	expires_in: number;
	/** 授权范围 */
	scope?: string;
}

/**
 * 阿里云盘API响应基础接口
 */
export interface IAlipanApiResponse<T = any> {
	/** 响应代码 */
	code?: string;
	/** 响应消息 */
	message?: string;
	/** 响应数据 */
	data?: T;
	/** 是否成功 */
	success?: boolean;
}

/**
 * 阿里云盘用户信息接口
 */
export interface IAlipanUserInfo {
	/** 用户ID */
	user_id: string;
	/** 用户名 */
	user_name: string;
	/** 昵称 */
	nick_name: string;
	/** 头像URL */
	avatar: string;
	/** 邮箱 */
	email?: string;
	/** 手机号 */
	phone?: string;
}

/**
 * 阿里云盘驱动器信息接口
 */
export interface IAlipanDriveInfo {
	/** 驱动器ID */
	drive_id: string;
	/** 驱动器名称 */
	drive_name: string;
	/** 驱动器类型 */
	drive_type: 'backup' | 'resource' | 'normal';
	/** 总容量（字节） */
	total_size: number;
	/** 已使用容量（字节） */
	used_size: number;
	/** 状态 */
	status: string;
}

/**
 * 凭证验证结果接口
 */
export interface ICredentialValidationResult {
	/** 是否有效 */
	isValid: boolean;
	/** 错误消息 */
	error?: string;
	/** 错误代码 */
	errorCode?: string;
	/** 用户信息（验证成功时） */
	userInfo?: IAlipanUserInfo;
	/** 驱动器信息（验证成功时） */
	driveInfo?: IAlipanDriveInfo[];
}

/**
 * 凭证验证函数类型
 */
export type CredentialValidatorFunction<T> = (credentials: T) => Promise<ICredentialValidationResult>;

/**
 * 阿里云盘API错误代码枚举
 */
export enum AlipanErrorCode {
	/** 应用不存在 */
	APP_NOT_EXISTS = 'AppNotExists',
	/** 应用密钥不对 */
	INVALID_CLIENT_SECRET = 'InvalidClientSecret',
	/** 授权码为空或过期 */
	INVALID_CODE = 'InvalidCode',
	/** 应用ID不一致 */
	INVALID_CLIENT_ID = 'InvalidClientId',
	/** 无效的担保类型 */
	INVALID_GRANT_TYPE = 'InvalidGrantType',
	/** 访问令牌无效 */
	INVALID_ACCESS_TOKEN = 'InvalidAccessToken',
	/** 刷新令牌无效 */
	INVALID_REFRESH_TOKEN = 'InvalidRefreshToken',
	/** 权限不足 */
	INSUFFICIENT_SCOPE = 'InsufficientScope',
	/** 请求频率过高 */
	RATE_LIMIT_EXCEEDED = 'RateLimitExceeded',
}

/**
 * 凭证验证工具类
 */
export class CredentialValidator {
	/**
	 * 验证URL格式
	 */
	static isValidUrl(url: string): boolean {
		if (!url || typeof url !== 'string') return false;
		try {
			const urlObj = new URL(url);
			return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
		} catch {
			return false;
		}
	}

	/**
	 * 验证访问令牌格式
	 */
	static isValidAccessToken(token: string): boolean {
		if (!token || typeof token !== 'string') return false;
		// 访问令牌应该至少16个字符，只包含字母、数字、下划线、连字符、点、加号、斜杠、等号
		return token.length >= 16 && /^[A-Za-z0-9_.\-+/=]+$/.test(token);
	}

	/**
	 * 验证刷新令牌格式
	 */
	static isValidRefreshToken(token: string): boolean {
		if (!token || typeof token !== 'string') return false;
		// 刷新令牌应该至少16个字符，只包含字母、数字、下划线、连字符
		return token.length >= 16 && /^[A-Za-z0-9_\-]+$/.test(token);
	}

	/**
	 * 验证客户端ID格式
	 */
	static isValidClientId(clientId: string): boolean {
		if (!clientId || typeof clientId !== 'string') return false;
		// 客户端ID应该是32位十六进制字符串
		return clientId.length === 32 && /^[A-Fa-f0-9]{32}$/.test(clientId);
	}

	/**
	 * 验证客户端密钥格式
	 */
	static isValidClientSecret(clientSecret: string): boolean {
		if (!clientSecret || typeof clientSecret !== 'string') return false;
		// 客户端密钥应该至少16个字符
		return clientSecret.length >= 16;
	}

	/**
	 * 验证权限范围格式
	 */
	static isValidScope(scope: string): boolean {
		if (!scope || typeof scope !== 'string') return false;
		// 权限范围格式：scope1,scope2,scope3 或单个scope
		const scopes = scope.split(',').map(s => s.trim());
		const validScopes = [
			'user:base', 'user:profile', 'user:phone',
			'file:all:read', 'file:all:write', 'file:all:delete',
			'album:shared:read', 'album:shared:write'
		];
		return scopes.every(s => validScopes.includes(s));
	}

	/**
	 * 验证超时时间
	 */
	static isValidTimeout(timeout: number): boolean {
		return typeof timeout === 'number' && 
			   Number.isInteger(timeout) && 
			   timeout >= 5 && 
			   timeout <= 300;
	}

	/**
	 * 验证重试次数
	 */
	static isValidRetryCount(retryCount: number): boolean {
		return typeof retryCount === 'number' && 
			   Number.isInteger(retryCount) && 
			   retryCount >= 0 && 
			   retryCount <= 10;
	}
}

/**
 * 凭证安全工具类
 */
export class CredentialSecurityUtils {
	/**
	 * 生成安全的状态参数
	 */
	static generateStateParameter(length: number = 32): string {
		const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
		let result = '';
		for (let i = 0; i < length; i++) {
			result += chars.charAt(Math.floor(Math.random() * chars.length));
		}
		return result;
	}

	/**
	 * 生成PKCE代码验证器
	 */
	static generateCodeVerifier(): string {
		const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
		const length = 128; // RFC 7636 推荐长度
		let result = '';
		for (let i = 0; i < length; i++) {
			result += chars.charAt(Math.floor(Math.random() * chars.length));
		}
		return result;
	}

	/**
	 * 掩码敏感信息
	 */
	static maskSensitiveInfo(info: string, visibleLength: number = 4): string {
		if (!info || typeof info !== 'string') return '***';
		if (info.length <= visibleLength * 2) return '***';
		
		const start = info.substring(0, visibleLength);
		const end = info.substring(info.length - visibleLength);
		return `${start}***${end}`;
	}
}