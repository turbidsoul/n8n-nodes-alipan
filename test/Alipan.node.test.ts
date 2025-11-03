import { Alipan } from '../nodes/Alipan/Alipan.node';
import type { IExecuteFunctions } from 'n8n-workflow';

describe('Alipan Node', () => {
	let alipanNode: Alipan;
	let mockExecuteFunctions: jest.Mocked<IExecuteFunctions>;

	beforeEach(() => {
		alipanNode = new Alipan();
		mockExecuteFunctions = {
			getNodeParameter: jest.fn(),
			getCredentials: jest.fn(),
			helpers: {
				request: jest.fn(),
				httpRequest: jest.fn(),
				getBinaryDataBuffer: jest.fn().mockResolvedValue(Buffer.from('test file content')),
			},
			getNode: jest.fn(() => ({ name: 'Alipan Test Node' })),
			continueOnFail: jest.fn(() => false),
			getInputData: jest.fn(() => [{ 
				json: {},
				binary: {
					'file.txt': {
						data: Buffer.from('test file content').toString('base64'),
						mimeType: 'text/plain',
						fileName: 'file.txt',
						fileSize: 17,
					}
				}
			}]),
		} as any;
	});

	describe('节点描述', () => {
		it('应该有正确的节点描述', () => {
			expect(alipanNode.description.displayName).toBe('阿里云盘');
			expect(alipanNode.description.name).toBe('alipan');
			expect(alipanNode.description.version).toBe(1);
		});

		it('应该支持正确的认证方式', () => {
			const credentials = alipanNode.description.credentials;
			expect(credentials).toHaveLength(2);
			expect(credentials?.[0].name).toBe('alipanApi');
			expect(credentials?.[1].name).toBe('alipanOAuth2Api');
		});

		it('应该有正确的资源选项', () => {
			const resourceProperty = alipanNode.description.properties.find(
				(prop) => prop.name === 'resource'
			);
			expect(resourceProperty).toBeDefined();
			expect(resourceProperty?.type).toBe('options');
			
			const options = (resourceProperty as any)?.options;
			expect(options).toHaveLength(3);
			expect(options.map((opt: any) => opt.value)).toEqual(['file', 'folder', 'upload']);
		});
	});

	describe('execute方法', () => {
		it('应该处理文件资源操作', async () => {
			(mockExecuteFunctions.getNodeParameter as jest.Mock)
				.mockReturnValueOnce('file')
				.mockReturnValueOnce('list')
				.mockReturnValueOnce('root')
				.mockReturnValueOnce(50)
				.mockReturnValueOnce('')
				.mockReturnValueOnce('name')
				.mockReturnValueOnce('asc');

			(mockExecuteFunctions.getCredentials as jest.Mock).mockResolvedValue({
				accessToken: 'test-token',
			});

			// 模拟API响应
			(mockExecuteFunctions.helpers.httpRequest as jest.Mock)
				.mockResolvedValueOnce({
					default_drive_id: 'test-drive-id',
					resource_drive_id: 'test-drive-id',
				})
				.mockResolvedValueOnce({
					items: [
						{
							drive_id: 'test-drive-id',
							file_id: 'file1',
							name: 'test.txt',
							type: 'file',
							size: 1024,
							created_at: '2023-01-01T00:00:00Z',
							updated_at: '2023-01-01T00:00:00Z',
						}
					],
					next_marker: '',
				});

			const result = await alipanNode.execute.call(mockExecuteFunctions);
			expect(result).toBeDefined();
			expect(result[0]).toBeDefined();
			expect(result[0][0].json).toHaveProperty('items');
		});

		it('应该处理文件夹资源操作', async () => {
			(mockExecuteFunctions.getNodeParameter as jest.Mock)
				.mockReturnValueOnce('folder')
				.mockReturnValueOnce('list')
				.mockReturnValueOnce('root')
				.mockReturnValueOnce(50)
				.mockReturnValueOnce('')
				.mockReturnValueOnce('name')
				.mockReturnValueOnce('asc');

			(mockExecuteFunctions.getCredentials as jest.Mock).mockResolvedValue({
				accessToken: 'test-token',
			});

			// 模拟API响应
			(mockExecuteFunctions.helpers.httpRequest as jest.Mock)
				.mockResolvedValueOnce({
					default_drive_id: 'test-drive-id',
					resource_drive_id: 'test-drive-id',
				})
				.mockResolvedValueOnce({
					items: [
						{
							drive_id: 'test-drive-id',
							file_id: 'folder1',
							name: 'Test Folder',
							type: 'folder',
							created_at: '2023-01-01T00:00:00Z',
							updated_at: '2023-01-01T00:00:00Z',
						}
					],
					next_marker: '',
				});

			const result = await alipanNode.execute.call(mockExecuteFunctions);
			expect(result).toBeDefined();
			expect(result[0]).toBeDefined();
			expect(result[0][0].json).toHaveProperty('items');
		});

		it('应该处理上传资源操作', async () => {
			mockExecuteFunctions.getNodeParameter
				.mockReturnValueOnce('upload') // resource
				.mockReturnValueOnce('singleFile') // operation
				.mockReturnValueOnce('/test/file.txt') // filePath
				.mockReturnValueOnce('test file content') // fileData
				.mockReturnValueOnce('root') // uploadFolderId
				.mockReturnValueOnce('file.txt') // fileName
				.mockReturnValueOnce('auto_rename'); // checkNameMode

			mockExecuteFunctions.getCredentials.mockResolvedValue({
				accessToken: 'test-token',
			});

			// 模拟API响应 - 按调用顺序
			(mockExecuteFunctions.helpers.httpRequest as jest.Mock)
				// 1. 获取驱动器信息
				.mockResolvedValueOnce({
					default_drive_id: 'test-drive-id',
					resource_drive_id: 'test-drive-id',
				})
				// 2. 创建上传任务 - 返回完整的响应结构
				.mockResolvedValueOnce({
					file_id: 'uploaded-file-id',
					upload_id: 'upload-123',
					exist: false,  // 文件不存在，需要上传
					part_info_list: [
						{
							part_number: 1,
							upload_url: 'https://upload.example.com/part1',
						}
					],
				})
				// 3. 上传文件数据 (PUT请求)
				.mockResolvedValueOnce({
					status: 200,
					headers: {
						etag: '"test-etag"'
					}
				})
				// 4. 完成上传
				.mockResolvedValueOnce({
					file_id: 'uploaded-file-id',
					name: 'file.txt',
					size: 17,
					type: 'file',
				});

			const result = await alipanNode.execute.call(mockExecuteFunctions);

			expect(result).toBeDefined();
			expect(Array.isArray(result)).toBe(true);
			expect(result[0]).toBeDefined();
			expect(result[0][0].json).toHaveProperty('file_id');
		});

		it('应该处理不支持的资源类型错误', async () => {
			mockExecuteFunctions.getNodeParameter.mockReturnValueOnce('invalid');

			await expect(alipanNode.execute.call(mockExecuteFunctions)).rejects.toThrow(
				'不支持的资源类型: invalid'
			);
		});

		it('应该在continueOnFail为true时处理错误', async () => {
			mockExecuteFunctions.getNodeParameter.mockReturnValueOnce('file');
			mockExecuteFunctions.continueOnFail.mockReturnValue(true);
			
			// 模拟抛出错误
			mockExecuteFunctions.getCredentials.mockRejectedValue(new Error('认证失败'));

			const result = await alipanNode.execute.call(mockExecuteFunctions);

			expect(result).toBeDefined();
			expect(result[0]).toHaveLength(1);
			expect(result[0][0].json).toHaveProperty('error');
		});
	});

	describe('列表搜索方法', () => {
		it('应该有正确的列表搜索方法', () => {
			expect(alipanNode.methods?.listSearch).toBeDefined();
			expect(alipanNode.methods?.listSearch?.getDrives).toBeDefined();
			expect(alipanNode.methods?.listSearch?.getFolders).toBeDefined();
			expect(alipanNode.methods?.listSearch?.getFileTypes).toBeDefined();
			expect(alipanNode.methods?.listSearch?.getSortOptions).toBeDefined();
			expect(alipanNode.methods?.listSearch?.getCheckNameModes).toBeDefined();
		});
	});
});