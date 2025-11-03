import type { Icon, ICredentialType, INodeProperties } from 'n8n-workflow';

import {
	IAlipanOAuth2Credentials,
	CredentialValidator,
	CredentialSecurityUtils,
	ICredentialValidationResult,
} from './types';

/**
 * 阿里云盘OAuth2 API认证凭据
 * 用于配置阿里云盘API的OAuth2认证参数
 * 
 * OAuth2 认证流程：
 * 1. 用户授权：重定向到阿里云盘授权页面
 * 2. 获取授权码：用户授权后获得 authorization_code
 * 3. 交换令牌：使用授权码换取 access_token 和 refresh_token
 * 4. 刷新令牌：使用 refresh_token 刷新 access_token
 * 
 * 支持的授权范围：
 * - user:base：获取用户基本信息
 * - file:all:read：读取所有文件
 * - file:all:write：写入所有文件
 * 
 * 安全最佳实践：
 * - 使用 PKCE (Proof Key for Code Exchange) 增强安全性
 * - 定期刷新 access_token
 * - 妥善保管 client_secret
 */
export class AlipanOAuth2Api implements ICredentialType {
	name = 'alipanOAuth2Api';

	extends = ['oAuth2Api'];

	displayName = '阿里云盘 OAuth2 API';

	icon: Icon = { light: 'file:../icons/alipan.svg', dark: 'file:../icons/alipan.dark.svg' };

	documentationUrl = 'https://www.yuque.com/aliyundrive/zpfszx/efabcs';

	properties: INodeProperties[] = [
		{
			displayName: 'Grant Type',
			name: 'grantType',
			type: 'hidden',
			default: 'authorizationCode',
		},
		{
			displayName: 'Authorization URL',
			name: 'authUrl',
			type: 'hidden',
			default: 'https://openapi.alipan.com/oauth/authorize',
			required: true,
		},
		{
			displayName: 'Access Token URL',
			name: 'accessTokenUrl',
			type: 'hidden',
			default: 'https://openapi.alipan.com/oauth/access_token',
			required: true,
		},
		{
			displayName: '客户端ID',
			name: 'clientId',
			type: 'string',
			default: '',
			description: '阿里云盘应用的客户端ID，从开发者控制台获取。<a href="https://www.yuque.com/aliyundrive/zpfszx/efabcs" target="_blank">获取客户端ID</a>',
			placeholder: '32位十六进制字符串',
			required: true,
			typeOptions: {
				validation: [
					{
						type: 'regex',
						properties: {
							regex: '^[a-f0-9]{32}$',
							errorMessage: '客户端ID必须是32位十六进制字符串',
						},
					},
				],
			},
		},
		{
			displayName: '客户端密钥',
			name: 'clientSecret',
			type: 'string',
			typeOptions: {
				password: true,
				validation: [
					{
						type: 'regex',
						properties: {
							regex: '^[A-Za-z0-9+/=_-]{10,}$',
							errorMessage: '客户端密钥格式不正确',
						},
					},
				],
			},
			default: '',
			description: '阿里云盘应用的客户端密钥，用于安全验证。请妥善保管，不要泄露。<a href="https://www.yuque.com/aliyundrive/zpfszx/efabcs" target="_blank">获取客户端密钥</a>',
			placeholder: '客户端密钥字符串',
			required: true,
		},
		{
			displayName: '授权范围',
			name: 'scope',
			type: 'options',
			options: [
				{
					name: '基础用户信息',
					value: 'user:base',
					description: '获取用户基本信息',
				},
				{
					name: '文件读取权限',
					value: 'file:all:read',
					description: '读取用户文件和文件夹',
				},
				{
					name: '文件写入权限',
					value: 'file:all:write',
					description: '创建、修改、删除用户文件和文件夹',
				},
				{
					name: '完整权限',
					value: 'user:base,file:all:read,file:all:write',
					description: '包含所有可用权限',
				},
				{
					name: '自定义权限',
					value: 'custom',
					description: '使用自定义权限范围',
				},
			],
			default: 'user:base,file:all:read,file:all:write',
			description: '请求的权限范围，决定了应用可以访问的资源类型',
			required: true,
		},
		{
			displayName: '自定义权限范围',
			name: 'customScope',
			type: 'string',
			displayOptions: {
				show: {
					scope: ['custom'],
				},
			},
			default: '',
			description: '自定义权限范围，多个权限用逗号分隔。例如：user:base,file:all:read',
			placeholder: 'user:base,file:all:read,file:all:write',
			typeOptions: {
				validation: [
					{
						type: 'regex',
						properties: {
							regex: '^[a-z:,_]+$',
							errorMessage: '权限范围格式不正确，只能包含小写字母、冒号、逗号和下划线',
						},
					},
				],
			},
		},
		{
			displayName: '授权URL查询参数',
			name: 'authQueryParameters',
			type: 'string',
			default: '',
			description: '附加到授权URL的查询参数，格式：key1=value1&key2=value2',
			placeholder: 'state=random_string&response_type=code',
		},
		{
			displayName: 'Authentication',
			name: 'authentication',
			type: 'hidden',
			default: 'header',
		},
		{
			displayName: '高级OAuth2设置',
			name: 'advancedOAuth2Settings',
			type: 'collection',
			placeholder: '添加高级OAuth2设置',
			default: {},
			options: [
				{
					displayName: '启用PKCE',
					name: 'enablePKCE',
					type: 'boolean',
					default: true,
					description: '启用PKCE（Proof Key for Code Exchange）增强安全性',
				},
				{
					displayName: '强制重新登录',
					name: 'forceRelogin',
					type: 'boolean',
					default: false,
					description: '每次授权时强制用户重新登录',
				},
				{
					displayName: '自动登录',
					name: 'autoLogin',
					type: 'boolean',
					default: false,
					description: '如果用户已登录，自动完成授权流程',
				},
				{
					displayName: '指定驱动器类型',
					name: 'driveType',
					type: 'multiOptions',
					options: [
						{
							name: '备份盘',
							value: 'backup',
						},
						{
							name: '资源库',
							value: 'resource',
						},
						{
							name: '普通网盘',
							value: 'normal',
						},
					],
					default: [],
					description: '指定授权访问的驱动器类型',
				},
				{
					displayName: '状态参数',
					name: 'stateParameter',
					type: 'string',
					default: '',
					description: '自定义状态参数，用于防止CSRF攻击。留空将自动生成',
					placeholder: '随机字符串',
				},
				{
					displayName: '令牌刷新提前时间（分钟）',
					name: 'refreshTokenAdvanceTime',
					type: 'number',
					default: 10,
					description: '在令牌过期前多少分钟开始刷新',
					typeOptions: {
						minValue: 1,
						maxValue: 60,
					},
				},
			],
		},
	];

