/**
 * 凭证验证功能测试
 * 测试类型检查和输入验证功能
 */

import {
	CredentialValidator,
	CredentialSecurityUtils,
	IAlipanApiCredentials,
	IAlipanOAuth2Credentials,
} from '../credentials/types';
import { AlipanApi } from '../credentials/AlipanApi.credentials';
import { AlipanOAuth2Api } from '../credentials/AlipanOAuth2Api.credentials';

describe('凭证验证功能测试', () => {
	describe('CredentialValidator 工具类', () => {
		describe('URL验证', () => {
			test('应该验证有效的URL', () => {
				expect(CredentialValidator.isValidUrl('https://openapi.alipan.com')).toBe(true);
				expect(CredentialValidator.isValidUrl('http://localhost:3000')).toBe(true);
				expect(CredentialValidator.isValidUrl('https://api.example.com/v1')).toBe(true);
			});

			test('应该拒绝无效的URL', () => {
				expect(CredentialValidator.isValidUrl('invalid-url')).toBe(false);
				expect(CredentialValidator.isValidUrl('ftp://example.com')).toBe(false);
				expect(CredentialValidator.isValidUrl('')).toBe(false);
			});
		});

		describe('访问令牌验证', () => {
			test('应该验证有效的访问令牌', () => {
				expect(CredentialValidator.isValidAccessToken('eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9')).toBe(true);
				expect(CredentialValidator.isValidAccessToken('abcdefghijklmnopqrstuvwxyz123456')).toBe(true);
				expect(CredentialValidator.isValidAccessToken('ABC123_-+/=ABCDEFGH')).toBe(true); // 至少16个字符
				expect(CredentialValidator.isValidAccessToken('token.with.dots.long')).toBe(true);
				expect(CredentialValidator.isValidAccessToken('token-with-dashes-long')).toBe(true);
			});

			test('应该拒绝无效的访问令牌', () => {
				expect(CredentialValidator.isValidAccessToken('')).toBe(false);
				expect(CredentialValidator.isValidAccessToken('short')).toBe(false);
				expect(CredentialValidator.isValidAccessToken('token with spaces')).toBe(false);
				expect(CredentialValidator.isValidAccessToken('token@with#special')).toBe(false);
			});
		});

		describe('客户端ID验证', () => {
			test('应该验证有效的客户端ID', () => {
				expect(CredentialValidator.isValidClientId('abcdef1234567890abcdef1234567890')).toBe(true);
				expect(CredentialValidator.isValidClientId('ABCDEF1234567890ABCDEF1234567890')).toBe(true);
			});

			test('应该拒绝无效的客户端ID', () => {
				expect(CredentialValidator.isValidClientId('')).toBe(false);
				expect(CredentialValidator.isValidClientId('short')).toBe(false);
				expect(CredentialValidator.isValidClientId('abcdef1234567890abcdef1234567890g')).toBe(false); // 33位
				expect(CredentialValidator.isValidClientId('abcdef1234567890abcdef123456789')).toBe(false); // 31位
			});
		});

		describe('权限范围验证', () => {
			test('应该验证有效的权限范围', () => {
				expect(CredentialValidator.isValidScope('user:base')).toBe(true);
				expect(CredentialValidator.isValidScope('file:all:read')).toBe(true);
				expect(CredentialValidator.isValidScope('user:base,file:all:read,file:all:write')).toBe(true);
			});

			test('应该拒绝无效的权限范围', () => {
				expect(CredentialValidator.isValidScope('')).toBe(false);
				expect(CredentialValidator.isValidScope('invalid-scope')).toBe(false);
				expect(CredentialValidator.isValidScope('user:base,invalid:scope')).toBe(false);
			});
		});

		describe('超时时间验证', () => {
			test('应该验证有效的超时时间', () => {
				expect(CredentialValidator.isValidTimeout(30)).toBe(true);
				expect(CredentialValidator.isValidTimeout(5)).toBe(true);
				expect(CredentialValidator.isValidTimeout(300)).toBe(true);
			});

			test('应该拒绝无效的超时时间', () => {
				expect(CredentialValidator.isValidTimeout(4)).toBe(false);
				expect(CredentialValidator.isValidTimeout(301)).toBe(false);
				expect(CredentialValidator.isValidTimeout(30.5)).toBe(false);
			});
		});

		describe('重试次数验证', () => {
			test('应该验证有效的重试次数', () => {
				expect(CredentialValidator.isValidRetryCount(0)).toBe(true);
				expect(CredentialValidator.isValidRetryCount(3)).toBe(true);
				expect(CredentialValidator.isValidRetryCount(10)).toBe(true);
			});

			test('应该拒绝无效的重试次数', () => {
				expect(CredentialValidator.isValidRetryCount(-1)).toBe(false);
				expect(CredentialValidator.isValidRetryCount(11)).toBe(false);
				expect(CredentialValidator.isValidRetryCount(3.5)).toBe(false);
			});
		});
	});

	describe('CredentialSecurityUtils 工具类', () => {
		describe('状态参数生成', () => {
			test('应该生成指定长度的状态参数', () => {
				const state16 = CredentialSecurityUtils.generateStateParameter(16);
				const state32 = CredentialSecurityUtils.generateStateParameter(32);
				
				expect(state16).toHaveLength(16);
				expect(state32).toHaveLength(32);
				expect(state16).toMatch(/^[A-Za-z0-9]+$/);
				expect(state32).toMatch(/^[A-Za-z0-9]+$/);
			});

			test('应该生成不同的状态参数', () => {
				const state1 = CredentialSecurityUtils.generateStateParameter();
				const state2 = CredentialSecurityUtils.generateStateParameter();
				
				expect(state1).not.toBe(state2);
			});
		});

		describe('PKCE代码验证器生成', () => {
			test('应该生成有效的代码验证器', () => {
				const verifier = CredentialSecurityUtils.generateCodeVerifier();
				
				expect(verifier).toBeDefined();
				expect(verifier.length).toBeGreaterThan(0);
				expect(verifier).toMatch(/^[A-Za-z0-9._~-]+$/);
			});

			test('应该生成不同的代码验证器', () => {
				const verifier1 = CredentialSecurityUtils.generateCodeVerifier();
				const verifier2 = CredentialSecurityUtils.generateCodeVerifier();
				
				expect(verifier1).not.toBe(verifier2);
			});
		});

		describe('敏感信息掩码', () => {
			test('应该正确掩码敏感信息', () => {
				const sensitive = 'abcdefghijklmnopqrstuvwxyz';
				const masked = CredentialSecurityUtils.maskSensitiveInfo(sensitive, 4);
				
				expect(masked).toBe('abcd***wxyz');
			});

			test('应该处理短字符串', () => {
				const short = 'abc';
				const masked = CredentialSecurityUtils.maskSensitiveInfo(short, 4);
				
				expect(masked).toBe('***');
			});

			test('应该处理空字符串', () => {
				const empty = '';
				const masked = CredentialSecurityUtils.maskSensitiveInfo(empty, 4);
				
				expect(masked).toBe('***');
			});
		});
	});

	describe('AlipanApi 凭证验证', () => {
		let alipanApi: AlipanApi;

		beforeEach(() => {
			alipanApi = new AlipanApi();
		});

		test('应该验证有效的API凭证', async () => {
			const validCredentials: IAlipanApiCredentials = {
				apiBaseUrl: 'https://openapi.alipan.com',
				accessToken: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.valid.token',
				refreshToken: 'valid_refresh_token_string',
				advancedSettings: {
					timeout: 30,
					retryCount: 3,
					enableDebugLog: false,
					autoRefreshToken: true,
				},
			};

			const result = await alipanApi.validateCredentials(validCredentials);
			expect(result.isValid).toBe(true);
		});

		test('应该拒绝无效的API服务器地址', async () => {
			const invalidCredentials: IAlipanApiCredentials = {
				apiBaseUrl: 'invalid-url',
				accessToken: 'valid_access_token_string',
			};

			const result = await alipanApi.validateCredentials(invalidCredentials);
			expect(result.isValid).toBe(false);
			expect(result.errorCode).toBe('INVALID_API_URL');
		});

		test('应该拒绝无效的访问令牌', async () => {
			const invalidCredentials: IAlipanApiCredentials = {
				apiBaseUrl: 'https://openapi.alipan.com',
				accessToken: 'short',
			};

			const result = await alipanApi.validateCredentials(invalidCredentials);
			expect(result.isValid).toBe(false);
			expect(result.errorCode).toBe('INVALID_ACCESS_TOKEN');
		});

		test('应该拒绝无效的超时时间', async () => {
			const invalidCredentials: IAlipanApiCredentials = {
				apiBaseUrl: 'https://openapi.alipan.com',
				accessToken: 'valid_access_token_string',
				advancedSettings: {
					timeout: 400, // 超出范围
				},
			};

			const result = await alipanApi.validateCredentials(invalidCredentials);
			expect(result.isValid).toBe(false);
			expect(result.errorCode).toBe('INVALID_TIMEOUT');
		});
	});

	describe('AlipanOAuth2Api 凭证验证', () => {
		let alipanOAuth2Api: AlipanOAuth2Api;

		beforeEach(() => {
			alipanOAuth2Api = new AlipanOAuth2Api();
		});

		test('应该验证有效的OAuth2凭证', async () => {
			const validCredentials: IAlipanOAuth2Credentials = {
				clientId: 'abcdef1234567890abcdef1234567890',
				clientSecret: 'valid_client_secret_string',
				scope: 'user:base,file:all:read,file:all:write',
				advancedOAuth2Settings: {
					enablePKCE: true,
					refreshTokenAdvanceTime: 10,
				},
			};

			const result = await alipanOAuth2Api.validateOAuth2Credentials(validCredentials);
			expect(result.isValid).toBe(true);
		});

		test('应该拒绝无效的客户端ID', async () => {
			const invalidCredentials: IAlipanOAuth2Credentials = {
				clientId: 'invalid_client_id',
				clientSecret: 'valid_client_secret_string',
				scope: 'user:base',
			};

			const result = await alipanOAuth2Api.validateOAuth2Credentials(invalidCredentials);
			expect(result.isValid).toBe(false);
			expect(result.errorCode).toBe('INVALID_CLIENT_ID');
		});

		test('应该拒绝空的客户端密钥', async () => {
			const invalidCredentials: IAlipanOAuth2Credentials = {
				clientId: 'abcdef1234567890abcdef1234567890',
				clientSecret: '',
				scope: 'user:base',
			};

			const result = await alipanOAuth2Api.validateOAuth2Credentials(invalidCredentials);
			expect(result.isValid).toBe(false);
			expect(result.errorCode).toBe('INVALID_CLIENT_SECRET');
		});

		test('应该拒绝无效的权限范围', async () => {
			const invalidCredentials: IAlipanOAuth2Credentials = {
				clientId: 'abcdef1234567890abcdef1234567890',
				clientSecret: 'valid_client_secret_string',
				scope: 'invalid:scope',
			};

			const result = await alipanOAuth2Api.validateOAuth2Credentials(invalidCredentials);
			expect(result.isValid).toBe(false);
			expect(result.errorCode).toBe('INVALID_SCOPE');
		});

		test('应该验证自定义权限范围', async () => {
			const validCredentials: IAlipanOAuth2Credentials = {
				clientId: 'abcdef1234567890abcdef1234567890',
				clientSecret: 'valid_client_secret_string',
				scope: 'custom',
				customScope: 'user:base,file:all:read',
			};

			const result = await alipanOAuth2Api.validateOAuth2Credentials(validCredentials);
			expect(result.isValid).toBe(true);
		});

		test('应该生成状态参数', () => {
			const state = alipanOAuth2Api.generateStateParameter();
			expect(state).toBeDefined();
			expect(state.length).toBe(32);
		});

		test('应该生成PKCE代码验证器', () => {
			const verifier = alipanOAuth2Api.generateCodeVerifier();
			expect(verifier).toBeDefined();
			expect(verifier.length).toBeGreaterThan(0);
			expect(verifier).toMatch(/^[A-Za-z0-9._~-]+$/);
		});
	});
});