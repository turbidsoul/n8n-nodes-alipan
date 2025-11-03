import { Alipan } from '../nodes/Alipan/Alipan.node';
import type { IExecuteFunctions } from 'n8n-workflow';

describe('阿里云盘节点集成测试', () => {
	let alipanNode: Alipan;
	let mockExecuteFunctions: jest.Mocked<IExecuteFunctions>;

	beforeEach(() => {
		alipanNode = new Alipan();
		mockExecuteFunctions = {
			getNodeParameter: jest.fn(),
			getCredentials: jest.fn(),
			helpers: {
				httpRequest: jest.fn(),
				getBinaryDataBuffer: jest.fn(),
			},
			getNode: jest.fn(() => ({ name: 'Alipan Integration Test' })),
			continueOnFail: jest.fn(() => false),
			getInputData: jest.fn(() => [{ json: {} }]),
		} as any;
	});

	describe('文件操作集成测试', () => {
		it('应该完成完整的文件管理流程', async () => {
			// 模拟认证
			mockExecuteFunctions.getCredentials.mockResolvedValue({
				accessToken: 'test-access-token',
			});

			// 1. 获取文件列表
		mockExecuteFunctions.getNodeParameter
			.mockReturnValueOnce('file') // resource
			.mockReturnValueOnce('list') // operation
			.mockReturnValueOnce('root') // parentFileId
			.mockReturnValueOnce({}) // pagination
			.mockReturnValueOnce('updated_at DESC') // orderBy
			.mockReturnValueOnce('all'); // category

			mockExecuteFunctions.helpers.httpRequest = jest.fn()
				.mockResolvedValueOnce({
					default_drive_id: 'test-drive-id',
					resource_drive_id: 'test-drive-id',
				})
				.mockResolvedValueOnce({
					items: [
						{
							file_id: 'test-file-1',
							name: 'test-file.txt',
							type: 'file',
							size: 1024,
							created_at: '2024-01-01T00:00:00Z',
						},
					],
					next_marker: '',
				});

			const listResult = await alipanNode.execute.call(mockExecuteFunctions);
			expect(listResult[0]).toHaveLength(1);
			expect(listResult[0][0].json).toHaveProperty('items');
		});
	});

	describe('文件夹操作集成测试', () => {
		it('应该完成完整的文件夹管理流程', async () => {
			mockExecuteFunctions.getCredentials.mockResolvedValue({
				accessToken: 'test-access-token',
			});

			// 1. 创建文件夹
		mockExecuteFunctions.getNodeParameter
			.mockReturnValueOnce('folder') // resource
			.mockReturnValueOnce('list') // operation
			.mockReturnValueOnce('root') // parentFolderId
			.mockReturnValueOnce({}) // pagination
			.mockReturnValueOnce('updated_at DESC'); // orderBy

			mockExecuteFunctions.helpers.httpRequest = jest.fn()
				.mockResolvedValueOnce({
					default_drive_id: 'test-drive-id',
					resource_drive_id: 'test-drive-id',
				})
				.mockResolvedValueOnce({
					items: [
						{
							file_id: 'new-folder-id',
							name: '新文件夹',
							type: 'folder',
						},
					],
					next_marker: '',
				});

			const listResult = await alipanNode.execute.call(mockExecuteFunctions);
			expect(listResult[0]).toHaveLength(1);
			expect(listResult[0][0].json).toHaveProperty('items');
		});
	});

	describe('上传操作集成测试', () => {
		it('应该完成文件上传流程', async () => {
			mockExecuteFunctions.getCredentials.mockResolvedValue({
				accessToken: 'test-access-token',
			});

			// 模拟上传操作
		mockExecuteFunctions.getNodeParameter
			.mockReturnValueOnce('upload') // resource
			.mockReturnValueOnce('singleFile') // operation
			.mockReturnValueOnce('test-file.txt') // fileName
			.mockReturnValueOnce('root') // parentFileId
			.mockReturnValueOnce('auto_rename') // checkNameMode
			.mockReturnValueOnce('data'); // binaryPropertyName

			// 模拟二进制数据
			mockExecuteFunctions.getInputData.mockReturnValue([{
				json: {},
				binary: {
					data: {
						data: 'test file content',
						mimeType: 'text/plain',
						fileName: 'test-file.txt',
					},
				},
			}]);

			mockExecuteFunctions.helpers.getBinaryDataBuffer = jest.fn().mockResolvedValue(
				Buffer.from('test file content')
			);

			// 模拟上传流程的API响应
			mockExecuteFunctions.helpers.httpRequest = jest.fn()
				.mockResolvedValueOnce({
					default_drive_id: 'test-drive-id',
					resource_drive_id: 'test-drive-id',
				})
				.mockResolvedValueOnce({
					file_id: 'uploaded-file-id',
					upload_id: 'upload-id-123',
					exist: false,
					part_info_list: [{
						part_number: 1,
						upload_url: 'https://upload.example.com/upload',
					}],
				})
				.mockResolvedValueOnce({}) // PUT请求响应
				.mockResolvedValueOnce({
					file_id: 'uploaded-file-id',
					name: 'test-file.txt',
					type: 'file',
				});

			const uploadResult = await alipanNode.execute.call(mockExecuteFunctions);
			expect(uploadResult[0]).toHaveLength(1);
			expect(uploadResult[0][0].json).toHaveProperty('file_id', 'uploaded-file-id');
		});
	});

	describe('错误处理集成测试', () => {
		it('应该处理API错误', async () => {
			mockExecuteFunctions.getCredentials.mockResolvedValue({
				accessToken: 'invalid-token',
			});

			mockExecuteFunctions.getNodeParameter
				.mockReturnValueOnce('file') // resource
				.mockReturnValueOnce('list'); // operation

			// 模拟API错误
			mockExecuteFunctions.helpers.httpRequest = jest.fn().mockRejectedValue({
				response: {
					statusCode: 401,
					body: {
						code: 'AccessTokenInvalid',
						message: '访问令牌无效',
					},
				},
			});

			await expect(alipanNode.execute.call(mockExecuteFunctions)).rejects.toThrow('访问令牌无效');
		});

		it('应该在continueOnFail模式下收集错误', async () => {
			mockExecuteFunctions.continueOnFail.mockReturnValue(true);
			
			// 模拟getNodeParameter返回file资源和list操作
			mockExecuteFunctions.getNodeParameter
				.mockReturnValueOnce('file') // resource
				.mockReturnValueOnce('list'); // operation

			// 模拟认证成功
			mockExecuteFunctions.getCredentials.mockResolvedValue({
				accessToken: 'test-access-token',
			});

			// 模拟API请求失败
			mockExecuteFunctions.helpers.httpRequest = jest.fn().mockRejectedValue({
				response: {
					statusCode: 401,
					body: {
						code: 'AccessTokenInvalid',
						message: '认证失败',
					},
				},
			});

			const result = await alipanNode.execute.call(mockExecuteFunctions);

			expect(result[0]).toHaveLength(1);
			expect(result[0][0].json).toHaveProperty('error');
			expect(result[0][0].json.error).toContain('认证失败');
		});
	});
});