	/**
	 * 验证OAuth2凭证有效性
	 * @param credentials OAuth2凭证对象
	 * @returns 验证结果
	 */
	async validateOAuth2Credentials(credentials: IAlipanOAuth2Credentials): Promise<ICredentialValidationResult> {
		try {
			// 验证客户端ID
			if (!CredentialValidator.isValidClientId(credentials.clientId)) {
				return {
					isValid: false,
					error: '客户端ID必须是32位十六进制字符串',
					errorCode: 'INVALID_CLIENT_ID',
				};
			}

			// 验证客户端密钥
			if (!credentials.clientSecret || credentials.clientSecret.length < 10) {
				return {
					isValid: false,
					error: '客户端密钥不能为空且长度至少10位',
					errorCode: 'INVALID_CLIENT_SECRET',
				};
			}

			// 验证权限范围
			const scopeToValidate = credentials.scope === 'custom' ? credentials.customScope : credentials.scope;
			if (!scopeToValidate || !CredentialValidator.isValidScope(scopeToValidate)) {
				return {
					isValid: false,
					error: '无效的权限范围格式',
					errorCode: 'INVALID_SCOPE',
				};
			}

			// 验证高级设置（如果提供）
			if (credentials.advancedOAuth2Settings) {
				const { refreshTokenAdvanceTime, stateParameter } = credentials.advancedOAuth2Settings;
				
				if (refreshTokenAdvanceTime !== undefined && (refreshTokenAdvanceTime < 1 || refreshTokenAdvanceTime > 60)) {
					return {
						isValid: false,
						error: '令牌刷新提前时间必须在1-60分钟之间',
						errorCode: 'INVALID_REFRESH_ADVANCE_TIME',
					};
				}
				
				if (stateParameter && stateParameter.length < 8) {
					return {
						isValid: false,
						error: '状态参数长度至少8位',
						errorCode: 'INVALID_STATE_PARAMETER',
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
				error: `OAuth2凭证验证失败: ${error.message || '未知错误'}`,
				errorCode: 'VALIDATION_ERROR',
			};
		}
	}

	/**
	 * 生成安全的状态参数
	 * @returns 随机状态参数
	 */
	generateStateParameter(): string {
		return CredentialSecurityUtils.generateStateParameter();
	}

	/**
	 * 生成PKCE代码验证器
	 * @returns 代码验证器
	 */
	generateCodeVerifier(): string {
		return CredentialSecurityUtils.generateCodeVerifier();
	}
}