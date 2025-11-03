import { AlipanApiService } from '../nodes/Alipan/shared/AlipanApiService';
import type { IExecuteFunctions } from 'n8n-workflow';

// 创建模拟的 IExecuteFunctions
const createMockExecuteFunctions = (): jest.Mocked<IExecuteFunctions> => {
	return {
		getCredentials: jest.fn(),
		getNodeParameter: jest.fn(),
		helpers: {
			httpRequest: jest.fn(),
		},
		getNode: jest.fn(() => ({ name: 'Test Node' })),
	} as any;
};

describe('AlipanApiService', () => {
	let service: AlipanApiService;
	let mockExecuteFunctions: jest.Mocked<IExecuteFunctions>;

	beforeEach(() => {
		mockExecuteFunctions = createMockExecuteFunctions();
		service = new AlipanApiService(mockExecuteFunctions);
	});

	describe('认证', () => {
		it('应该在makeRequest中正确处理认证', async () => {
			// 设置模拟
			(mockExecuteFunctions.getCredentials as jest.Mock).mockResolvedValue({
				accessToken: 'test-access-token',
			});
			(mockExecuteFunctions.getNodeParameter as jest.Mock).mockReturnValue('accessToken');
			(mockExecuteFunctions.helpers.httpRequest as jest.Mock).mockResolvedValue({ success: true });

			const result = await service.makeRequest('GET', '/test');
			
			expect(result).toEqual({ success: true });
			expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledWith({
				method: 'GET',
				url: 'https://openapi.aliyundrive.com/test',
				headers: {
					'Authorization': 'Bearer test-access-token',
					'Content-Type': 'application/json',
				},
				json: true,
			});
		});

		it('应该在没有访问令牌时抛出错误', async () => {
			// 设置模拟
			(mockExecuteFunctions.getCredentials as jest.Mock).mockResolvedValue({});
			(mockExecuteFunctions.getNodeParameter as jest.Mock).mockReturnValue('accessToken');

			await expect(service.makeRequest('GET', '/test')).rejects.toThrow('访问令牌不能为空');
		});
	});

	describe('HTTP请求', () => {
		beforeEach(() => {
			(mockExecuteFunctions.getCredentials as jest.Mock).mockResolvedValue({
				accessToken: 'test-access-token',
			});
			(mockExecuteFunctions.getNodeParameter as jest.Mock).mockReturnValue('accessToken');
		});

		it('应该成功发送GET请求', async () => {
			const mockResponse = { success: true };
			(mockExecuteFunctions.helpers.httpRequest as jest.Mock).mockResolvedValue(mockResponse);

			const result = await service.makeRequest('GET', '/test');
			
			expect(result).toEqual(mockResponse);
			expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledWith({
				method: 'GET',
				url: 'https://openapi.aliyundrive.com/test',
				headers: {
					'Authorization': 'Bearer test-access-token',
					'Content-Type': 'application/json',
				},
				json: true,
			});
		});

		it('应该处理POST请求和数据', async () => {
			const mockResponse = { success: true };
			const requestData = { name: 'test' };
			(mockExecuteFunctions.helpers.httpRequest as jest.Mock).mockResolvedValue(mockResponse);

			const result = await service.makeRequest('POST', '/test', requestData);
			
			expect(result).toEqual(mockResponse);
			expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledWith({
				method: 'POST',
				url: 'https://openapi.aliyundrive.com/test',
				headers: {
					'Authorization': 'Bearer test-access-token',
					'Content-Type': 'application/json',
				},
				json: true,
				body: requestData,
			});
		});

		it('应该处理查询参数', async () => {
			const mockResponse = { success: true };
			const queryParams = { page: 1, limit: 10 };
			(mockExecuteFunctions.helpers.httpRequest as jest.Mock).mockResolvedValue(mockResponse);

			const result = await service.makeRequest('GET', '/test', undefined, queryParams);
			
			expect(result).toEqual(mockResponse);
			expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledWith({
				method: 'GET',
				url: 'https://openapi.aliyundrive.com/test',
				headers: {
					'Authorization': 'Bearer test-access-token',
					'Content-Type': 'application/json',
				},
				json: true,
				qs: queryParams,
			});
		});

		it('应该处理API错误响应', async () => {
			const errorResponse = {
				response: {
					statusCode: 400,
					body: {
						code: 'InvalidParameter',
						message: '参数无效',
					},
				},
			};
			(mockExecuteFunctions.helpers.httpRequest as jest.Mock).mockRejectedValue(errorResponse);

			await expect(service.makeRequest('GET', '/test')).rejects.toThrow('参数无效');
		});
	});

	describe('工具方法', () => {
		it('应该正确格式化文件大小', () => {
			expect(service.formatFileSize(0)).toBe('0 B');
			expect(service.formatFileSize(1024)).toBe('1 KB');
			expect(service.formatFileSize(1048576)).toBe('1 MB');
			expect(service.formatFileSize(1073741824)).toBe('1 GB');
			expect(service.formatFileSize(1099511627776)).toBe('1 TB');
			expect(service.formatFileSize(1536)).toBe('1.5 KB'); // 测试小数情况
		});

		it('应该正确验证文件ID', () => {
			expect(service.validateFileId('1234567890abcdef1234567890abcdef12345678')).toBe(true);
			expect(service.validateFileId('')).toBe(false);
			expect(service.validateFileId('short')).toBe(false);
			expect(service.validateFileId(null as any)).toBe(false);
			expect(service.validateFileId(undefined as any)).toBe(false);
		});

		it('应该正确生成文件哈希', async () => {
			const testData = Buffer.from('test data');
			const hash = await service.generateFileHash(testData);
			
			expect(hash).toBeDefined();
			expect(typeof hash).toBe('string');
			expect(hash.length).toBe(40); // SHA1 hash length
		});
	});

	describe('驱动器信息', () => {
		it('应该获取驱动器信息', async () => {
			const mockDriveInfo = {
				default_drive_id: 'drive-123',
				resource_drive_id: 'drive-123',
			};

			// 设置模拟
			(mockExecuteFunctions.getCredentials as jest.Mock).mockResolvedValue({
				accessToken: 'test-access-token',
			});
			(mockExecuteFunctions.getNodeParameter as jest.Mock).mockReturnValue('accessToken');
			(mockExecuteFunctions.helpers.httpRequest as jest.Mock).mockResolvedValue(mockDriveInfo);

			const result = await service.getDriveInfo();
			
			expect(result).toEqual(mockDriveInfo);
			expect(mockExecuteFunctions.helpers.httpRequest).toHaveBeenCalledWith({
				method: 'POST',
				url: 'https://openapi.aliyundrive.com/adrive/v1.0/user/getDriveInfo',
				headers: {
					'Authorization': 'Bearer test-access-token',
					'Content-Type': 'application/json',
				},
				json: true,
			});
		});
	});

	describe('分页参数', () => {
		it('应该正确构建分页参数', () => {
			const pagination = {
				limit: 50,
				marker: 'next-marker',
			};

			const result = service.buildPaginationParams(pagination);
			
			expect(result).toEqual({
				limit: 50,
				marker: 'next-marker',
			});
		});

		it('应该处理空分页参数', () => {
			const result = service.buildPaginationParams({});
			
			expect(result).toEqual({});
		});
	});
});