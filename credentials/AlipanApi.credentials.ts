import type { Icon, ICredentialType, INodeProperties, IAuthenticateGeneric, ICredentialTestRequest } from 'n8n-workflow';

import {
	IAlipanApiCredentials,
	CredentialValidator,
	ICredentialValidationResult,
} from './types';

/**
 * 阿里云盘API Token认证凭据
 * 用于配置阿里云盘API的访问令牌认证
 * 
 * 支持的认证方式：
 * 1. Access Token + Refresh Token 组合（推荐）
 * 2. 仅 Access Token（临时使用）
 * 
 * 安全最佳实践：
 * - Access Token 有效期通常为 2 小时
 * - Refresh Token 有效期为 90 天
 * - 建议配置 Refresh Token 以实现自动令牌刷新
 * - 所有令牌信息均加密存储
 */
export class AlipanApi implements ICredentialType {
	name = 'alipanApi';

	displayName = '阿里云盘 API';

	icon: Icon = { light: 'file:../icons/alipan.svg', dark: 'file:../icons/alipan.dark.svg' };

	documentationUrl = 'https://www.yuque.com/aliyundrive/zpfszx';

	properties: INodeProperties[] = [
		{
			displayName: 'API服务器地址',
			name: 'apiBaseUrl',
			type: 'string',
			default: 'https://openapi.alipan.com',
			description: '阿里云盘API服务器地址',
			placeholder: 'https://openapi.alipan.com',
			required: true,
			typeOptions: {
				validation: [
					{
						type: 'regex',
						properties: {
							regex: '^https?://[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}(/.*)?$',
							errorMessage: '请输入有效的API服务器地址',
						},
					},
				],
			},
		},
		{
			displayName: 'Access Token',
			name: 'accessToken',
			type: 'string',
			typeOptions: {
				password: true,
				validation: [
					{
						type: 'regex',
						properties: {
							regex: '^[A-Za-z0-9+/=_-]{10,}$',
							errorMessage: 'Access Token格式不正确',
						},
					},
				],
			},
			default: '',
			description: '阿里云盘API访问令牌，用于身份验证和API调用授权。<a href="https://www.yuque.com/aliyundrive/zpfszx/efabcs" target="_blank">获取访问令牌</a>',
			placeholder: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9...',
			required: true,
		},
		{
			displayName: 'Refresh Token',
			name: 'refreshToken',
			type: 'string',
			typeOptions: {
				password: true,
				validation: [
					{
						type: 'regex',
						properties: {
							regex: '^[A-Za-z0-9+/=_-]{10,}$',
							errorMessage: 'Refresh Token格式不正确',
						},
					},
				],
			},
			default: '',
			description: '刷新令牌，用于自动更新过期的访问令牌。建议配置以确保长期稳定运行。<a href="https://www.yuque.com/aliyundrive/zpfszx/efabcs" target="_blank">了解更多</a>',
			placeholder: 'refresh_token_string_here',
		},

		{
			displayName: '高级设置',
			name: 'advancedSettings',
			type: 'collection',
			placeholder: '添加高级设置',
			default: {},
			options: [
				{
					displayName: '请求超时时间（秒）',
					name: 'timeout',
					type: 'number',
					default: 30,
					description: 'API请求的超时时间，建议设置为30-120秒',
					typeOptions: {
						minValue: 5,
						maxValue: 300,
					},
				},
				{
					displayName: '重试次数',
					name: 'retryCount',
					type: 'number',
					default: 3,
					description: 'API请求失败时的重试次数',
					typeOptions: {
						minValue: 0,
						maxValue: 10,
					},
				},
				{
					displayName: '启用调试日志',
					name: 'enableDebugLog',
					type: 'boolean',
					default: false,
					description: '启用详细的调试日志记录，用于问题排查',
				},
				{
					displayName: '自动刷新令牌',
					name: 'autoRefreshToken',
					type: 'boolean',
					default: true,
					description: '当访问令牌过期时自动使用刷新令牌更新',
				},
			],
		},
	];

	/**
	 * 验证凭证有效性
	 * @param credentials 凭证对象
	 * @returns 验证结果
	 */
	async validateCredentials(credentials: IAlipanApiCredentials): Promise<ICredentialValidationResult> {
		try {
			// 验证API服务器地址
			if (!CredentialValidator.isValidUrl(credentials.apiBaseUrl)) {
				return {
					isValid: false,
					error: '无效的API服务器地址',
					errorCode: 'INVALID_API_URL',
				};
			}

			// 验证访问令牌
			if (!CredentialValidator.isValidAccessToken(credentials.accessToken)) {
				return {
					isValid: false,
					error: '无效的访问令牌格式',
					errorCode: 'INVALID_ACCESS_TOKEN',
				};
			}

			// 验证刷新令牌（如果提供）
			if (credentials.refreshToken && !CredentialValidator.isValidAccessToken(credentials.refreshToken)) {
				return {
					isValid: false,
					error: '无效的刷新令牌格式',
					errorCode: 'INVALID_REFRESH_TOKEN',
				};
			}

			// 验证高级设置（如果提供）
			if (credentials.advancedSettings) {
				const { timeout, retryCount } = credentials.advancedSettings;
				
				if (timeout !== undefined && !CredentialValidator.isValidTimeout(timeout)) {
					return {
						isValid: false,
						error: '超时时间必须在5-300秒之间',
						errorCode: 'INVALID_TIMEOUT',
					};
				}
				
				if (retryCount !== undefined && !CredentialValidator.isValidRetryCount(retryCount)) {
					return {
						isValid: false,
						error: '重试次数必须在0-10之间',
						errorCode: 'INVALID_RETRY_COUNT',
					};
				}
			}

			// 所有验证通过
			return {
				isValid: true,
			};
		} catch (error) {
			return {
				isValid: false,
				error: `凭证验证失败: ${error.message || '未知错误'}`,
				errorCode: 'VALIDATION_ERROR',
			};
		}
	}

	/**
	 * 获取凭证测试请求配置
	 */
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.accessToken}}',
				'Content-Type': 'application/json',
			},
		},
	};

	/**
	 * 凭证测试请求配置
	 */
	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.apiBaseUrl}}',
			url: '/adrive/v1.0/user/getDriveInfo',
			method: 'POST',
			body: {},
			headers: {
				'Content-Type': 'application/json',
			},
		},
	};
}