import type {
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	IDataObject,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

/**
 * 阿里云盘API基础服务类
 * 提供统一的API请求处理、认证管理和错误处理
 */
export class AlipanApiService {
	protected executeFunctions: IExecuteFunctions;
	private baseUrl = 'https://openapi.aliyundrive.com';

	constructor(executeFunctions: IExecuteFunctions) {
		this.executeFunctions = executeFunctions;
	}

	/**
	 * 发送HTTP请求到阿里云盘API
	 * @param method - HTTP方法
	 * @param endpoint - API端点
	 * @param body - 请求体数据
	 * @param query - 查询参数
	 * @param headers - 额外的请求头
	 * @returns API响应数据
	 */
	async makeRequest(
		method: IHttpRequestMethods,
		endpoint: string,
		body?: IDataObject,
		query?: IDataObject,
		headers?: IDataObject,
	): Promise<any> {
		const options: IHttpRequestOptions = {
			method,
			url: `${this.baseUrl}${endpoint}`,
			headers: {
				'Content-Type': 'application/json',
				...headers,
			},
			json: true,
		};

		// 添加认证头
		await this.addAuthenticationHeaders(options);

		// 添加请求体
		if (body && Object.keys(body).length > 0) {
			options.body = body;
		}

		// 添加查询参数
		if (query && Object.keys(query).length > 0) {
			options.qs = query;
		}

		try {
			const response = await this.executeFunctions.helpers.httpRequest(options);
			
			// 检查API响应是否包含错误
			if (response.code && response.code !== 'Success') {
				throw new NodeOperationError(
					this.executeFunctions.getNode(),
					`阿里云盘API错误: ${response.message || response.code}`,
					{
						description: `错误代码: ${response.code}`,
					}
				);
			}

			return response;
		} catch (error) {
			if (error instanceof NodeOperationError) {
				throw error;
			}

			// 处理HTTP错误
			if (error.response) {
				const errorData = error.response.body || {};
				throw new NodeOperationError(
					this.executeFunctions.getNode(),
					`阿里云盘API请求失败: ${errorData.message || error.message}`,
					{
						description: `HTTP状态码: ${error.response.statusCode}`,
					}
				);

			}

			// 处理网络错误
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				`网络请求失败: ${error.message}`
			);
		}
	}

	/**
	 * 添加认证头到请求选项
	 * @param options - HTTP请求选项
	 */
	private async addAuthenticationHeaders(options: IHttpRequestOptions): Promise<void> {
		const authentication = this.executeFunctions.getNodeParameter('authentication', 0) as string;

		if (authentication === 'accessToken') {
			// 使用访问令牌认证
			const credentials = await this.executeFunctions.getCredentials('alipanApi');
			const accessToken = credentials.accessToken as string;
			
			if (!accessToken) {
				throw new NodeOperationError(
					this.executeFunctions.getNode(),
					'访问令牌不能为空'
				);
			}

			options.headers!['Authorization'] = `Bearer ${accessToken}`;
		} else if (authentication === 'oAuth2') {
			// 使用OAuth2认证
			const credentials = await this.executeFunctions.getCredentials('alipanOAuth2Api');
			const accessToken = credentials.access_token as string;
			
			if (!accessToken) {
				throw new NodeOperationError(
					this.executeFunctions.getNode(),
					'OAuth2访问令牌不能为空'
				);
			}

			options.headers!['Authorization'] = `Bearer ${accessToken}`;
		}
	}

	/**
	 * 刷新访问令牌
	 * @returns 新的访问令牌
	 */
	async refreshAccessToken(): Promise<string> {
		const authentication = this.executeFunctions.getNodeParameter('authentication', 0) as string;
		
		if (authentication === 'accessToken') {
			const credentials = await this.executeFunctions.getCredentials('alipanApi');
			const refreshToken = credentials.refreshToken as string;
			
			if (!refreshToken) {
				throw new NodeOperationError(
					this.executeFunctions.getNode(),
					'刷新令牌不能为空'
				);
			}

			const response = await this.makeRequest('POST', '/oauth/access_token', {
				refresh_token: refreshToken,
				grant_type: 'refresh_token',
			});

			return response.access_token;
		}

		throw new NodeOperationError(
			this.executeFunctions.getNode(),
			'当前认证方式不支持令牌刷新'
		);
	}

	/**
	 * 获取用户信息
	 * @returns 用户信息
	 */
	async getUserInfo(): Promise<IDataObject> {
		return await this.makeRequest('POST', '/adrive/v1.0/user/getUserInfo');
	}

	/**
	 * 获取驱动器信息
	 * @returns 驱动器信息列表
	 */
	async getDriveInfo(): Promise<IDataObject> {
		return await this.makeRequest('POST', '/adrive/v1.0/user/getDriveInfo');
	}

	/**
	 * 构建分页查询参数
	 * @param pagination - 分页配置
	 * @returns 分页查询参数
	 */
	buildPaginationParams(pagination: IDataObject): IDataObject {
		const params: IDataObject = {};
		
		if (pagination.limit) {
			params.limit = pagination.limit;
		}
		
		if (pagination.marker) {
			params.marker = pagination.marker;
		}

		return params;
	}

	/**
	 * 处理批量操作
	 * @param items - 要处理的项目列表
	 * @param operation - 操作函数
	 * @param concurrency - 并发数
	 * @returns 处理结果
	 */
	async processBatch<T, R>(
		items: T[],
		operation: (item: T) => Promise<R>,
		concurrency: number = 3
	): Promise<R[]> {
		const results: R[] = [];
		
		for (let i = 0; i < items.length; i += concurrency) {
			const batch = items.slice(i, i + concurrency);
			const batchResults = await Promise.all(
				batch.map(item => operation(item))
			);
			results.push(...batchResults);
		}

		return results;
	}

	/**
	 * 重试机制包装器
	 * @param operation - 要重试的操作
	 * @param maxRetries - 最大重试次数
	 * @param delay - 重试延迟（毫秒）
	 * @returns 操作结果
	 */
	async withRetry<T>(
		operation: () => Promise<T>,
		maxRetries: number = 3,
		delay: number = 1000
	): Promise<T> {
		let lastError: Error | undefined;

		for (let attempt = 0; attempt <= maxRetries; attempt++) {
			try {
				return await operation();
			} catch (error) {
				lastError = error as Error;
				
				// 如果是最后一次尝试，直接抛出错误
				if (attempt === maxRetries) {
					break;
				}

				// 等待后重试
				await new Promise(resolve => setTimeout(resolve, delay * (attempt + 1)));
			}
		}

		throw new NodeOperationError(
			this.executeFunctions.getNode(),
			`操作在${maxRetries + 1}次尝试后仍然失败: ${lastError!.message}`
		);
	}

	/**
	 * 验证文件ID格式
	 * @param fileId - 文件ID
	 * @returns 是否有效
	 */
	validateFileId(fileId: string): boolean {
		if (!fileId || typeof fileId !== 'string') {
			return false;
		}
		
		// 阿里云盘文件ID通常是64位字符串
		return fileId.length >= 40 && /^[a-zA-Z0-9]+$/.test(fileId);
	}

	/**
	 * 格式化文件大小
	 * @param bytes - 字节数
	 * @returns 格式化的文件大小
	 */
	formatFileSize(bytes: number): string {
		if (bytes === 0) return '0 B';
		
		const k = 1024;
		const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		
		return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
	}

	/**
	 * 生成文件哈希值（SHA1）
	 * @param content - 文件内容
	 * @returns SHA1哈希值
	 */
	async generateFileHash(content: Buffer): Promise<string> {
		const crypto = await import('crypto');
		return crypto.createHash('sha1').update(content).digest('hex').toUpperCase();
	}
}